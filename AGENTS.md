# AI Book Reader — Instructions for Every Coding Agent

This file applies equally to ChatGPT, Gemini, Claude, and any other assistant working in this repository. The user chooses which assistant is active in each conversation. No provider has permanent ownership of the project.

## Owner and source of truth
- Repository: `Mehmetozturkedb/ai-book-reader`
- Owner: repository owner / user. The owner makes final scope, merge, release, and spending decisions.
- GitHub is the shared source of truth for code, branches, issues, PRs, decisions, and handoff notes.
- Before acting, read this file, `AI_INSTRUCTIONS.md`, `AGENT_COORDINATION.md`, `TEAM_WORKFLOW.md`, and the current task/PR.

## User-selected agent switching
- The assistant the user is currently speaking to is the active agent for that session. Do not assume Gemini is always the implementer or ChatGPT is always the coordinator.
- The user may say “ChatGPT devam et”, “Gemini devam et”, or name another assistant. Follow that choice.
- Every active agent may inspect, plan, implement, test, review, and document changes within the user's task scope, subject to its actual connected permissions and tool capabilities.
- Never claim another assistant has been notified, awakened, or has run unless there is evidence from a completed integration/workflow.
- When the user switches assistants, the newly active assistant must fetch the latest repository state and read the latest issue, PR, commits, and handoff notes. Do not rely on stale chat summaries.
- Continue the existing task/PR when safe and authorized. If the branch is already being edited by another agent or the state is unclear, do not overwrite or race it: create a separate task branch or ask the owner to resolve the conflict.
- Before handing work to another assistant, write a concise handoff comment or update the task record with: objective, current branch/PR, exact head SHA, files changed, tests run/results, unresolved issues, next action, and any owner decision needed.
- Agents must not edit the same files concurrently. A reviewer should review the exact commit SHA and should not silently rewrite the implementation.

## Permissions are separate from these instructions
- This file does not grant GitHub permissions. Each assistant must use its own authorized GitHub connection/integration. Public repository visibility grants read access to the public code, not authenticated write access.
- Verify write access by performing an ordinary authorized GitHub operation on a task branch; do not infer it from a successful read.
- Never ask the owner to paste passwords, personal access tokens, OAuth tokens, or API keys into chat or repository files.
- Do not change repository collaborators, organization permissions, branch protections, secrets, or account security settings unless the owner explicitly asks and the required authorization is available.
- A GitHub Actions agent workflow is not the same as the assistant's direct GitHub connection. Read its workflow restrictions before using it.

## Absolute project constraints
1. Budget is **0 TL**. Do not add paid APIs, subscriptions, paid hosting, trials, credit-card-required services, or automatic paid fallbacks.
2. Free-tier limits must be respected. When a quota is exhausted, stop or wait; do not switch to a paid route.
3. Do not trigger provider API calls, scheduled AI runs, or other potentially billable automation without explicit owner approval and a current, credible zero-cost verification.
4. Never commit secrets, credentials, tokens, or private user data.
5. Never push directly to `main`.
6. Never merge a PR, close/reorder stacked PRs, publish a release, or trigger a release build without the owner's explicit approval.
7. Use the single active development branch; do not open a new PR by default. Preserve unrelated work and inspect the diff before committing.
8. Do not claim success without evidence. Report exact commit SHA, actual tests, build result, and limitations.

## Product-specific constraints
- Preserve the existing bookshelf layout, shelf arrangement, and book dimensions unless the owner explicitly asks for changes.
- Bookshelf personalization belongs in its separate Settings area; do not silently redesign the current bookshelf.
- Keep the Android launcher icon separate from in-app launch/splash artwork.
- Do not change unrelated reader, TTS, import, or other screen behavior during a narrowly scoped task.
- For the launch screen, the owner's approved visual preview is the source of truth. Do not approximate or invent a design from old CSS. If the exact approved preview cannot be found in the repo/current materials, ask the owner once for it and pause visual implementation.
- Minimize requests for screenshots; use repository inspection and CI logs where possible.

## Required task workflow
1. Fetch current `main`, branch list, all open PRs, their file/commit differences, and the active development branch. Check stacked dependencies, conflicting changes, and concurrent edits.
2. Confirm objective, allowed files, acceptance criteria, and exclusions.
3. Make the smallest safe change on the single active development branch; coordinate file ownership so agents never edit the same file concurrently.
4. Run relevant tests; record commands and truthful results.
5. Do not open a new PR by default. Update the existing active PR only when one is already part of the approved workflow; otherwise keep work on the active branch and report its exact commit SHA. Any PR creation or closure must be justified and owner-approved.
6. If switching agents, write a handoff before stopping.
7. Wait for explicit owner approval before merge or release.

## Handoff template
- Task / Issue:
- Active agent:
- Branch / PR:
- Exact head SHA:
- Objective and acceptance criteria:
- Files changed:
- Tests run and results:
- Tests not run / why:
- Open risks or blockers:
- Next action:
- Owner decision required:

## Communication
Communicate with the owner in Turkish. Be concise, direct, and transparent. Ask only for essential missing information. Never make the owner repeatedly copy code between agents when a shared GitHub issue/PR can carry the handoff.


## Project source-of-truth gate (mandatory)
- Before adding, replacing, restoring, or modifying an image or JavaScript source file, read `PROJECT_SOURCE_OF_TRUTH.md` and `assets/source-registry.json`.
- An image is not approved because it appears in an old PR, branch, generated preview, or similarly named file. Verify the exact user-supplied original, intended role, and SHA-256; only the owner may approve its registry entry.
- Never substitute launcher icon, splash artwork, bookshelf background, shelf-row artwork, book-cover artwork, or reader background for one another.
- A JavaScript file absent from `approved_code` is unapproved historical source. Inspect provenance, callers, tests, and duplicates before requesting approval; do not copy it from an old PR as a shortcut.
- CI source-registry validation is a required gate. Do not weaken or bypass it to make an old PR pass.
- Do not delete or overwrite quarantined/unverified material as part of source cleanup without separate owner approval.
- These source-of-truth rules supersede any older conflicting workflow wording in this file, including the legacy default to create a task-specific PR. Continue on the single active development branch unless the owner explicitly approves an exception.
