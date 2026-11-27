import { Fragment } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import {
  commandLabels,
  eventLabels,
  isNoAnswer,
  kind,
  presentEntry,
  selectedEntry,
  stateLabels,
} from "./game.js";

const labels = {
  order: "Заказ",
  id: "ID",
  recipe: "Рецепт",
  price: "Цена, ₽",
  reservation_id: "Резерв",
  payment_id: "Платёж",
  order_id: "Заказ",
  amount: "Сумма, ₽",
  reason: "Причина",
  result: "Результат",
  issue: "Требует проверки",
  refund: "Возврат",
  release: "Снятие резерва",
  pending: "Ожидаем",
  RefundAndRelease: "Возврат и снятие резерва",
  Release: "Снятие резерва",
  Consume: "Списание ингредиентов",
  BrewingNoAnswer: "Нет ответа от кофемашины",
};

const statuses = {
  Confirmed: "Подтверждено",
  Refused: "Отказ",
  NoAnswer: "Нет ответа",
  ReservationNoAnswer: "Нет ответа от склада",
  PaymentTimedOut: "Истёк срок оплаты",
};

function Facts({ value }) {
  return (
    <dl class="journal-facts">
      {Object.entries(value).map(([key, item]) =>
        item !== null && typeof item === "object" ? (
          <div key={key} class="journal-fact-group">
            <dt class="journal-fact-group-title">{labels[key] || key}</dt>
            <dd class="journal-fact-group-body">
              <Facts value={item} />
            </dd>
          </div>
        ) : (
          <Fragment key={key}>
            <dt>{labels[key] || key}</dt>
            <dd>{statuses[item] || eventLabels[item] || String(item)}</dd>
          </Fragment>
        ),
      )}
    </dl>
  );
}
function Section({ title, value, code, children, class: cls = "", ...props }) {
  return (
    <section class={`journal-card-section ${cls}`} {...props}>
      {code && <code class="journal-card-code">{code}</code>}
      <h3>{title}</h3>
      {typeof value === "string" ? <p>{value}</p> : <Facts value={value} />} {children}
    </section>
  );
}
function State({ title, state, ...props }) {
  const name = kind(state);
  return (
    <Section
      code={name}
      title={`${title}: ${stateLabels[name]}`}
      value={state[name] || {}}
      {...props}
    />
  );
}
function EventDetails({ entry }) {
  const { record } = entry;
  const payload =
    entry.name === "Deadline"
      ? {
          Тип: { Reservation: "Резервирование", Payment: "Оплата", Brewing: "Приготовление" }[
            entry.event.Deadline
          ],
        }
      : (entry.event[entry.name] ?? {});
  const accepted = Object.hasOwn(record.result, "Ok");
  return (
    <>
      <Section
        class="journal-card-wide journal-card-input"
        title={`Вход: ${entry.name}`}
        value={payload}
      >
        {record.expiredAt !== undefined ? (
          <p class="delivery-note">
            Оболочка дождалась таймаута в {time(record.expiredAt)} и передала событие в ядро.
          </p>
        ) : (
          Number.isFinite(record.response?.deadline) &&
          !isNoAnswer(entry.event) && (
            <p class="delivery-note">
              {record.late ? "Поздний" : "Своевременный"} ответ сервиса · ожидали до{" "}
              {time(record.response.deadline)}
            </p>
          )
        )}
      </Section>
      <State class="journal-state-before" title="Было" state={record.before} />
      <span class="state-transition-arrow" aria-hidden="true">
        →
      </span>
      <State
        class="journal-state-after"
        title="Стало"
        state={record.state}
        data-accepted={String(accepted)}
      />
      <section
        class="journal-card-section journal-card-wide journal-decision"
        data-accepted={String(accepted)}
      >
        <h3>Решение ядра: {accepted ? "принято" : "отклонено"}</h3>
        {accepted ? (
          record.result.Ok.commands.length ? (
            record.result.Ok.commands.map((command) => (
              <Section
                key={kind(command)}
                title={`${kind(command)} · ${commandLabels[kind(command)]}`}
                value={command[kind(command)]}
              />
            ))
          ) : (
            <p>Сайд-эффектов не выдано</p>
          )
        ) : (
          <Section title="Причина отказа" value={record.result.Err} />
        )}
      </section>
    </>
  );
}
const time = (at) => new Date(at).toLocaleTimeString("ru-RU");
function Details({ entry, index, send }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    dialog.current.showModal();
  }, []);
  const close = () => dialog.current.close();
  return (
    <dialog
      ref={dialog}
      id="journal-card"
      data-tone={entry.tone}
      aria-labelledby="journal-card-title"
      onClose={() => send({ type: "CloseDetails" })}
      onPointerUp={(event) => {
        if (event.target !== dialog.current) return;
        const box = dialog.current.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          close();
      }}
    >
      <div class="journal-card-header">
        <div>
          <p id="journal-card-meta">
            Шаг {index + 1} · Событие ядра · {time(entry.at)}
          </p>
          <h2 id="journal-card-title">{entry.label}</h2>
        </div>
        <button id="journal-card-close" type="button" onClick={close}>
          Закрыть
        </button>
      </div>
      <div id="journal-card-body">
        <EventDetails entry={entry} />
      </div>
    </dialog>
  );
}
export function Journal({ model, send }) {
  const selection = selectedEntry(model);
  const selected = model.journal[selection];
  const activeStep = useRef(null);
  useLayoutEffect(() => {
    activeStep.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selection]);
  return (
    <section class="timeline" aria-labelledby="journal-title">
      <div class="journal-toolbar">
        <h2 id="journal-title">Журнал заказа</h2>
        <button
          id="history-live"
          type="button"
          hidden={model.history === null}
          title="Вернуться к текущему ходу"
          onClick={() => send({ type: "ReturnLive" })}
        >
          К текущему шагу
        </button>
        <button
          id="journal-details"
          type="button"
          aria-haspopup="dialog"
          aria-controls="journal-card"
          title="Подробнее о выбранном шаге"
          disabled={selection === null}
          onClick={() => send({ type: "OpenDetails" })}
        >
          О шаге
        </button>
      </div>
      <div id="journal">
        {model.journal.length ? (
          model.journal.map((item, index) => {
            const entry = presentEntry(item);
            return (
              <Fragment key={`${model.session}-${index}`}>
                {index > 0 && (
                  <span class="timeline-arrow" aria-hidden="true">
                    →
                  </span>
                )}
                <button
                  ref={index === selection ? activeStep : null}
                  type="button"
                  class={`timeline-node ${entry.tone}${entry.late ? " late" : ""}`}
                  title={entry.detail}
                  aria-label={`${index + 1}. ${entry.label}. ${entry.detail}`}
                  aria-controls="machine-scene"
                  aria-pressed={index === selection}
                  onClick={() => send({ type: "SelectHistory", index })}
                >
                  <span class="timeline-label">{entry.label}</span>
                </button>
              </Fragment>
            );
          })
        ) : (
          <p class="timeline-empty">Здесь появится вся история заказа</p>
        )}
      </div>
      <p id="timeline-detail" role="status" aria-live="polite">
        {selected && stateLabels[kind(selected.state)]}
      </p>
      {model.details !== null && (
        <Details
          index={model.details}
          entry={presentEntry(model.journal[model.details])}
          send={send}
        />
      )}
    </section>
  );
}
