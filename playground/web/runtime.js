export function createCore(url) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let wasm;

  async function load() {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Ядро: HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, {});
    wasm = result.instance.exports;
  }

  function transition(state, event) {
    const bytes = encoder.encode(JSON.stringify({ state, event }));
    const ptr = wasm.alloc(bytes.length);
    try {
      new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes);
      const out = wasm.run(ptr, bytes.length);
      const result = JSON.parse(
        decoder.decode(new Uint8Array(wasm.memory.buffer, out, wasm.result_len())),
      );
      if (result.error) throw new Error(result.error);
      return result;
    } finally {
      wasm.dealloc(ptr, bytes.length);
    }
  }

  return { load, transition };
}

export function createScheduler(send) {
  const pending = new Set();
  let clock;

  function delay(ms, message) {
    const timer = setTimeout(() => {
      pending.delete(timer);
      send(message);
    }, ms);
    pending.add(timer);
  }

  function cancel() {
    for (const timer of pending) clearTimeout(timer);
    pending.clear();
  }

  function startClock() {
    clearInterval(clock);
    clock = setInterval(() => send({ type: "Tick" }), 250);
  }

  return { delay, cancel, startClock };
}

export function createEffects({ core, scheduler, send, reducedMotion }) {
  function run(effects) {
    for (const effect of effects) {
      switch (effect.type) {
        case "LoadCore":
          core.load().then(
            () => send({ type: "Ready" }),
            (error) => send({ type: "Fault", error: error.message }),
          );
          break;
        case "Clock":
          scheduler.startClock();
          break;
        case "Cancel":
          scheduler.cancel();
          break;
        case "Delay":
          scheduler.delay(effect.ms, effect.message);
          break;
        case "Animate":
          scheduler.delay(reducedMotion ? 0 : effect.ms, effect.message);
          break;
        default:
          throw new Error(`Неизвестный эффект: ${effect.type}`);
      }
    }
  }

  return { run };
}
