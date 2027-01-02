# AI Book Reader — Project Source of Truth

## Purpose
This file and `assets/source-registry.json` are the gate for project assets and executable source files. Their purpose is to stop unverified historical material from being reintroduced through old branches, PRs, copied files, or agent-generated replacements.

## Mandatory rules
1. Never select an image because its filename, folder, appearance, or presence in an old PR looks plausible. Verify the exact user-supplied original, its intended role, and its SHA-256 first.
2. Never recreate, redraw, convert, crop, compress, or rename an approved visual and then call it the original. Derived variants must be separately registered with their derivation and hash.
3. The Android launcher icon, in-app launch-screen artwork, bookshelf background, shelf-row artwork, book-cover artwork, and reader backgrounds are separate asset roles. One must never be substituted for another without explicit owner approval.
4. An image not listed in `assets/source-registry.json` is unapproved. No agent may add it to the registry merely to make CI pass; the owner must approve the exact asset and its role first.
5. A code file not listed under `approved_code` is not an approved project source. Before reusing historical code, inspect its callers, tests, dependencies, current equivalents, and PR provenance. Do not revive it by copying it from an old PR.
6. Do not delete old or uncertain files as part of this control work. Quarantine/review status is not a deletion authorization.
7. When two versions conflict, the latest explicit owner decision wins; timestamps, PR order, branch names, and agent assumptions do not override it.
8. Every task must name the exact files allowed to change. Any additional file requires a documented reason and owner approval before modification.

## Current verified baseline
- Existing baseline JavaScript paths registered for continued maintenance: `js/parser.js` and `js/tts.js`.
- The current integration branch has no verified visual asset registered yet.
- The current branch's `index.html` references `js/app.js`, but that file was not present when inspected. Treat this as an existing unresolved baseline defect; do not silently import an old implementation from a PR or branch. Recover it only after comparing candidate implementations and confirming the intended source.
- No exact original image binary/hash has yet been verified for the launch background or launch logo. The generated SVG in historical PR material is not accepted as the user's original image.

## Historical material requiring review
The following paths appeared in unmerged PR work and are not approved merely because they exist in a PR:
- `assets/bookshelf-backgrounds/launch-library-user.jpg`
- `assets/logos/launch-logo.svg`
- `js/launch-screen.js`
- `css/launch-screen.css`
- `js/launch-assets.js`
- `assets/config/launch-assets.json`

Other historical PR assets and code require the same provenance and source review. This list is not exhaustive and does not authorize deletion.

## Required source review before integration
For every candidate file:
- Record the source branch and PR number.
- Compare the exact patch against the active branch and other open PRs.
- Identify duplicate, obsolete, conflicting, or unreachable implementations.
- For images, record user-approved role, original upload reference, dimensions, format, and SHA-256.
- For code, record purpose, callers/importers, tests, and whether an equivalent already exists.
- Add only the exact approved path to the source registry after owner approval.
- Run the source-registry validator and the relevant project tests.

## Enforcement
CI runs `scripts/validate-project-sources.mjs`. It rejects changed/new image assets and JavaScript source files unless their exact paths are registered. Approved image entries must include a SHA-256 that matches the file bytes. The registry is deliberately empty for visual assets until their originals are verified.

This gate is a technical backstop, not a substitute for repository branch protection. The repository must require the source-validation check before merging, and registry/workflow changes must receive owner review. Without those GitHub settings, a contributor with merge rights could bypass CI or weaken the gate.
