---
flow: feature
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# Smaller flows: flow

## Request

> hey Soo with adding more providers such as agy we noticed that the flows are way to long some over 40k lines. Please
> analyze them deeply and help me find ways to reduce the size while keeping the functionality the same

"40k" is characters, not lines (measured): the longest built flow is 603 lines, 47,698 bytes.

The user, 2026-12-22, while the analysis ran: "Would it also be possible to use agents for some of that? I mean review
code for example should only be started i guess".

Then, 2026-12-22: "Yeah we definitely need to cut further the agent idea was just for review code and not for everything.
Goal is primary just to reduce skill length etc. I'm happy with the usage". So the measure is the length of the flows,
not what a run costs; only /review-code moves into an agent, /learn stays as it is.

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary: Stage file, in [GLOSSARY.md](../../../GLOSSARY.md)

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2026-12-22. Reopened 2026-12-22: four contradictions added (D17, R7) and the file list corrected for them (comments in the three notes templates and `cli.ts` in, `flows-uses.mjs` out), 2026-12-22. Reopened 2026-12-23: the plan review's decisions D18-D20 changed D6, D7, the script and the file list, 2026-12-23
- Gate 2, plan approved: 2026-12-23, execution: subagent-driven
- Gate 3, review-code: report: 2026-12-23
- Gate 4, decisions confirmed: 2026-12-23

## Skipped

<!-- Phases the user chose to skip, and why. -->

- Rust tests: not run, because `cargo-nextest` isn't on this machine's path; no Rust code changed. Accepted 2026-12-23.
- A real run of a shortened flow: not done; the copy `flows-next` is there for it. Accepted 2026-12-23.

## Grounding

Measured on 2026-12-22 on `origin/main` (ca1ae8ad) unless marked otherwise. Details: [grounding/](grounding/).

- **Sizes, built:** upgrade 47.7 KB, refactor 47.1, review-code 45.1, implement 44.2, fix 44.1, design-feature 35.8,
  research-feature 23.9, evaluate 19.6, learn 17.8, audit-prompts 15.8, explain 15.6, factory 12.1, tidy 11.9.
- **Shared step text is 71-88% of the big five.** Their own text is 5-13 KB each.
- **Everything before the first phase is 12-16 KB per flow** (host wording, run rules, missing pieces, start and resume).
- **Repeats inside one run:** /fix, /implement, /refactor and /upgrade also read /review-code and /learn: about 107 KB of
  flow text, of which 42 KB (39%) is paragraphs already read. With an inline /fix as well: 151 KB, 78 KB of it repeats.
- **Cut-offs, corrected** ([limits.md](grounding/limits.md), measured against a fake model). Codex's 8,000 bytes apply
  only to a plugin in the neutral Agent Plugins format, which decision D5 of second-model-family picked; packaged with
  `.codex-plugin/` the whole skill arrives. Antigravity opens SKILL.md as a file, up to 46,080 bytes a read, and is told
  when more follows; 24,000 is only for skills it pastes in itself. Codex drops the middle of any file read over 40,000
  bytes. Claude Code restores only the first ~20,000 characters after a compaction; the other three restore nothing.
- **What can go** ([refuted.md](grounding/refuted.md), an independent check): of 369 proposed cuts 334 hold. The big five
  end at 28.8-32.0 KB, or 32.8-35.7 KB without scripts that don't exist yet. Getting further means moving text into files
  read when needed. Five rules would vanish if all reports were applied together; the report says which copy to keep.
- **Real runs** ([usage.md](grounding/usage.md), 51 runs): 31 of 33 finished builds read /review-code inline; 71% of it
  repeats its caller. After a compaction 2 of 22 re-read the flow before acting. "Open a todo list" was followed in 0 of
  51, and "never run git push" in 6 of 19 pull request runs (in 7 of the other 13 the user said to push).
- **About 30 contradictions and errors** in the present text are listed in the four rules reports.
- **One file per flow was a decision** (ADR 0011): a shared second file was rejected because Claude Code keeps only a
  skill's first 5,000 tokens after a compaction. The build limits only the text before the first phase.

## Prior art

[prior-art.md](prior-art.md): 41 sourced claims checked, 39 confirmed, 2 not supported (corrected), 0 couldn't open. Four
shapes: a small main file with a required read per phase (compound-engineering, GSD Core), a chain of step files (BMAD),
a program that owns the sequence (spec-kit), one file trimmed to a limit (superpowers, 20,000 bytes, checked by a test).

Builder check of the spec and Design section (fresh agent, 2026-12-22): six questions, all settled in D4 and D14 to D16
and in the spec's non-goals, and about ten wrong statements about the code, corrected.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

Checks after the last task, 2026-12-23, at b8920f72:

- `npm test`: exit 0; Node 608 tests, 606 passed, 0 failed, 2 skipped. The Rust tests didn't run (no `cargo-nextest`); no
  Rust code changed on this branch.
- `npm run typecheck`: exit 0.
- `npm run scan-skills` through `nix shell nixpkgs#pipx`: exit 0, no high or critical finding. The stage files, wrapped as
  a skill and scanned with the same command and policy: exit 0, one finding of level info.

## Options

### Review inside another flow

Picked: /review-code is started as an agent instead of being read into the main session (the user's idea, 2026-12-22).
No other part moves to an agent. Claude Code allows three layers of agents by default (its sub-agents page, read
2026-12-22); opencode's general agent can't start others (its agents page); Codex and Antigravity not confirmed.

<!-- One `### <decision>` heading per decision, then `Picked: <the choice in plain words>`; below it, the options
offered and the recommendation. -->

### How the flows get shorter

Picked: B, trim the flows and put the shared build and finish rules into files every flow reads at that point (the user,
2026-12-22: "Let's go with b").

Offered 2026-12-22, sizes of the big five's main files (now 44.1-47.7 KB); A measured from the tables, B and C estimated:

- A, trim only, still one file per flow: 29-32 KB.
- B, trim, and the shared build and finish rules become files every flow reads at that point: 13-19 KB. Recommended.
- C, trim, and every phase in a file of its own: under 8 KB.

### Pushing

Picked: the user pushes, as today (2026-12-22). The agent's recommendation was to let the agent push after one yes.

### Size stop

Picked: note it, don't stop (2026-12-22).

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

### Round 1, 2026-12-22

Four fresh reviewers: Correctness (fable), Fit (opus), Simpler (opus), Naming (sonnet). No blocking finding. 26 in all;
the numbers are the reviewer's own.

**Changes an approved decision**

- S2, C2, C3, C6, C10 (should-fix): `run.mjs` does more than D6's reasons need, and `check`, `find` and `new` each have
  a fault as specified (the run's own notes always count as outside the list; `--to` misreads; no repository, no start).
  Only the snapshot needs a script (checked in a scratch repository). Recommended: keep only that, as `snapshot.mjs`;
  the rest is one `git diff` and a sentence about `git worktree list`. Decision D18.
- S1 (should-fix): moving and rewording in one commit hides a lost rule; moving alone takes about 20,000 characters out
  of each build flow (measured). Recommended: move first, prove it with a script, then reword. Decision D19.
- S3 (should-fix): the list of old rules repeats what the tables hold. Recommended: only rules that go or change. D19.

**Corrections, all recommended as written here (D20)**

- F2: /design-feature would end at 19,500-20,000. Add `ground-code.toml` and `prior-art.toml`; its Phase 5 text moves to a
  file of its own.
- F3: SKILL.md and run-rules tell the review agent to report "blocked" where lenses.md says "combined". Say which holds.
- F4, C5: after the report nobody owns the picks' rules or late findings. `fix.md` starts at the picks; whoever verifies
  late writes the file and the screen again. `docs.md` joins Task 7.
- C4: the review agent can't ask. Anything it would ask, it returns; the main session asks and starts it again.
- F1: `scripts/flows-uses.test.mjs` breaks in Task 3 (the reviewer ran it). Add it.
- F5: "Whose answer" wording, its test and its page in flows.md move with it.
- S4: one fixed sentence for every pointer to a stage file (prior art: 0 of 5 reads against 48 of 48).
- C1: the snapshot leaves out repositories inside the checkout, such as `.claude/worktrees/`.
- C7: `fix.md` carries its own call-conductor line; no review file names `finishing.md`.
- C9, S9, F2: lengths are printed from Task 1 on and measured again after Task 9.
- N1: "stage file" everywhere, also in the ADR's name.
- N4: goes with D18: the script is called what it makes.
- S6: one link form for stage files instead of two.
- S8: the copy to try needs no marketplace.
- Small ones from F: `harden-all.md`, `learn/SKILL.md` and /refactor's "eighth class" follow the change; a big task isn't
  reported twice; Task 9 lists its files; a run found in another worktree is asked about before it is taken over.
- C8, F: the project's own `docs/stop-table.md` loses its size line too, on the user's yes.

**Kept as it is**

- S5: falls away with D18.
- S7: `executing.md` stays a file of its own: /fix and tickets never need it.
- N3: "stage" in the picture's captions stays; it is that page's own word.

**Dropped, 1:** N2, `supervised.md` as a stage file: it holds no `[step: …]` line, so Task 1's definition leaves it out.
Part of C1 as well: `.web/` is ignored (`git status --ignored`), so the snapshot doesn't copy it.

**The user's decisions, 2026-12-23:** only the snapshot (D18); move first, then reword (D19); all corrections, the project's
stop table included (D20).

### Fix check and fresh eyes, 2026-12-23

One agent checked each correction (opus), two that took no part built the plan in their heads (fable, opus), one tried to
refute what they found (opus). Of 27 corrections 23 passed; 18 findings, all held, 7 of them said twice, none blocking.
All are fixed in the plan:

- /design-feature still ended near 20,000: all of its Phase 5 moves out, and a repeated gate step is pasted once.
- Three tasks named the wrong rows of the wording tables.
- The files check would have flagged the review's own audit file on every fix.
- Lenses the review skipped didn't reach Decide any more; the main session copies them into flow.md.
- `/fix` offered at a red check had no open rule for running it inside a review.
- Task 6 removed two intent lines Task 8 needs.
- Nobody could write the every-claim findings into the report; the main session does.
- The snapshot missed a change of the same length made in the same second (12 of 12 runs); the copy keeps the file time.
- Smaller: the pointer form for a flow's own references, what Task 3's comparison prints, four lines instead of three for
  missing pieces, the re-read rule without a flow.md, Task 10's file list.

A last check of these edits (opus, wrote none of them): 9 of 11 passed. It measured /design-feature near 18,500 and found
one row (DF65) that would fail the build; that and four small wordings are fixed as it wrote them, not checked again.

## Tasks

<!-- One line per task: `Task <N>: base <sha>`, untracked at start: <files or none>, then `files clean` or
`deviation` (see Deviations). -->

Baseline 2026-12-23, `npm test` at ca1ae8ad: 588 passed, 0 failed, 2 skipped; Rust tests not run (no cargo-nextest here).

- Task 1: base c1f298ceb753f71a973b4be75ed214e636fa3888, untracked at start: docs/features/smaller-flows/; files clean (267 lines of ~230)
- Task 2: base f35e63dd7ddf913e3b05323ca8aa2e0583ce33f8, untracked at start: docs/features/smaller-flows/; files clean (200 lines of ~110)
- Task 3: base de664096276ad5195670b8d02f569c82dd45440c, untracked at start: docs/features/smaller-flows/; files clean (602 lines of ~900)
- Task 4: base 9e22aa682321cfb6a7fe2050ccfe5a7c35f15e18, untracked at start: docs/features/smaller-flows/; files clean (about 290 lines of ~300)
- Task 5: base 39b394f373989caa4955075d83e2eab138a3b54f, untracked at start: docs/features/smaller-flows/; files clean (305 lines of ~240)
- Task 6: base df86d8e213a3f51dd164a1079f1fe61fc7a64e1a, untracked at start: docs/features/smaller-flows/; files clean (523 lines of ~480)
- Task 7: base a1ff9721e017bdc341cbac64ff6d479c1f71600b, untracked at start: docs/features/smaller-flows/; files clean (90 lines of ~110)
- Task 8: base 56c9f02efdbc9ffdd16954eaec0095fcd2469062, untracked at start: docs/features/smaller-flows/; files clean (505 lines of ~380)
- Task 9: base fa588fb0bdd10ff56869cf9c4980f71b2f50ecff, untracked at start: docs/features/smaller-flows/; files clean (63 lines of ~50)
- Task 10: base eac94825376e2f728039df9b37fb6c1105ae8f3d, untracked at start: docs/features/smaller-flows/; files clean (151 lines of ~120, not counting the re-aligned table columns of old-rules.md)
- Task 11: base 7fed0e8f2f21be38d10d95382d58a07dd191b3bd, untracked at start: docs/features/smaller-flows/; files clean (232 lines of ~130)
- Fix 1 to Fix 6 (one batch): base b92006f7, untracked at start: the review's report and docs/features/smaller-flows/; files clean
- Task 12: base b92006f7 plus the six fixes, untracked at start: as for the fixes; files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-23, Task 1: the build's check of used skills doesn't follow Markdown links inside a stage file — the task's Step 3 asks for one level, and no stage file has such a link — if wrong, a pack skill named only in a file that a stage file links goes unchecked; one line to add. Confirmed 2026-12-23.
- 2026-12-23, Task 3: the pointer to `supervised.md` got "now, also if you read it earlier in this run", which Step 4's sentence lacks — without it a supervised run loses the rule after a compaction, and Global Constraints fix the pointer's wording — six words too many. Confirmed 2026-12-23.
- 2026-12-23, Task 4: the re-read rule says "the files its current phase names", the plan's sentence said "the file" — some phases open two — nothing lost if wrong. Confirmed 2026-12-23.
- 2026-12-23, Task 4: without a name, the one open run in this worktree is resumed even when others are open elsewhere; until now several open runs always led to a question — Step 2 reads that way — if wrong, a bare /fix goes on with the local run and you have to stop it. Confirmed 2026-12-23.
- 2026-12-23, Task 8: a red check has to be fixed, or accepted by you in so many words, before the review agent starts; otherwise the run waits — D4 says "settles", and Decide knows an accepted red check — if wrong, a review runs on a red check you wanted green first. Confirmed 2026-12-23.
- 2026-12-23, Task 8: a /fix on a red check is labelled `Check <n>` — `Fix 1` would collide with finding 1 — only a label. Confirmed 2026-12-23.
- 2026-12-23, Task 8: without subagents a build flow writes no audit file, only the lines under Review and Skipped — there are no findings to put into it — if wrong, one file less with the blocked verdict. Confirmed 2026-12-23.
- 2026-12-23, Task 8: two seam lines of the plan are looser in the text (the lenses know whether a flow started the review; the flows know an agent may not start agents) — the task's own steps ask for both — nothing. Confirmed 2026-12-23.
- 2026-12-23, Task 10: small gaps in the review hand-over that Task 8's check had left were fixed together with the lost rules — same files, a clause each — nothing. Confirmed 2026-12-23.
- 2026-12-23, Task 11: the decision record keeps the number 0026, free on `main` — the plan names the file — your unmerged branch `other-harnesses` has a 0026 too, so whichever merges second has to renumber. Confirmed 2026-12-23.

## Parking lot

Picked 2026-12-23: the `scan-skills` line is done now, as Task 12. Every other line stays here as a follow-up.

- `docs/features/other-harnesses/` (main checkout, was `second-model-family`): its plan now ships only `.codex-plugin/`, so
  Codex's 8,000 byte cut doesn't apply. It also changes `tools/harness-compiler/src/emit/build.ts`, as our Task 8 does:
  whoever merges second rebases. (From that session, 2026-12-22; neither is built.)
- Contradictions that change what a flow does and that the Design section doesn't name (details in `grounding/rules-*.md`):
  - `steps/decide.toml`, `steps/close.toml`: no rule to record their gate; 3 of 5 runs did.
  - `steps/deviations.toml`: rulings are copied after the executor deleted its workspace.
  - `templates/hosts/claude-code.md`: the built-in code review needs a clean tree, so it never runs inside a build.
  - `skills/review-code/references/harden-all.md`: behind its packs; repeats the correctness pass.
  - `skills/tidy/SKILL.md`: allows only read-only git and `test -L`, then asks for `grep`.
  - `skills/learn/SKILL.md`: wants proof that a proposed check fails, though the check is built later.

- `plugins/flows/scripts/glance.mjs`: on a plan without a `# ` title, a second run takes the title from its own table header.
- The build could take the padding spaces out of tables: about 11,600 characters, few tokens (`grounding/refuted.md`).

- `plugins/flows/skills/fix/SKILL.md`, Phase 5: the scratch worktree of the proof has no installed dependencies, and the text
  doesn't say to install them; a test that imports a package fails there (measured, Task 6's review; not new).
- `plugins/flows/skills/review-code/references/tests-all.md:25`: still makes its scratch copy with `git stash create` and
  copies new files in by hand; `snapshot.mjs` would do both.

- `package.json`, `scan-skills`: it reads the built skills only in `.claude-plugin/flows/skills/`. The rules for building,
  finishing and deciding now sit in `.claude-plugin/flows/references/`, which it doesn't name, so their built text is no
  longer scanned. Wrapped as a skill and scanned once by hand on 2026-12-23 (result under **Findings**). Measured by the
  review: a planted `curl … | bash` line there passes today's scan, and `skill-scanner scan <references> --lenient` finds
  it. Add that command to `scan-skills`, or say so in `docs/components/ci.md`.

- `tools/harness-compiler/src/flows/compose.ts`: a stage file opened only by a skill that is no conductor counts as opened (deferred minor, Task 1)
- `tools/harness-compiler/src/flows/compose.ts`: a pointer in another form doesn't count, and nothing says so when another flow opens the file (deferred minor, Task 1)
- `tools/harness-compiler/src/flows/compose.ts`: a mistyped step line in a stage file ships as text (deferred minor, Task 1)
- `plugins/flows/scripts/snapshot.mjs`: a file that disappears while the script runs makes it fail; a second run works (deferred minor, Task 2)
- `plugins/flows/scripts/snapshot.mjs`: comments longer than one line (deferred minor, Task 2)
- `plugins/flows/steps/start.toml`: an older, untouched copy in a worktree git can't look into counts by its checkout time (deferred minor, Task 4)
- `plugins/flows/skills/fix/SKILL.md`: Phase 5, for a file an older run lists as untracked at start, the fresh agent can't tell the fix's hunks apart (deferred minor, Task 6)
- `tools/harness-compiler/test/compose.test.ts`: the "18,000-byte non-conductor" test is left over from the old budget (deferred minor, Task 9)
- `tools/harness-compiler/test/compose.test.ts`: no case for a skill's own `references/` file over the limit (deferred minor, Task 9)
- `plugins/flows/steps/decide.toml`: the Checks row doesn't say its content is under **Findings**, nor do the templates' comments (deferred minor, Task 10)
- `plugins/flows/steps/start.toml`: two equal newest copies beside an older third can lead to one extra question (deferred minor, Task 10)
- `tools/harness-compiler/src/templates/hosts/claude-code.ts`: nothing uses the `explore` token any more (deferred minor, final review)
- `plugins/flows/skills/review-code/references/fix.md`: **Fixes in parallel** doesn't say what to do when git no longer has the
  base, after a pause of more than two weeks (fix check of the review).
- Gaps the old flows had too (final review): "already in this run's worktree" also fits the main checkout; a one-task /upgrade
  without breaking hits has no Walkthrough goals; an inline /fix inside a /fix run writes a second `Picked:` line.

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### /design-feature needs one more file

Status: decided 2026-12-23: nothing more is done on /design-feature. It stays at 19,545 characters with no new file, and
Task 9's limit gets a named exception for it. The user: "Let's not do more on this flow. I will look at it later", then
"Pls continue with your tasks!! Just not do more".

Task 5, 2026-12-23. The plan expected about 18,500 characters after shortening; built it is 19,545, 545 over the limit.
What is left can't be shortened without dropping conditions, so more text has to leave the main file, and the plan lists
no file for it.

- A (recommended): the rules for brainstorming (first message, options, size, skipping, spec shape, when it ends) move to
  `skills/design-feature/references/brainstorm.md`, as the plan review already does with `evaluate.md`. Leaves roughly
  3,000 characters of room. Costs one more file read in that phase.
- B: only the paragraph on the spec's shape moves to `references/spec-shape.md`. About 18,960, so some 40 characters of
  room, and Task 10 may have to put rules back.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                    | plan task     | file:line                                                                                                                                | test                                                                                                             |
| --------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| R1 no flow over 19,000 characters       | 3 to 9        | `tools/harness-compiler/src/flows/compose.ts:376-379`, `:424-426`                                                                        | `compose.test.ts:503`, `:513`, `:518`; longest 17,729, /design-feature 19,518 by your exception                  |
| R2 no rule gets lost                    | 3 to 8, 10    | `docs/features/smaller-flows/old-rules.md`                                                                                               | none; three fresh agents compared old and new, three checked their reports: 2 of 8 held, 1 in part, all put back |
| R3 a run goes as today                  | 3 to 8        | `plugins/flows/skills/*/SKILL.md`, `plugins/flows/steps/start.toml`                                                                      | `scripts/factory.test.mjs`; otherwise compared and played through by reading, no real run                        |
| R4 the review runs as an agent          | 8             | `plugins/flows/steps/finish.toml`, `plugins/flows/skills/review-code/SKILL.md` (**Started by a flow**)                                   | none; played through by reading                                                                                  |
| R5 finds its place after a compaction   | 4             | `plugins/flows/steps/run-rules.toml:5`                                                                                                   | none                                                                                                             |
| R6 each file arrives in one piece       | 3 to 9        | `compose.ts:376-379`; longest file 19,534 bytes, under the smallest cut (24,000)                                                         | `compose.test.ts:503`                                                                                            |
| R7 mistakes put right                   | 2, 4, 6, 7, 8 | `steps/start.toml`, `steps/deviations.toml:38`, `skills/fix/SKILL.md:99`, `:117-121`, `skills/refactor/SKILL.md`, `scripts/snapshot.mjs` | `plugins/flows/tests/snapshot.test.mjs` for the snapshot; the rest is text                                       |
| R8 the shorter flows a quarter shorter  | 4             | `steps/run-rules.toml`, `steps/state.toml`, `steps/gate.toml`                                                                            | none; measured 27 to 33 percent shorter                                                                          |
| R9 a bigger task doesn't stop the build | 6             | `plugins/flows/steps/deviations.toml`                                                                                                    | none; `scripts/factory.test.mjs` reads the stop table                                                            |

## Review

<!-- /review-code's verdict and what it fixed. -->

- Final review of the whole branch (fable) and played runs (opus), 2026-12-23: 0 critical, 0 important, two one-sentence
  corrections made (b92006f7).
- `/review-code branch`, 2026-12-23: [the report](../../audits/2026-12-23-review-smaller-flows.md). Verdict: ready. Six
  findings, all low, none to fix before merge; you picked all six, and all are fixed and checked.

## Learned

<!-- What /learn kept, and where. -->

- One entry in the agent's memory for this repository: when an approved build misses a target slightly, take the smallest
  exception and go on.
- Nothing for the repository beyond what ADR 0026 and `docs/components/flows.md` already say.

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: yes; clean: no (Tasks 4 and 10 each needed a second round of fixes after their review). By Decide's
rules, 2026-12-23.
