# KÖPRÜ FND — Extensible Multi-Agent Architecture

**Status:** Architecture proposal v1.0  
**Management model:** Centralized coordination  
**Budget ceiling:** 0 TL  
**Pilot repository:** AI Book Reader

## 1. Purpose

KÖPRÜ FND is a reusable, provider-neutral orchestration design. It must support adding or removing AI agents, roles, policies, projects, and handoff rules through versioned configuration rather than hard-coded provider assumptions.

This document describes the target architecture. It does not claim that multi-provider automation, quota detection, or continuous execution is already operational.

## 2. Authority hierarchy

1. **Project owner:** Highest authority. Approves scope changes, sensitive actions, releases, and merges.
2. **Central coordinator (ChatGPT role):** Plans work, assigns agents, checks handoffs, independently reviews results, and reports to the owner. A ChatGPT consumer session is not automatically a continuously running server process or a callable API.
3. **Unit leads:** Optional specialist agents for implementation, testing, security, research, and documentation. They operate only within delegated scopes.
4. **Worker agents:** Execute bounded tasks and submit evidence.
5. **GitHub workspace:** Durable source of truth for tasks, branches, commits, tests, reviews, policies, and handoff records.

No agent may promote itself, expand its permissions, approve its own work, bypass the owner, or change the 0 TL policy.

## 3. Modular components

- **Agent Registry:** Provider, model/interface, capabilities, role, availability mode, cost-verification state, allowed projects, and enabled state.
- **Policy Engine:** Budget, approval, branch, file-scope, privacy, and safety rules. Policies are versioned and default-deny.
- **Task Queue:** Task state, priority, dependencies, owner, acceptance criteria, allowed files, and current assignee.
- **Handoff Store:** Checkpoint, exact commit SHA, changed files, completed work, remaining work, test evidence, risks, and next action.
- **Scheduler/Dispatcher:** Selects an eligible agent by capability and verified availability. It must not call an agent whose cost state is unknown or whose free quota is exhausted.
- **Independent Review:** A different agent or human reviews the exact implementation commit. Implementers cannot self-approve.
- **Audit Log:** Append-only records of assignments, status changes, decisions, approvals, and handoffs.
- **Provider Adapters:** Separate integrations for each provider/interface. Adding a provider must not require rewriting the task engine.

## 4. Agent modes

Every agent must be explicitly classified:
- `manual_consumer`: A human opens the provider's free consumer interface and transfers the task/report. Not automatically dispatchable.
- `api_free_tier`: An API integration with a verified current free tier, verified project billing safeguards, and known quota limits.
- `local_model`: A model running locally with documented hardware/runtime requirements and no paid external dependency.
- `unverified`: Candidate only; disabled and ineligible for dispatch.

A provider name or a free consumer chat page does not prove that API access is free. ChatGPT consumer access must not be treated as an API credential or an always-on worker.

## 5. Cyclic handoff lifecycle

`proposed → queued → assigned → running → checkpointed → handoff_pending → reassigned → running → review → verified → owner_approval → completed`

Alternative terminal/wait states: `paused_quota`, `paused_cost_unknown`, `blocked_provider`, `cancelled`, `needs_owner_decision`.

On quota exhaustion or provider failure:
1. Stop new calls to that agent immediately; do not retry through a paid route.
2. Persist a checkpoint and exact repository commit SHA.
3. Record completed/remaining acceptance criteria and actual test evidence.
4. Coordinator validates the checkpoint and scope.
5. Dispatcher chooses the next eligible agent with matching capabilities and verified 0 TL status.
6. New agent acknowledges the checkpoint before editing.
7. If no eligible agent exists, leave the task queued/paused. Never invent capacity or promise 24/7 continuity.

One task has one active writer at a time. Reviewers are read-only until explicitly assigned a separate fix task.

## 6. Strict 0 TL policy

- No paid API, subscription, model, hosting, license, trial, or credit-card-dependent service.
- No paid fallback or automatic upgrade.
- If current pricing, quota, billing state, or terms are unknown, provider state is `unverified` and dispatch is denied.
- Free-tier eligibility must be checked by the owner and recorded with source, date, account/project scope, and evidence. A repository checkbox alone is not proof of billing state.
- When all eligible agents are unavailable, the system waits.
- GitHub Actions minutes, storage, artifact retention, and any other platform limits/costs must also be checked before automation is enabled.

## 7. Security and change control

- Separate branch per task; no direct push to `main`.
- Explicit file allowlist and acceptance criteria per task.
- Secrets never enter source files, issues, PR bodies, logs, or handoff reports.
- Least-privilege permissions; no provider call on pull_request from untrusted forks.
- Owner approval required for merge, release/APK build or distribution, permission expansion, new provider activation, and policy changes.
- No scheduled provider API calls by default.
- Workflows must be tested without provider calls before any live provider dispatch is considered.

## 8. Extensibility

New agents, roles, policies, and projects are added through versioned registry/configuration files and schema validation. Unknown fields are rejected unless a schema version explicitly allows them. Existing tasks retain the policy version and agent configuration snapshot with which they started.

## 9. Rollout gates

1. Architecture and schemas reviewed.
2. Registry/config validation tests added.
3. Task and handoff persistence implemented.
4. Dispatcher tested in simulation mode only.
5. Provider adapters evaluated one at a time for verified 0 TL eligibility.
6. Human-approved pilot with one provider.
7. Additional providers enabled only after separate cost, privacy, and reliability review.

**Current implementation status:** This PR adds the architecture and starter configuration/schema documents only. It does not enable agents, call model APIs, detect live quotas, or run an autonomous loop.
