import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const registryPath = path.join(root, "assets/source-registry.json");
const errors = [];
const fail = (message) => errors.push(message);

if (!fs.existsSync(registryPath)) {
  console.error("Missing assets/source-registry.json");
  process.exit(1);
}
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
if (registry.schema_version !== 1) fail("Unsupported source registry schema_version.");
const approvedAssets = new Map((registry.approved_assets || []).map((item) => [item.path, item]));
const approvedCode = new Set((registry.approved_code || []).map((item) => item.path));

for (const [assetPath, item] of approvedAssets) {
  const absolute = path.resolve(root, assetPath);
  if (!absolute.startsWith(root + path.sep)) {
    fail(`Asset path escapes repository: ${assetPath}`);
    continue;
  }
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
    fail(`Registered asset is missing: ${assetPath}`);
    continue;
  }
  if (!/^[a-f0-9]{64}$/i.test(item.sha256 || "")) {
    fail(`Registered asset has no valid SHA-256: ${assetPath}`);
    continue;
  }
  const actual = crypto.createHash("sha256").update(fs.readFileSync(absolute)).digest("hex");
  if (actual.toLowerCase() !== item.sha256.toLowerCase()) {
    fail(`SHA-256 mismatch for registered asset: ${assetPath}`);
  }
}

const base = process.env.SOURCE_BASE_SHA;
if (base) {
  let changed = "";
  try {
    changed = execFileSync("git", ["diff", "--name-status", "--find-renames", `${base}...HEAD`], { encoding: "utf8" });
  } catch (error) {
    fail(`Could not inspect source diff against ${base}: ${error.message}`);
  }
  const isImagePath = (file) => {
    const ext = path.extname(file).toLowerCase();
    return [".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif"].includes(ext)
      || (file.startsWith("native/android/icon-assets/") && ext === ".base64");
  };
  const isProductionCodePath = (file) => {
    const ext = path.extname(file).toLowerCase();
    return (["js/", "css/", "scripts/", "native/"].some((prefix) => file.startsWith(prefix))
      && [".js", ".mjs", ".cjs", ".css", ".html", ".java", ".kt", ".gradle", ".kts", ".xml"].includes(ext))
      || ["index.html", "manifest.json", "package.json", "service-worker.js", "capacitor.config.json"].includes(file);
  };
  for (const line of changed.split(/\r?\n/).filter(Boolean)) {
    const fields = line.split("\t");
    const status = fields[0];
    const removedPaths = status.startsWith("D") || status.startsWith("R")
      ? [fields[1]].filter(Boolean) : [];
    const changedPaths = status.startsWith("D") ? [] : [fields.at(-1)].filter(Boolean);

    // A deletion or rename can silently remove an approved source just as easily
    // as a normal edit can reintroduce an unapproved one. Keep both sides of
    // renames visible to the owner instead of checking only the destination.
    for (const file of removedPaths) {
      if (isImagePath(file) || isProductionCodePath(file)) {
        fail(`Protected source removal/rename requires explicit owner review: ${file} (status ${status}).`);
      }
    }
    for (const file of changedPaths) {
      if (isImagePath(file) && !approvedAssets.has(file)) {
        fail(`Unregistered image asset changed/added: ${file}. Verify the original, obtain owner approval, then register its SHA-256.`);
      }
      if (isProductionCodePath(file) && !approvedCode.has(file)) {
        fail(`Unregistered production source/config changed/added: ${file}. Review its provenance and callers before approval.`);
      }
    }
  }
}

if (errors.length) {
  console.error("PROJECT SOURCE VALIDATION FAILED");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log("Project source registry is valid; changed image and production source paths are registered.");
