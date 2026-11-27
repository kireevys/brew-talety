import { h, render } from "preact";
import { initial, update } from "./game.js";
import { createCore, createEffects, createScheduler } from "./runtime.js";
import { App } from "./view.jsx";

const core = createCore(
  document.querySelector('link[rel="preload"][type="application/wasm"]').href,
);
const scheduler = createScheduler(send);
const effects = createEffects({
  core,
  scheduler,
  send,
  reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
});
const root = document.getElementById("app");
const inbox = [];
let model = initial(Date.now());
let processing = false;

function send(message) {
  inbox.push({ ...message, now: Date.now() });
  if (processing) return;
  processing = true;
  try {
    while (inbox.length) {
      const message = inbox.shift();
      let result;
      try {
        result = update(model, message, core.transition);
      } catch (error) {
        result = update(
          model,
          { type: "Fault", error: error.message, now: message.now },
          core.transition,
        );
      }
      if (model !== result.model) {
        model = result.model;
        render(h(App, { model, send }), root);
      }
      effects.run(result.effects);
    }
  } finally {
    processing = false;
  }
}

render(h(App, { model, send }), root);
effects.run([{ type: "LoadCore" }, { type: "Clock" }]);

window.coreTransition = core.transition;
window.playground = {
  send,
  dispatch: (event) => send({ type: "DomainEvent", event }),
  reset: () => send({ type: "NewOrder" }),
  snapshot: () => structuredClone(model),
};
