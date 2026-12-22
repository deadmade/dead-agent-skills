# Review: branch mutation-testing

branch: worktree-mutation-testing ← origin/main, 25 files, +3442 −325 (package-lock.json +3,500 of it), 9 commits;
merge-base 6241091c, head 24464740. Called inline by `/implement mutation-testing` (subagent-driven execution, per-task
reviews and a final whole-branch review ran). Intent: the run's `spec.md`, `plan.md` and the `Picked:` line in
`docs/features/mutation-testing/flow.md` (A, on demand, local, report only).

Checks (2026-12-21, measured, commit 24464740, tree `?? docs/features/mutation-testing/` only): `nix develop -c npm test`
(repo 7.3 s; node 579 pass, 2 skipped, 0 fail; rust 847 pass, 1 skipped), `nix develop -c npm run typecheck`,
`nix shell nixpkgs#pipx -c npm run scan-skills` (0 findings): all exit 0. Rust lints not run: no Rust source changed.

Lenses: correctness (neutral brief: the tree has untracked files, so the built-in review's scope doesn't apply), lean,
tests (`flows:pr-test-analyzer`), docs (with the instruction-file review), security, risk, naming-domain,
naming-pattern, naming-meaning; one fresh agent each, then one verifier. None skipped. pstack `interrogate` not offered:
execution had per-task reviews.

## Findings

| #   | severity | where                                                 | finding                                                                                                                                                                                                                  | evidence                                                                                                                                                                                                    | fix (recommended)                                                                                            | bucket           |
| --- | -------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1   | med      | `docs/components/mutation-testing.md:32`              | The page uses bare "run" for a mutation run (lines 18, 32, 75, 115), a word GLOSSARY.md's Mutation run entry lists under _Avoid_, against the plan's constraint to use the glossary's words.                             | confirmed: `GLOSSARY.md:104` "_Avoid_: run (alone), which names other things here"; page:32 "Every run, a quick one too, first runs all of"; naming.md Severity rates an _Avoid_ word med, fix before merge | Write "mutation run" (or "Node/Rust mutation run") in those places                                           | fix before merge |
| 2   | low      | `docs/components/mutation-testing.md:10`              | "Neither command fails a build on a score" is untrue for `mutate:rust`, which exits 2 on any surviving mutant and 3 on timeouts.                                                                                         | confirmed: page:10-11; `package.json:11` `[ $s -ne 0 ] && exit $s; exit $b`; page:64 itself names exit 2                                                                                                    | Reword: neither sets a pass mark; `mutate:rust` exits 2 or 3 when mutants survive or time out                | worth doing      |
| 3   | low      | `docs/components/mutation-testing.md:104`             | The page says `scripts/stryker-config.test.mjs` fails when a new entry guard lacks its comment; the test only recognises a one-line `if (` guard naming `import.meta.main` or `process.argv[1]`, so other shapes pass.   | confirmed: `scripts/stryker-config.test.mjs:34` regex; all 14 guards today match that shape (node over `config.mutate`)                                                                                     | Narrow the doc to the shape the test checks (or loosen the test to any non-comment line naming those tokens) | worth doing      |
| 4   | low      | `plugins/flows/skills/diagrams/scripts/check.mjs:178` | `installParser` (now unmutated) still rewrites the four cache files with `copyFileSync` on every process start; a parallel runner starting `parse.mjs` mid-copy can read a truncated file, giving a false caught mutant. | plausible: check.mjs:178 copies before the stamp check, unchanged since 6241091c; a scratchpad race showed truncated reads under constant overlap; frequency in a real mutation run not measured            | Copy to a temp name in the same folder and `renameSync`, or skip the copy when the bytes match               | worth doing      |

Dropped: 0 without a case. Settled by a recorded decision: 4.

- Settled: the mutate list repeats `suiteFiles`' excludes and `\` → `/` step — `plan.md:282-283` (Task 2 Step 4), Parking
  lot in `flow.md`
- Settled: AGENTS.md's Layout has no arrow to `mutation-testing.md` — `plan.md` Task 4 Step 3, Parking lot in `flow.md`
- Settled: "entry guard" (test, docs) against the spec's "entry code" — `plan.md:133-134` (D8 names the guards as distinct
  from the code they switch on)
- Settled: `scripts/stryker-config.test.mjs` doesn't mirror `stryker.config.mjs`'s name — `plan.md:47`, `plan.md:236`,
  approved at Gate 1

Picks: 1, 2, 3, 4 (Gate 3, 2026-12-21)

Fixed 2026-12-21: 1 (second pass, after its fix check found line 25)
Fixed 2026-12-21: 2
Fixed 2026-12-21: 3
Fixed 2026-12-21: 4

## Tasks

In `docs/features/mutation-testing/flow.md` (**Tasks**, **Rulings**).

## Rulings

## Parking lot

## Deviations

## Skipped

- `cargo clippy` / `cargo fmt --check`: no Rust source changed.
- `test (windows-latest)`: not run here; the new and changed tests were read for Windows by the task and final reviews.
- Full mutation runs (hours): never run; only quick runs and `--list` (measured in the build).

## Run verdict

In `docs/features/mutation-testing/flow.md` (**Run verdict**).
