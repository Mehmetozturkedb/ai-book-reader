# Multi-Agent Orchestration — GitHub Coordination Protocol

## Purpose
GitHub is the shared source of truth for tasks, code, test results, and handoffs. This protocol coordinates ChatGPT, Gemini, and Claude without assuming that their consumer chat sessions can message or wake one another.

## Non-negotiable rules
- Budget is 0 TL: no paid API, subscription, hosted AI service, or paid trial.
- Never add provider API keys or personal access tokens to repository files.
- Work only on a task-specific branch. Never push directly to `main`.
- A task must name its owner agent, allowed files, acceptance criteria, and required tests.
- An agent must read the latest task and handoff before working.
- The implementer reports exact commit SHA and tests. The reviewer reviews that exact SHA.
- A failed review returns the task to the implementer with actionable findings.
- Only the repository owner may authorize merging into `main`.

## Roles
| Agent | Responsibility | Must not |
|---|---|---|
| ChatGPT | Orchestrator: define tasks, check scope, integrate findings, recommend next step | Claim an agent ran when no execution evidence exists |
| Gemini | Implementer: make scoped code changes and report tests | Merge to main or silently expand scope |
| Claude | Independent reviewer: inspect the exact proposed commit and report findings | Modify implementation unless separately assigned |
| Repository owner | Approve sensitive changes and final merge | Be required to manually relay every file once an actual supported integration exists |

## Task lifecycle
1. `queued`: task is written in a GitHub Issue using the Agent Task form.
2. `assigned`: one agent is named as owner; allowed files and acceptance criteria are fixed.
3. `implementing`: implementer works on a task branch and opens/updates a PR.
4. `review`: reviewer receives the PR URL and exact head commit SHA.
5. `changes-requested`: implementer fixes findings; reviewer checks the new SHA.
6. `verified`: CI passes and review report has no unresolved critical/high findings.
7. `awaiting-owner-approval`: owner reviews the result.
8. `merged`: only after the owner's explicit approval.

## Required handoff report
Every handoff must include:
- Task issue URL and task ID
- Agent role (orchestrator / implementer / reviewer)
- Branch, PR URL, and exact commit SHA (when code exists)
- Files changed
- Findings or implementation summary
- Tests actually run and their results
- Tests not run and why
- Remaining risks
- Next owner and requested action

## Automation boundary
GitHub Issues, pull requests, branch protections, and GitHub Actions can store and validate work, run tests, and expose handoffs. They do not by themselves invoke the free consumer chat sessions of Gemini or Claude. No model-to-model background messaging is considered active until a supported, zero-cost integration is demonstrated end-to-end. Do not add a paid API or imply that a workflow has contacted an AI model when it has not.

## Current rollout
Phase 1: establish GitHub task records, handoff format, and automated repository checks.
Phase 2: investigate and test genuinely free agent execution/integration options.
Phase 3: enable only integrations proven to stay within the 0 TL rule.
