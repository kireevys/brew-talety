export const kind = (value) => (typeof value === "string" ? value : Object.keys(value)[0]);

export const services = [
  {
    id: "stock",
    label: "Склад",
    from: "склада",
    commands: ["Reserve", "Release", "Consume"],
    events: ["Reserved", "ReservationFailed"],
  },
  {
    id: "payment",
    label: "Оплата",
    from: "платёжного сервиса",
    commands: ["Charge"],
    events: ["Paid", "PaymentFailed"],
  },
  {
    id: "machine",
    label: "Приготовление",
    from: "кофемашины",
    commands: ["Brew"],
    events: ["Brewed", "BrewFailed"],
  },
  {
    id: "refund",
    label: "Возврат",
    from: "сервиса возврата",
    commands: ["Refund"],
    events: ["RefundFinished"],
  },
];

export const serviceById = (id) => services.find((service) => service.id === id);
export const isNoAnswer = (event) =>
  kind(event) === "Deadline" || event[kind(event)] === "NoAnswer";

const ports = Object.fromEntries(
  services.flatMap((service) => service.commands.map((command) => [command, service.id])),
);

const replies = {
  Reserved: "Reserve",
  ReservationFailed: "Reserve",
  Paid: "Charge",
  PaymentFailed: "Charge",
  Brewed: "Brew",
  BrewFailed: "Brew",
  RefundFinished: "Refund",
  ReleaseFinished: "Release",
  ConsumeFinished: "Consume",
};

const outcomes = { success: "Confirmed", failure: "Refused", unknown: "NoAnswer" };
const deadlines = { Reserve: "Reservation", Charge: "Payment", Brew: "Brewing" };

export function serviceReply(command, outcome) {
  if (["Release", "Consume", "Refund"].includes(command))
    return { [`${command}Finished`]: outcomes[outcome] };
  if (outcome === "unknown") return { Deadline: deadlines[command] };
  const service = serviceById(ports[command]);
  return eventFor(service.events[outcome === "success" ? 0 : 1]);
}

export function eventFor(name) {
  const events = {
    Start: { Start: { order: { id: "42", recipe: "Espresso", price: "250" } } },
    Reserved: { Reserved: { reservation_id: "101" } },
    Paid: { Paid: { payment_id: "501" } },
  };
  return events[name] || name;
}

const IO_DEADLINE_MS = 60_000;
const PAYMENT_DEADLINE_MS = 30_000;

export function initial(now = 0, mode = "demo-ready") {
  return {
    now,
    session: 0,
    engine: { status: "loading" },
    mode,
    order: "Uninitialized",
    pending: [],
    handoff: null,
    journal: [],
    nextTaskId: 0,
    animation: null,
    history: null,
    selectedTaskId: null,
    panel: false,
    details: null,
    delivery: null,
  };
}

export function waitingForResponse(task) {
  return task && ["sending", "confirming"].includes(task.status);
}

export const ready = (model) => model.engine.status === "ready";

export function canPlay(model) {
  return (
    ready(model) &&
    (finished(model) || ["demo-ready", "demo-complete", "human-ready"].includes(model.mode))
  );
}

export function finished(model) {
  if (model.mode !== "human") return false;
  switch (kind(model.order)) {
    case "Completed":
    case "Failed":
    case "RequireMeatEngine":
      return model.pending.length === 0;
    default:
      return false;
  }
}

export function currentTurn(model) {
  const task =
    model.pending.find((item) => item.id === model.selectedTaskId) ||
    model.pending.find((item) => item.status === "waiting") ||
    model.pending.find((item) => !waitingForResponse(item)) ||
    model.pending[0];
  if (task) return { task, service: serviceById(task.service) };
  return { task: null, service: services[0] };
}

export function canRespond(model, request) {
  if (!ready(model) || finished(model)) return false;
  if (request.automatic) {
    if (model.mode !== "demo") return false;
  } else if (model.mode !== "human" || model.history !== null) return false;
  const task = model.pending.find((item) => item.id === request.taskId);
  if ((request.automatic || request.taskId !== undefined) && !task) return false;
  if (waitingForResponse(task)) return false;
  if (request.outcome === "unknown") {
    return task?.status === "waiting";
  }
  return true;
}

function delay(model, ms, message) {
  return { type: "Delay", ms, message: { ...message, session: model.session } };
}

function applyEvent(model, event, transition, expiredAt) {
  const before = model.order;
  const response = model.pending.find((task) =>
    event.Deadline ? deadlines[task.name] === event.Deadline : task.name === replies[kind(event)],
  );
  const output = transition(before, event);
  const next = { ...model, selectedTaskId: null };
  const effects = [];
  if (Object.hasOwn(output.result, "Ok")) {
    next.order = output.state;
    next.pending = model.pending.filter((task) => task !== response);
    if (event.Deadline === "Payment" && response)
      next.pending.push({
        ...response,
        status: waitingForResponse(response) ? "confirming" : "unknown",
        deadline: expiredAt ?? model.now,
      });
    for (const command of output.result.Ok.commands) {
      const name = kind(command);
      if (name === "CallMeatEngine") {
        next.handoff = {
          order_id: command.CallMeatEngine.order_id,
          issue: output.state.RequireMeatEngine.issue,
        };
        continue;
      }
      const service = ports[name];
      if (!service) throw new Error(`Неизвестный порт команды: ${name}`);
      const task = {
        id: ++next.nextTaskId,
        name,
        service,
        command,
        deadline:
          model.mode === "debug"
            ? Number.POSITIVE_INFINITY
            : model.now + (name === "Charge" ? PAYMENT_DEADLINE_MS : IO_DEADLINE_MS),
        status: "waiting",
      };
      next.pending.push(task);
      if (model.mode === "demo") {
        effects.push(
          delay(model, 800, {
            type: "Respond",
            taskId: task.id,
            serviceId: service,
            outcome: "success",
            automatic: true,
          }),
        );
      }
    }
    if (["Completed", "Failed", "RequireMeatEngine"].includes(kind(next.order))) {
      next.pending = [];
      if (model.mode === "demo") next.mode = "demo-complete";
    }
  } else if (response && ["sending", "confirming"].includes(response.status)) {
    next.pending = model.pending.map((task) =>
      task === response
        ? { ...task, status: task.deadline <= model.now ? "unknown" : "waiting" }
        : task,
    );
  }
  const record = {
    event,
    before,
    result: output.result,
    state: next.order,
    response: response || null,
    expiredAt,
    late: Boolean(expiredAt === undefined && response && response.deadline <= model.now),
  };
  next.journal = append(next.journal, next, {
    name: kind(event),
    event,
    record,
    late: record.late,
  });
  const service = response?.service ?? ports[replies[kind(event)]];
  if (service) {
    const accepted = Object.hasOwn(output.result, "Ok");
    next.delivery = {
      service,
      phase: isNoAnswer(event) ? "unknown" : record.late ? "late" : "received",
      outcome:
        accepted && !kind(event).endsWith("Failed") && event[kind(event)] !== "Refused"
          ? isNoAnswer(event)
            ? "unknown"
            : "success"
          : "failure",
    };
  } else next.delivery = null;
  next.animation = next.journal.length - 1;
  effects.push({
    ...delay(model, 450, { type: "ClearAnimation", step: next.animation }),
    type: "Animate",
  });
  return { model: next, effects };
}

function respond(model, message, transition) {
  if (!canRespond(model, message)) return unchanged(model);
  const task = model.pending.find((item) => item.id === message.taskId);
  const { serviceId, outcome } = message;
  const next = { ...model, selectedTaskId: null };
  if (outcome === "unknown") {
    const pending = next.pending.map((item) =>
      item === task ? { ...item, deadline: next.now } : item,
    );
    return tick({ ...next, pending }, transition);
  }
  if (task) {
    const sending = { ...task, status: task.deadline <= model.now ? "confirming" : "sending" };
    next.pending = model.pending.map((item) => (item.id === task.id ? sending : item));
  }
  next.delivery = { service: serviceId, phase: "sending", outcome };
  return {
    model: next,
    effects: [
      delay(next, model.mode === "demo" ? 1200 : 650, {
        type: "DeliverResponse",
        taskId: task?.id,
        serviceId,
        outcome,
      }),
    ],
  };
}

function tick(model, transition) {
  if (model.mode !== "human" || finished(model)) return unchanged(model);
  let next = model;
  const effects = [];
  for (const task of model.pending) {
    if (!next.pending.some((item) => item.id === task.id)) continue;
    if (task.deadline > model.now || !["waiting", "sending"].includes(task.status)) continue;
    const result = applyEvent(next, serviceReply(task.name, "unknown"), transition, task.deadline);
    next = result.model;
    effects.push(...result.effects);
  }
  return { model: next, effects };
}

const unchanged = (model) => ({ model, effects: [] });

function newRound(model, mode) {
  return {
    ...initial(model.now, mode),
    engine: model.engine,
    session: model.session + 1,
    panel: model.panel,
  };
}

export function update(model, message, transition) {
  if (message.session !== undefined && message.session !== model.session) return unchanged(model);
  if (message.type === "Tick" && (!ready(model) || model.mode !== "human" || !model.pending.length))
    return unchanged(model);
  const next = { ...model, now: message.now };
  if (
    ready(next) &&
    next.mode === "human" &&
    ["Respond", "DomainEvent", "DeliverResponse"].includes(message.type)
  ) {
    const due = tick(next, transition);
    const result = handle(due.model, message, transition);
    return { model: result.model, effects: [...due.effects, ...result.effects] };
  }
  return handle(next, message, transition);
}

function handle(next, message, transition) {
  switch (message.type) {
    case "Ready":
      return unchanged({ ...next, engine: { status: "ready" } });
    case "Fault":
      return {
        model: {
          ...next,
          engine: { status: "failed", error: message.error },
          animation: null,
          delivery: null,
        },
        effects: [{ type: "Cancel" }],
      };
    case "Play": {
      if (!canPlay(next)) return unchanged(next);
      if (finished(next)) return handle(next, { type: "NewOrder" }, transition);
      const mode = next.mode === "demo-ready" ? "demo" : "human";
      const fresh = newRound(next, mode);
      const result = applyEvent(fresh, eventFor("Start"), transition);
      return { ...result, effects: [{ type: "Cancel" }, ...result.effects] };
    }
    case "NewOrder":
      return {
        model: newRound(next, next.mode === "debug" ? "debug" : "human-ready"),
        effects: [{ type: "Cancel" }],
      };
    case "SelectMode": {
      const mode = { demo: "demo-ready", human: "human-ready", debug: "debug" }[message.mode];
      if (!ready(next) || !mode) return unchanged(next);
      return { model: { ...newRound(next, mode), panel: false }, effects: [{ type: "Cancel" }] };
    }
    case "DomainEvent":
      return ready(next) ? applyEvent(next, message.event, transition) : unchanged(next);
    case "DebugEvent":
      return ready(next) && next.mode === "debug"
        ? applyEvent({ ...next, history: null }, message.event, transition)
        : unchanged(next);
    case "ClearAnimation":
      return unchanged(message.step === next.animation ? { ...next, animation: null } : next);
    case "Respond":
      return respond(next, message, transition);
    case "DeliverResponse": {
      if (finished(next)) return unchanged(next);
      const task = next.pending.find((item) => item.id === message.taskId);
      if (message.taskId !== undefined && !task) return unchanged(next);
      const command = task?.name ?? serviceById(message.serviceId).commands[0];
      return applyEvent(next, serviceReply(command, message.outcome), transition);
    }
    case "Tick":
      return tick(next, transition);
    case "SelectTask":
      return unchanged({ ...next, selectedTaskId: message.id });
    case "SelectHistory":
      return unchanged({ ...next, history: message.index });
    case "ReturnLive":
      return unchanged({ ...next, history: null });
    case "TogglePanel":
      return unchanged({
        ...next,
        panel: !next.panel,
        history: null,
        selectedTaskId: null,
      });
    case "OpenDetails":
      return unchanged({ ...next, details: selectedEntry(next) });
    case "CloseDetails":
      return unchanged({ ...next, details: null });
    default:
      throw new Error(`Неизвестное сообщение: ${message.type}`);
  }
}

function append(entries, model, entry) {
  return [
    ...entries,
    {
      ...entry,
      state: structuredClone(model.order),
      pending: structuredClone(model.pending),
      handoff: model.handoff,
      at: model.now,
    },
  ];
}

export function snapshot(model) {
  if (model.history === null)
    return { state: model.order, pending: model.pending, handoff: model.handoff };
  return model.journal[model.history];
}

export function selectedEntry(model) {
  return model.history ?? (model.journal.length ? model.journal.length - 1 : null);
}

export const stateLabels = {
  Uninitialized: "Жду заказ",
  Reserving: "Жду ингредиенты",
  Reserved: "Резерв получен, ждём оплату",
  Brewing: "Варю кофе",
  Completed: "Кофе готов",
  PaymentTimedOut: "Срок оплаты истёк",
  Brewed: "Кофе готов. Ждём списания ингредиентов",
  BrewFailed: "Сбой приготовления",
  LatePayment: "Оплата после дедлайна",
  PaymentDeclined: "Оплата отклонена, снимаем резерв",
  RequireMeatEngine: "Требуется мясная тяга",
  Failed: "Заказ завершён",
};

export const eventLabels = {
  Start: "Заказ создан",
  Reserved: "Склад зарезервировал ингредиенты",
  ReservationFailed: "Ингредиентов нет",
  Paid: "Оплата пришла",
  PaymentFailed: "Платёжный сервис отклонил оплату",
  Brewed: "Кофе готов",
  BrewFailed: "Кофемашина не смогла приготовить кофе",
  ReleaseFinished: "Снятие резерва",
  ConsumeFinished: "Списание ингредиентов",
  RefundFinished: "Возврат денег",
  Deadline: "Срок истёк",
};

export const commandLabels = {
  Reserve: "Зарезервировать ингредиенты",
  Charge: "Принять оплату · 250 ₽",
  Brew: "Приготовить эспрессо",
  Refund: "Вернуть деньги",
  Release: "Освободить резерв",
  Consume: "Списать ингредиенты",
  CallMeatEngine: "Позвать МяснуюТягу",
};

const deadlineLabels = {
  Reservation: "Вышло время на резервирование",
  Payment: "Вышло время на оплату",
  Brewing: "Вышло время на приготовление",
};
const outcomeLabels = {
  ReleaseFinished: {
    Confirmed: "Склад снял резерв",
    Refused: "Склад отказался снять резерв",
    NoAnswer: "Склад не ответил на просьбу снять резерв",
  },
  ConsumeFinished: {
    Confirmed: "Склад списал ингредиенты",
    Refused: "Склад отказался списать ингредиенты",
    NoAnswer: "Склад не ответил на просьбу списать ингредиенты",
  },
  RefundFinished: {
    Confirmed: "Деньги вернули",
    Refused: "Сервис отклонил возврат",
    NoAnswer: "Сервис возврата не ответил",
  },
};
export function eventLabel(event) {
  const name = kind(event);
  return outcomeLabels[name]?.[event[name]] ?? deadlineLabels[event.Deadline] ?? eventLabels[name];
}
export const secondsLeft = (at, now) => Math.max(0, Math.ceil((at - now) / 1000));

export const replyLabels = {
  waiting: "Ждём ответ",
  sending: "Ответ в пути",
  confirming: "Поздний ответ в пути",
  unknown: "Результат неизвестен",
};

export function scenePhase(model) {
  if (model.animation !== null) return "emitting";
  return model.delivery?.phase === "sending" ? "receiving" : "idle";
}

export function presentEntry(entry) {
  const { event, before, state, result, late } = entry.record;
  const name = kind(event);
  const service = serviceById(ports[replies[name]]);
  const view = {
    ...entry,
    label: eventLabel(event),
    tone: name.endsWith("Failed") || event[name] === "Refused" ? "rejected" : "accepted",
    detail: `${stateLabels[kind(before)]} → ${stateLabels[kind(state)]}`,
  };
  if (isNoAnswer(event)) view.tone = "unknown";
  if (entry.record.expiredAt !== undefined && entry.record.response) {
    view.label = {
      stock: "Склад не ответил",
      payment: "Платёжный сервис не ответил",
      machine: "Кофемашина не ответила",
      refund: "Сервис возврата не ответил",
    }[entry.record.response.service];
  }
  const lateReply = late && !isNoAnswer(event);
  if (Object.hasOwn(result, "Err")) {
    view.tone = "rejected";
    view.label =
      result.Err === "AlreadyStarted"
        ? "Повторный заказ отклонён"
        : service
          ? `Ядро отклонило ответ ${service.from}`
          : "Ядро отклонило событие";
    view.detail =
      result.Err === "AlreadyStarted"
        ? "Заказ уже начат. Новый Start отклонён."
        : `Машина отклонила ${eventLabel(event)} в состоянии «${stateLabels[kind(before)]}».`;
    return view;
  }
  if (name === "Paid" && kind(before) === "PaymentTimedOut") {
    view.label = "Оплата пришла после таймаута";
    view.detail = "Заказ уже просрочен, но деньги пришли. Ядро поручило вернуть оплату.";
  } else if (lateReply) {
    view.label = `${view.label} после таймаута`;
  }
  return view;
}

export function taskText(model, task) {
  if (model.mode === "demo")
    return task.status === "sending" ? "Ответ летит к машине…" : "Сервис ответит успехом";
  const statuses = {
    unknown: "Сервис затупил, результат не получен",
    sending: "Ответ летит к машине…",
    confirming: "Поздний ответ летит к машине…",
  };
  return statuses[task.status] || replyLabels[task.status];
}

export function delivery(model) {
  if (model.history !== null) return null;
  const flight = model.delivery;
  if (flight && (model.animation !== null || flight.phase === "sending")) {
    return flight;
  }
  const { task } = currentTurn(model);
  if (!task) return flight;
  const phase = {
    unknown: "unknown",
    waiting: "waiting",
    sending: "sending",
    confirming: "late",
  }[task.status];
  return {
    service: task.service,
    phase,
    outcome: "unknown",
  };
}

export function heading(model) {
  const journalHint = "Вы можете полистать Журнал заказа";
  if (model.mode === "demo-complete") {
    return {
      title: "Эспрессо готов!",
      hint: journalHint,
      button: "А теперь ты!",
    };
  }
  if (finished(model)) {
    const name = kind(model.order);
    return { title: stateLabels[name], hint: journalHint, button: "Новый заказ" };
  }
  const titles = {
    "demo-ready": "Мир пони",
    demo: "Мир пони",
    "human-ready": "А теперь ты!",
    human: "Ты — внешний мир",
    debug: "Отладка",
  };
  const hints = {
    "demo-ready": "Все сервисы ответят успехом.",
    "human-ready": "Теперь ты отвечаешь за сервисы.",
  };
  const { task, service } = currentTurn(model);
  let button = "Начать!";
  if (model.mode === "demo") button = task ? `${service.label} отвечает…` : "Готовим эспрессо…";
  return { title: titles[model.mode], hint: hints[model.mode] || "", button };
}
