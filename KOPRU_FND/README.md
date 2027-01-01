# KÖPRÜ FND

KÖPRÜ FND is being designed as a modular, centrally coordinated, zero-cost multi-agent workflow.

## Mandatory operating directives

**Every contributor and agent must read `OPERATING_SYSTEM/00-START-HERE.md` before accepting work.** The `OPERATING_SYSTEM/` directory is the normative instruction set for authority, agent behavior, task handoff, changes, cost verification, and security.

- [Operating System — Start Here](OPERATING_SYSTEM/00-START-HERE.md)
- [Core Charter](OPERATING_SYSTEM/01-CORE-CHARTER.md)
- [Agent Rules](OPERATING_SYSTEM/02-AGENT-RULES.md)
- [Task and Handoff](OPERATING_SYSTEM/03-TASK-AND-HANDOFF.md)
- [Change Control](OPERATING_SYSTEM/04-CHANGE-CONTROL.md)
- [Zero-Cost Verification](OPERATING_SYSTEM/05-ZERO-COST-AND-PROVIDER-VERIFICATION.md)
- [Security and Approvals](OPERATING_SYSTEM/06-SECURITY-AND-APPROVALS.md)
- [Directive Change Log](OPERATING_SYSTEM/CHANGELOG.md)

## Architecture and configuration

- [Architecture](ARCHITECTURE.md)
- [Agent registry](config/agents.json): candidates remain disabled and unverified by default.
- [Rules](config/rules.json): machine-readable zero-cost, authority, execution, and security policy.
- [Handoff schema](schemas/handoff.schema.json): portable checkpoint format.

## Provider-free task engine

- [Engine documentation](engine/README.md)
- [Core lifecycle and policy functions](engine/core.mjs)
- [Task manager](engine/task-manager.mjs)
- [Local persistence adapter](engine/file-store.mjs)
- [GitHub Issues ledger adapter](engine/github-issue-store.mjs)
- [Built-in Node.js tests](engine/tests/)

The prototype validates task transitions and 0 TL policy, plans dispatch without contacting providers, and supports local persistence. The GitHub adapter can optionally store non-sensitive task records in Issues and append checkpoint/audit comments. No live client or automatic workflow is connected.

## Extension rule

New agents, rules, modules, and projects must follow `OPERATING_SYSTEM/04-CHANGE-CONTROL.md`. Update human-readable directives and machine-readable configuration together. Do not weaken global rules through project-specific configuration.

## Implementation status

No provider is connected or enabled. No automatic quota detection or continuous execution is active. Unknown cost means no dispatch. All provider calls remain disabled until separately reviewed and explicitly authorized by the project owner.
