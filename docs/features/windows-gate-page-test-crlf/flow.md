---
flow: fix
phase: done
now: 'Done: PR handed over for win-gate-page-paths.'
---

# Windows gate-page test failure: flow

## Request

"Hey, could we fix the windows test failing pls="

## Artifacts

- Failing CI: `test` workflow, job `test (windows-latest)`, run 49290103232 (main, 45961064); red on every Windows run
  since 96081d2d (#222, run 48570169473); `test (ubuntu-latest)` green throughout.
- Branch `win-gate-page-paths`, worktree `.worktrees/win-gate-page-paths`, cut from origin/main 53924a66.

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report: 2026-12-14
- Gate 3, Decide: 2026-12-14

## Skipped

- pstack `how` / `blast-radius` as skills: done inline (one test file, one fixture folder); recorded under Grounding.
  Accepted 2026-12-14.
- rust suite: `cargo` not on PATH; no Rust changed. Accepted 2026-12-14.
- A real Windows run: simulated with CRLF fixtures on Linux; CI on the pushed branch is the proof. Accepted 2026-12-14.
- pstack `interrogate`: declined by the user. Accepted 2026-12-14.
- docs, security, risk and naming lenses: not triggered by the diff. Accepted 2026-12-14.

## Grounding

- Failing file: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`, added in 96081d2d (#222), the commit where
  Windows turned red. Its fixtures: `tests/fixtures/gate-page/{spec,plan}.txt`, read only by this test.
- The code under test, `plugins/flows/skills/diagrams/scripts/gate-page.mjs`, normalises CRLF itself (`:24` `doc()`,
  `:443`) (verified, and measured below: it passes on CRLF input).
- The test parses the fixtures itself and edits them with `\n`-only strings: `rootFor`'s files-fence regex
  `/^```files\n([\s\S]*?)^```$/m` (`:25`) and `.replace('## Non-goals\n\n', …)` (`:243`).
- `.gitattributes` forces `eol=lf` only on a few paths; GitHub's Windows runners check out with `core.autocrlf=true`,
  so the fixtures arrive with CRLF (inferred from the runner default; the reproduction below confirms the effect).
- Blast radius: test-only. No other file reads these fixtures; check.test.mjs and render.test.mjs pass on Windows.
- Repo precedent: `scripts/test.mjs:16` reads a text file with `.replaceAll('\r\n', '\n')`.

## Findings

Reproduction (measured, Linux, node 26.14.0): convert the two fixtures to CRLF, as a Windows checkout writes them, and
run the file.

    sed -i 's/$/\r/' plugins/flows/skills/diagrams/tests/fixtures/gate-page/*.txt
    node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs
    → ℹ pass 10, ℹ fail 15   (the same 15 tests that fail on windows-latest; LF fixtures: 25/25 pass)

Windows CI error, e.g.: `plan.md:112: plugins/flows/skills/build-feature/references/plan-review.md does not exist`,
listing every path that appears only in the plan's files fence.

Cause (measured): the test's `rootFor` fails to match the files fence on CRLF text, so the temp repository it builds
lacks the fence's paths and `pageData` reports them missing (14 tests). The 15th builds its spec with
`.replace('## Non-goals\n\n', …)`, which matches nothing on CRLF, so G5 is never inserted. Evidence: normalising only
`rootFor`'s input leaves 24/25 passing on CRLF fixtures, the one left being the `## Non-goals` replace. The product
code is not at fault.

## Options

### Fix

Picked: A, normalise CRLF to LF where gate-page.test.mjs reads its fixtures.

- **A (recommended).** Normalise the fixtures where the test reads them: `.replaceAll('\r\n', '\n')` on `SPEC` and
  `PLAN` (`gate-page.test.mjs:12-13`). Touches that one file. Every helper and inline edit then sees LF on every OS;
  same idiom as `scripts/test.mjs:16`.
- **B.** `.gitattributes`: `plugins/flows/skills/diagrams/tests/fixtures/** text eol=lf`. One line; the fixtures
  stay LF on disk on Windows. Fixes it the same way, but the test keeps its hidden LF assumption for the next fixture.

Regression test: the existing 15 tests are it. On Linux they fail with CRLF fixtures and pass after the fix; the check
is the reproduction above, run before and after.

## Plan review

## Tasks

Task 1: base 53924a669cf66eb4d0b86dce4b19fd39c6fc43da (HEAD; tree clean), untracked at start:
docs/features/windows-gate-page-test-crlf/flow.md. Files: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`.
files clean (only that file changed; new untracked files are this run's notes: crlf-check.sh, npm-test.log).

Fix 1: base b19699264e2b3f398e8e9d169451929233955faa, untracked at start: docs/audits/2026-12-14-review-win-gate-page-paths.md,
docs/features/windows-gate-page-test-crlf/{crlf-check.sh,flow.md,npm-test.log}. Files:
`plugins/flows/skills/diagrams/tests/gate-page.test.mjs`. files clean.

Phase 4 runs (author's): CRLF check before the fix 10 pass / 15 fail, after 25/25; LF 25/25. `npm test` on 53924a66
plus the fix: repo passed, node 666 tests, 662 pass, 0 fail; rust NOT RUN (cargo not on PATH). After Fix 1: CRLF check
26/26; `npm test` node 667 tests, 663 pass, 0 fail, rust NOT RUN.

Phase 5 proof (fresh agent, scratch worktree of 3d37c754): with the fix 25/25 on CRLF and LF; test file at base, CRLF
fixtures: 10 pass / 15 fail with `… does not exist` (the fence regex missing on `\r\n`). Verdict: fails before, passes
after.

## Rulings

- 2026-12-14, Task 1: the regression check is the existing 15 tests run on CRLF fixtures (`crlf-check.sh`), not a new
  test. The bug is in the test's own fixture reading, and only a checkout's line endings expose it. Cost if wrong: a
  future fixture parse with LF assumptions passes on Linux again until Windows CI runs. Confirmed.
- 2026-12-14, Fix 1: the CRLF-input test compares gate 2 `pageData` on CRLF and LF text, with one task. It kills
  both normalisations (fix check measured). Cost if wrong: a CRLF bug only in a part a one-task plan doesn't reach
  goes unseen. Confirmed.

## Parking lot

- `plugins/flows/skills/diagrams/scripts/gate-page.mjs:24`, `:443`: the lone-`\r` half of `/\r\n?/g` has no test.
  Changing it to `/\r\n/g` keeps all 26 tests green (fix check, measured). Nothing in git or modern editors writes a
  lone `\r`. Pick: drop.
- `.gitattributes`: a check or structural fix so that test fixtures can't arrive as CRLF (for example
  `plugins/**/tests/fixtures/** text eol=lf`). It must fail on 96081d2d's gate-page fixtures, as `crlf-check.sh`
  shows. Weigh it against the autocrlf notes in AGENTS.md. Pick: a follow-up.

## Deviations

## Walkthrough

| goal                                                        | plan task | file:line                                                        | test                                                                                 |
| ----------------------------------------------------------- | --------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Windows CRLF fixtures no longer break gate-page.test.mjs    | Task 1    | `plugins/flows/skills/diagrams/tests/gate-page.test.mjs:11-14`   | the 15 existing tests via `crlf-check.sh` (15 fail → 0 fail)                         |
| Product CRLF handling tested on every OS (review finding 1) | Fix 1     | `plugins/flows/skills/diagrams/tests/gate-page.test.mjs:651-656` | `a CRLF spec and plan, as Windows editors write them, give the same page data as LF` |

## Review

- /review-code branch, inline. Verdict: `ready`. Lenses: combined (correctness neutral brief, lean, tests).
  Audit: [docs/audits/2026-12-14-review-win-gate-page-paths.md](../../audits/2026-12-14-review-win-gate-page-paths.md).
- Gate 2, review-code: report: 2026-12-14. Picks: 1. Fixed 2026-12-14: 1 (fix check PASS).

## Learned

- Solutions note: [docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md](../../solutions/windows-ci-test-fails-on-crlf-fixtures.md).
- Parked: the `.gitattributes` fixtures check (Parking lot).

## Run verdict

Worked as a whole: yes; clean: yes (no rework; the rust suite was not run, but no Rust changed). By Decide's rules,
2026-12-14.
