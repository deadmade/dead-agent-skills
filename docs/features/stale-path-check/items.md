# stale-path-check: the parked items

A repository check that fails when a document names a file that does not exist.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. hr-13

- **What:** Documents keep naming files that were moved or deleted (after a refactoring, a solutions page still named `crates/web-mcp/src/profile.rs`). A check that `npm test` runs should fail when a path written in backticks in docs/ names no file.
- **Source:** `docs/history.md`
- **Kind and size:** check, medium
- **Seen:** The only existing path check covers pack paths in flows' texts: scripts/flows-uses.mjs:166 ("<packs>/... does not exist"). scripts/check-repo.mjs has none for docs. A read-only probe over 74 tracked .md files (docs/ without features and audits, the READMEs, AGENTS.md) found 254 backticked paths starting with plugins/, tools/, scripts/, docs/ or .github/, 7 of which do not exist from the repository root, for example docs/solutions/agent-browser-install-never-retried.md:3 `tools/installer/install.mjs` (now install.ts) and docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:10 `tools/evals/doc-vs-code/run.mjs` (removed).
- **Files:** `scripts/check-repo.mjs`, `scripts/repo-facts.test.mjs`, `docs/components/ci.md`, `docs/components/flows.md`, `docs/solutions/agent-browser-install-never-retried.md`, `docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md`, `docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md`, `AGENTS.md`
- **Note:** Rules to settle while building: which files (the source said docs/ outside docs/features and docs/audits), which tokens count as a path, and how a page may name a file that is gone on purpose (docs/solutions and docs/history.md describe the past). 4 of today's 7 hits are paths written relative to a plugin (`scripts/snapshot.mjs` in docs/components/flows.md:87,149, `scripts/prompts.mjs` :238, `scripts/glance.mjs` in AGENTS.md:137), so the check must resolve them or the texts must use full paths. The hits have to be fixed in the same change, or the check is red from the start. Paths with `<slug>`, globs and `file:line` suffixes need handling.
