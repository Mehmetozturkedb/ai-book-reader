/**
 * KÖPRÜ FND — deterministic, provider-free task engine.
 * Node.js built-ins only. This module never performs network or provider calls.
 */

export const TASK_STATES = Object.freeze([
  "proposed", "approved", "queued", "assigned", "running", "checkpointed",
  "handoff_pending", "reassigned", "review", "verified", "owner_approval",
  "completed", "paused_quota", "paused_cost_unknown",
  "paused_no_eligible_agent", "blocked_provider", "blocked_dependency",
  "needs_owner_decision", "cancelled"
]);

const TRANSITIONS = Object.freeze({
  proposed: ["approved", "cancelled", "needs_owner_decision"],
  approved: ["queued", "cancelled", "needs_owner_decision"],
  queued: ["assigned", "paused_cost_unknown", "paused_no_eligible_agent", "blocked_dependency", "cancelled"],
  assigned: ["running", "queued", "paused_cost_unknown", "paused_no_eligible_agent", "cancelled"],
  running: ["checkpointed", "paused_quota", "paused_cost_unknown", "blocked_provider", "blocked_dependency", "needs_owner_decision"],
  checkpointed: ["handoff_pending", "review", "queued", "needs_owner_decision"],
  handoff_pending: ["reassigned", "paused_no_eligible_agent", "paused_cost_unknown", "needs_owner_decision"],
  reassigned: ["running", "queued", "paused_cost_unknown", "paused_no_eligible_agent"],
  review: ["verified", "queued", "needs_owner_decision"],
  verified: ["owner_approval", "completed"],
  owner_approval: ["completed", "needs_owner_decision"],
  paused_quota: ["checkpointed", "handoff_pending", "queued", "paused_no_eligible_agent"],
  paused_cost_unknown: ["queued", "needs_owner_decision"],
  paused_no_eligible_agent: ["queued", "needs_owner_decision"],
  blocked_provider: ["queued", "checkpointed", "needs_owner_decision"],
  blocked_dependency: ["queued", "needs_owner_decision"],
  needs_owner_decision: ["queued", "cancelled"],
  completed: [],
  cancelled: []
});

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = value => typeof value === "string" && value.trim().length > 0;

export function assertZeroCostPolicy(rules) {
  if (!isRecord(rules) || rules.budget?.currency !== "TRY" ||
      rules.budget?.max_total_cost !== 0 ||
      rules.budget?.paid_api_allowed !== false ||
      rules.budget?.paid_subscription_allowed !== false ||
      rules.budget?.paid_fallback_allowed !== false ||
      rules.budget?.credit_card_required_services_allowed !== false ||
      rules.budget?.unknown_cost_blocks_dispatch !== true) {
    throw new Error("ZERO_COST_POLICY_INVALID: dispatch blocked");
  }
  if (rules.execution?.direct_push_to_main !== false ||
      rules.execution?.max_active_writers_per_task !== 1 ||
      rules.execution?.simulation_mode !== true ||
      rules.execution?.provider_calls_enabled !== false) {
    throw new Error("SAFE_DEFAULTS_INVALID: live execution is not permitted");
  }
  return true;
}

export function createTask(input, { operatingSystemVersion, policyVersion } = {}) {
  if (!isRecord(input)) throw new TypeError("Task input must be an object");
  const required = ["task_id", "project", "title", "role", "branch"];
  for (const key of required) if (!nonEmpty(input[key])) throw new Error(`TASK_FIELD_REQUIRED: ${key}`);
  if (!Array.isArray(input.acceptance_criteria) || input.acceptance_criteria.length === 0 ||
      !input.acceptance_criteria.every(nonEmpty)) {
    throw new Error("ACCEPTANCE_CRITERIA_REQUIRED");
  }
  if (!Array.isArray(input.allowed_files) || input.allowed_files.length === 0 ||
      !input.allowed_files.every(nonEmpty)) throw new Error("FILE_ALLOWLIST_REQUIRED");
  if (input.branch === "main" || input.branch.startsWith("main/")) throw new Error("MAIN_BRANCH_FORBIDDEN");
  if (!nonEmpty(operatingSystemVersion) || !nonEmpty(policyVersion)) {
    throw new Error("POLICY_SNAPSHOT_REQUIRED");
  }
  return Object.freeze({
    ...structuredClone(input),
    status: "proposed",
    assignee: null,
    operating_system_version: operatingSystemVersion,
    policy_version: policyVersion,
    created_at: input.created_at ?? new Date().toISOString(),
    updated_at: input.created_at ?? new Date().toISOString()
  });
}

export function transitionTask(task, nextState, { actor, note, at } = {}) {
  if (!isRecord(task) || !TASK_STATES.includes(task.status)) throw new Error("TASK_STATE_INVALID");
  if (!TASK_STATES.includes(nextState)) throw new Error("NEXT_STATE_INVALID");
  if (!TRANSITIONS[task.status].includes(nextState)) {
    throw new Error(`ILLEGAL_TRANSITION: ${task.status} -> ${nextState}`);
  }
  if (!nonEmpty(actor)) throw new Error("ACTOR_REQUIRED");
  return Object.freeze({
    ...structuredClone(task),
    status: nextState,
    updated_at: at ?? new Date().toISOString(),
    last_transition: { from: task.status, to: nextState, actor, note: note ?? null }
  });
}

export function eligibleAgents(agents, requiredCapabilities = []) {
  if (!Array.isArray(agents)) throw new TypeError("Agent registry must be an array");
  return agents.filter(agent =>
    isRecord(agent) &&
    agent.enabled === true &&
    agent.dispatch_eligible === true &&
    agent.cost_status === "verified_free" &&
    ["api_free_tier", "local_model"].includes(agent.mode) &&
    Array.isArray(agent.capabilities) &&
    requiredCapabilities.every(capability => agent.capabilities.includes(capability))
  );
}

/**
 * Planning only. No provider is contacted. The current policy deliberately
 * keeps provider_calls_enabled=false and simulation_mode=true.
 */
export function planDispatch(task, agents, rules) {
  assertZeroCostPolicy(rules);
  if (!isRecord(task) || !["queued", "assigned", "handoff_pending", "paused_no_eligible_agent"].includes(task.status)) {
    throw new Error("TASK_NOT_DISPATCHABLE");
  }
  const matches = eligibleAgents(agents, task.required_capabilities ?? []);
  if (matches.length === 0) {
    return Object.freeze({
      mode: "simulation",
      dispatched: false,
      next_status: "paused_no_eligible_agent",
      selected_agent: null,
      reason: "NO_VERIFIED_FREE_ELIGIBLE_AGENT"
    });
  }
  // The safe starter configuration intentionally never reaches this branch:
  // live provider calls are disabled. A future approved dispatcher must be a
  // separate implementation with its own owner-authorized activation gate.
  return Object.freeze({
    mode: "simulation",
    dispatched: false,
    next_status: "queued",
    selected_agent: matches[0].agent_id,
    reason: "SIMULATION_ONLY_PROVIDER_CALLS_DISABLED"
  });
}

export function validateCheckpoint(checkpoint) {
  if (!isRecord(checkpoint)) return { valid: false, errors: ["CHECKPOINT_NOT_OBJECT"] };
  const errors = [];
  for (const key of ["schema_version", "task_id", "project", "status", "previous_agent", "next_action"]) {
    if (!nonEmpty(checkpoint[key])) errors.push(`REQUIRED:${key}`);
  }
  for (const key of ["completed_work", "remaining_work", "changed_files", "tests"]) {
    if (!Array.isArray(checkpoint[key])) errors.push(`ARRAY_REQUIRED:${key}`);
  }
  if (checkpoint.commit_sha != null && !/^[0-9a-f]{40}$/.test(checkpoint.commit_sha)) errors.push("COMMIT_SHA_INVALID");
  if (!["verified_free", "unverified", "quota_exhausted", "blocked"].includes(checkpoint.cost_status)) {
    errors.push("COST_STATUS_INVALID");
  }
  return { valid: errors.length === 0, errors };
}

export function appendAuditEvent(events, event) {
  if (!Array.isArray(events) || !isRecord(event) ||
      !nonEmpty(event.type) || !nonEmpty(event.actor) || !nonEmpty(event.task_id)) {
    throw new Error("AUDIT_EVENT_INVALID");
  }
  return Object.freeze([...events.map(item => structuredClone(item)), Object.freeze({
    ...structuredClone(event),
    at: event.at ?? new Date().toISOString()
  })]);
}
