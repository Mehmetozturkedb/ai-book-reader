import test from "node:test";
import assert from "node:assert/strict";
import {
  assertZeroCostPolicy, createTask, transitionTask, eligibleAgents,
  planDispatch, validateCheckpoint, appendAuditEvent
} from "../core.mjs";

const rules = {
  budget: {
    currency: "TRY", max_total_cost: 0, paid_api_allowed: false,
    paid_subscription_allowed: false, paid_fallback_allowed: false,
    credit_card_required_services_allowed: false, unknown_cost_blocks_dispatch: true
  },
  execution: {
    direct_push_to_main: false, max_active_writers_per_task: 1,
    simulation_mode: true, provider_calls_enabled: false
  }
};
const taskInput = {
  task_id: "KOPRU-TEST-001", project: "AI Book Reader", title: "Test task",
  role: "implementation", branch: "feature/kopru-test",
  acceptance_criteria: ["A testable result exists"],
  allowed_files: ["KOPRU_FND/engine/**"]
};
const task = () => createTask(taskInput, { operatingSystemVersion: "1.0.0", policyVersion: "1.0" });

test("accepts strict zero-cost simulation policy", () => {
  assert.equal(assertZeroCostPolicy(rules), true);
});

test("rejects any paid fallback", () => {
  assert.throws(() => assertZeroCostPolicy({
    ...rules, budget: { ...rules.budget, paid_fallback_allowed: true }
  }), /ZERO_COST_POLICY_INVALID/);
});

test("creates a task with policy snapshot", () => {
  const created = task();
  assert.equal(created.status, "proposed");
  assert.equal(created.operating_system_version, "1.0.0");
  assert.equal(created.policy_version, "1.0");
});

test("rejects main branch task assignment", () => {
  assert.throws(() => createTask({ ...taskInput, branch: "main" }, {
    operatingSystemVersion: "1.0.0", policyVersion: "1.0"
  }), /MAIN_BRANCH_FORBIDDEN/);
});

test("rejects illegal lifecycle transition", () => {
  assert.throws(() => transitionTask(task(), "running", { actor: "coordinator" }), /ILLEGAL_TRANSITION/);
});

test("requires explicit verified free eligibility and capabilities", () => {
  const agents = [
    { agent_id: "candidate", enabled: false, dispatch_eligible: false, cost_status: "unverified", mode: "api_free_tier", capabilities: ["coding"] },
    { agent_id: "manual", enabled: true, dispatch_eligible: true, cost_status: "verified_free", mode: "manual_consumer", capabilities: ["coding"] },
    { agent_id: "local", enabled: true, dispatch_eligible: true, cost_status: "verified_free", mode: "local_model", capabilities: ["coding", "testing"] }
  ];
  assert.deepEqual(eligibleAgents(agents, ["coding"]), [agents[2]]);
});

test("simulation pauses when no eligible free agent exists", () => {
  const queued = transitionTask(transitionTask(task(), "approved", { actor: "owner" }), "queued", { actor: "coordinator" });
  const plan = planDispatch(queued, [], rules);
  assert.equal(plan.dispatched, false);
  assert.equal(plan.next_status, "paused_no_eligible_agent");
  assert.equal(plan.reason, "NO_VERIFIED_FREE_ELIGIBLE_AGENT");
});

test("validates checkpoint and commit SHA", () => {
  const checkpoint = {
    schema_version: "1.0", task_id: "KOPRU-1", project: "AI Book Reader",
    status: "checkpointed", previous_agent: "coordinator",
    completed_work: [], remaining_work: ["Implement persistence"], changed_files: [],
    tests: [], commit_sha: "a".repeat(40), cost_status: "unverified",
    next_action: "Continue implementation"
  };
  assert.equal(validateCheckpoint(checkpoint).valid, true);
  assert.equal(validateCheckpoint({ ...checkpoint, commit_sha: "bad" }).valid, false);
});

test("audit events are appended without mutating the original list", () => {
  const before = [];
  const after = appendAuditEvent(before, { type: "task_created", actor: "owner", task_id: "KOPRU-1" });
  assert.equal(before.length, 0);
  assert.equal(after.length, 1);
});
