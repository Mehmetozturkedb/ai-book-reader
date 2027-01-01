# KÖPRÜ FND — Agent Coordination Protocol

## Purpose
KÖPRÜ FND is the shared, reusable workflow for the repository owner, Gemini, and ChatGPT. GitHub is the shared record for tasks, source changes, tests, reviews, and handoffs. Consumer chat sessions do not automatically message or wake one another.

## Non-negotiable rules
- Budget is strictly 0 TL: no paid API, model, subscription, hosted AI service, license, trial, or service that may create a charge.
- If free-tier status, current pricing, quota, or project billing cannot be verified, do not call the provider API. Stop and wait or use a genuinely free manual alternative.
- Never use a paid fallback model/provider. When free quota is exhausted, stop; do not retry through a paid route.
- Never add provider API keys or personal access tokens to repository files, issues, PR descriptions, or reports.
- Work only on task-specific branches. Never push directly to `main`.
- A task must name its owner agent, allowed files, acceptance criteria, and required tests.
- The implementer reports the exact commit SHA and tests. Reviewers inspect that exact SHA.
- Only the repository owner may authorize merging into `main`.
- No APK build or distribution without the repository owner's explicit approval.

## Roles
| Role | Responsibility | Must not |
|---|---|---|
| Repository owner | Product owner; verifies cost conditions and approves sensitive actions and final merge | Be bypassed for cost, release, or main-branch approval |
| Gemini | Implementation agent; performs scoped changes and reports exact commit SHA and test evidence | Merge to main, silently expand scope, or use paid fallback |
| ChatGPT | Coordinator and independent reviewer; breaks work into tasks, checks scope, reviews exact commits, and reports findings | Claim a tool or agent ran without evidence |

Optional other AI services may be used only by the owner, manually, through a genuinely free consumer interface. They are not part of the automated core and must not be described as connected agents.

## Task lifecycle
1. `queued`: task is recorded in a GitHub Issue with owner, task type, scope, acceptance criteria, and safeguards.
2. `assigned`: one agent is named as owner; allowed files and acceptance criteria are fixed.
3. `implementing`: Gemini works only on a task branch and opens a draft PR through the guarded workflow.
4. `review`: ChatGPT independently inspects the exact PR head commit SHA.
5. `changes-requested`: Gemini addresses findings; ChatGPT checks the new SHA.
6. `verified`: required CI and tests pass, and no unresolved critical/high findings remain.
7. `awaiting-owner-approval`: the repository owner reviews the result.
8. `merged`: only after the owner's explicit approval.

## Automation boundary and current safeguards
- `.github/workflows/gemini-agent-implementation.yml` handles only new issues created by the repository owner. It accepts only `Implementation` tasks assigned to Gemini, requires the repository zero-cost switch and a per-task checkbox confirming that current billing/pricing/quota were checked, restricts edits to an explicit allowlist, validates returned paths, runs syntax/manifest checks and available Node.js tests, and opens a draft PR.
- `.github/workflows/gemini-readonly-inspection.yml` is manual-dispatch only. It has no scheduled trigger, requires the repository zero-cost switch plus a per-run confirmation, validates the target as an existing Issue (not a PR), and has read-only repository permissions apart from posting the requested report comment.
- `.github/workflows/gemini-agent-smoke-test.yml` is manual-dispatch only. It requires the repository zero-cost switch, a per-run confirmation, and the repository owner's account. It tests only the single approved model and has no alternative-model fallback.
- These confirmation gates are human safeguards, not a technical guarantee that a provider will never charge. GitHub cannot independently prove Google Cloud billing status or future pricing. The owner must verify those facts before confirming a task or dispatch.
- Scheduled provider API calls are not permitted. Do not add cron-based Gemini API activity.
- GitHub Actions can run guarded automation and store handoffs; they do not automatically connect consumer chat sessions or create direct model-to-model messaging.

## Required handoff report
Every handoff must include:
- Project and task issue URL/number
- Agent role and task owner
- Branch, PR URL, and exact commit SHA (when code exists)
- Files changed
- Findings or implementation summary
- Tests actually run and their results
- Tests not run and why
- Remaining risks and unverified assumptions
- Next owner and one requested action

## Rollout
The workflow is not considered production-ready merely because files or Actions are present. Each workflow must be reviewed and its safeguards tested without invoking Gemini API calls unless the owner has freshly verified and explicitly confirmed the zero-cost conditions.
