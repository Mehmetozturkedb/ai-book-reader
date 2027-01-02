# Historical PR and source-conflict audit — 2027-01-02

## Scope and safety
This is an inventory of the 44 open PRs found in `Mehmetozturkedb/ai-book-reader` during this audit. It is not an approval to merge, close, retarget, delete, or build. No PR was changed and no historical file was deleted.

## Confirmed conflict groups

### Launch screen / launch assets — do not combine blindly
- **#72** (`integration/launch-preview-verified` → `main`): adds `js/launch-screen.js`, `css/launch-screen.css`, `assets/logos/launch-logo.svg`, quote data, and CI preview capture.
- **#66** (`fix/launch-no-logo-author-and-background` → `feature/wooden-empty-bookshelf`): changes `js/bookshelf-launch-screen.js`, `css/bookshelf-empty-state.css`, `assets/config/launch-config.json`, `assets/logos/launch-logo.svg`, and a launch background JPG.
- **#67** (`feature/new-wooden-book-app-icon` → `feature/launch-screen-refresh`): changes launcher icon assets, `manifest.json`, native icon binaries, and launch-screen tests. It explicitly treats launcher icon and splash art as separate roles.
- **#69** (`feature/dvm-launch-assets` → `integration/verified`): adds a second, unfinished launch-asset manager in `js/launch-assets.js` and `assets/config/launch-assets.json`.
- **#53** (`feature/launch-screen-refresh` → `feature/wooden-empty-bookshelf`): modifies the shared launch CSS/JS and also import code.
- **#45** is the broad base bookshelf PR; #53 and #66 depend on its branch. #54 and #67 are stacked on #53. #72 instead targets `main`. #69 targets another integration branch.
- These are not one clean linear history. Their bases and implementations differ. The generated SVG in #72 is not verified as the exact user-uploaded open-book image; the JPG in #66 is not verified as the exact original background. Neither is approved by this audit.

### Bookshelf implementation — overlapping implementations
- **#26 and #32** contain the same broad bookshelf foundation and both change `index.html`, `css/style.css`, `js/app.js`, `js/bookshelf-moon-redesign.js`, `js/bookshelf-ui.js`, `js/library.js`, parser/TTS, native Android files, and image/icon assets.
- **#34, #36, #37, #39, #40, #41, #42** continue to touch overlapping bookshelf files, notably `index.html`, `css/style.css`, `js/app.js`, and/or `js/bookshelf-moon-redesign.js`. #37 additionally introduces `assets/shelf-row.webp`.
- **#14, #25, #31** also modify bookshelf UI/library/controller files. These should be treated as candidate features against one chosen implementation, not merged as independent whole branches.
- The same `js/app.js` path appears throughout many PRs. Since it is absent from the inspected integration branch while `index.html` references it, selecting a version by PR recency or filename would be unsafe.

### Reader, import, TTS, and PWA overlaps
- **#6, #9, #12, #13, #15, #20, #22, #23, #24, #25, #28, #30, #33, #38, #39, #42, #44** include changes to the shared `js/app.js` and/or other central reader files. They require dependency-aware reconciliation.
- **#13 and #15** both touch TTS/native TTS paths; #16 and #18 are architecture/planning documents, not equivalent implementations.
- **#33 and #38** both modify import behavior; #38 also changes `js/parser.js`. #53 also changes parser/import code, so launch work and import work must be separated before selecting changes.
- **#11 and #35** are PWA/offline-shell work with different file names/approaches (`js/pwa.js` versus `js/pwa-register.js`, plus service worker/CI changes). Inspect callers before selecting one.
- **#17** is an isolated SEDA Android ONNX experiment and workflow. It must not become production code by accidental branch integration.

### Automation and instruction changes
- **#2 and #7** alter agent/CI instructions and workflows. These must not overwrite the newer source-of-truth and single-active-branch rules.

## Audit result
1. Do not merge any of these PRs wholesale as a batch.
2. Do not restore images or code merely by copying from these PRs.
3. Select one current implementation per responsibility, then port only reviewed, non-conflicting commits/files into the active integration branch.
4. Resolve the missing `js/app.js` deliberately: compare the candidate versions and dependencies from #6 and later PRs, then choose/rebuild a single coherent controller. Do not pick an arbitrary copy.
5. Keep the source registry as the approval boundary. Exact image binaries need provenance and SHA-256 before registration.
6. Retain all existing PRs and branches until the owner explicitly approves a preservation/closure plan.

## Open PR inventory reviewed
#72, #69, #67, #66, #45, #53, #54, #42, #44, #41, #40, #39, #38, #37, #36, #35, #34, #33, #32, #31, #30, #29, #28, #27, #26, #25, #24, #23, #22, #21, #20, #19, #18, #17, #16, #15, #14, #13, #12, #11, #9, #6, #7, #2.
