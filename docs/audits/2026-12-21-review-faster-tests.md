# Review: faster-tests

branch: faster-tests ← main (PR #276), 12 files, +155 −19; faster-tests-rust ← main (PR #275), 10 files, +100 −18;
merge-base 5efea2ea, heads 7d1f4635 and 4f3233a9 (empty "Re-run the checks …" commits included, squash-merged).
Called inline by `/implement faster-tests` (subagent-driven execution, per-task reviews ran). Intent: the run's
`spec.md`, `plan.md` and the `Picked:` lines in `docs/features/faster-tests/flow.md`.

Checks (2026-12-21, measured, both heads, tree `?? docs/features/faster-tests/` only): `node scripts/test.mjs --strict`,
`npm run typecheck`, `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all -- --check`:
all exit 0. `npm run scan-skills` not run (no pipx); the CI `skills` job passed on both heads.

Lenses: correctness (neutral brief: two branches and untracked files, so the built-in review's scope doesn't apply),
lean, tests, docs, security, risk, naming-domain, naming-pattern, naming-meaning; one lens agent each over both
branches, then one verifier. None skipped.

## Findings

| #   | severity | where                                                     | finding                                                                                                                                                                                                                  | evidence                                                                                                                                                                                                                | fix (recommended)                                                                                                           | bucket      |
| --- | -------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | med      | A `scripts/test.mjs:59`                                   | No test covers the install step's place in the node suite: delete it, or move it after `--test`, and every test still passes, while R1's order and R2's CI failure are gone.                                             | confirmed: `git show 7d1f4635:scripts/test.mjs` 58-62; A has no `scripts/test.test.mjs`; `install-skill-packages.test.mjs` runs the script alone; the plan names `node scripts/test.mjs --list` as a seam (plan.md:156) | A test through `--list node` asserting the install command comes first, then `--test` (B's `scripts/test.test.mjs` pattern) | worth doing |
| 2   | low      | A `.github/workflows/test.yml:46-48`, `:58-60`            | The cache `path:` block is copied by hand into the restore and the save step; actions/cache versions an entry by its paths, so an edit to one copy makes every run miss silently (Windows back to the 74-128 s install). | confirmed: the two identical two-line blocks at 7d1f4635                                                                                                                                                                | Emit both paths once as a multiline output of the `npm-cache` step and use it in both steps                                 | worth doing |
| 3   | low      | B `scripts/test.test.mjs:1`                               | Nothing asserts the commands the rust suite runs when nextest is present; drop the `--doc` line or `--workspace` and the test still passes.                                                                              | confirmed: one test, asserting only the NOT RUN line; the plan checks the two commands by hand (plan.md:374); 0 doctests today (flow.md Tasks)                                                                          | Put a fake `cargo-nextest` on the fake PATH and assert the two `--list rust` lines                                          | worth doing |
| 4   | low      | A `plugins/flows/skills/diagrams/tests/check.test.mjs:49` | The `?? probe` fallback can't run: the throw needs `!READY`, so some line of `probe` contains the needle.                                                                                                                | confirmed: lines 48-49 at 7d1f4635                                                                                                                                                                                      | Drop `?? probe`                                                                                                             | worth doing |

Dropped: 0 without a case. Settled by a recorded decision: 8.

- Settled: the doctest command has no `--no-fail-fast` (an early failing doctest hides later ones; 0 doctests today) —
  `plan.md:357-358` (Task 5 Step 3 gives the command)
- Settled: `shell: bash` on the npm-cache step repeats the job default — `flow.md` Parking lot
- Settled: `build.test.ts` reads the working tree's `.claude-plugin/` instead of building — `plan.md:115` (D7)
- Settled: `crates.yml:3`'s header omits the schedule — `flow.md` Parking lot
- Settled: AGENTS.md's build-first trap reads awkwardly and doesn't name the cure — `flow.md` Parking lot, `plan.md:285-286`
- Settled: `crates-build.yml`'s new push trigger copies `scripts/test.mjs` from the pull-request paths, so a main push
  that touches only that file (PR A's merge, for one) starts six release builds that test nothing it changed —
  `plan.md:313-314` (Task 4 Step 3: the same `paths:`), D4
- Settled: `install-skill-packages` / `skill-packages` uses "package", a glossary word for other things — `plan.md:129`
  (D20)
- Settled: the local `out` in the shipped-servers test now names the repository root, not a build output —
  `plan.md:281-282` (Task 3 Step 1)

Rulings, Parking lot and the fixes are in `docs/features/faster-tests/flow.md` (Review, Rulings, Parking lot).

- Fixed (Gate 3 picked all four): A 37146e36 (#1, #2, #4), B 0725834e (#3); fix check: all resolved.

## Skipped

- `npm run scan-skills` locally: no pipx on this machine; the CI `skills` job ran it on both heads.

## Run verdict

Worked as a whole: yes; clean: yes (see the run's flow.md). By Decide's rules, 2026-12-21.
