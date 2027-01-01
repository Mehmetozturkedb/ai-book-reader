import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createFileStore } from "../file-store.mjs";

async function temporaryDirectory() {
  return mkdtemp(path.join(os.tmpdir(), "kopru-fnd-store-"));
}

const data = () => ({
  tasks: [{ task_id: "KOPRU-1", status: "running" }],
  checkpoints: [{ task_id: "KOPRU-1", next_action: "Continue" }],
  audit_events: [{ type: "task_created", actor: "owner", task_id: "KOPRU-1" }]
});

test("loads an empty store and persists a snapshot across instances", async () => {
  const directory = await temporaryDirectory();
  try {
    const first = createFileStore({ directory });
    assert.equal((await first.load()).revision, 0);
    const saved = await first.save(data(), { expectedRevision: 0 });
    assert.equal(saved.revision, 1);

    const second = createFileStore({ directory });
    const loaded = await second.load();
    assert.equal(loaded.revision, 1);
    assert.deepEqual(loaded.data, data());
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects stale writers with optimistic revision checking", async () => {
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await store.save(data(), { expectedRevision: 0 });
    await assert.rejects(
      store.save(data(), { expectedRevision: 0 }),
      /STORE_REVISION_CONFLICT/
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects corrupted or modified state using checksum", async () => {
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await store.save(data(), { expectedRevision: 0 });
    const file = path.join(directory, "state.json");
    const envelope = JSON.parse(await readFile(file, "utf8"));
    envelope.data.tasks[0].status = "tampered";
    await writeFile(file, JSON.stringify(envelope));
    await assert.rejects(store.load(), /STORE_CORRUPT: checksum mismatch/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects a second writer while the lock is held", async () => {
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await mkdir(path.join(directory, "state.json.lock"));
    await assert.rejects(
      store.save(data(), { expectedRevision: 0 }),
      /STORE_LOCKED/
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects unsafe filenames and malformed data", async () => {
  assert.throws(() => createFileStore({ directory: "/tmp/kopru", fileName: "../escape.json" }), /STORE_FILENAME_INVALID/);
  const directory = await temporaryDirectory();
  try {
    const store = createFileStore({ directory });
    await assert.rejects(store.save({ tasks: [] }, { expectedRevision: 0 }), /STORE_DATA_INVALID/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
