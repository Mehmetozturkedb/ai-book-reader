# Task and Handoff Protocol

## 1. Task lifecycle

`proposed → approved → queued → assigned → running → checkpointed → handoff_pending → reassigned → running → review → owner_approval → completed`

Pause/exception states:
- `paused_quota`
- `paused_cost_unknown`
- `paused_no_eligible_agent`
- `blocked_provider`
- `blocked_dependency`
- `needs_owner_decision`
- `cancelled`

## 2. Checkpoint frequency

A worker must checkpoint before:
- ending a work session;
- reporting quota exhaustion or provider failure;
- changing task scope;
- requesting a handoff;
- making a risky or multi-file change.

For repository work, commit work to the assigned task branch where authorized, then record the exact commit SHA. If committing is not authorized, record the uncommitted state and changed files clearly; do not claim the work is durable in GitHub.

## 3. Required handoff contents

Use `schemas/handoff.schema.json`. At minimum record:
- task ID and project;
- previous agent and current status;
- branch and exact commit SHA;
- completed acceptance criteria;
- remaining work in actionable order;
- changed files;
- tests run, results, and evidence;
- known bugs, risks, and assumptions;
- cost status and evidence;
- next action and successor requirements.

Never write credentials, access tokens, private keys, or personal secrets into a handoff.

## 4. Coordinator validation and successor selection

Before assigning a successor, the coordinator must:
1. Fetch the actual branch/commit and inspect the diff.
2. Confirm that reported completed work exists.
3. Re-run or inspect relevant tests when feasible.
4. Separate verified facts from unverified claims.
5. Confirm successor capability and current 0 TL eligibility.
6. Ensure the previous writer has stopped; never allow concurrent writers on the same task.
7. Issue a bounded continuation task with the checkpoint attached.

If no eligible successor exists, set `paused_no_eligible_agent`. Do not send work to an unverified provider.

## 5. Successor instructions

The successor must first acknowledge:
- the checkpoint commit it will continue from;
- files it is allowed to change;
- completed work it will not repeat;
- remaining work it will perform;
- tests it will run.

The successor must not blindly trust the previous agent's summary. It must inspect the repository state.

## 6. Review and completion

A reviewer different from the implementer checks the final diff against acceptance criteria. Failed review returns a specific fix task. Owner approval remains required for merge/release actions as defined by the Core Charter and project policy.
