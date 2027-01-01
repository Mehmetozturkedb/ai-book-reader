import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFileStore } from "../file-store.mjs";

async function temporaryDirectory() {
  return mkdtemp(join(tmpdir(), "kopru-fnd-store-"));
}

test("starts empty and persists state across store instances", async () => {
  const directory = await temporaryDirectory();
  try {
    const first = createFileStore({ directory });
    const initial = await first.load();
    assert.equal(initial.revision, 0);
    const data = { tasks: [{ task_id: "A" }], checkpoints: [], audit_events: [] };
    assert.deepEqual(await first.save(data, { expectedRevision: 0 }), { revision: 1 });
    const second = createFileStore({ directory });
    assert.deepEqual(await second.load(), { revision: 1, data });
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("rejects stale writers", async () => {
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await store.save({ tasks: [], checkpoints: [], audit_events: [] }, { expectedRevision: 0 });
    await assert.rejects(
      store.save({ tasks: [{ task_id: "stale" }], checkpoints: [], audit_events: [] }, { expectedRevision: 0 }),
      /STALE_REVISION/
    );
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("detects checksum tampering", async () => {
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await store.save({ tasks: [], checkpoints: [], audit_events: [] }, { expectedRevision: 0 });
    const file = join(directory, "state.json");
    const parsed = JSON.parse(await readFile(file, "utf8"));
    parsed.data.tasks.push({ task_id: "tampered" });
    await (await import("node:fs/promises")).writeFile(file, JSON.stringify(parsed));
    await assert.rejects(store.load(), /STORE_CHECKSUM_MISMATCH/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("fails closed on corrupt JSON", async () => {
  const directory = await temporaryDirectory();
  try {
    await (await import("node:fs/promises")).writeFile(join(directory, "state.json"), "{broken");
    await assert.rejects(createFileStore({ directory }).load(), /STORE_CORRUPT_JSON/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("rejects concurrent writer lock and invalid filenames", async () => {
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await mkdir(join(directory, ".state.json.lock"));
    await assert.rejects(
      store.save({ tasks: [], checkpoints: [], audit_events: [] }, { expectedRevision: 0 }),
      /STORE_LOCKED/
    );
    assert.throws(() => createFileStore({ directory, fileName: "../escape.json" }), /STORE_FILENAME_INVALID/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
