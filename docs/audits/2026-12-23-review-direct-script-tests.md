# Review: direct script tests

branch: test/direct-script-tests, 6b403523..598d54af, 12 files, +354 −212, 4 commits. The mutation testing commits below
6b403523 had their own review (`2026-12-21-review-branch-mutation-testing.md`).

Checks on 598d54af (tree unchanged but for the run folder): `npm test` green (593 Node tests passed, 2 skipped; 847 Rust
tests passed), `npm run typecheck` green, `npm run scan-skills` exit 0.

Lenses: the plan executor's final review, correctness, risk, security, lean and spec, tests, docs, naming (domain,
pattern, meaning), by five fresh agents; one more fresh agent verified. The neutral correctness brief ran, because the
base is not the default branch.

## Findings

| #   | severity | where                                                    | finding                                                                                                                                                                                                               | evidence                                                                                                                                                  | fix (recommended)                                                             | bucket           |
| --- | -------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------- |
| 1   | low      | `plugins/flows/skills/diagrams/scripts/render.mjs:572`   | Started from a folder that has been deleted, the render command dies with a Node stack trace and exit status 1 instead of its own message and status, because `root = process.cwd()` now runs before everything else. | confirmed: both commits run from a removed folder; before: usage line, `error: cannot read …` with 2, one-line reason with 1; now a stack trace each time | no default; `root ?? process.cwd()` where the page is drawn, inside the `try` | fix before merge |
| 2   | med      | `plugins/default/skills/bpmn/tests/draw.test.mjs:275`    | `two first runs at once` never deletes its 17 MB install of the drawing libraries, and many more mutants run this file now, so a mutation run can fill the disk; the page only gives a workaround.                    | confirmed: one run leaves 21 MB, 4 MB with the fix, 21 of 21 tests pass                                                                                   | delete that folder after the test and shorten `mutation-testing.md:88`        | worth doing      |
| 3   | low      | `docs/components/mutation-testing.md:117`                | "No test changes the working directory" is contradicted by the end of the same paragraph, which names three that do.                                                                                                  | confirmed: `process.chdir` in `gate-page.test.mjs:504`, `write-block.test.mjs:240`, `proc.test.ts:26`                                                     | word it as a rule: "A test must not change …"                                 | worth doing      |
| 4   | low      | `plugins/flows/skills/diagrams/tests/check.test.mjs:235` | One test writes out the five variables that the new `isolatedEnv` returns.                                                                                                                                            | confirmed: same keys and values; 44 of 44 pass with the helper                                                                                            | `{ ...isolatedEnv(cache, bin), SystemRoot: process.env.SystemRoot }`          | worth doing      |

Picks: 1, 2, 3, 4 (user, 2026-12-23)

Fixed 2026-12-23: 1, 2, 3, 4. A fresh agent that wrote no fix passed all four. It found the new megabyte figure on the
page wrong (4 MB holds only for the first run, each further one leaves about 1 MB); corrected afterwards.

Dropped: 0.

Settled: nothing tests that `parserFolder` installs only once per cache folder (`check.mjs:165`) —
`docs/features/direct-script-tests/spec.md:30` (no new tests for surviving mutants; the old code had the same gap).

## Skipped

- pstack `interrogate` (a further adversarial pass, offered when no task was reviewed on its own): not run.
- Windows and macOS: read, not run.
