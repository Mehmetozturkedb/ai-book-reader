# KÖPRÜ FND Task Engine — prototype

A deterministic, provider-free task engine with local persistence and an
optional GitHub Issues ledger adapter.

## Requirements and tests

- Node.js 20 or newer; built-in modules only.
- No npm packages, API keys, provider SDKs, network access, or paid services
  are required by the core, task manager, or local adapter.
- Run from repository root:

```sh
node --test KOPRU_FND/engine/tests/*.test.mjs
```

## Task manager

`createTaskManager({ store, agents, rules, operatingSystemVersion, policyVersion })`
provides task creation, owner-gated approval, queueing, simulation-only
dispatch previews, task listing, status counts, and audit history.

The injected store contract is:

```js
load() -> { revision, data: { tasks, checkpoints, audit_events } }
save(data, { expectedRevision }) -> { revision }
```

Writes are serialized within one manager instance and use optimistic revision
checks. Task creation starts in `proposed`; approval requires the configured
owner actor. Dispatch preview only records a plan. With the current disabled/
unverified agent registry, no agent is eligible and work remains unassigned.

## Local persistence

`createFileStore({ directory, fileName })` implements the store contract with
Node.js built-ins. It uses atomic temporary-file replacement, an exclusive
lock directory, optimistic revision checks, and SHA-256 integrity validation.
Corrupt state fails closed instead of silently resetting. This adapter is for
one local runtime/filesystem; it is not shared across machines and is not a
distributed database.

## GitHub shared ledger adapter

`createGitHubIssueStore({ client, owner, repo })` stores tasks as Issues and
appends checkpoint/audit comments through an injected Octokit-compatible
client. No live client is wired into this project.

**Public-repository warning:** this repository is public. Any issue or comment
created here is publicly visible. Do not store private task details, personal
data, credentials, unreleased sensitive plans, or confidential code.

## Safety boundary

- Provider calls remain disabled; dispatch is simulation only.
- No automatic quota detection or 24/7 execution is active.
- Unknown costs block dispatch.
- No workflow, secret, permission, billing, or provider activation is performed.
- The engine cannot merge PRs, modify `main`, build APKs, or change reader/TTS UI.

The operating directives in `../OPERATING_SYSTEM/` and machine-readable rules
remain authoritative.
