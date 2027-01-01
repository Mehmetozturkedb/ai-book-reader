import test from "node:test";
import assert from "node:assert/strict";
import { createGitHubIssueStore } from "../github-issue-store.mjs";

function fakeClient() {
  const issues = new Map();
  const comments = new Map();
  let nextIssue = 1;
  let nextComment = 1;
  return {
    issues: {
      async create(input) {
        const number = nextIssue++;
        const issue = { number, title: input.title, body: input.body, html_url: `https://example.test/issues/${number}` };
        issues.set(number, issue);
        comments.set(number, []);
        return { data: issue };
      },
      async get({ issue_number }) {
        const issue = issues.get(issue_number);
        if (!issue) throw new Error("NOT_FOUND");
        return { data: issue };
      },
      async createComment({ issue_number, body }) {
        const comment = { id: nextComment++, body, html_url: "https://example.test/comment" };
        comments.get(issue_number).push(comment);
        return { data: comment };
      },
      async listComments({ issue_number, per_page, page }) {
        const all = comments.get(issue_number) ?? [];
        return { data: all.slice((page - 1) * per_page, page * per_page) };
      },
      async listForRepo({ per_page, page }) {
        const all = [...issues.values()];
        return { data: all.slice((page - 1) * per_page, page * per_page) };
      }
    }
  };
}

const task = {
  task_id: "KOPRU-LEDGER-001",
  title: "Persist shared handoff",
  project: "AI Book Reader",
  status: "approved",
  allowed_files: ["KOPRU_FND/engine/**"]
};

test("creates and finds a task issue", async () => {
  const client = fakeClient();
  const store = createGitHubIssueStore({ client, owner: "owner", repo: "repo" });
  const created = await store.createTask(task);
  assert.equal(created.issue_number, 1);
  const found = await store.findTaskById(task.task_id);
  assert.equal(found.task.title, task.title);
});

test("appends and reads checkpoint and audit records", async () => {
  const client = fakeClient();
  const store = createGitHubIssueStore({ client, owner: "owner", repo: "repo" });
  const { issue_number } = await store.createTask(task);
  await store.appendCheckpoint(issue_number, {
    task_id: task.task_id, status: "handoff_pending",
    previous_agent: "gemini", next_action: "Continue tests",
    completed_work: ["Engine tests"], remaining_work: ["Review adapter"]
  });
  await store.appendAuditEvent(issue_number, {
    task_id: task.task_id, type: "checkpoint_saved", actor: "coordinator"
  });
  const loaded = await store.readTask(issue_number);
  assert.equal(loaded.checkpoints.length, 1);
  assert.equal(loaded.audit_events.length, 1);
  assert.equal(loaded.checkpoints[0].next_action, "Continue tests");
});

test("rejects duplicate task IDs", async () => {
  const client = fakeClient();
  const store = createGitHubIssueStore({ client, owner: "owner", repo: "repo" });
  await store.createTask(task);
  await assert.rejects(store.createTask(task), /TASK_ALREADY_EXISTS/);
});

test("rejects secrets and credentials in records", async () => {
  const client = fakeClient();
  const store = createGitHubIssueStore({ client, owner: "owner", repo: "repo" });
  await assert.rejects(
    store.createTask({ ...task, api_key: "do-not-store" }),
    /SENSITIVE_FIELD_FORBIDDEN/
  );
});

test("refuses to append a checkpoint to a different task issue", async () => {
  const client = fakeClient();
  const store = createGitHubIssueStore({ client, owner: "owner", repo: "repo" });
  const { issue_number } = await store.createTask(task);
  await assert.rejects(
    store.appendCheckpoint(issue_number, { task_id: "OTHER", status: "checkpointed" }),
    /TASK_ISSUE_MISMATCH/
  );
});

test("rejects missing client interface", () => {
  assert.throws(() => createGitHubIssueStore({ client: {}, owner: "owner", repo: "repo" }), /GITHUB_CLIENT_INTERFACE_REQUIRED/);
});
