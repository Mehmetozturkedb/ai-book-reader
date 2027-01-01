# KÖPRÜ FND Task Engine — prototype

A deterministic, provider-free task engine with local persistence and an
optional GitHub Issues ledger adapter.

## Requirements

- Node.js 20 or newer (ES modules and built-in `node:test` only).
- No npm packages, API keys, provider SDKs, network access, or paid services
  are required by the core or local adapter.

## Run tests

From the repository root:

```sh
node --test KOPRU_FND/engine/tests/*.test.mjs
```

## Local persistence

`createFileStore({ directory })` stores tasks, checkpoints, and audit events
in a local JSON file with atomic rename, exclusive locking, optimistic revision
checks, and SHA-256 integrity verification. It is suitable for one local
runtime, not a multi-machine queue.

## GitHub shared ledger adapter

`createGitHubIssueStore({ client, owner, repo })` uses an injected
Octokit-compatible GitHub client. It stores each task in a GitHub Issue and
appends checkpoints/audit events as immutable comments. It can find tasks by
ID and reconstruct a task's handoff history.

The adapter:
- does not create or store credentials;
- does not instantiate a client or call the network by itself;
- rejects fields whose names indicate secrets, tokens, passwords, credentials,
  private keys, or API keys;
- skips pull requests while scanning repository issues;
- reads all pages of issues/comments;
- never edits or deletes an existing checkpoint/audit comment.

**Important limitations:** this is an append-only ledger adapter, not a
transactional distributed database. GitHub permissions, token scopes, API
limits, repository policy, and any applicable platform limits must be checked
before connecting a live client. Duplicate-task checks are best-effort under
concurrent creation. No live GitHub API client is wired into the application
or a workflow by this PR.

## Safety boundary

- No AI provider is called and no provider dispatch is enabled.
- No secrets should be placed in task/checkpoint data.
- No automatic quota detection or 24/7 execution is active.
- The adapter cannot merge PRs, change permissions, modify `main`, build APKs,
  or activate providers.

The operating directives in `../OPERATING_SYSTEM/` and machine-readable rules
remain authoritative.
