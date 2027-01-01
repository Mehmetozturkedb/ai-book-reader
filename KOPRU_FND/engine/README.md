# KÖPRÜ FND Task Engine — prototype

A deterministic, provider-free task engine with a local JSON persistence adapter.

## Requirements

- Node.js 20 or newer (ES modules and built-in `node:test` only).
- No npm packages, API keys, provider SDKs, network access, or paid services.

## Run tests

From the repository root:

```sh
node --test KOPRU_FND/engine/tests/*.test.mjs
```

## Local persistence

`createFileStore({ directory })` in `file-store.mjs` stores a snapshot containing
`tasks`, `checkpoints`, and `audit_events` in a local JSON file.

- Atomic temporary-file write followed by rename.
- Exclusive lock directory prevents simultaneous writers.
- Expected-revision check prevents stale updates overwriting newer state.
- SHA-256 checksum detects accidental or unauthorized content changes.
- File permissions are restricted to the current user where supported.
- Corrupt data fails closed; the store does not silently reset it.

Example:

```js
import { createFileStore } from "./file-store.mjs";

const store = createFileStore({ directory: "./.kopru-data" });
const current = await store.load();
const next = {
  ...current.data,
  tasks: [...current.data.tasks, { task_id: "KOPRU-001", status: "proposed" }]
};
await store.save(next, { expectedRevision: current.revision });
```

The caller must handle revision conflicts by reloading and reconciling. Do not
blindly retry with an old snapshot.

## Safety boundary

- The store performs local filesystem operations only. It does not sync to
  GitHub, call AI providers, or access the network.
- No secrets or provider credentials should be placed in task/checkpoint data.
- Corruption, lock contention, or revision conflict stops the write.
- This adapter is not a distributed database and is not suitable for multiple
  machines sharing a task queue.
- Provider dispatch remains simulation-only. All provider candidates remain
  disabled/unverified.
- This prototype does not merge PRs, modify `main`, change permissions, build
  APKs, or activate providers.

The operating directives in `../OPERATING_SYSTEM/` and machine-readable rules
remain authoritative.
