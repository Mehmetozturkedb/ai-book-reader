# KÖPRÜ FND

KÖPRÜ FND is being designed as a modular, centrally coordinated, zero-cost multi-agent workflow.

## Documents

- [Architecture](ARCHITECTURE.md): hierarchy, components, handoff lifecycle, safeguards, rollout gates.
- [Agent registry](config/agents.json): candidate agent definitions. All entries are disabled and unverified by default.
- [Rules](config/rules.json): machine-readable zero-cost, authority, execution, and security policy.
- [Handoff schema](schemas/handoff.schema.json): portable checkpoint format for agent-to-agent task transfer.

## Important status

These files define the first architecture/configuration layer only. No additional provider is connected or enabled. No automatic quota detection or continuous execution is active. Unknown cost means no dispatch. All provider calls remain disabled until separately reviewed and explicitly authorized by the project owner.
