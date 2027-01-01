import {
  assertZeroCostPolicy,
  createTask,
  transitionTask,
  planDispatch,
  appendAuditEvent
} from "./core.mjs";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = value => typeof value === "string" && value.trim().length > 0;

function normalizeState(data) {
  if (!isRecord(data)) throw new Error("STORE_DATA_INVALID");
  for (const key of ["tasks", "checkpoints", "audit_events"]) {
    if (!Array.isArray(data[key])) throw new Error(`STORE_COLLECTION_INVALID:${key}`);
  }
  return {
    tasks: data.tasks.map(item => structuredClone(item)),
    checkpoints: data.checkpoints.map(item => structuredClone(item)),
    audit_events: data.audit_events.map(item => structuredClone(item))
  };
}

/**
 * Provider-free task manager.
 *
 * Store contract:
 *   load() -> { revision: non-negative integer, data: { tasks, checkpoints, audit_events } }
 *   save(data, { expectedRevision }) -> { revision: next integer }
 *
 * The manager serializes its own writes and uses optimistic revision checks.
 * It never contacts providers or starts a worker.
 */
export function createTaskManager({
  store,
  agents = [],
  rules,
  operatingSystemVersion,
  policyVersion,
  ownerActorId = "project_owner",
  now = () => new Date().toISOString()
} = {}) {
  if (!store || typeof store.load !== "function" || typeof store.save !== "function") {
    throw new Error("PERSISTENCE_ADAPTER_REQUIRED");
  }
  assertZeroCostPolicy(rules);
  if (!nonEmpty(operatingSystemVersion) || !nonEmpty(policyVersion)) {
    throw new Error("POLICY_SNAPSHOT_REQUIRED");
  }
  if (!nonEmpty(ownerActorId) || typeof now !== "function") throw new Error("MANAGER_CONFIG_INVALID");

  let snapshot = null;
  let pending = Promise.resolve();

  async function initialize() {
    if (snapshot) return snapshot;
    const loaded = await store.load();
    if (!isRecord(loaded) || !Number.isSafeInteger(loaded.revision) || loaded.revision < 0) {
      throw new Error("STORE_SNAPSHOT_INVALID");
    }
    snapshot = { revision: loaded.revision, data: normalizeState(loaded.data) };
    return snapshot;
  }

  async function persist(mutator) {
    const operation = pending.then(async () => {
      await initialize();
      const nextData = normalizeState(mutator(structuredClone(snapshot.data)));
      const result = await store.save(nextData, { expectedRevision: snapshot.revision });
      if (!isRecord(result) || !Number.isSafeInteger(result.revision) || result.revision <= snapshot.revision) {
        throw new Error("STORE_REVISION_INVALID");
      }
      snapshot = { revision: result.revision, data: nextData };
      return structuredClone(snapshot.data);
    });
    pending = operation.catch(() => {});
    return operation;
  }

  async function read() {
    await pending;
    await initialize();
    return structuredClone(snapshot.data);
  }

  function findTask(data, taskId) {
    const task = data.tasks.find(item => item.task_id === taskId);
    if (!task) throw new Error("TASK_NOT_FOUND");
    return task;
  }

  return Object.freeze({
    async create(input) {
      if (!isRecord(input) || !nonEmpty(input.task_id)) throw new Error("TASK_ID_REQUIRED");
      return persist(data => {
        if (data.tasks.some(item => item.task_id === input.task_id)) throw new Error("TASK_ALREADY_EXISTS");
        const at = now();
        const task = createTask({ ...input, created_at: at }, {
          operatingSystemVersion, policyVersion
        });
        data.tasks.push(task);
        data.audit_events = appendAuditEvent(data.audit_events, {
          task_id: task.task_id, type: "task_created", actor: ownerActorId, at
        });
        return data;
      });
    },

    async approve(taskId, { actor } = {}) {
      if (actor !== ownerActorId) throw new Error("OWNER_APPROVAL_REQUIRED");
      return persist(data => {
        const task = findTask(data, taskId);
        const updated = transitionTask(task, "approved", { actor, note: "Owner approved task", at: now() });
        data.tasks = data.tasks.map(item => item.task_id === taskId ? updated : item);
        data.audit_events = appendAuditEvent(data.audit_events, {
          task_id: taskId, type: "task_approved", actor, at: now()
        });
        return data;
      });
    },

    async enqueue(taskId, { actor } = {}) {
      if (!nonEmpty(actor)) throw new Error("ACTOR_REQUIRED");
      return persist(data => {
        const task = findTask(data, taskId);
        const updated = transitionTask(task, "queued", { actor, note: "Added to task queue", at: now() });
        data.tasks = data.tasks.map(item => item.task_id === taskId ? updated : item);
        data.audit_events = appendAuditEvent(data.audit_events, {
          task_id: taskId, type: "task_queued", actor, at: now()
        });
        return data;
      });
    },

    async previewDispatch(taskId) {
      const data = await read();
      const task = findTask(data, taskId);
      const plan = planDispatch(task, agents, rules);
      await persist(next => {
        next.audit_events = appendAuditEvent(next.audit_events, {
          task_id: taskId,
          type: "dispatch_previewed",
          actor: ownerActorId,
          outcome: plan.reason,
          candidate_agent: plan.selected_agent,
          mode: plan.mode,
          at: now()
        });
        return next;
      });
      return Object.freeze({ ...plan });
    },

    async get(taskId) {
      const data = await read();
      return structuredClone(findTask(data, taskId));
    },

    async list() {
      const data = await read();
      return Object.freeze(data.tasks.map(item => structuredClone(item)));
    },

    async history(taskId) {
      const data = await read();
      findTask(data, taskId);
      return Object.freeze({
        checkpoints: data.checkpoints.filter(item => item.task_id === taskId).map(item => structuredClone(item)),
        audit_events: data.audit_events.filter(item => item.task_id === taskId).map(item => structuredClone(item))
      });
    },

    async status() {
      const data = await read();
      const counts = Object.fromEntries(["proposed", "approved", "queued", "running", "completed", "paused_quota", "paused_cost_unknown", "paused_no_eligible_agent", "needs_owner_decision"].map(state => [state, 0]));
      for (const task of data.tasks) counts[task.status] = (counts[task.status] ?? 0) + 1;
      return Object.freeze({
        revision: snapshot.revision,
        total_tasks: data.tasks.length,
        counts: Object.freeze(counts),
        provider_calls_enabled: false,
        simulation_mode: true
      });
    }
  });
}
