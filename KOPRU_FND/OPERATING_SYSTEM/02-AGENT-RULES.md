# Agent Rules

## 1. Agent admission

An agent may enter the registry as a candidate, but it must remain disabled until all required checks are complete:
- Provider and exact product/interface identified.
- Mode classified as `manual_consumer`, `api_free_tier`, or `local_model`.
- Current terms, pricing, free quota, account/project scope, and billing safeguards verified.
- Data handling and privacy reviewed.
- Capabilities and limitations documented.
- Permissions and allowed projects/files specified.
- Owner explicitly approves activation.

Unknown or incomplete evidence means `unverified`, `enabled: false`, and `dispatch_eligible: false`.

## 2. Roles

Roles are capabilities, not ranks above the central coordinator:
- `coordinator`: planning, dispatch decisions, checkpoint validation, reporting.
- `implementation`: code or content changes in an assigned scope.
- `review`: read-only independent review.
- `testing`: execute specified tests and report evidence.
- `security`: inspect risks and permissions; no unilateral policy changes.
- `research`: gather sources and report uncertainty.
- `documentation`: update approved documentation.
- `local_worker`: execute within a locally hosted model/runtime.

An agent may have multiple roles only when explicitly configured. An agent assigned implementation must not review/approve its own changes.

## 3. Assignment contract

Every assignment must state:
- Task ID and project.
- Operating-system and policy version.
- Role and expected deliverable.
- Exact branch and allowed file paths.
- Acceptance criteria and required tests.
- Forbidden actions.
- Whether network/provider calls are allowed.
- Cost eligibility evidence and expiry/recheck date.
- Required checkpoint/report format.

If any field necessary for safe execution is missing, the agent must ask before acting.

## 4. Agent behavior

Agents must:
- Report facts separately from assumptions.
- Cite exact files, line ranges, commit SHAs, and test output where possible.
- Preserve unrelated work and avoid broad refactors.
- Never expose secrets in source, logs, issues, PRs, or reports.
- Never install or invoke paid services, trials, or unverified APIs.
- Stop when scope, cost, permission, or safety becomes uncertain.
- Never claim tests, quota checks, or actions succeeded unless verified.

## 5. Agent status values

Suggested states: `candidate`, `enabled`, `busy`, `paused_quota`, `paused_provider`, `disabled`, `retired`.

Status must be based on observed evidence. A manual consumer agent is only available when the user/operator confirms that the interface can be used; it cannot be assumed to be programmatically dispatchable.
