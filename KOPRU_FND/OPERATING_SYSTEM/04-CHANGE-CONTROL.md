# Change Control and Extensibility

## 1. Design rule

KÖPRÜ FND must be extended through modular, versioned configuration and documents. Avoid hard-coding provider names, agent counts, roles, or project-specific assumptions into the orchestration core.

## 2. Adding a new agent

1. Add a candidate entry to `config/agents.json`.
2. Keep it disabled and ineligible by default.
3. Add evidence for product/interface, pricing, free quota, billing safeguards, privacy, and capabilities.
4. Add or update the provider adapter documentation.
5. Validate the configuration against its schema.
6. Obtain owner approval before activation.
7. Test in simulation mode before any live dispatch.

## 3. Adding a rule

1. Create a change proposal describing the problem and desired behavior.
2. Identify affected documents, schemas, configs, workflows, and existing tasks.
3. Check for conflicts with the Core Charter and strict 0 TL rule.
4. If a rule changes authority, cost, privacy, permissions, or approval requirements, owner approval is mandatory.
5. Update prose directives and machine-readable configuration together.
6. Increment the relevant version and add a change-log entry.
7. Run schema, syntax, and regression tests.
8. Request an independent review.
9. Merge only after owner approval.

## 4. Adding a module or project

Modules must declare:
- module ID and version;
- purpose and owner;
- required capabilities;
- input/output contracts;
- permissions and file boundaries;
- cost dependencies;
- tests and failure behavior;
- links to applicable policies.

Project-specific rules may add stricter constraints but cannot weaken the global Charter.

## 5. Compatibility

- Prefer additive changes.
- Version schemas explicitly.
- Reject unknown critical fields.
- Keep migration notes for breaking changes.
- Do not silently reinterpret old task records under new rules; record the policy snapshot used at task creation.

## 6. Change log

Record each approved policy change in `CHANGELOG.md` with date, version, summary, rationale, approver, and affected components. Proposed but unapproved changes must be marked as proposals.
