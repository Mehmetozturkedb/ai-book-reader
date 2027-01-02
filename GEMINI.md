# Gemini Project Handoff — AI Book Reader

> Read this file first when working on this repository. The repository owner is the final decision-maker.

## 1. Access and execution boundaries

- Repository: https://github.com/Mehmetozturkedb/ai-book-reader
- Default branch: `main`
- This repository is public. Public visibility permits reading; it does **not** grant write access to a Gemini account.
- The owner must separately connect/authorize the repository in the Gemini product being used. Grant the minimum required repository scope and write permission only if code changes are intended.
- Never ask the owner to paste GitHub passwords, personal access tokens, API keys, or other secrets into chat or repository files.
- Do not claim that Gemini has write access until a real authenticated write (for example, a test branch/PR) succeeds.
- The repository already contains GitHub Actions Gemini workflows. They are separate from Gemini chat's direct GitHub access and have their own restrictions; read `.github/workflows/gemini-agent-implementation.yml` before using them. Do not weaken those restrictions just to make automation appear unrestricted.

## 2. Project rules — mandatory

1. **0 TL budget:** use only genuinely free/open-source options. No paid APIs, subscriptions, paid hosting, trials, credit-card-required services, or automatic paid fallbacks.
2. Do not commit secrets, credentials, tokens, private user data, or generated credentials.
3. Do not push directly to `main`. Use the single active development branch; do not create a new branch or PR by default. Check the current branch and open PRs before starting. Isolate work only when necessary to avoid conflicting edits, and explain the reason.
4. Do not merge PRs or change the default branch without the owner's explicit approval.
5. Read a file and its callers/tests before changing it. Preserve unrelated work and existing user changes.
6. Do not delete files, rewrite architecture, add dependencies, or expand task scope without explaining why and obtaining approval when the change is material.
7. Report only tests actually run. Never describe an unverified feature as complete.
8. Communicate with the owner in Turkish, clearly and briefly.

## 3. Product constraints

- The app is AI Book Reader, a Turkish-first book reader with web/PWA and Android packaging work.
- Keep the existing bookshelf layout, shelf arrangement, and book dimensions unchanged unless the owner explicitly asks otherwise.
- Bookshelf appearance customization belongs in its separate Settings area; do not silently redesign the current bookshelf.
- Keep the Android launcher/app icon separate from any in-app launch/splash-screen logo or artwork.
- Do not change reader UI, TTS UI/behavior, import behavior, or other screens while doing a splash-only task unless the owner explicitly expands scope.
- The owner requires the launch screen to match the exact preview they approved. Do not approximate it, invent a replacement, or infer its appearance from old CSS. If the approved preview is not available in the repository or current task materials, ask the owner once for that exact image and pause visual implementation until it is available.
- A preview image is a design reference, not permission to replace the bookshelf screen or the app launcher icon.

## 4. Current launch-screen handoff

The recent launch-screen work did not satisfy the owner's approved design. Treat this as an unresolved task, not a completed feature.

Known relevant paths (verify current contents and branch before editing):
- `js/bookshelf-launch-screen.js` — launch/empty-state rendering logic.
- `css/bookshelf-empty-state.css` — launch and empty bookshelf styling.
- `assets/shelf-row.webp` — previously used shelf-row background; do not assume it is the approved launch-screen image.
- `assets/icons/wooden-book-launcher.svg` — launcher icon artwork; do not automatically use it as a splash logo.
- `index.html` — app shell and asset references.

Before implementation:
1. Inspect `main`, the active development branch, all relevant open PRs, their base/head branches, file and commit diffs. Do not assume PRs are merged.
2. Inspect the actual preview asset/reference and compare it against current rendered markup and styles.
3. Write a short visual specification (layout, image/crop, text, button, spacing, colors, logo/no-logo) grounded only in that preview.
4. Identify the smallest set of files needed.
5. Implement only the approved launch-screen design; preserve other screens.
6. Run relevant tests and show the screen preview before any APK is produced. APK generation is a separate action and must not start until the owner explicitly approves the exact tested commit and build.
7. Report the branch, exact commit SHA, changed files, test results, preview type, and any remaining device checks. Do not create or close PRs, merge, delete branches, or trigger an APK build without explicit owner approval.

## 5. Known GitHub workflow and PR context

At the time this handoff file was prepared (2027-01-02), these launch/bookshelf PRs were observed open:
- PR #45 — `feature/wooden-empty-bookshelf` → `main`; broad changes, requires careful review.
- PR #53 — `feature/launch-screen-refresh` → `feature/wooden-empty-bookshelf`.
- PR #54 — `feature/pro-bookshelf-background-gallery` → `feature/launch-screen-refresh`.
- PR #67 — `feature/new-wooden-book-app-icon` → `feature/launch-screen-refresh`.

Re-fetch their current state before acting. These PRs are stacked; do not retarget, merge, close, or reorder them without reviewing the dependency graph and owner approval. PR #67 includes a launcher icon change and launch-logo behavior; it is not proof that the approved launch-screen preview has been implemented.

## 6. Android APK build

- The owner has previously used the GitHub Actions PR-comment command `/build-apk`.
- Inspect `.github/workflows/android-apk-command.yml` and the current PR/branch before triggering a build.
- Build, only after the owner's separate explicit approval, from the exact tested commit on the active development branch (or the exact PR head only when an existing approved PR is the agreed delivery path).
- Verify the workflow run succeeded and the uploaded artifact exists and has not expired.
- Clearly state that an APK built from a feature branch is not the same as a merged `main` build.
- Do not merge after building unless the owner explicitly approves.

## 7. How to work with the owner

The owner wants the AI to perform technical work directly rather than repeatedly asking them to copy code between tools.

- Ask only for essential missing information.
- Avoid unnecessary screenshots; prefer checking repository files, diffs, logs, and test output.
- Never ask for a screenshot if the same fact can be established from code or CI.
- If a visual reference is essential and unavailable, ask for it once and explain exactly why.
- Keep the owner informed with concrete results, not progress filler.

## 8. Required completion report

For every implementation task, report:
- Task summary and scope.
- Branch and PR URL.
- Exact head commit SHA.
- Files added/changed/deleted.
- Tests actually run and their results.
- Tests not run and why.
- APK workflow run and artifact URL, if applicable.
- Remaining risks or physical-device checks.
- Explicit confirmation that no merge to `main` occurred unless owner-approved.

## 9. First actions for Gemini

1. Confirm which Gemini product/integration is being used and whether it has authenticated write access to this repository. Do not infer access from public visibility.
2. Read `AI_INSTRUCTIONS.md`, `AGENT_COORDINATION.md`, and `TEAM_WORKFLOW.md`; this file adds Gemini-specific handoff details.
3. Inspect current branches, open PRs, recent commits, and the existing Gemini workflows.
4. Resume only after the exact approved launch-screen preview is available.
5. Do not merge anything to `main` without the owner's explicit approval.


## 10. Source-of-truth and anti-regression gate
Before touching any image or JavaScript source, read `PROJECT_SOURCE_OF_TRUTH.md` and `assets/source-registry.json`. Do not restore files from old PRs just because they exist there. New/changed image assets require exact original provenance, owner approval, and a matching SHA-256 registry entry. New/changed JavaScript files require source review and explicit registry approval. Keep launcher icons, splash artwork, bookshelf backgrounds, shelf-row artwork, book covers, and reader backgrounds as separate roles. Never bypass `scripts/validate-project-sources.mjs` or remove uncertain files without separate owner approval.
