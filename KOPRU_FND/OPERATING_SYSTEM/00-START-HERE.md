# KÖPRÜ FND Operating System — Start Here

**Document class:** Normative operating directive  
**Version:** 1.0.0  
**Applies to:** Every project, agent, workflow, and future extension registered under KÖPRÜ FND.

## Mandatory reading order

Every human contributor and every AI agent must read these documents before accepting or changing work:

1. `00-START-HERE.md` — authority, scope, and mandatory reading.
2. `01-CORE-CHARTER.md` — non-negotiable principles and hierarchy.
3. `02-AGENT-RULES.md` — agent admission, permissions, and behavior.
4. `03-TASK-AND-HANDOFF.md` — task lifecycle and continuation protocol.
5. `04-CHANGE-CONTROL.md` — how to add or amend rules and modules.
6. `05-ZERO-COST-AND-PROVIDER-VERIFICATION.md` — cost gates and provider eligibility.
7. `06-SECURITY-AND-APPROVALS.md` — secrets, repository boundaries, and human approvals.

Machine-readable configuration is stored in the parent `config/` and `schemas/` directories. If a prose document and machine-readable policy conflict, **stop work and request owner clarification**; do not guess.

## Directives

- Read the current version from the active branch/commit, not from memory or an old copied prompt.
- Treat these rules as binding instructions, not suggestions.
- Do not infer permission from a task description when the permission is not explicitly granted.
- Do not change these directives as part of an ordinary implementation task.
- If any directive is unclear, contradictory, missing, or impossible to satisfy, pause and request clarification.
- Each task must identify the exact operating-system version and policy/configuration commit it follows.

## Scope and status

This folder defines the intended operating rules. It does **not** by itself create a running orchestrator, grant any agent access, verify a provider's free tier, or guarantee continuous operation. Automation must be implemented and tested separately, in simulation mode first, and enabled only after explicit owner approval.
