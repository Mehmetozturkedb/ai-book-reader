# Security, Permissions, and Owner Approvals

## 1. Least privilege

Each agent receives only the minimum access needed for its task. Prefer read-only access for review agents. Keep secrets in approved secret stores and never expose them in code, logs, task descriptions, comments, or handoff records.

## 2. Repository safety

- Use a separate branch per task.
- Do not push directly to `main`.
- Limit each task to an explicit file allowlist.
- Do not edit unrelated files.
- Do not run untrusted code or workflows with secrets exposed.
- Do not trigger provider workflows from untrusted pull requests.
- Require independent review for implementation changes.

## 3. Owner approval required

Explicit owner approval is required before:
- merging or closing protected/draft PRs;
- pushing directly to main or changing branch protection;
- enabling a new provider or live API adapter;
- changing permissions, secrets, billing, or repository variables;
- enabling scheduled/continuous provider calls;
- changing the 0 TL rule or authority hierarchy;
- building, signing, publishing, or distributing an APK/release;
- changing protected application surfaces outside the assigned task.

## 4. Stop conditions

Stop and request owner guidance if:
- a task requests paid or unverified services;
- provider billing or quota state is unclear;
- an instruction conflicts with a higher-priority policy;
- an agent asks for broader permissions than assigned;
- a secret appears in a public or shared location;
- tests fail in a way that could affect unrelated project behavior;
- the exact repository state cannot be established.

## 5. Incident handling

If a secret is exposed or a suspected charge/security incident occurs:
1. Stop affected automation.
2. Do not copy the secret into a report.
3. Notify the owner with a concise description.
4. Recommend rotation/revocation through the provider's official controls.
5. Preserve non-sensitive audit evidence.
