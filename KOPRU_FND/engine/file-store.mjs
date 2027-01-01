import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const emptyData = () => ({ tasks: [], checkpoints: [], audit_events: [] });

function validateData(data) {
  if (!isRecord(data) || !Array.isArray(data.tasks) ||
      !Array.isArray(data.checkpoints) || !Array.isArray(data.audit_events)) {
    throw new Error("STORE_DATA_INVALID");
  }
  return structuredClone(data);
}

function checksum(revision, data) {
  return createHash("sha256")
    .update(JSON.stringify({ revision, data }))
    .digest("hex");
}

function decode(raw) {
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error("STORE_CORRUPT_JSON"); }
  if (!isRecord(parsed) || !Number.isSafeInteger(parsed.revision) || parsed.revision < 1 ||
      typeof parsed.checksum !== "string") throw new Error("STORE_CORRUPT_ENVELOPE");
  const data = validateData(parsed.data);
  if (checksum(parsed.revision, data) !== parsed.checksum) throw new Error("STORE_CHECKSUM_MISMATCH");
  return { revision: parsed.revision, data };
}

/**
 * Single-process/local-filesystem persistence. Atomic replacement and an
 * exclusive lock protect concurrent writers on the same filesystem.
 */
export function createFileStore({ directory, fileName = "state.json" } = {}) {
  if (typeof directory !== "string" || !directory.trim()) throw new Error("STORE_DIRECTORY_REQUIRED");
  if (typeof fileName !== "string" || !fileName.trim() || basename(fileName) !== fileName ||
      fileName === "." || fileName === "..") throw new Error("STORE_FILENAME_INVALID");

  const root = resolve(directory);
  const target = join(root, fileName);
  const lock = join(root, `.${fileName}.lock`);

  async function load() {
    let raw;
    try { raw = await readFile(target, "utf8"); }
    catch (error) {
      if (error?.code === "ENOENT") return { revision: 0, data: emptyData() };
      throw error;
    }
    return decode(raw);
  }

  async function save(data, { expectedRevision } = {}) {
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      throw new Error("EXPECTED_REVISION_REQUIRED");
    }
    const safeData = validateData(data);
    await mkdir(root, { recursive: true });
    try { await mkdir(lock); }
    catch (error) {
      if (error?.code === "EEXIST") throw new Error("STORE_LOCKED");
      throw error;
    }

    const temp = join(root, `.${fileName}.${randomUUID()}.tmp`);
    try {
      const current = await load();
      if (current.revision !== expectedRevision) throw new Error("STALE_REVISION");
      const revision = current.revision + 1;
      const envelope = { revision, data: safeData, checksum: checksum(revision, safeData) };
      await writeFile(temp, JSON.stringify(envelope, null, 2), { encoding: "utf8", flag: "wx" });
      await rename(temp, target);
      return { revision };
    } finally {
      await rm(temp, { force: true }).catch(() => {});
      await rm(lock, { recursive: true, force: true });
    }
  }

  return Object.freeze({ load, save });
}
