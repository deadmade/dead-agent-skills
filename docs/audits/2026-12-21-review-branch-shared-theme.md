# Review: branch shared-theme

branch: shared-theme ← main, 25 files, +739 −207, 10 commits (the run's docs commit d16870d and 9 code commits) +
uncommitted run notes; `docs/features/shared-theme/` is the intent, not reviewed as code.

Intent: [spec](../features/shared-theme/spec.md), [plan](../features/shared-theme/plan.md) (Tasks 1-7), and the
`Picked:` lines of [flow.md](../features/shared-theme/flow.md). Execution: subagent-driven, with per-task reviews.

Checks (latest run, commit 0551636, tree: only the run's flow.md and plan.md modified; chromium on PATH): `npm test`
(repo passed; node 511/513 pass, 0 fail, 2 skipped; rust passed), `npm run typecheck`,
`cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all -- --check`, and the three
`scan-skills` scans through `uvx` (pipx missing): all exit 0.

Lenses: correctness (neutral brief: the tree has uncommitted run notes, so the built-in code review's scope doesn't
match), lean, tests, docs, security, risk, naming-domain, naming-pattern, naming-meaning; one verifier (opus). Workflow
`wf_31cba871-558`.

## Findings

| #   | severity | where                                 | finding                                                                                                                                                                                                                | evidence                                                                                                                                                                                                        | fix (recommended)                                                                                                                                            | bucket           |
| --- | -------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1   | med      | `scripts/theme-copies.mjs:31`         | The local checker `hex` validates a value and pushes a problem, but its name reads as a hex value or a conversion; the same file uses `hex` for a plain colour string at `:48` (naming, meaning).                      | `:31` `const hex = (at, value) => HEX.test(value ?? '') \|\| problems.push(...)`; `:48` `const luminance = (hex) => {`. confirmed                                                                               | Rename it `checkHex` at `:31`, `:36` and `:42`.                                                                                                              | fix before merge |
| 2   | med      | `scripts/theme-copies.test.mjs:25-57` | No test breaks the contrast check in dark mode, for `onAccent` on `accent`, for the 3:1 graphic floor, or for BPMN `text on fill` and `stroke on bg`, so the checker can lose any of them and every test still passes. | Verifier ran mutants against the unchanged tests: light-only loop, `onAccent` floor 4.5→1, `edge`/`accent` floor 3→1, deleting `text on fill` (`:75`) or `stroke on bg` (`:77`): each pass 7, fail 0. confirmed | One table-driven test through `contrastProblems`: per floor row and BPMN pair, a low-contrast foreground gives a problem naming the pair; one `dark.*` case. | worth doing      |
| 3   | low      | `scripts/theme-copies.mjs:16-17`      | Two `FLOORS` rows repeat the same eight text roles at 4.5:1 and differ only in their backgrounds, so a text role added to one row can be missed on the soft tint.                                                      | `:16` and `:17` hold identical role lists; messages are built as `${mode}: ${fg} on ${bg}` (`:68-70`), so one merged row gives the same text. confirmed                                                         | One row: `[[...eight roles], ['bg', 'surface', 'accentSoft'], 4.5]`.                                                                                         | worth doing      |
| 4   | low      | `scripts/theme-copies.mjs:24`         | The constant `BPMN` holds the five BPMN colour names, while its neighbours are named for what they hold (`BACKGROUNDS`, `FLOORS`, `ROLES`, `MODES`, `FONTS`) (naming, pattern).                                        | `:24` `const BPMN = ['blue', ...]`; `:40` `for (const name of BPMN) if (!theme.bpmnColours?.[name])`. confirmed                                                                                                 | Rename it `BPMN_COLOURS` at `:24` and `:40`.                                                                                                                 | worth doing      |
| 5   | low      | `scripts/theme-copies.mjs:83`         | The local serialiser `js` handles only strings and string-valued objects, but its name suggests general JS serialisation (naming, meaning).                                                                            | `:82-88` handles `typeof value === 'string'` and `Object.entries(value)` only; nothing passes another type today. plausible                                                                                     | Rename it `objectLiteral`.                                                                                                                                   | worth doing      |

Dropped: 1 without a case (the redundant `assert.equal(ACCENT, 'blue')` in `tools/installer/ui/view.test.ts:123`: no
wrong result; `ACCENT` stays exported because `install.ts:42`, `:74` use it); 3 wrong on reading (ADR 0024's "ADR
0015's pack copy" is accurate, ADR 0015 drops a copy of the packs; `need` says what it does; `vars` predates the
diff).

- Settled: a backtick, `${` or backslash in a `fonts.*` value breaks the flows copy's template literal —
  `docs/features/shared-theme/flow.md` Rulings, final review, 2026-12-21 ("font values with a backtick" stay).
- Settled: the negative hex assertions in `gate-page.test.mjs:662` and `render.test.mjs:524` —
  `docs/features/shared-theme/plan.md:360` and `:415-416` (the plan's Task 2 and 3 tests).
- Settled: no automated test that `scripts/check-repo.mjs:114-121` calls the theme checks —
  `docs/features/shared-theme/plan.md:307-310` (Task 1 Step 6 checks the wiring by hand).

- Gate 3, review-code: report: 2026-12-21 (in the run's flow.md).

Picks: 1, 2, 3, 4

Fixed 2026-12-21: 1
Fixed 2026-12-21: 2
Fixed 2026-12-21: 3
Fixed 2026-12-21: 4

One fixer, commit 70bbc5e; a fresh fix check passed all four (it re-ran the five mutants of finding 2 in a scratch copy: each now fails the new test) and confirmed the three copies are unchanged.

## Tasks

- Fix 1-4: listed in the run's flow.md **Tasks**.

## Rulings

## Parking lot

## Deviations

## Skipped

- Correctness lens: the built-in `code-review` skill did not run (the tree has uncommitted run notes); the neutral
  ponytail brief ran instead.

## Run verdict

Called inline by /implement: Decide and the Run verdict are in the run's
[flow.md](../features/shared-theme/flow.md).
