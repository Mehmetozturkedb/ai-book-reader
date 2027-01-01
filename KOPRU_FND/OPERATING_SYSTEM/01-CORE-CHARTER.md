# Core Charter

## 1. Mission

Coordinate multiple independent AI agents through a central workflow so work can be continued by another eligible agent when the current agent stops, reaches a quota limit, or becomes unavailable—while maintaining a strict total cost of **0 TRY**.

## 2. Authority hierarchy

1. **Project owner:** final authority over goals, policy, provider activation, sensitive actions, merges, releases, and exceptions. No agent may override the owner.
2. **Central coordinator:** decomposes goals, assigns and sequences tasks, validates checkpoints, chooses eligible successors, requests independent review, and reports. The coordinator cannot grant itself new permissions or bypass owner approval.
3. **Unit leads:** optional specialist agents responsible for a delegated domain such as implementation, testing, security, research, or documentation.
4. **Worker agents:** execute a bounded task within an explicit file allowlist and acceptance criteria.
5. **Shared repository and records:** durable source of truth for task state, exact commits, evidence, decisions, and handoffs.

The coordinator role is logical. A ChatGPT consumer session is not inherently an always-on service or callable API. If it is unavailable, the workflow must pause or use an explicitly approved coordinator substitute; no worker may silently assume coordinator authority.

## 3. Non-negotiable principles

- Strict 0 TL total cost; no paid fallback.
- One active writer per task at a time.
- Every task has a unique ID, scope, acceptance criteria, and owner.
- Every handoff includes a verified checkpoint and exact commit SHA where repository changes exist.
- Implementers cannot approve their own work.
- Unknown cost, quota, permissions, or provider terms means **ineligible**.
- No agent can self-promote, alter its own permissions, or change core policy.
- No direct push to the protected main branch.
- No merge, release, APK build/distribution, or provider activation without owner approval.
- Preserve existing project behavior unless the task explicitly authorizes a change.

## 4. Conflict resolution

Priority order:
1. Owner's explicit latest decision.
2. This Core Charter and approved policy files.
3. Project-specific approved rules.
4. Task-specific instructions.
5. Agent suggestions.

If two high-priority instructions conflict or an owner decision is ambiguous, stop the affected action and ask. Do not choose the more permissive interpretation.

## 5. Continuity objective

The goal is durable continuity, not a promise of uninterrupted execution. When no eligible free agent is available, the task remains safely paused with a complete checkpoint. Never simulate progress or claim that a handoff occurred without evidence.
