import { useLayoutEffect } from "preact/hooks";
import {
  canPlay,
  canRespond,
  commandLabels,
  currentTurn,
  delivery,
  eventFor,
  finished,
  heading,
  kind,
  presentEntry,
  ready,
  replyLabels,
  scenePhase,
  secondsLeft,
  serviceById,
  serviceReply,
  services,
  snapshot,
  stateLabels,
  taskText,
  waitingForResponse,
} from "./game.js";
import { Journal } from "./journal.jsx";
import { Machine } from "./machine.jsx";

const paths = {
  stock: "M3 9 12 4l9 5v11H3ZM3 9l9 5 9-5M12 14v6M7 6l10 6",
  payment: "M4 6h16v13H4ZM4 10h16M7 15h4",
  machine: "M4 9h12v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM16 10h2a3 3 0 0 1 0 6h-2M7 3v3M12 3v3",
  refund: "M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12",
  play: "M7 4v16l13-8Z",
  reset: "M20 10a8 8 0 1 0-1 8M20 3v7h-7",
  clock: "M12 8v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18",
  close: "M6 6l12 12M18 6 6 18",
  unknown: "M9 8a3 3 0 1 1 5 3c-2 1-2 2-2 4M12 19h.01",
  success: "M4 12l5 5L20 6",
  bolt: "M14 2 4 14h8l-2 8 10-12h-8Z",
};

function Label({ icon, children }) {
  return (
    <span class="icon-label">
      <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d={paths[icon] || paths.unknown} />
      </svg>
      <span>{children}</span>
    </span>
  );
}
function Header({ model, panel, complete, send }) {
  const toggle = panel ? "Вернуться в игру" : "Панель управления";
  return (
    <header>
      <div class="header-brand">
        <a class="wordmark" href="#main">
          Точка<span> / </span>COFFEE LAB
        </a>
      </div>
      <div class="header-controls">
        <fieldset
          id="game-mode"
          aria-label="Режим игры"
          title="Выбор режима начинает новую партию"
          disabled={!ready(model)}
        >
          {Object.entries({ demo: "Мир пони", human: "А теперь ты!", debug: "Отладка" }).map(
            ([mode, label]) => (
              <label key={mode}>
                <input
                  id={`mode-${mode}`}
                  type="radio"
                  name="game-mode"
                  value={mode}
                  checked={model.mode.startsWith(mode)}
                  onChange={() => send({ type: "SelectMode", mode })}
                />
                <span>{label}</span>
              </label>
            ),
          )}
        </fieldset>
        <button
          id="panel-toggle"
          class="quiet icon-button"
          type="button"
          aria-controls="control-panel"
          aria-pressed={panel}
          aria-label={toggle}
          title={toggle}
          hidden={complete}
          onClick={() => send({ type: "TogglePanel" })}
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M4 8h24M4 16h24M4 24h24" />
            <circle cx="21" cy="8" r="3" />
            <circle cx="11" cy="16" r="3" />
            <circle cx="21" cy="24" r="3" />
          </svg>
        </button>
        <button
          id="new-order"
          class="quiet icon-button"
          type="button"
          aria-label="Новый заказ"
          title="Новый заказ"
          disabled={!ready(model)}
          onClick={() => send({ type: "NewOrder" })}
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M26 13a10 10 0 1 0-1 10M26 5v8h-8" />
          </svg>
        </button>
      </div>
    </header>
  );
}
const actionLabels = {
  Reserve: "Зарезервировать",
  Release: "Снять резерв",
  Consume: "Списать запас",
  Charge: "Принять оплату",
  Brew: "Приготовить кофе",
  Refund: "Вернуть деньги",
};

function DebugResponses({ model, service, send }) {
  return service.commands.map((command) => (
    <fieldset class="debug-operation" key={command} aria-label={commandLabels[command]}>
      {[
        ["success", actionLabels[command], "success"],
        ["failure", "Отклонить", "close"],
        ["unknown", "Затупить", "clock"],
      ].map(([outcome, label, icon]) => (
        <button
          type="button"
          key={outcome}
          class={outcome}
          disabled={!ready(model)}
          aria-label={`${commandLabels[command]} — ${label}`}
          onClick={() => send({ type: "DebugEvent", event: serviceReply(command, outcome) })}
        >
          <Label icon={icon}>{label}</Label>
        </button>
      ))}
    </fieldset>
  ));
}

function Responses({ model, task, service, send }) {
  return Object.entries({ success: "Подтвердить", failure: "Отклонить", unknown: "Затупить" }).map(
    ([outcome, label]) => {
      const message = { type: "Respond", taskId: task?.id, serviceId: service.id, outcome };
      const countdown =
        outcome === "unknown" && task?.status === "waiting" && model.mode === "human"
          ? secondsLeft(task.deadline, model.now)
          : null;
      return (
        <button
          key={outcome}
          type="button"
          class={countdown === null ? outcome : "unknown timeout-action"}
          title={outcome === "unknown" ? "Сразу вызвать таймаут" : undefined}
          disabled={!canRespond(model, message)}
          onClick={() => send(message)}
        >
          {countdown === null ? (
            <Label icon={{ success: "success", failure: "close", unknown: "clock" }[outcome]}>
              {label}
            </Label>
          ) : (
            <>
              <strong class="countdown">
                <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={paths.clock} />
                </svg>
                {countdown} с
              </strong>
              <span>{label}</span>
            </>
          )}
        </button>
      );
    },
  );
}
function Clock({ model, task, as: Tag = "span", ...props }) {
  return (
    <Tag
      {...props}
      data-urgent={String(model.mode === "human" && task?.status === "waiting")}
      data-uncertain={String(["unknown", "confirming"].includes(task?.status))}
    >
      {task && taskText(model, task)}
    </Tag>
  );
}
function ServicePanel({ model, service, send }) {
  const debug = model.mode === "debug";
  const pending = model.pending.filter((task) => task.service === service.id);
  const task = pending.find((item) => !waitingForResponse(item)) || pending[0];
  return (
    <section class={`panel-service${task ? " active" : ""}`}>
      <h3>
        <Label icon={service.id}>{service.id === "machine" ? "Кофемашина" : service.label}</Label>
      </h3>
      {!debug && (
        <>
          <p class="panel-instruction">
            {task ? commandLabels[task.name] : "Событие без поручения"}
          </p>
          {pending.map((item) => (
            <Clock key={item.id} as="p" class="panel-task" model={model} task={item} />
          ))}
        </>
      )}
      <div class="panel-responses">
        {debug ? (
          <DebugResponses model={model} service={service} send={send} />
        ) : (
          <Responses model={model} task={task} service={service} send={send} />
        )}
      </div>
    </section>
  );
}

function Panel({ model, panel, send }) {
  const debug = model.mode === "debug",
    latest = model.journal.at(-1),
    feedback = latest && presentEntry(latest);
  return (
    <section id="control-panel" class="control-panel" aria-labelledby="panel-title" hidden={!panel}>
      <h2 id="panel-title">{debug ? "Выбери событие" : "Панель управления"}</h2>
      <p
        id="debug-result"
        role="status"
        aria-live="polite"
        hidden={!debug}
        data-rejected={String(feedback?.tone === "rejected")}
      >
        {feedback?.detail ?? stateLabels[kind(model.order)]}
      </p>
      {debug && (
        <button
          id="debug-start"
          type="button"
          disabled={!ready(model)}
          onClick={() => send({ type: "DebugEvent", event: eventFor("Start") })}
        >
          + Создать заказ
        </button>
      )}
      <div id="panel-services">
        {services.map((service) => (
          <ServicePanel key={service.id} service={service} model={model} send={send} />
        ))}
      </div>
    </section>
  );
}
function Delivery({ model }) {
  const flight = delivery(model);
  if (!flight) return null;
  const owner = serviceById(flight.service);
  const tokens = { unknown: "?", waiting: "○", late: "↷" };
  return (
    <div
      id="reply-route"
      class="reply-route"
      data-phase={flight.phase}
      data-outcome={flight.outcome}
    >
      <div class="reply-path">
        <span id="reply-source" class="reply-endpoint">
          <Label icon={owner.id}>{owner.label}</Label>
        </span>
        <span class="reply-lane" aria-hidden="true">
          <span id="reply-token" class="reply-token">
            {tokens[flight.phase] || (flight.outcome === "failure" ? "×" : "●")}
          </span>
        </span>
        <span class="reply-endpoint">
          <Label icon="machine">Кофемашина</Label>
        </span>
      </div>
    </div>
  );
}
function Turn({ model, panel, complete, send }) {
  const { task, service } = currentTurn(model),
    title = heading(model),
    human = model.mode === "human";
  const play = title.button;
  return (
    <section
      id="turn-control"
      data-service={service.id}
      class={
        human && !panel && !complete && task ? "turn-control service-decision" : "turn-control"
      }
      aria-label="Текущий ход"
      hidden={model.history !== null}
    >
      <Delivery model={model} />
      <p key={task?.id} id="io-status" role="status" aria-live="polite" hidden={!human || complete}>
        {task ? `Твой ход: ${service.label}` : stateLabels[kind(model.order)]}
      </p>
      <button
        id="play"
        class="primary"
        type="button"
        hidden={human && !complete}
        disabled={!canPlay(model)}
        title={play}
        onClick={() => send({ type: "Play" })}
      >
        <span id="play-label">
          <Label icon={complete ? "reset" : model.mode === "demo" ? service.id : "play"}>
            {play}
          </Label>
        </span>
        <small id="game-title">{title.title}</small>
      </button>
      <p id="game-hint" hidden={!title.hint}>
        {title.hint}
      </p>
      <p id="turn-status" role="status" hidden={(panel && human) || complete}>
        <span id="turn-command">
          {task &&
            (human
              ? {
                  Reserve: "Хотят зарезервировать ингредиенты",
                  Charge: `Хотят оплатить заказ на ${task.command.Charge?.amount} ₽`,
                  Brew: "Просят приготовить эспрессо",
                  Refund: "Просят вернуть деньги",
                  Release: "Просят снять резерв",
                  Consume: "Просят списать ингредиенты",
                }[task.name]
              : commandLabels[task.name])}
        </span>
        {task && (!human || task.status !== "waiting") && (
          <>
            {" "}
            · <Clock id="turn-clock" model={model} task={task} />
          </>
        )}
      </p>
      <div id="turn-choices" hidden={!human || panel || complete || !task}>
        <div id="turn-responses">
          <Responses {...{ model, task, service, send }} />
        </div>
      </div>
    </section>
  );
}
function CommandCard({ icon, label, status, timer, selected, onSelect, name }) {
  const Tag = onSelect ? "button" : "div";
  return (
    <Tag
      class="command-card"
      {...(onSelect && { type: "button", onClick: onSelect, "aria-pressed": selected })}
    >
      <div class="command-heading">
        <code>{name}</code>
        <Label icon={icon}>{label}</Label>
      </div>
      <div class="command-status">
        <small>{status}</small>
        {timer && <strong class="countdown">{timer}</strong>}
      </div>
    </Tag>
  );
}
function Commands({ visible, model, send }) {
  const { history } = model;
  const choosing = model.mode === "human" && history === null && visible.pending.length > 0;
  const selected = currentTurn(model).task;
  return (
    <section class="side-effects" aria-labelledby="side-effects-title">
      <h3 id="side-effects-title">
        {history === null ? "Команды ядра" : `Команды ядра · шаг ${history + 1}`}
      </h3>
      <div id="decision-output" aria-live={choosing ? "off" : "polite"}>
        {visible.pending.map((task) => {
          const label = task.name === "Reserve" ? "Резерв ингредиентов" : actionLabels[task.name];
          const status =
            task.status === "waiting"
              ? `Ждём ответ от ${serviceById(task.service).from}`
              : replyLabels[task.status];

          const late = task.name === "Charge" && task.status === "unknown";
          const deadline = task.deadline;
          const timer =
            choosing &&
            (late
              ? `Опоздание ${secondsLeft(model.now, deadline)} с`
              : task.status === "waiting" && `Осталось ${secondsLeft(deadline, model.now)} с`);
          return (
            <CommandCard
              key={task.id}
              icon={task.service}
              label={late ? "Поздняя оплата" : label}
              status={status}
              timer={timer}
              name={task.name}
              selected={selected?.id === task.id}
              onSelect={choosing && (() => send({ type: "SelectTask", id: task.id }))}
            />
          );
        })}
        {visible.handoff ? (
          <CommandCard
            icon="unknown"
            label="Кто-то затупил"
            status={stateLabels[kind(visible.state)]}
            name="CallMeatEngine"
          />
        ) : (
          !visible.pending.length && <span class="command-summary">Нет ожидающих команд</span>
        )}
      </div>
    </section>
  );
}
function Scene({ model, name }) {
  const step = model.history === null ? model.journal[model.animation] : null;
  const pulse = step && (Object.hasOwn(step.record.result, "Ok") ? "pulse" : "rejected");
  return (
    <div class="live-stage">
      <span class="port port-in" title="Входной порт: состояние и событие">
        <span />
      </span>
      <div class="core-layer">
        <span class="layer-label">ДОМЕННОЕ ЯДРО</span>
        <div class="hexagon">
          <div id="machine-scene" data-state={name} class={pulse}>
            <Machine label={stateLabels[name]} />
          </div>
        </div>
      </div>
      <span class="port port-out" title="Выходной порт: решение или отказ">
        <span />
      </span>
    </div>
  );
}
export function App({ model, send }) {
  const visible = snapshot(model),
    complete = finished(model),
    panel = model.panel && model.history === null && !complete;
  const props = { model, send, panel, complete };
  const isReady = ready(model);
  useLayoutEffect(() => {
    document.documentElement.dataset.ready = String(isReady);
  }, [isReady]);
  return (
    <>
      <Header {...props} />
      <main id="main" class="lab" data-controls={panel ? "panel" : "game"} data-mode={model.mode}>
        <div id="notice" role="status" aria-live="polite">
          {model.engine.error}
        </div>
        <div class="workbench">
          <section class="flow" aria-labelledby="flow-title">
            <div class="flow-heading">
              <div>
                <span class="eyebrow">СОБЫТИЕ → ЯДРО → КОМАНДЫ → СЕРВИСЫ</span>
                <h2 id="flow-title">Один эспрессо. Весь процесс на виду.</h2>
              </div>
            </div>
            <div
              id="lab-scene"
              class="shell-boundary"
              data-phase={scenePhase(model)}
              data-history={String(model.history !== null)}
            >
              <span class="boundary-label">ОДИН ЭСПРЕССО · ВСЯ ИСТОРИЯ</span>
              <p
                id="history-banner"
                class="history-banner"
                role="status"
                hidden={model.history === null}
              >
                {model.history !== null &&
                  `Шаг ${model.history + 1} из ${model.journal.length}. ${presentEntry(model.journal[model.history]).label}`}
              </p>
              <Scene model={model} name={kind(visible.state)} />
              {model.mode === "debug" ? (
                model.history === null && (
                  <button
                    class="debug-events"
                    type="button"
                    aria-controls="control-panel"
                    disabled={!ready(model)}
                    onClick={() => send({ type: "TogglePanel" })}
                  >
                    Выбрать событие
                  </button>
                )
              ) : (
                <Turn {...props} />
              )}
              <Commands visible={visible} model={model} send={send} />
            </div>
            <p class="flow-footnote">
              Rust принимает решения. JS сохраняет state и направляет команды подсвеченным сервисам.
              «Выполнить» — только IO; ответы сервисов — события в ядро. Сеть, БД и оборудование не
              подключены.
            </p>
          </section>
          <Panel {...props} />
        </div>
        <Journal model={model} send={send} />
      </main>
    </>
  );
}
