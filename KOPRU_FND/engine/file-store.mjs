import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";

const FORMAT_VERSION = 1;
const EMPTY_DATA = () => ({ tasks: [], checkpoints: [], audit_events: [] });
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

function validateData(data) {
  if (!isRecord(data) ||
      !Array.isArray(data.tasks) ||
      !Array.isArray(data.checkpoints) ||
      !Array.isArray(data.audit_events)) {
    throw new Error("STORE_DATA_INVALID: expected tasks, checkpoints, and audit_events arrays");
  }
}

function digest(data) {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

async function readEnvelope(filePath) {
  let raw;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }

  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    throw new Error("STORE_CORRUPT: invalid JSON");
  }

  if (!isRecord(envelope) ||
      envelope.format_version !== FORMAT_VERSION ||
      !Number.isSafeInteger(envelope.revision) ||
      envelope.revision < 1 ||
      !isRecord(envelope.data) ||
      typeof envelope.checksum !== "string") {
    throw new Error("STORE_CORRUPT: invalid envelope");
  }
  validateData(envelope.data);
  if (digest(envelope.data) !== envelope.checksum) {
    throw new Error("STORE_CORRUPT: checksum mismatch");
  }
  return envelope;
}

/**
 * Local durable JSON store. It uses atomic rename, an exclusive lock directory,
 * optimistic revision checks, and a SHA-256 integrity checksum.
 *
 * This is local persistence only. It does not sync to GitHub or the cloud.
 */
export function createFileStore({ directory, fileName = "state.json" } = {}) {
  if (typeof directory !== "string" || directory.trim() === "") {
    throw new Error("STORE_DIRECTORY_REQUIRED");
  }
  if (typeof fileName !== "string" || fileName !== path.basename(fileName) ||
      fileName === "." || fileName === "..") {
    throw new Error("STORE_FILENAME_INVALID");
  }

  const root = path.resolve(directory);
  const filePath = path.join(root, fileName);
  const lockPath = path.join(root, `${fileName}.lock`);

  return Object.freeze({
    async load() {
      const envelope = await readEnvelope(filePath);
      if (!envelope) {
        return Object.freeze({
          revision: 0,
          data: Object.freeze(EMPTY_DATA())
        });
      }
      return Object.freeze({
        revision: envelope.revision,
        data: Object.freeze(structuredClone(envelope.data))
      });
    },

    async save(data, { expectedRevision } = {}) {
      validateData(data);
      if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
        throw new Error("EXPECTED_REVISION_REQUIRED");
      }

      await mkdir(root, { recursive: true });
      try {
        await mkdir(lockPath);
      } catch (error) {
        if (error.code === "EEXIST") throw new Error("STORE_LOCKED: another writer may be active");
        throw error;
      }

      const temporaryPath = path.join(root, `.${fileName}.${randomUUID()}.tmp`);
      try {
        const current = await readEnvelope(filePath);
        const currentRevision = current?.revision ?? 0;
        if (currentRevision !== expectedRevision) {
          throw new Error(`STORE_REVISION_CONFLICT: expected ${expectedRevision}, found ${currentRevision}`);
        }

        const safeData = structuredClone(data);
        const envelope = {
          format_version: FORMAT_VERSION,
          revision: currentRevision + 1,
          updated_at: new Date().toISOString(),
          checksum: digest(safeData),
          data: safeData
        };
        const handle = await open(temporaryPath, "wx", 0o600);
        try {
          await handle.writeFile(`${JSON.stringify(envelope, null, 2)}\n`, "utf8");
          await handle.sync();
        } finally {
          await handle.close();
        }
        await rename(temporaryPath, filePath);
        return Object.freeze({
          revision: envelope.revision,
          updated_at: envelope.updated_at,
          checksum: envelope.checksum
        });
      } finally {
        await rm(temporaryPath, { force: true }).catch(() => {});
        await rm(lockPath, { recursive: true, force: true });
      }
    }
  });
}
