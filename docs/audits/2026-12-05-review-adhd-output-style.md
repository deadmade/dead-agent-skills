# Review: adhd-output-style

branch: worktree-adhd-output-style ← origin/main (b86ed5b0), 22 files, ~+580 (≈330 vendored), uncommitted. Called
inline by /build-feature (run `docs/features/adhd-output-style/`). Lenses: correctness+security (opus), lean+risk
(opus), tests (sonnet), docs (sonnet), naming ×3 (sonnet), combined at the user's pick; interrogate skipped (user).
Correctness ran the neutral brief: the tree is uncommitted, so the built-in code review doesn't apply.

## Findings

| #   | severity | where                                                                               | finding                                                                                                                                                                                                                                    | evidence                                                                                                                | fix (recommended)                                                                                            | bucket           |
| --- | -------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1   | med      | `tools/installer/steps/output-style.ts:16`                                          | The symlink check runs before the "already matches" check: a home-manager `output-styles` that already holds the identical file (what the failure line tells the user to do) still fails every run, `outputStyle` stays `Concise`, exit 1. | confirmed: probe returned `false` with the symlink failure line; `mergeSettings` kept `Concise`                         | Compare bytes first, then refuse symlinks; tests for a symlinked folder and file holding the identical style | fix before merge |
| 2   | med      | `tools/installer/steps/output-style.ts:11`, `install.ts:306`, `core/settings.ts:29` | `writeOutputStyle` / `outputStyleWritten` return true when nothing was written (already in place); a reader takes "written this run".                                                                                                      | confirmed: `output-style.ts:19` returns `true` without writing; test `leaves an unchanged file alone` pins it           | Rename to `ensureOutputStyle` / `outputStyleInPlace` (spec and plan wording with it)                         | fix before merge |
| 3   | med      | `README.md:72`, `tools/installer/steps/output-style.ts:2`                           | "Customise a copy under another name": a copy keeps `name: i-have-adhd`, so `outputStyle: "<new file name>"` matches nothing and Claude Code silently uses Default.                                                                        | confirmed: Claude Code output-styles docs (file name is the style name unless `name` is set; unmatched value → Default) | Say: copy it under another file name and change its `name:`, then set `outputStyle` to that                  | fix before merge |
| 4   | low      | `tools/upstream-sync/src/adapters/i-have-adhd.ts:33`                                | Upstream `SKILL.md`/`LICENSE` as a symlink is followed and copied as a symlink; `simple.ts:107-109` and `paper-lookup.ts:61-63` fail on that.                                                                                              | confirmed: `symtest.mjs` vendored a symlink and wrote the target's text into the style                                  | `lstatSync` both, `fail` on a symlink; one test                                                              | worth doing      |
| 5   | low      | `tools/upstream-sync/src/adapters/i-have-adhd.ts:22`                                | The `^` anchor is untested: without it, `'# Title\n\n---\nx\n---\nbody\n'` yields a corrupted style instead of failing the sync.                                                                                                           | confirmed: mutation survives all tests                                                                                  | Use that input in `fails without frontmatter`                                                                | worth doing      |
| 6   | low      | `README.md:72`, `docs/components/installer.md:66`                                   | Run-on README sentence omits `concise` and the symlinked-file case; installer.md "replacing an unset value", "wrote both" after three values.                                                                                              | confirmed: quoted lines                                                                                                 | Split and reword                                                                                             | worth doing      |
| 7   | low      | `tools/upstream-sync/src/adapters/i-have-adhd.ts:32`                                | `skill` is a path in `run` and text in `outputStyleFrom`.                                                                                                                                                                                  | plausible                                                                                                               | Rename the local to `skillFile`                                                                              | worth doing      |
| 8   | low      | `tools/upstream-sync/src/sources.ts:252`                                            | Check message states a verdict, not the defect.                                                                                                                                                                                            | plausible                                                                                                               | `'i-have-adhd.md does not start with the i-have-adhd output-style frontmatter'`                              | worth doing      |
| 9   | low      | `tools/installer/core/settings.ts:123`                                              | The kept `concise`→`Concise` line lost its why.                                                                                                                                                                                            | plausible                                                                                                               | One comment clause: `concise.md` is deleted, so a bare `concise` would dangle                                | worth doing      |

Dropped (no concrete case): 6 — FRONTMATTER name, ASSET name, test titles, `config()` helper, AGENTS.md nix re-entry sentence, AGENTS.md:81 sync list.

Settled: symlinked-file test missing — `docs/features/adhd-output-style/flow.md:102` (Parking lot; covered by #1's fix)
Settled: post-clean-slate rewrite untested — `docs/features/adhd-output-style/plan.md:45`
Settled: `outputStyleWritten` in `Toggles` — `docs/features/adhd-output-style/plan.md:187`
Settled: "default output style" wording — `docs/features/adhd-output-style/spec.md:5`
Settled: CI skills job not routed for hand edits of the asset — `docs/features/adhd-output-style/spec.md:105`
Settled: failed second write after a clean slate says "not switched" — `docs/features/adhd-output-style/flow.md:101`

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9

## Tasks

Fix 1-9: base ba1d1d42 (stash create), untracked at start: the branch's new files and the run folder. Tests first for
1 and 4 (RED: symlinked identical folder/file returned false; adapter copied a symlink), GREEN after. Typecheck and
`npm test` green (node; rust not run: cargo not on PATH).

Fix check (sonnet, fresh): 1-9 PASS, mutation for 5 measured in a scratch copy. Nits: installer.md line wrap (fixed);
a missing upstream `LICENSE` throws raw ENOENT from `lstatSync` (as `cpSync` did before; parked).

Fixed 2026-12-05: 1
Fixed 2026-12-05: 2
Fixed 2026-12-05: 3
Fixed 2026-12-05: 4
Fixed 2026-12-05: 5
Fixed 2026-12-05: 6
Fixed 2026-12-05: 7
Fixed 2026-12-05: 8
Fixed 2026-12-05: 9

## Rulings

2026-12-05, fix 2: the plan's Adds names (`writeOutputStyle`, `outputStyleWritten`) changed to `ensureOutputStyle` /
`outputStyleInPlace` by the user's pick of finding 2; spec.md and plan.md keep the old names as history.

## Parking lot

- `tools/upstream-sync/src/adapters/i-have-adhd.ts:37`: a missing upstream `LICENSE` throws raw ENOENT, not a `fail`
  line (fix-check nit; behaviour unchanged from before).

## Deviations

## Skipped

- interrogate: skipped at the user's pick (final review already ran).
- Lenses combined into 5 agents at the user's pick (correctness+security, lean+risk, naming ×3 together).

## Run verdict
