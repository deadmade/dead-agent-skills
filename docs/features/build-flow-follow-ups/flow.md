---
flow: feature
phase: done
now: 'Done: PR handed over for build-flow-follow-ups.'
---

# Build flow follow-ups: flow

## Request

> Hey, could we please tacke all the parking lot stuff we havent done yet?

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The supervisor's cut, not the user's words: this run does the 26 items in [items.md](items.md), all of them and nothing
that is not in it.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2027-01-01. Reopened 2027-01-01: the plan review changed the wiring map, the Flow, the Files, one seam and D6 to D10 and D14; approved again 2027-01-01
- Gate 2, plan approved: 2027-01-01, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2027-01-01 (User, "2 confirmed"): fix 1, 2, 3, 5, 6, 7, 8, 11, 14, 15, 16, 17 and 19 with the supervisor's corrections; 18 stays as it is; 4, 9, 10, 12, 13 and 18 go into the pull request. The every-claim pass: none, by the supervisor (review-code/extra-passes)
- Gate 4, decisions approved: 2027-01-01, by the supervisor (decide/decisions, decide/parking-lot): all confirmed, every parked line a follow-up. The four commits: by the supervisor (decide/commits); the tests on Windows not run before the pull request: accepted by the user
- Gate 5, pull request approved: 2027-01-01, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

<!-- Phases the user chose to skip, and why. -->

- The tests on Windows: accepted by the user, 2027-01-01 ("1 accept", to "make the four commits, and accept that its tests have not
  run on Windows yet?"). The Windows half of the test job (`.github/workflows/test.yml`, `windows-latest`) ran nowhere, and it
  applies to the changed `plugins/flows/scripts/snapshot.mjs`, `tools/harness-compiler/src/flows/compose.ts` and their tests. The
  pull request's own Windows job shows the result before the merge.

## Grounding

Plan checked at e51b037816b1b672553dba564658a33b10d9a59a

Read at 03aff474 (rebased onto e51b0378 on 2027-01-01; no file the design touches changed but docs/components/flows.md and
docs/history.md), by this session in full: the steps, stage files, the four conductors, `snapshot.mjs`, `compose.ts` and
its tests. "Measured" was run on 2027-01-01.

- All 26 items still hold (verified against the text). None was settled by the other runs of this batch.
- Item 10, measured: superpowers' `review-package` refuses two snapshots of a tree without a commit in between
  (`HEAD is not a descendant of BASE`, exit 3), takes the pair once the second snapshot has the first as its parent, and
  takes `HEAD..<snapshot>` for the final review.
- Item 16, measured on git 2.56.1: `git update-index --add --stdin` fails on a name that is gone (exit 128); with
  `--remove` it skips that name and adds the others.
- Item 19, counted in `docs/features/*/flow.md`: 18 of 18 runs reopened Gate 1, 31 times together. In 12 of the 18 the
  note names the file list or the wiring map; the plan review is named in at least 9 (items.md). One run
  (`diagrams-one-place`) had its spec and Design section read by a fresh reviewer before Gate 1: 7 findings were worked in
  before the user saw it, and it reopened once, for one decision.
- Item 20, measured on the built files: 13,677 characters of padding, 9,463 of them in /factory's starting stop table,
  which is copied into the user's project as `docs/stop-table.md`. The other seven files hold 4,214.
- Item 18: the last trial (2026-12-23, `diagrams-one-place`) ran /implement on a small plan with a diagram. /implement's own
  text lists what its gate shows for a plan and leaves the page out (`skills/implement/SKILL.md`, Phase 2); the page is
  only the last line of the gate step. That this is the cause is inferred.
- Item 1: /implement often starts days after the design, so its `<START_HEAD>` can already be newer than the commit the plan
  was written against. Nothing records that commit.
- Item 9: superpowers forbids telling a reviewer what not to flag (`subagent-driven-development/SKILL.md`, step 3). The
  decided deviations can go in as part of what was requested.
- Item 13: the label of an inline /fix is already unique (`Fix <n>`, `Check <n>`), so it can name the heading.
- Length: /design-feature's SKILL.md has 19,462 of 19,545 characters; every other built file is under 19,000.

## Prior art

[prior-art.md](prior-art.md). Four shapes: documents checked against each other after the tasks (spec-kit); the author reads
the code and a fresh reader checks the design for open questions (superpowers); one plan with a code map and an optional
reviewer (BMAD); snapshots a tool keeps (Cline). In the pages read, none has a fresh agent check the design against the
code before the user approves it. On accepted deviations: superpowers never tells a reviewer what to ignore, BMAD drops a
repeat only while the code is unchanged. Source check: 8 confirmed / 0 not supported / 0 couldn't open; one inference dropped.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

**The page at a small plan's gate (Task 7), 2027-01-01.** `trial/run.sh` with the text after Tasks 1 to 6, `claude-sonnet-5-6`,
Claude Code 2.1.358. Three runs, three results, three pages written and named in the last message:

| run    | page | gate reached | cost in dollars |
| ------ | ---- | ------------ | --------------- |
| t7old1 | yes  | yes          | 0.16            |
| t7old2 | yes  | yes          | 0.16            |
| t7old3 | yes  | yes          | 0.16            |

The trial ran with `trial/plan.md` as it was; treefmt later added one empty line after **Files:** there.

The script printed `rendered: false` for runs 1 and 3, because the command held the path in a variable; their logs show the command
without an error, and the page files exist. By D13 no text changes: `drafts/7-page.patch` stays unused, and the three
runs with new text weren't made. Why the trial of 2026-12-23 missed the page is unknown.

**Checks before the code review, 2027-01-01,** on 55d058ae, tree clean but for this folder: `node scripts/test.mjs repo` green;
`node scripts/test.mjs node` green (779 pass, 0 fail, 3 skipped); `npm run typecheck` green; `npm run scan-skills` green (no
finding at high or above); `npm run check:harnesses` green (Codex, opencode, Antigravity). `node scripts/test.mjs rust` green on e5187c0a (937 passed,
doctests ok); no Rust file changed on this branch. `cargo clippy` and `cargo deny` not run, for the same reason.

**Checks with the fixes in, 2027-01-01,** on snapshot 0e290878, which is 55d058ae plus the 13 fixes in six
files: repo, node (779 pass, 0 fail, 3 skipped), typecheck, scan-skills (no finding at high or above) and check:harnesses all green.
Those six files are unchanged since. No Rust file changed.

**Rebase and checks at the close, 2027-01-01.** main had moved to 64cf4c33, and the branch was rebased onto it, since nothing was
pushed (the supervisor, start/base-moved). One conflict, in `docs/history.md`: main had realigned the ideas table and taken out
rows of its own. It is now main's table without the four rows this branch finishes, so no text had to be chosen over another.
On the rebased branch (798e9908), after `npm ci`: repo green; node 793 tests, 790 passed, 0 failed, 3 skipped; typecheck green;
scan-skills no finding at high or above; check:harnesses green (Codex 0.180.0, opencode 2.3.0, Antigravity 1.5.13). Rust not run
again: no Rust file, `Cargo.toml` or `Cargo.lock` changed here or on main. Commit ids elsewhere in this file and in the review's
file are from before this rebase: 55d058ae is now 9da7e30f, e5187c0a f4fb2ff3, c99136fc 6396720e and bb59ee01 a8cb92a4.

## Options

<!-- One `### <decision>` heading per decision, then `Picked: <the choice in plain words>`; below it, the options
offered and the recommendation. -->

### When a design is checked against the code (item 19)

Picked: one fresh reviewer before Gate 1 (User, 2027-01-01, "pls apply your recomendations!").

- One fresh reviewer before Gate 1, the four plan reviewers stay (recommended): one agent more per design run. It can't find
  what only shows while the tasks are written.
- Three reviewers before Gate 1 (fit, correctness, simpler), again on the plan: finds more, about three agents more.
- The session rechecks its own file list and wiring map (the smallest): free, but the author checks itself.

### The page at a small plan's gate (item 18)

Picked: name the page and try it with Sonnet, at most six runs; a clearly higher cost than about 1 dollar a run is a new question (User, 2027-01-01, "pls apply your recomendations!").

- Name the page in /implement's and the other flows' own gate text, and try it with Sonnet, at most six runs (recommended).
- The same text without a trial (the smallest): nobody knows whether it helps.
- Leave it: Opus always showed the page.

### Alignment spaces in tables (item 20)

Picked: leave it out (User, 2027-01-01, "pls apply your recomendations!").

- Leave it out (recommended): 4,214 characters in seven files; the other 9,463 are in a table users get as a file.
- Strip them in the build, except in that table.

### The other 23 items

Picked: yes, all 23 with the six named calls (User, 2027-01-01, "pls apply your recomendations!").

As listed in items.md, with the calls named in the question.

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

### Design check before Gate 1, 2027-01-01

One fresh reviewer (opus) on the spec and the Design section: 10 findings, 0 blocking, 7 should-fix, 3 consider; none dropped.
All are corrections and worked in: the chain of snapshots for fixes and the final review (D9, measured by the reviewer),
the pack sentences and the accepted files on the list (D10, D14), the commit to compare with (D7), which files move (D8), a
second install in the proof (D15), the way to design-check.md from a reopened gate (D6), step lines in bullets and the
wording of R12 (D16, D17), two lines in the stop table, one wrong line number. It measured /fix's text at 18,818 of 19,000
characters with a draft of the changes.

### Plan review round 1, 2027-01-01

Four fresh reviewers: Correctness (fable), Fit (opus), Simpler (sonnet), Naming (sonnet). 26 findings, 0 blocking; merged into 17. Correctness and Fit each built all tasks in a scratch copy: patches apply in order, builds without a `problem:` line, the
Node suite 781 passed. Dropped: 0. Recommendation per finding; the user's decision follows below.

Should-fix:

1. The fallback for the compare commit can pick a commit of a merged side branch and miss what the merge brought (Correctness,
   Fit; measured by both and by this session). `--first-parent`.
2. The comparison runs only before the first task, and would read the build's own commits as newer code (Correctness, Fit;
   read, listing measured). Again after a rebase or merge; compare with the commit the branch stands on; write the
   compared commit down so that it isn't asked twice.
3. Without commits, every review also holds the run's own notes, and sees the coordinator's rulings (Correctness, Fit;
   measured by both). Write the package with plain `git diff`, without the run's folder (measured by this session). The
   script's new parent option is then not needed.
4. The glossary move doesn't say what to compare with, what a no means, or that the copy is checked before the original goes
   (Correctness, Fit; read).
5. A worker /factory starts gets the run folder without the glossary and decision records (Fit; verified in
   `factory/SKILL.md:59-61`).
6. Reviewers also get refused changes and those of other tasks as requested (Simpler; read). Only accepted ones that touch the
   task, all of them for the final review.
7. The page trial's take-back leaves the rejected text staged (Correctness; measured). `git apply -R --index`.
8. Names: `closed` reads as a finished task; `worktree/mixed-file` and `worktree/stale-plan` name half their case;
   `design-check.md` also holds Gate 1; a test title and a helper name (Naming). `Ruling: accepted`, `worktree/file-move`,
   `worktree/newer-code`, `gate-1.md`, "reference file", `problemsWith`.

Consider:

9. A dropped finding isn't copied from the executor's record, so Decide never shows it (Fit). Settled by `Ruling:` in 8.
10. The second snapshot fails when git lost the base (Fit). Settled by 3.
11. The plan says evaluate.md names design-check.md; it goes there through Phase 4 (Correctness, Fit). Correct the plan.
12. An old run without a Design section writes one past Gate 1, never checked (Fit). One sentence in the gate file.
13. Task 8 runs `flows-uses.mjs`, which `npm test` covers (Simpler). Drop it.
14. Two task headings (Naming). Reword.
15. Leave: a new ADR can take a used number (Correctness); /design-feature already has it checked again at the commit.
16. Leave: docs before the trial (Simpler); the trial can change texts, and the full checks should run over the final state.
17. Leave: `Plan checked at` (Naming); the build now writes that line too, so "reviewed" would be wrong.

Decided, 2027-01-01. User ("pls apply your recomendations!"): the third part of 2, 3 with plain `git diff`, 5, the names in 8,
9 and 12. By the supervisor (design-feature/findings): 1, the first two parts of 2, 4, 6, 7, 11, 13, 14, the test title and
the helper name of 8; 15, 16 and 17 stay. The supervisor's own check changed the wording: the ledger uses the pack's form
`parked — <finding> — Ruling: <why the code stands>`, since `Ruling: accepted` reads as the opposite; the glossary text moved
out of the shared step into /implement, because /fix has no room and only /design-feature's notes have those lines; the
comparison ends at the commit the branch was cut from or moved onto, never at a local default branch that can be behind;
the diffs work from a subfolder; the package lands in the executor's workspace.

Changed: spec.md nothing. plan.md: the wiring map, the Flow, the Files, one seam, D6 to D10, D14, D19, Tasks 1 and 3 to 8, all
patches but 2's checks, 6 and 7. Known limits, left: `--first-parent` reads too much, and can miss a commit, when the plan was
checked on a branch of its own that was merged later; older commits that arrive by a fast-forward are missed. 15's reason
is only partly true: /design-feature's rule isn't read by the flow that commits the record.

Measured on the revised drafts in the scratch copy: the patches apply in order, the build has no `problem:` line
(design-feature 19,455, fix 18,892, implement 18,396), 211 tests pass, `check-repo` passes.

**Fix check** (one fresh agent, opus, played the steps in scratch repositories): findings 1 to 14 PASS. New: one should-fix, a
yes to moving a glossary that is newer in the build's folder would have undone its newer entries; now only the run's own
entries are added there. Four consider, worked in: the move comes before **Newer code**, the file here is compared with the
other checkout's `HEAD`, the cost in the final review's ruling, D6's wording. Also fixed: started from a third folder, a flow
still asked which of two equal newest copies counts, against R7; it now takes the newest. These last edits were built and
tested, not reviewed again.

### Plan review round 2, 2027-01-01

The supervisor's check at Gate 2 (design-feature/gate-2) didn't pass; the user picked "fix first" ("pls apply your
recomendations!"). Two points and 19 small ones. No line of spec.md or of the Design section changed.

- Cost of the trial: the rule now holds for every run. Ask when a run was ended by the hard stop or cost more than 1.20 dollars, or when the runs together cost more than 6. The docs say that agents count toward the hard stop and that a
  run can pass it a little (code.claude.com/docs/en/cli-reference).
- Newer code: the shipped text now compares with the remote branch too and forbids a local one that is behind. Measured with a
  clone whose `main` is one commit behind: `main` alone gives an empty list, both names give the newer file. Task 4 plays it.
- Small ones worked in: 1 to 7, 9, 11, 13 to 19, and 10 as four words. `trial/run.sh` was tried with a stand-in for `claude`
  (good, `ls` only, no file, skill not loaded: all told apart) and against a dead address: the copied flows and diagrams
  load, `web-mcp` comes from the installed version, because managed settings lock it. Task 6's new proof step was played:
  without the second install the old code passes.
- Left: 8 would add a case to D7, so it is in the **Parking lot**. 12 (a comment on the template's `ADRs:` line) isn't in the approved file list's wording, so it is there too. 14 in part: the copy rule of start.toml and the main-checkout rule are only read, not played.

Measured on the final drafts: patches apply in order, each of the eight states builds (design-feature 19,482, fix 18,990,
implement 18,472 at the end), 211 tests, typecheck and `check-repo` pass, and patch 7 can be taken back with `-R
--index`. The supervisor's second check passed: it confirmed these numbers, and prettier and taplo accept every
patched file. Its eleven corrections are worked in after it; fix is now 18,995, implement 18,503, all else as above (the trial's look-ahead on cost, lost logs and unequal counts; the
lost base of a single task's review; wording). "About 30 times" stays: counts differ by how an entry is read.

Done as the build's first step, 2027-01-01: rebased onto 2e0e5e4e (fixed rule start/base-moved, never pushed), patch 8's `docs/history.md` hunk made again on it, the same four rows.

## Tasks

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

- Task 1: base 7ab2e7e2ea307a269d12f93e521315c30b7ae31a, files clean
- Task 2: base f5c7e814ad0e188705659fee5061902d917eebac, files clean
- Task 3: base 0ffadfc56ea804dc83277badd8ca9ff0e40cc841, files clean
- Task 4: base ed6fb9154524207ad47d94cf285b82a23adcad47, files clean; its fix c99136fc also changed `steps/execute.toml` and `gate-1.md`, by the user (Deviations, "Moving the glossary can lose staged text")
- Task 5: base cb28085722e72747aa6b3ee976ef91dbb6bcd885, files clean
- Task 6: base 86748903b9dd331d7232579fabbbe805673f0452, files clean
- Task 7: base c2f1cddee137b2ce163f83e3b646385224459f94, files clean
- Task 8: base 7d0afa034743a6a41e9d93c187c0f1d39d0d889d, files clean
- Fix 1: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 2: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 3: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 5: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 6: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 7: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 8: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 11: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 14: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 15: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 16: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 17: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean
- Fix 19: base 43c87ce8376a5c47c4959f5f7627bb5580e871b5, files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2027-01-01, Task 2: the reviewer's "cannot verify" (build, typecheck, 211 tests) is settled by Task 3's own green run of the same commands on top of it — cost if wrong: a failing suite, caught by Task 8 — confirmed, by the supervisor (decide/decisions)
- 2027-01-01, Task 3: "cannot verify" on R2's reading side is settled: steps/worktree.toml (Task 4) names `Plan checked at <commit>` under Grounding and falls back to the date — cost if wrong: a plan compared by date — confirmed, by the supervisor (decide/decisions)
- 2027-01-01, Task 4: "cannot verify" R7's second /fix is Task 6's file; the Glossary terms come from the template comment, as decided at Gate 2 (point 12) — cost if wrong: one question less about foreign edits — confirmed, by the supervisor (decide/decisions)
- 2027-01-01, Task 8: correct the flows.md sentence on an inline /fix (only its options and pick stand under the label, skills/fix/SKILL.md:37-38) although the draft's wording is settled — Step 2 asks to read the paragraphs against the code — cost if wrong: one doc sentence. The final review called it a deviation; the user confirmed it (Deviations, "Two sentences the final review named") — confirmed, by the supervisor (decide/decisions)
- 2027-01-01, final review: the spec's "18 runs, 31 times" and the docs' "19, about 30" both stay — the spec was written one run earlier and is approved — cost if wrong: a number in a finished spec — confirmed, by the supervisor (decide/decisions)

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

Picked at Decide, 2027-01-01, by the supervisor (decide/parking-lot): all follow-ups, none now. Note for the lines on /fix: its built
text has 18,999 of its 19,000 characters, so each needs something cut there first.

- `plugins/flows/steps/worktree.toml`: a run without a `Plan checked at` line whose gate passed in the same session compares by
  date, which can list nothing although the code moved. It could start from the commit the gate stood on. For the pull request. → follow-up
- `plugins/flows/references/flow-template.md`: a comment on the `ADRs:` line, as the `Glossary:` line has one. → follow-up
- `plugins/flows/skills/fix/SKILL.md`: what the session does when the proof reports a failed install. No room there now. → follow-up
- `plugins/flows/steps/worktree.toml`: `<remote>/<branch>` where the newest copy isn't on `origin`. → follow-up
- `tools/harness-compiler/src/flows/compose.ts`: an unquoted `<flow-root>/references/s.md#part` in prose isn't refused (deferred minor, Task 2) → follow-up
- `tools/harness-compiler/test/compose.test.ts`: the near-miss test tries `-` and `1.` but not `*` and `+` (deferred minor, Task 2) → follow-up
- `plugins/flows/skills/design-feature/references/gate-1.md`: on a late reopening a corrected fact may also stand in a task, which the text doesn't name (deferred minor, Task 3) → follow-up
- `plugins/flows/skills/design-feature/SKILL.md`: the old-run rule's line is over 120 characters (deferred minor, Task 3) → follow-up
- `plugins/flows/steps/start.toml`: two lines are over 120 characters (deferred minor, Task 4) → follow-up
- `plugins/flows/steps/execute.toml`: nothing says that a final-review finding which only repeats an accepted change gets a ruling instead of the fix wave (deferred minor, Task 5) → follow-up
- `plugins/flows/steps/execute.toml`: in native execution `task-done` writes HEAD into the ledger although snapshots stand in for commits (deferred minor, Task 5) → follow-up
- `plugins/flows/steps/plan-shape.toml`: the planned size doesn't say that lockfiles are left out (deferred minor, Task 5) → follow-up
- `plugins/flows/skills/implement/SKILL.md`: "in the same way" in the second ask case can be read as waiting for `cmp`, which always differs there; then the original stays although the user said yes (deferred minor, Task 4) → follow-up
- `plugins/flows/skills/fix/SKILL.md`: a base git no longer has is noticed by the proof agent, after its prompt was written without the hunks (deferred minor, Task 6) → follow-up
- `plugins/flows/skills/fix/SKILL.md`: the cause text of an inline /fix has no label of its own under Findings (deferred minor, Task 6) → follow-up
- `docs/components/flows.md`: "without the run's folder" leaves out that files a task lists there are added (deferred minor, Task 8) → follow-up
- `docs/history.md`: two open ideas look done already (a failed or lost starting snapshot; /fix copying all untracked files) (deferred minor, Task 8) → follow-up
- `plugins/flows/skills/fix/SKILL.md`: an inline /fix isn't told whether Newer code applies; the worst case is a needless comparison (deferred minor, final review) → follow-up
- `tools/harness-compiler/src/flows/compose.ts`: a link to a stage file without `references/` in its path, as `[x](building.md)` inside references/, isn't refused (deferred minor, final review) → follow-up
- `plugins/flows/skills/design-feature/SKILL.md`: no text says to write the terms on the Glossary line, so the move will ask in most runs (deferred minor, final review) → follow-up
- `plugins/flows/skills/implement/SKILL.md`: a restarted /factory worker asks again about the move after a no (deferred minor, final review) → follow-up
- `plugins/flows/steps/worktree.toml`: "in its place" has nothing to refer to when `<old>` came from the date (deferred minor, final review) → follow-up
- `plugins/flows/scripts/snapshot.mjs`: a tracked file that vanishes while `git add -u` works can still stop the script; running it
  once more would do (final code review, 11; older than this branch) → follow-up
- `plugins/flows/skills/factory/SKILL.md`: with an older stop table, a misfit found by **Newer code** may be answered by
  `deviations/file`, although it is the user's (final code review, 12) → follow-up
- `plugins/flows/steps/close.toml`: **Newer code** also runs after a rebase at Close, where nothing may write flow.md (final code
  review, 13) → follow-up
- `plugins/flows/steps/execute.toml`: the list of paths a rebase brought (`git diff --name-only <from>~1 <to>~1`) names a renamed file
  only by its new name; `--no-renames` lists both (fix check of 6; measured) → follow-up
- `tools/harness-compiler/test/compose.test.ts:14`: a check, for /learn: the tests leave their folders behind, 7,971 `compose-*` folders with
  210 MB in the temp folder here. Remove them after each run; first show that the count grows today → follow-up

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### Moving the glossary can lose staged text

Status: decided 2027-01-01: A, the original stays and the user is told, and the four small wordings are fixed (User, "Apply your recommended options"). Confirmed at Decide

Found by Task 4's reviewer, measured again by this session. When part of the glossary or a decision record is staged and the
file was changed after that, the copy holds only the file, `cmp` finds no difference, and
`git restore --staged --worktree` drops the staged text. The plan's wording is settled, so a fix is a deviation.

- **A (recommended):** the original stays when `git diff --cached -- <file>` and `git diff -- <file>` both print something, and
  the user is told. It follows D8: the original goes only once everything in it has arrived. No new question.
- **B:** ask in that case.
- **C:** leave it. The text survives only as a loose git object.

With it, four small wordings from the reviews: remove the original only once `cmp` finds no difference; ask when the
Glossary line names no terms; name the path form for a file in the run's folder (a plain path prints nothing from a
subfolder); in gate-1.md, bring the spec and the Design section to an answer, and log a check without findings.

### Two sentences the final review named

Status: decided 2027-01-01: both, the corrected docs sentence stays and the newer-code sentence names the plan (User, "Apply your recommended"). Confirmed at Decide

- `docs/components/flows.md`, /fix: the draft said that an inline /fix "keeps its cause under its own label". Only its options and
  the approved choice stand there (`skills/fix/SKILL.md:37-38`). The session had it corrected (bb59ee01) and called that a
  ruling; by the plan, another wording is the user's. Keep the correction (recommended), or go back to the draft.
- `plugins/flows/steps/worktree.toml`, **Newer code**: "each path … that they name" has no clear subject. Name it, "that the plan
  or list names or that holds a name it uses" (recommended), or leave it. /fix has five characters left, so two words go
  elsewhere in the paragraph.

### Approved wording the final code review found wrong

Status: decided 2027-01-01: fixed with the corrected wording (User, "2 confirmed"). Confirmed at Decide

- /fix's proof takes a listed manifest's lockfile back too (1). To make room it says "Judge the failure by step 1 of Phase 4; put
  that rule in the prompt." instead of the rule's words.
- **Newer code** lists a renamed file under both names (3).
- Without commits, a reviewer hears which paths a rebase or merge brought, by `git diff --name-only <from>~1 <to>~1` (6), and gets
  no ids and `git diff` lines from a review template (8).
- `docs/components/flows.md`: the sentences of 5, 11, 14, 15, 16 and 17. Approved R11 and R12 stay wider than the build: a tracked
  file that vanishes can still stop the script, and some forms of a stage file's path aren't noticed. Named in the pull request.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                          | plan task  | file:line                                                                                                                   | test                                                                                         |
| --------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| G1 a reviewer checks a design first           | 3, 8       | `plugins/flows/skills/design-feature/references/gate-1.md`, `skills/design-feature/SKILL.md:151`                            | prose; the same check was run in this run's own design                                       |
| G2 a build fits the code and has its notes    | 3, 4, 6    | `plugins/flows/steps/worktree.toml:24-34`, `steps/start.toml`, `skills/implement/SKILL.md:87-94`, `skills/factory/SKILL.md` | prose; played in scratch repositories                                                        |
| G3 reviews and proofs get what they need      | 1, 5, 6, 7 | `plugins/flows/steps/execute.toml:41-65`, `steps/plan-shape.toml`, `skills/fix/SKILL.md:116`, `scripts/snapshot.mjs`        | `plugins/flows/tests/snapshot.test.mjs`; packages and proof played; the page's trial, 3 of 3 |
| G4 a mistake in a flow's text stops the build | 2          | `tools/harness-compiler/src/flows/compose.ts`                                                                               | `tools/harness-compiler/test/compose.test.ts`                                                |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: 2 to fix before merge. 19 findings, 3 dropped, 4 settled by a recorded decision; lenses skipped: none. Audit file:
[2027-01-01-review-build-flow-follow-ups.md](../../audits/2027-01-01-review-build-flow-follow-ups.md). The docs lens left five
claims in `docs/components/flows.md` unchecked; they are listed there under **Skipped**.

Fixed 2027-01-01: 1, 2, 3, 5, 6, 7, 8, 11, 14, 15, 16, 17 and 19, in one wave, all 13 PASS in the fix check by a fresh agent, which
played 1, 3 and 6 in scratch repositories. Left: 4, 9, 10, 12
and 13, because their effect was not shown, and 18, because that line is the only assertion for built-in step lines (Gate 3).

## Learned

<!-- What /learn kept, and where. -->

Nothing written: what the run found out is in the flows' texts, in `docs/components/flows.md` or parked. One parked line is for a
check (the temp folders of the compose tests).

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: not checked: the tests on Windows (the Windows half of `test.yml` ran nowhere, accepted by the user); clean: not
checked: the tests on Windows (everything that ran on Linux is green, and no fix needed a second round). By Decide's rules, 2027-01-01.
