import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "www");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const item of ["index.html", "manifest.json", "service-worker.js", "css", "js"]) {
  const source = path.join(root, item);
  if (existsSync(source)) await cp(source, path.join(out, item), { recursive: true });
}
const esm = path.join(root, "node_modules", "@capacitor", "core", "dist", "esm");
if (!existsSync(esm)) throw new Error("Capacitor ESM runtime is missing; run npm install first.");
await mkdir(path.join(out, "vendor", "capacitor-core"), { recursive: true });
await cp(esm, path.join(out, "vendor", "capacitor-core"), { recursive: true });
console.log("Prepared local web assets for the Android wrapper.");
