const RECORD_MARKER = "<!-- KOPRU_FND_RECORD_V1 -->";
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

function assertSafePayload(value, path = "record") {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertSafePayload(item, `${path}[${index}]`));
    return;
  }
  if (!isRecord(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (/(^|_)(secret|token|password|credential|private_key|api_key)($|_)/i.test(key)) {
      throw new Error(`SENSITIVE_FIELD_FORBIDDEN: ${path}.${key}`);
    }
    assertSafePayload(child, `${path}.${key}`);
  }
}

function encodeRecord(kind, record) {
  assertSafePayload(record);
  return `${RECORD_MARKER}\n<!-- KOPRU_FND_KIND:${kind} -->\n\`\`\`json\n${JSON.stringify(record, null, 2)}\n\`\`\``;
}

function decodeRecord(body, expectedKind) {
  if (typeof body !== "string" || !body.includes(RECORD_MARKER)) return null;
  const kindMarker = `<!-- KOPRU_FND_KIND:${expectedKind} -->`;
  if (!body.includes(kindMarker)) return null;
  const match = body.match(/\`\`\`json\s*\n([\s\S]*?)\n\`\`\`/);
  if (!match) throw new Error("GITHUB_RECORD_MALFORMED: JSON block missing");
  let value;
  try { value = JSON.parse(match[1]); }
  catch { throw new Error("GITHUB_RECORD_MALFORMED: invalid JSON"); }
  if (!isRecord(value)) throw new Error("GITHUB_RECORD_MALFORMED: record must be an object");
  assertSafePayload(value);
  return value;
}

/**
 * Append-only GitHub Issues ledger.
 *
 * Inject an Octokit-compatible client with issues.create/get/createComment/
 * listComments/listForRepo methods. This module contains no credentials and
 * does not instantiate a client or make implicit network calls.
 */
export function createGitHubIssueStore({ client, owner, repo, label = "kopru-fnd-task" } = {}) {
  if (!client?.issues || !["create", "get", "createComment", "listComments", "listForRepo"]
      .every(method => typeof client.issues[method] === "function")) {
    throw new Error("GITHUB_CLIENT_INTERFACE_REQUIRED");
  }
  if (typeof owner !== "string" || !owner.trim() ||
      typeof repo !== "string" || !repo.trim()) throw new Error("GITHUB_REPOSITORY_REQUIRED");

  const context = { owner, repo };

  return Object.freeze({
    async createTask(task) {
      if (!isRecord(task) || typeof task.task_id !== "string" || !task.task_id.trim()) {
        throw new Error("TASK_ID_REQUIRED");
      }
      const existing = await this.findTaskById(task.task_id);
      if (existing) throw new Error("TASK_ALREADY_EXISTS");
      const created = await client.issues.create({
        ...context,
        title: `[KÖPRÜ ${task.task_id}] ${String(task.title ?? "Untitled task").slice(0, 180)}`,
        body: encodeRecord("task", task),
        labels: [label]
      });
      if (!created?.data?.number) throw new Error("GITHUB_TASK_CREATE_FAILED");
      return Object.freeze({ issue_number: created.data.number, html_url: created.data.html_url ?? null });
    },

    async findTaskById(taskId) {
      if (typeof taskId !== "string" || !taskId.trim()) throw new Error("TASK_ID_REQUIRED");
      let page = 1;
      while (true) {
        const response = await client.issues.listForRepo({
          ...context, state: "all", per_page: 100, page
        });
        const issues = response?.data;
        if (!Array.isArray(issues)) throw new Error("GITHUB_ISSUE_LIST_FAILED");
        for (const issue of issues) {
          if (issue.pull_request) continue;
          const record = decodeRecord(issue.body, "task");
          if (record?.task_id === taskId) {
            return Object.freeze({ issue_number: issue.number, html_url: issue.html_url ?? null, task: record });
          }
        }
        if (issues.length < 100) return null;
        page += 1;
      }
    },

    async appendCheckpoint(issueNumber, checkpoint) {
      if (!Number.isSafeInteger(issueNumber) || issueNumber < 1) throw new Error("ISSUE_NUMBER_INVALID");
      if (!isRecord(checkpoint) || typeof checkpoint.task_id !== "string" || !checkpoint.task_id.trim()) {
        throw new Error("CHECKPOINT_INVALID");
      }
      const issue = await client.issues.get({ ...context, issue_number: issueNumber });
      const task = decodeRecord(issue?.data?.body, "task");
      if (!task || task.task_id !== checkpoint.task_id) throw new Error("TASK_ISSUE_MISMATCH");
      const created = await client.issues.createComment({
        ...context, issue_number: issueNumber, body: encodeRecord("checkpoint", checkpoint)
      });
      if (!created?.data?.id) throw new Error("GITHUB_CHECKPOINT_APPEND_FAILED");
      return Object.freeze({ comment_id: created.data.id, html_url: created.data.html_url ?? null });
    },

    async appendAuditEvent(issueNumber, event) {
      if (!Number.isSafeInteger(issueNumber) || issueNumber < 1) throw new Error("ISSUE_NUMBER_INVALID");
      if (!isRecord(event) || typeof event.task_id !== "string" || !event.task_id.trim()) {
        throw new Error("AUDIT_EVENT_INVALID");
      }
      const issue = await client.issues.get({ ...context, issue_number: issueNumber });
      const task = decodeRecord(issue?.data?.body, "task");
      if (!task || task.task_id !== event.task_id) throw new Error("TASK_ISSUE_MISMATCH");
      const created = await client.issues.createComment({
        ...context, issue_number: issueNumber, body: encodeRecord("audit", event)
      });
      if (!created?.data?.id) throw new Error("GITHUB_AUDIT_APPEND_FAILED");
      return Object.freeze({ comment_id: created.data.id, html_url: created.data.html_url ?? null });
    },

    async readTask(issueNumber) {
      if (!Number.isSafeInteger(issueNumber) || issueNumber < 1) throw new Error("ISSUE_NUMBER_INVALID");
      const issue = await client.issues.get({ ...context, issue_number: issueNumber });
      const task = decodeRecord(issue?.data?.body, "task");
      if (!task) throw new Error("GITHUB_TASK_RECORD_NOT_FOUND");

      const checkpoints = [];
      const auditEvents = [];
      let page = 1;
      while (true) {
        const response = await client.issues.listComments({
          ...context, issue_number: issueNumber, per_page: 100, page
        });
        const comments = response?.data;
        if (!Array.isArray(comments)) throw new Error("GITHUB_COMMENTS_LIST_FAILED");
        for (const comment of comments) {
          const checkpoint = decodeRecord(comment.body, "checkpoint");
          const audit = decodeRecord(comment.body, "audit");
          if (checkpoint) checkpoints.push({ id: comment.id, ...checkpoint });
          if (audit) auditEvents.push({ id: comment.id, ...audit });
        }
        if (comments.length < 100) break;
        page += 1;
      }
      return Object.freeze({
        task: Object.freeze(task),
        checkpoints: Object.freeze(checkpoints),
        audit_events: Object.freeze(auditEvents)
      });
    }
  });
}
