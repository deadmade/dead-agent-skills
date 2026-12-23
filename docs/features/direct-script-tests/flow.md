---
flow: feature
phase: done
now: 'Done: main with the moved drawing skills is merged, the tests are adapted; the pull request is handed over.'
---

# Direct script tests: flow

## Request

Let Stryker measure our own Node scripts by calling their code directly in the tests instead of starting child processes. Convert the bpmn tests first (arrows, draw), then check.mjs and render.mjs, and keep a few real starts for exit status, output streams, stdin and symlinked launches. Also fix the Stryker run settings (8 runners, longer time limit) and stop the diagram parser tests from skipping themselves when the parser is broken. Leave out: the preload script, scripts/test.mjs, and new tests for the 2,344 mutants no test runs. Build on the branch worktree-mutation-testing, which has the Stryker setup. Use the measurements from this thread as grounding.

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2026-12-22. Reopened 2026-12-23: the new function is called `main`, not `run` (D1); approved again 2026-12-23
- Gate 2, plan approved: 2026-12-23, execution: native
- Gate 3, review-code: report, findings picked: 2026-12-23, picks 1, 2, 3, 4

## Skipped

- ADRs and glossary: no decision here is hard to undo, and no new term came up. Accepted 2026-12-23.
- pstack `interrogate`: not run; five reviewers and a verifier read the whole change. Accepted 2026-12-23.
- Windows and macOS: not run on either; the changed code for them was only read. Accepted 2026-12-23.

## Grounding

Base: branch `worktree-mutation-testing` (acb662f9), worked on in its worktree. origin/main has 4 newer commits
(ca1ae8ad); none touches the scripts, tests or Stryker config of this run (measured, `git diff --stat`), only AGENTS.md,
GLOSSARY.md and package.json. The branch isn't pushed.

**From the earlier thread** ("Mutation Gaps in Child-Process Tests", 2026-12-22; measured there unless marked):

- Full Node mutation run at 15 runners: 58 min 48 s, 14,506 mutants: 7,669 caught (165 by time limit), 2,916 surviving,
  3,921 uncovered. Of the uncovered, 1,577 run only in child processes and 2,344 are run by no test.
- Child-only by file: arrows.mjs 691, check.mjs 284, draw.mjs 136, scripts/test.mjs 102, picture.mjs 100, render.mjs 99,
  outline.mjs 70, parse.mjs 46, install-skill-packages 24, glance 12, write-block 10, files-block 2, rules 1.
- arrows.mjs with direct calls, 8 runners, `timeoutFactor` 4: 365 caught, 326 surviving, 2 timed out, 4 uncovered, 13 min
  15 s; the same verdicts as through child processes. At 15 runners and the default limit, 292 of its mutants timed out,
  which Stryker counts as caught. The 58 timeouts of picture.mjs and draw.mjs in today's report are doubtful for that reason.
- render.test.mjs's children and check.test.mjs's isolated ones get an environment of their own without Stryker's active
  mutant, so they test unmutated code today; some surviving mutants of render.mjs and check.mjs are false (verified there).
- The tap runner counts a test process that exits 0 without output as passed, so no function a test calls may use
  `process.exit` (measured there).

**The code** (read 2026-12-22):

- `draw.mjs:122` `draw(path)` isn't exported; it prints with `console.log` and throws on failure; the entry guard
  (`:212-219`) turns a throw into stderr and exit 1. Nothing is kept between calls; HOME, PATH and the browser are read per call.
- `check.mjs` exports `checkMarkdown(markdown, root)` (`:242`), `render.mjs` exports `renderPage(markdown, root)` (`:498`).
  Arguments, output lines and exit codes sit under the guards (`check.mjs:353`, `render.mjs:573`), which use `process.exit`.
- `check.mjs:162-163` keeps one install promise per process, so in one process a test with an empty cache of its own gets
  an earlier test's folder. `scripts/install-skill-packages.mjs` calls `parserFolder()` without arguments.
- `check.mjs:205` itself starts parse.mjs and outline.mjs, so those two stay in child processes.
- Precedent: `glance.mjs:278` and `gate-page.mjs:1232` export `run()` → `{ code, out }`, `prompts.mjs:402` exports
  `main(argv, io)`; glance's tests keep real starts for the exit status and a symlinked folder.
- Tests here already set and restore `process.env` and the working directory with try/finally (`proc.test.ts:43`,
  `gate-page.test.mjs:504`); none captures the console.
- The skips were meant for "offline" only (PRs #133, #252; #276 made both throw in CI).
- `.github/skill-scanner.yaml` names the four test files for starting processes (`:41`, `:61`). Statements that become
  untrue: `mutation-testing.md` on the default concurrency, uncovered mutants, the skips and the times.

**Trials in scratch copies** (measured 2026-12-22, my reruns agree; throwaway):

- bpmn: one word of production change (`export` on `draw`). All 21 arrows and 20 draw tests pass. arrows 19.7 → 8.9 s,
  draw 31 → 25 s; most of the gain is leaving the browser out where no test looks at a picture.
- bpmn traps: a top-level draw in draw.test.mjs overlaps running tests (they share the console and environment) and must
  move above the first test; "same file, same diagram" must compare a direct draw with a real start to catch every seed
  fault; the 120-step test is slower after another draw in the same process (2.3 → 5 s) unless it comes first; no test
  starts draw.mjs through a symlinked folder, and breaking that guard fails no test today.
- diagrams: `run(args)` in both scripts, about 20 changed lines each, and an install promise per cache folder. 44 and 33
  tests pass. check 24 → 18.5 s, render 3.7 → 1.6 s. 36 command starts gave the same output, exit status and page as before.
- render.mjs's tests pass too (33 of 33) when `run` takes the folder as a second parameter, default `process.cwd()`, instead
  of the test changing the working directory (measured).
- diagrams without production change also passes, but the tests then rebuild the output lines and exit codes themselves.
- Setting five variables (PATH, HOME, USERPROFILE, XDG_CACHE_HOME, LOCALAPPDATA) replaces the bare environments: 12
  deliberate breaks were caught as before.
- The skip: with the parser broken the way a mutant breaks it, today's file exits 0 with 26 passed and 17 skipped. Deciding
  from the install alone (`await parserFolder()` rejects → skip, or throw in CI) fails the file in all five breakages
  tried, and still skips when offline.
- Mutation run on the four converted scripts, against today's report (measured; 8 runners, `timeoutFactor` 4, only the four
  converted test files; 51 min 11 s): check, render, draw and picture.mjs together went from 702 to 88 uncovered, 683 to
  1,095 caught (of those by time limit: 60 to 13) and 144 to 321 surviving, plus 27 errors.
- The errors are caught mutants that get lost (measured). 20 of 27: Stryker's tap runner writes its result to a relative
  path when it stops a failing file, so a test that changed the working directory at that moment sends it elsewhere; all
  20 files were found in the tests' temp folders. 7 of 27: an `await` outside any test failed or never ended. With the
  tests that need another folder started for real, and try/catch around the install check, a rerun of the affected
  check.mjs lines gave 0 errors; 21 of its 24 were in the rerun, all caught. Not fixed in the trial: 3 in picture.mjs, from
  the draw outside a test. render.test.mjs also changes the working directory; it lost none here. Today's report has 3
  errors of the same kind, in the installer's proc.ts (outside this run).
- Projected full run: nearly 3 h at 8 runners (inferred: 15.9 runner-hours from test times, times 1.4, because both measured
  runs, arrows.mjs and these four, took 1.4 times the model). arrows.mjs and convert.mjs are over half of the growth, since
  both bpmn test files run them. An earlier version said about 2 h.

**The approved design, built in a scratch clone** (measured 2026-12-22, main merged in; throwaway):

- arrows 21, draw 21, check 44 and render 34 tests pass; typecheck passes. 330 lines added, 208 removed, documents aside.
- 24 starts of the three commands (documents that pass, warn, fail, are missing, and no argument) gave the same stdout,
  stderr, exit status and files as the branch.
- 11 deliberate breaks each failed a test: the symlink check, the exit status and the stream of each command, render's working
  directory, check.mjs's stdin for its helpers, a broken parser, a random seed.
- The picture.mjs lines that ended as 3 errors gave 0 errors once the draw outside a test started the command; Stryker
  chose 8 runners from `'50%'`.
- Skill scanner on `plugins`: no high finding. Its other two folders need a build and were not scanned.

## Prior art

[prior-art.md](prior-art.md). Source check: confirmed 37 / not supported 3 / couldn't open 0 / uncited 8; the three were
corrected in the report. Web search timed out; it rests on fetched docs and GitHub.

- ESLint is the closest match: `cli.execute(args)` returns the exit code, the bin file only sets `process.exitCode`, and a
  small test file keeps real starts for stdin, signals and fatal errors.
- npm patches the real globals around each test (env, cwd, streams) and allows one fixture per test chain, because they are
  shared by the whole process. Prettier starts a child per test, the opposite trade-off.
- Stryker: limit = net time × `timeoutFactor` (1.5) + `timeoutMS` (5000) + overhead; `concurrency` also takes a
  percentage such as `"50%"`; a timeout counts as detected.

## Findings

**Mutation run of the five scripts** (2026-12-23, 8 runners, 165 min 35 s): arrows.mjs 4 uncovered; check, render, draw
and picture.mjs 89 together; 26 timeouts of 1,518 caught (1.7%); 0 errors. From about 13:05 to 14:16 another session's
process had used up the machine's memory, so check.mjs and render.mjs were measured again (29 min 38 s): 8 of render's 9
timeouts became caught mutants. Combined: 4 uncovered in arrows.mjs (goal: fewer than 10), 89 in the other four (at most
100), 18 timeouts of 1,518 caught (1.2%, goal at most 2%), 0 errors, 617 surviving.

**The drawing scripts will move** (message from the session "Unify Mermaid and BPMN Diagrams", 2026-12-23; not confirmed
by the user here): they go to `plugins/shared/diagrams/`, check.mjs and draw.mjs lose their npm install, and that is to
be built before this branch is merged (branch `fix/diagrams-single-package-json`, nothing built yet). Then this branch's
tests need adapting: the install, cache folder and `parserFolder` tests go away.

That session has since built the move (last commit 2026-12-23 18:39, not in main). A test merge of the two branches
conflicts in 8 files and leaves `call-main.mjs` in a moved folder (measured, `git merge-tree`).

Last checks (2026-12-23, on 598d54af with the four fixes): `npm test` 594 Node tests passed, 2 skipped, 847 Rust tests
passed, 1 skipped; typecheck and skill scanner exit 0. The mutation run was not repeated after the fixes.

**After the move** (2026-12-23). #288 put both drawing skills into `plugins/shared/diagrams/`, with their libraries. Main
was merged into this branch (846582f0, then dfd80471 with #289 and #290) and the tests were adapted:

- Gone with the installs: `parserFolder`, `packagesFolder`, their tests, and the cache part of `mutate:node`.
- render.mjs starts a browser now. Its time limit counts from the start of the process, so the tests give each call a
  clock that starts at 0. The tests that copy the plugin delete their copy (7 and 8.5 MB per run before).
- Stryker leaves out the built `lib/` and the plugin's copy of glance.mjs.
- `callDraw` uses `callMain`, since both skills are in one plugin.
- 17 command starts gave the same output, exit status and files as main's; one page differs in the random line shapes
  Mermaid draws, as main's does from itself. 12 deliberate breaks each failed a test.
- The parking-lot follow-up on random seeds is done: main draws seven samples byte for byte, and a random seed failed it.
- Review: four fresh reviewers and three verifiers. 1 medium and 6 low findings, none in the commands; all fixed (ba87e297).
- Mutation run, 8 runners, 86 min: arrows.mjs 3 uncovered; check 65, render 25, draw 3 and picture 0, together 93; 12
  timeouts of 1,678 caught (0.7%), 0 errors. browser.mjs, new with the move: 44 uncovered and 91 surviving, because its
  own tests start it as a separate process.

## Options

### How the full mutation run is used

Picked: now and then, by hand; it does not run in CI (user, 2026-12-22). So nearly 3 h is accepted and nothing is
designed to cut the time.

### How the tests call the three scripts

Picked: option 2, check.mjs and render.mjs get a `run` function that does what the command does and returns the exit
status; draw.mjs exports `draw` (user, 2026-12-22). Renamed to `main` after the plan review (user, 2026-12-23).

Rejected:

- 1, the smallest: export only `draw` and call `checkMarkdown` and `renderPage`. About 40 mutants of the command part
  stay unmeasured, and the tests need their own copy of the lines that print problems and pick the exit status.
- 3, `run` also returns the printed text, as in glance.mjs and gate-page.mjs. More rewriting (render.mjs prints warnings
  deep inside), and in draw.mjs the "downloading" line would come after the 410 MB download.

## Plan review

### Plan review round 1 (2026-12-22)

Four fresh reviewers: correctness (fable), fit (opus), simpler (sonnet), naming (opus). 18 findings, one of them reported
twice: 17 different ones, 0 blocking, 6 should-fix, 11 consider. None dropped. The user took all recommendations (2026-12-23); the plan was edited and
the scratch build changed the same way: 44, 34, 21 and 21 tests pass.

| #   | severity   | finding                                                                                                                                                                                                        | decision                                         |
| --- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | should-fix | Task 2 doesn't say that the draw which looks for a browser gets the real environment; built as written, 5 tests fail instead of skipping without a browser (two reviewers; confirmed by running both versions) | fix                                              |
| 2   | should-fix | `run` in check.mjs and render.mjs prints and returns a number; this repository calls that `main`, and check.mjs has another `run`                                                                              | fix: `main` (user)                               |
| 3   | should-fix | the helper `command` is the one path that doesn't start the command                                                                                                                                            | fix                                              |
| 4   | should-fix | the option `start` in draw.test.mjs defaults to `callDraw`, which starts nothing                                                                                                                               | fix                                              |
| 5   | should-fix | `alone(dir, bin)` doesn't say that it returns environment variables                                                                                                                                            | fix                                              |
| 6   | should-fix | "the run" for a mutation run in three places                                                                                                                                                                   | fix                                              |
| 7   | consider   | a mutant that leaves a promise open waits for the time limit, now 4 times the test time                                                                                                                        | note on the page                                 |
| 8   | consider   | `not a process file` stays a started command, though it isn't among the 11                                                                                                                                     | fix                                              |
| 9   | consider   | mutation-testing.md: "about 2 min for one file" is wrong for these scripts; two more scripts stay uncovered                                                                                                    | fix                                              |
| 10  | consider   | the two rules for that page contradict real starts and install checks the plan keeps                                                                                                                           | fix                                              |
| 11  | consider   | the new render start uses the user's cache and PATH                                                                                                                                                            | fix                                              |
| 12  | consider   | headings of Tasks 3 and 4 read as orders                                                                                                                                                                       | fix                                              |
| 13  | consider   | "the page" in Task 5 is another page than in Task 4                                                                                                                                                            | fix                                              |
| 14  | consider   | the before/after comparisons repeat what the tests check                                                                                                                                                       | declined: minutes of work that protect the users |
| 15  | consider   | renaming the private `run` can be avoided by another name for the export                                                                                                                                       | solved by 2                                      |
| 16  | consider   | merging main isn't part of the feature                                                                                                                                                                         | declined: decided earlier (D6)                   |
| 17  | consider   | the bpmn part alone would be a smaller first delivery                                                                                                                                                          | declined: the rest is small, one pull request    |

Fix check (fresh agent): findings 1-9 and 11-13 PASS. 10 FAIL: the page's second rule had lost the word "in-process", and
the browser check fitted neither rule. Edited, with three smaller points of the same report. Not checked again by an
independent agent: this last edit is wording in Task 5, step 4, and one environment in Task 2, step 7.

## Tasks

- Task 1: base 5eae5d93, untracked: this folder. Conflicts resolved in AGENTS.md and flake.nix; 592 Node tests, 0 failed.
  deviation (flake.nix, decided by the user, see Deviations)
- Task 2: base 6b403523, untracked: this folder. files clean (103 lines of ~100; adds as named). Commit 72153735.
- Task 3: base 72153735, untracked: this folder. files clean (284 lines of ~320; adds as named). Commit edba55d7.
- Task 4: base edba55d7, untracked: this folder. files clean (143 lines of ~140; adds as named). Commit bdd129ce.
- Task 5: base bdd129ce, untracked: this folder. files clean (34 lines of ~35; adds as named). Commit 598d54af. `npm test` 595 Node and
  847 Rust tests, 0 failed; typecheck passes; skill scanner exit 0.
- Fix 1: base 598d54af, untracked: this folder and the audit file. render.mjs and render.test.mjs. files clean.
- Fix 2: base 598d54af, same untracked. draw.test.mjs and mutation-testing.md. files clean.
- Fix 3: base 598d54af, same untracked. mutation-testing.md. files clean.
- Fix 4: base 598d54af, same untracked. check.test.mjs. files clean.

## Rulings

- 2026-12-23, Task 3: `check.mjs <doc> --root` without a value still crashes with the same TypeError and exit status 1,
  but Node's stack trace has one more line, `at main` — moving the code into a function does that; every designed output
  is byte-identical — costs nothing unless something parses that trace. confirmed
- 2026-12-23, Finish: the executor's final review and /review-code's lenses ran together, as five reviewers and one
  verifier, on this run's commits only (6b403523..598d54af) — the mutation testing commits below had their own review
  (docs/audits/2026-12-21-review-branch-mutation-testing.md) — a problem between the two parts could be missed.
  confirmed
- 2026-12-23, Fix 1: `main` in render.mjs has no default for its second parameter, although the plan wrote
  `root = process.cwd()`; the working directory is read where the page is drawn — the default threw before any message
  when the folder is gone — nothing: a call without it still uses the working directory. confirmed

## Parking lot

- `plugins/default/skills/bpmn/tests/draw.test.mjs`: "same file, same diagram" catches a truly random seed only about
  six times in ten, because 17 of 30 random seeds draw the ORDER sample the same way. The old test had the same
  weakness (7 of 12 runs each, measured). A sample that every seed draws differently would fix it. Pick: a
  follow-up, once the drawing scripts have moved. Done by the move, see **Findings**.
- `plugins/flows/skills/diagrams/scripts/check.mjs`: started from a deleted folder it ends in a stack trace, before this
  branch too (found by the fix check). Pick: drop.

## Deviations

### Task 1 also has to touch flake.nix

Status: decided 2026-12-23: keep both tools on that line (user). confirmed

The plan expects one merge conflict, in AGENTS.md. Main has since gained #282, which adds `cargo-deny` to the same
line of flake.nix where the mutation testing branch adds `cargo-mutants`, so the merge conflicts there too, and Task 1
doesn't list that file (measured with `git merge-tree`, 2026-12-23).

Options: keep both tools on that line (recommended: neither side loses anything); or stop and change the plan.

### The build happens on test/direct-script-tests

Status: decided 2026-12-23: here, not in the mutation-testing worktree (user). confirmed

The session was started in a new worktree, on a branch at origin/main (5eae5d93). `worktree-mutation-testing` is merged
into that branch instead of the other way round; the resulting tree is the same, and the old branch stays untouched.

## Walkthrough

| goal                                                     | plan task | file:line                                         | test                                                                                     |
| -------------------------------------------------------- | --------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| G1 at most 100 uncovered in check, render, draw, picture | 2, 3, 4   | `draw.mjs:122`, `check.mjs:356`, `render.mjs:573` | measured: 89                                                                             |
| G2 arrows.mjs fewer than 10 uncovered                    | 2         | `arrows.test.mjs:181`, `call-draw.mjs:6`          | measured: 4                                                                              |
| G3 timeouts at most 2% of the caught mutants             | 5         | `stryker.config.mjs:27`                           | measured: 1.2%, 0 errors                                                                 |
| G4 nobody notices a difference                           | 2, 3, 4   | the entry guards of the three scripts             | commands compared before and after; the three `started through a symlinked folder` tests |

## Review

- Verdict: 1 to fix before merge, 3 worth doing. [Report](../../audits/2026-12-23-review-direct-script-tests.md)
- Fixed: all four, 2026-12-23. Fix check by a fresh agent: 4 PASS; it corrected one number on the page.

## Learned

- `docs/components/mutation-testing.md`, "Reading the results": another program that takes the machine's memory adds
  false timeouts, which count as caught; run that file again alone.

## Run verdict

Worked as a whole: not checked: Windows and macOS; clean: not checked: Windows and macOS (everything that ran on Linux
is green, and the review fixes took one round). By Decide's rules, 2026-12-23.
