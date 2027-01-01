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

## Architecture and machine-readable configuration

- [Architecture](ARCHITECTURE.md): components, hierarchy, lifecycle, safeguards, rollout gates.
- [Agent registry](config/agents.json): candidate agent definitions. All entries are disabled and unverified by default.
- [Rules](config/rules.json): machine-readable zero-cost, authority, execution, and security policy.
- [Handoff schema](schemas/handoff.schema.json): portable checkpoint format for agent-to-agent task transfer.

## Provider-free task engine prototype

- [Engine documentation](engine/README.md)
- [Core lifecycle and policy functions](engine/core.mjs)
- [Local persistence adapter](engine/file-store.mjs)
- [GitHub Issues shared ledger adapter](engine/github-issue-store.mjs)
- [Built-in Node.js tests](engine/tests/)

The prototype validates task transitions and 0 TL policy, plans dispatch without contacting providers, validates checkpoints, and stores local snapshots. An injected GitHub client can optionally store task records in Issues and append immutable handoff/audit comments. No live client or automatic workflow is connected.

## Rule for future extensions

New agents, rules, modules, and projects must follow `OPERATING_SYSTEM/04-CHANGE-CONTROL.md`. Update human-readable directives and machine-readable configuration together. Do not weaken global rules through project-specific configuration.

## Important implementation status

These files define architecture, operating directives, and starter components. No additional provider is connected or enabled. No automatic quota detection or continuous execution is active. Unknown cost means no dispatch. All provider calls remain disabled until separately reviewed and explicitly authorized by the project owner.
