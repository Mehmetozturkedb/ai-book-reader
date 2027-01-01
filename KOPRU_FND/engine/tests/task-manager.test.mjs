import test from "node:test";
import assert from "node:assert/strict";
import { createTaskManager } from "../task-manager.mjs";
import { assertZeroCostPolicy } from "../core.mjs";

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

function memoryStore() {
  let revision = 0;
  let data = { tasks: [], checkpoints: [], audit_events: [] };
  return {
    async load() { return { revision, data: structuredClone(data) }; },
    async save(next, { expectedRevision }) {
      if (expectedRevision !== revision) throw new Error("STALE_REVISION");
      data = structuredClone(next);
      revision += 1;
      return { revision };
    }
  };
}

const taskInput = {
  task_id: "TASK-100",
  project: "AI Book Reader",
  title: "Add task dashboard service",
  role: "implementer",
  branch: "feature/task-dashboard-service",
  acceptance_criteria: ["Task is persisted", "Provider calls remain disabled"],
  allowed_files: ["KOPRU_FND/engine/**"],
  required_capabilities: ["javascript"]
};

function manager(overrides = {}) {
  return createTaskManager({
    store: memoryStore(), rules, agents: [],
    operatingSystemVersion: "1.0.0", policyVersion: "1.0",
    now: () => "2027-01-01T00:00:00.000Z",
    ...overrides
  });
}

test("creates tasks as proposed and records audit event", async () => {
  const m = manager();
  const result = await m.create(taskInput);
  assert.equal(result.tasks[0].status, "proposed");
  assert.equal(result.audit_events[0].type, "task_created");
});

test("requires explicit owner actor to approve", async () => {
  const m = manager();
  await m.create(taskInput);
  await assert.rejects(m.approve("TASK-100", { actor: "worker-agent" }), /OWNER_APPROVAL_REQUIRED/);
  const approved = await m.approve("TASK-100", { actor: "project_owner" });
  assert.equal(approved.tasks[0].status, "approved");
});

test("queues only an approved task", async () => {
  const m = manager();
  await m.create(taskInput);
  await assert.rejects(m.enqueue("TASK-100", { actor: "coordinator" }), /ILLEGAL_TRANSITION/);
  await m.approve("TASK-100", { actor: "project_owner" });
  const queued = await m.enqueue("TASK-100", { actor: "coordinator" });
  assert.equal(queued.tasks[0].status, "queued");
});

test("dispatch preview never calls a provider and pauses without eligible free agent", async () => {
  const m = manager();
  await m.create(taskInput);
  await m.approve("TASK-100", { actor: "project_owner" });
  await m.enqueue("TASK-100", { actor: "coordinator" });
  const plan = await m.previewDispatch("TASK-100");
  assert.equal(plan.dispatched, false);
  assert.equal(plan.next_status, "paused_no_eligible_agent");
  assert.equal(plan.reason, "NO_VERIFIED_FREE_ELIGIBLE_AGENT");
  const status = await m.status();
  assert.equal(status.provider_calls_enabled, false);
  assert.equal(status.simulation_mode, true);
});

test("rejects duplicate task IDs", async () => {
  const m = manager();
  await m.create(taskInput);
  await assert.rejects(m.create(taskInput), /TASK_ALREADY_EXISTS/);
});

test("rejects invalid zero-cost rules", () => {
  assert.throws(() => manager({ rules: { ...rules, budget: { ...rules.budget, max_total_cost: 1 } } }), /ZERO_COST_POLICY_INVALID/);
});

test("serializes concurrent manager writes and reports counts", async () => {
  const m = manager();
  await Promise.all([
    m.create(taskInput),
    m.create({ ...taskInput, task_id: "TASK-101", title: "Second task" })
  ]);
  const status = await m.status();
  assert.equal(status.total_tasks, 2);
  assert.equal(status.counts.proposed, 2);
});
