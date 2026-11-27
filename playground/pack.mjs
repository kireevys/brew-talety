import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const dist = new URL("./dist/", import.meta.url);
const bundle = await readFile(new URL("app.js", dist), "utf8");
const html = await readFile(new URL("index.html", dist), "utf8");
const css = await build({
  entryPoints: [fileURLToPath(new URL("style.css", dist))],
  bundle: true,
  minify: true,
  write: false,
  loader: { ".woff2": "dataurl", ".png": "dataurl", ".svg": "dataurl" },
});
const wasm = await readFile(new URL("core.wasm", dist), "base64");
let standalone = html;
for (const [, href] of html.matchAll(/<link rel="(?:icon|apple-touch-icon)" type="image\/png" href="([^"]+)">/g)) {
  const icon = await readFile(new URL(href, dist), "base64");
  standalone = standalone.replace(href, `data:image/png;base64,${icon}`);
}
standalone = standalone
  .replace('<link rel="stylesheet" href="./style.css">', () => `<style>${css.outputFiles[0].text}</style>`)
  .replace('href="./core.wasm"', () => `href="data:application/wasm;base64,${wasm}"`)
  .replace('<script type="module" src="./app.js"></script>', () => `<script type="module">${bundle}</script>`);
await writeFile(new URL("brew-talety.html", dist), standalone);
