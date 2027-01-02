import { cp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "www");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const item of ["index.html", "manifest.json", "service-worker.js", "css", "js", "assets"]) {
  const source = path.join(root, item);
  if (existsSync(source)) await cp(source, path.join(out, item), { recursive: true });
}
const htmlPath = path.join(out, "index.html");
let html = await readFile(htmlPath, "utf8");
const nativeScript = '  <script type="module" src="js/native-tts.js"></script>';
html = html.replace('  <script src="js/parser.js"></script>', [nativeScript, '  <script src="js/parser.js"></script>'].join("\n"));
await writeFile(htmlPath, html);
const dist = path.join(root, "node_modules", "@capacitor", "core", "dist");
if (!existsSync(path.join(dist, "index.js"))) throw new Error("Capacitor runtime is missing; run npm install first.");
await mkdir(path.join(out, "vendor", "capacitor-core"), { recursive: true });
await cp(dist, path.join(out, "vendor", "capacitor-core", "dist"), { recursive: true });
console.log("Prepared local web assets for the Android wrapper.");
