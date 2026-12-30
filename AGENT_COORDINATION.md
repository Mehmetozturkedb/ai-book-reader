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
GitHub Issues, pull requests, branch protections, and GitHub Actions can store and validate work, run tests, and expose handoffs. They do not by themselves invoke the free consumer chat sessions of Gemini or Claude.

A first Gemini implementation workflow has been added at `.github/workflows/gemini-agent-implementation.yml`. It is deliberately restricted:
- It responds only to a newly opened issue created by the repository owner and assigned to Gemini.
- It accepts only explicitly backticked, existing file paths from a small allowlist.
- It asks Gemini for complete replacement contents, validates every returned path, runs project JavaScript syntax checks, validates the manifest, and creates a draft PR on a task branch.
- It cannot edit workflow files, add dependencies, push to main, or merge.
- The repository variable `GEMINI_ZERO_COST_CONFIRMED` must equal `YES_FREE_TIER_ONLY` before any generation request is sent. Keep this unset until the Google AI Studio project is confirmed to have billing disabled and the key is confirmed to be using only the free tier.
- GitHub Actions workflows triggered by issue events must exist on the repository's default branch. This workflow is staged on the feature branch and cannot run until the owner reviews and merges the PR containing it.
- Because GitHub's workflow token does not automatically trigger other workflows when it pushes code, this first version runs the repository checks itself before opening the draft PR.

Claude is not yet connected to GitHub automation. Do not add a Claude API key or any paid service. A reviewer integration must be independently proven free before activation. Do not imply that model-to-model background messaging is active until a complete end-to-end test succeeds.

## Current rollout
Phase 1: GitHub task records, handoff format, and repository CI — established.
Phase 2: guarded Gemini issue-to-draft-PR workflow — staged on the feature branch; awaiting owner review and merge, with zero-cost gate disabled by default.
Phase 3: investigate a genuinely free Claude review path; no paid API or subscription.
