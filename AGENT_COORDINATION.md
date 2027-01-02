# Multi-Agent Orchestration — GitHub Coordination Protocol

## Purpose
GitHub is the shared source of truth for tasks, code, test results, and handoffs. The team has four defined roles, but consumer chat sessions do not automatically message or wake one another.

## Non-negotiable rules
- Budget is 0 TL: no paid API, subscription, hosted AI service, or paid trial.
- Never add provider API keys or personal access tokens to repository files.
- Never push directly to `main`. Use one shared active development branch for ordinary work; do not create a new PR by default. Before work, inspect the current branch, all open PRs, their file/commit differences, and stacked dependencies. Create an isolated branch only when needed to prevent conflicts, with a documented reason.
- A task must name its owner agent, allowed files, acceptance criteria, and required tests.
- An agent must read the latest task and handoff before working.
- The implementer reports the exact commit SHA and tests. Reviewers inspect that exact SHA.
- A failed review returns the task to the implementer with actionable findings.
- Preserve unfinished work when consolidating changes into the active branch. Close an old PR only after its contents are secured and the owner explicitly approves.
- Run tests and show a screen preview before APK delivery. APK generation requires a separate explicit owner approval for the exact tested commit.
- Only the repository owner may authorize merging into `main`, closing PRs, deleting branches, or triggering APK builds.

## Roles
| Agent | Responsibility | Must not |
|---|---|---|
| ChatGPT | Coordinator: architecture, task breakdown, scope control, integration, final technical synthesis | Claim an agent ran without execution evidence |
| Gemini | Implementer: scoped code changes and test report through the guarded GitHub workflow | Merge to main or silently expand scope |
| Claude | Independent code reviewer: inspect the exact proposed commit and report findings | Modify implementation unless separately assigned |
| DeepSeek | Second opinion: logic, algorithms, edge cases, and alternative approaches; use the free web experience manually | Be described as an automated GitHub agent; use paid API or subscription |
| Repository owner | Approve sensitive changes and final merge | Be bypassed for main-branch approval |

## Task lifecycle
1. `queued`: task is written in a GitHub Issue using the Agent Task form.
2. `assigned`: one agent is named as owner; allowed files and acceptance criteria are fixed.
3. `implementing`: the implementer works on the single active development branch. Update an existing approved PR if applicable; do not open a new PR by default.
4. `review`: reviewer receives the exact branch and commit SHA (and existing PR URL, if applicable).
5. `changes-requested`: implementer fixes findings; reviewer checks the new SHA.
6. `verified`: CI passes and review reports have no unresolved critical/high findings.
7. `awaiting-owner-approval`: owner reviews the result.
8. `merged`: only after the owner's explicit approval.

## Required handoff report
Every handoff must include:
- Task issue URL and task ID
- Agent role (coordinator / implementer / reviewer / second opinion)
- Branch, PR URL, and exact commit SHA (when code exists)
- Files changed
- Findings or implementation summary
- Tests actually run and their results
- Tests not run and why
- Remaining risks
- Next owner and requested action

## Automation boundary
GitHub Issues, pull requests, branch protections, and GitHub Actions can store and validate work, run tests, and expose handoffs. They do not by themselves invoke the free consumer chat sessions of Gemini, Claude, or DeepSeek.

A first Gemini implementation workflow has been added at `.github/workflows/gemini-agent-implementation.yml`. It is deliberately restricted:
- It responds only to a newly opened issue created by the repository owner and assigned to Gemini.
- It accepts only explicitly backticked, existing file paths from a small allowlist.
- It asks Gemini for complete replacement contents, validates every returned path, runs project JavaScript syntax checks, validates the manifest, and creates a draft PR on a task branch.
- It cannot edit workflow files, add dependencies, push to main, or merge.
- This legacy automation creates a draft PR; do not invoke it for ordinary work under the single-active-branch policy. Use it only when the owner explicitly requests a new PR and confirms that workflow path.
- Before sending a generation request, the repository variable `GEMINI_ZERO_COST_CONFIRMED` must equal `YES_FREE_TIER_ONLY`. On 2026-12-30, the owner checked that the selected Google Cloud project had no linked billing account and that its API keys were labelled Free tier, then set this variable. This is a point-in-time check, not a permanent guarantee of free usage; re-check provider pricing, project billing, and quotas before changing keys or configuration.
- GitHub Actions workflows triggered by issue events must exist on the repository's default branch. This workflow was merged into `main` in PR #1 on 2026-12-30 and is available on the default branch. It runs only when a newly opened issue is created by the repository owner and assigned to Gemini, and only when the required zero-cost confirmation variable is set.
- Because the workflow token does not automatically trigger other workflows when it pushes code, this first version runs its project checks itself before opening the draft PR.

Claude and DeepSeek are not connected to GitHub automation. Use their free consumer web experiences manually for review/second opinion; do not add API keys or paid services. Do not imply that model-to-model background messaging is active until a complete end-to-end test succeeds.

## Current rollout
Phase 1: GitHub task records, handoff format, and repository CI — established.
Phase 2: guarded Gemini issue-to-draft-PR workflow — merged into `main` via PR #1 on 2026-12-30; retained for owner-authorized exceptional use only because it creates a new draft PR, which is not the default workflow.
Phase 3: investigate genuinely free Claude review and DeepSeek handoff options; no paid API or subscription.


## Source integrity gate
Every agent must read `PROJECT_SOURCE_OF_TRUTH.md` and `assets/source-registry.json` before changing images or JavaScript. The CI validator rejects unregistered changed/new image and JS paths. Registry additions require the repository owner's explicit approval; an old PR, branch, or generated approximation is not proof of approval. Do not delete quarantined files without separate approval. This rule applies to every agent and overrides legacy workflows that might otherwise restore old assets or code.
