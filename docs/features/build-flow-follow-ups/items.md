# build-flow-follow-ups: the parked items

The parked follow-ups of the shared steps of the build flows (worktree, start, decide, deviations, plan shape, execute, gate), of /fix, /upgrade, /implement and /design-feature, of the snapshot script, and of the build that composes the flows.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. tt-36a

- **What:** /implement: when the new worktree starts at a newer commit than the one the plan was written against (the host's worktree tool starts from origin/main), nothing makes the session check the plan's named files and names against the new base before the first task.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** wording, small
- **Seen:** plugins/flows/steps/worktree.toml:5-25 has no such rule; it only pins the vendored sentence "A native tool may start the new worktree from the remote default branch instead of `<START_HEAD>`" (:20). The vendored check (plugins/flows/packs/superpowers/skills/using-git-worktrees/SKILL.md:63-74) fast-forwards an older worktree and stops on a diverged one, and passes in silence when the worktree is ahead. grep for "anchors", "newer" and "pre-flight" in plugins/flows/steps, references and skills/implement finds nothing.
- **Files:** `plugins/flows/steps/worktree.toml`, `docs/components/flows.md`
- **Note:** flow.md records no commit for the plan's grounding (flow-template.md:69 has a base per task only), so the rule has to compare the session's `START_HEAD` with the worktree's HEAD, or the design run must start recording a commit. Don't edit the vendored skill; the `<!-- overrides ... -->` lines pin its sentences and the weekly sync fails when they change. Build the harnesses and read the result; run the skill scanner.

## 2. tt-36b

- **What:** /implement: a new worktree gets the run folder copied over, but not the design's other uncommitted edits outside it (GLOSSARY.md, a new ADR); one run had to move GLOSSARY.md by hand.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** wording, small
- **Seen:** plugins/flows/steps/worktree.toml:16-19 copies only `docs/features/<slug>/` ("A new worktree lacks the run folder ... Move it"). /design-feature writes the glossary and ADRs outside that folder (plugins/flows/skills/design-feature/SKILL.md:139-145). The shared-theme run worked around it by keeping an ADR draft and a glossary patch inside the run folder (docs/features/shared-theme/flow.md, round 2, "Records").
- **Files:** `plugins/flows/steps/worktree.toml`, `docs/components/flows.md`
- **Note:** The rule must say which uncommitted files belong to the run (the main checkout can hold unrelated edits) and what happens when the new base changed the same file. Same file as tt-36a: do both in one change.

## 3. sf-21a

- **What:** The worktree step says to stay put when 'already in this run's worktree (the one holding its flow.md)'. That also fits the main checkout on the default branch, where the notes are first written, so a run could read it as permission to build there, against 'Never build on the default branch' two lines below.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/steps/worktree.toml:10-13: "Already in this run's worktree (the one holding its flow.md), or on its branch: stay there. … Never build on the default branch." Lines 16-19 confirm that flow.md starts in the main checkout.
- **Files:** `plugins/flows/steps/worktree.toml`, `docs/components/flows.md`
- **Note:** Older than the smaller-flows run. A few words ("a linked worktree made for this run" or "and not on the default branch") settle it.

## 4. sf-13

- **What:** When a run's folder exists in several worktrees, the start rule picks the copy 'worked on last'. For a worktree git can't look into it uses the file's time, so an older, never-touched copy there counts by the time it was checked out and can win over the copy really worked on.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/steps/start.toml:4-5: "by the file's time when git shows it as changed or untracked, or can't look there, else by its last commit". The file was last changed in b833c1f2 (#283).
- **Files:** `plugins/flows/steps/start.toml`, `docs/components/flows.md`
- **Note:** A rare edge case (a broken or unreachable worktree). The cheapest fix is to have such a copy never win by itself: ask instead. start.toml is pasted into every conductor, so each added character counts against the 19,000 limit, design-feature most of all (19,518 of 19,545 per flow.md).

## 5. sf-18

- **What:** When a run's folder exists three times, two newest copies with the same text and one older, differing copy, the start rule can ask the user which copy to take although the two newest are identical and the rule for identical copies would have settled it.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/steps/start.toml:4-6: "Of copies that differ, the run's is the one worked on last … Still several: ask which. Of copies with the same flow.md text: this worktree's, else ask which." The two sentences aren't ordered for the mixed case.
- **Files:** `plugins/flows/steps/start.toml`, `docs/components/flows.md`
- **Note:** Costs at most one extra question. Fix by order: first drop the older copies, then apply the same-text rule to what is left. Same file and same length worry as sf-13; do both in one edit.

## 6. sf-17

- **What:** Decide's verdict table has a Checks row (the commands of the last run, its commit), but neither the row nor the comments in the run-note templates say that those check results are recorded under **Findings**, so a resumed run doesn't know where to look.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/steps/decide.toml:18: "Checks | green: the commands of the last run, its commit, and that the tree since is unchanged" with no place named. The results are written under **Findings** (plugins/flows/skills/review-code/references/checks.md:4; plugins/flows/steps/finish.toml:17-18). The template comments name only /fix and /upgrade content: plugins/flows/references/build-template.md:39-41, plugins/flows/references/flow-template.md:54-56.
- **Files:** `plugins/flows/steps/decide.toml`, `plugins/flows/references/build-template.md`, `plugins/flows/references/flow-template.md`, `docs/components/flows.md`
- **Note:** A few words in the row and one clause in each template comment. The table in decide.toml is formatted with padding, so the formatter will re-align it.

## 7. hc-6b

- **What:** The size check of a task counts the lines of package-manager lockfiles, so every dependency bump looks far bigger than planned (209 lines against 12 in one run).
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/steps/deviations.toml:44: 'Size … the lines added plus removed in the listed paths', and /upgrade puts the lockfile on the list (plugins/flows/skills/upgrade/SKILL.md:68: 'its **Files** list is that area's manifest and lockfile'). The only exclusion is 'generated output' (deviations.toml:39-41), which does not name lockfiles. Old case: git show 405ed2b9:docs/features/upgrade-2026-11-16/flow.md:125-127,131-133.
- **Files:** `plugins/flows/steps/deviations.toml`, `docs/components/flows.md`
- **Note:** Low value since hc-6a: the cost today is one Rulings line and one confirmation at Decide per bump task, no stop. One clause fixes it ('a package manager's lockfile is not counted in Size'). deviations.toml is pasted into references/building.md, which falls under the 19,000-character limit. The user may prefer to drop it.

## 8. hc-6c

- **What:** A plan's size estimate per task leaves out the tests the task asks for, so tasks regularly come out more than twice as big as estimated (5 of 8 tasks in one run).
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/steps/plan-shape.toml:17: '`**Size:** ~<N>`: the lines the task adds plus removes in its own files, one number.' Nothing says that test lines are part of N, and the plan review's angles (plugins/flows/references/plan-review.md:15-20) don't check Size. Old case: git show bedafb25:docs/features/web-mcp-bot-detection/flow.md:297-298.
- **Files:** `plugins/flows/steps/plan-shape.toml`, `docs/components/flows.md`
- **Note:** Low value since hc-6a (no stop any more, only a Rulings line). A few words in plan-shape.toml ('test files included'). plan-shape.toml is pasted into references/planning.md and used by design-feature, upgrade and refactor; mind the 19,000-character limit.

## 9. hc-7b

- **What:** During a build from a plan, the reviewer of each task and the executor's own final review are not told which deviations the user already decided. They report an accepted deviation again, and in one run a real finding was set aside because it mentioned one.
- **Source:** `docs/history.md`
- **Kind and size:** wording, small
- **Seen:** plugins/flows/steps/execute.toml:13-16 and 36-39 say what the executor pastes into briefs (the builder brief) and that a finding whose fix is a deviation goes to the user; nothing hands the decided entries under **Deviations** to a reviewer. plugins/flows/steps/builder-brief.toml:17-26 carries the deviation classes and 'The task reviewer reports a deviation it finds as one', not the decided ones. `git grep -i 'decided'` over plugins/flows/steps and references finds only the record format (deviations.toml:25). Old case: git show 96081d2d:docs/features/design-feature/flow.md:425.
- **Files:** `plugins/flows/steps/execute.toml`, `plugins/flows/steps/builder-brief.toml`, `docs/components/flows.md`
- **Note:** The fix belongs in our step text, not in the vendored superpowers pack: e.g. 'every task-review and final-review prompt gets the entries under **Deviations** that read `Status: decided`; a finding that matches one is dropped with its heading, every other finding goes to the fix loop'. The original example (an accepted size) can no longer occur (hc-6a), but accepted extra files and interfaces still can. If the text overrides a pack sentence it needs an `<!-- overrides … -->` comment with the exact quote, or the sync's quote check fails. Related to hc-9: both change what the task reviewer is given.

## 10. hc-9

- **What:** When an approved plan forbids commits during the build, the per-task review and the executor's final review have nothing to read: the superpowers script that prepares the diff for a reviewer accepts only a range of commits. The flow should say how such a build is reviewed.
- **Source:** `docs/history.md`
- **Kind and size:** wording, small
- **Seen:** plugins/flows/packs/superpowers/skills/subagent-driven-development/scripts/review-package:7 (`Usage: review-package [-C DIR] PLAN_FILE BASE HEAD [OUTFILE]`), :40-41 (both must be commits), :45 ('HEAD is not a descendant of BASE' exits 3), :46 ('empty commit range' exits 3). plugins/flows/steps/execute.toml:10-67 has no word for a build without commits, and `git grep -n -i 'review-package'` over plugins/flows outside packs/ and over docs/components/flows.md finds nothing. The old note: git show bee9c842:docs/features/conductor-repairs/flow.md, Parking lot, last entry ('Ship it with flows, or have the conductor say how a no-commit build makes its review packages').
- **Files:** `plugins/flows/steps/execute.toml`, `plugins/flows/scripts/snapshot.mjs`, `plugins/flows/tests/snapshot.test.mjs`, `docs/components/flows.md`
- **Note:** The first reader's files stand; this adds why the script is on the list. Two ids from snapshot.mjs are commits, but both have HEAD as their parent (plugins/flows/scripts/snapshot.mjs:50, `commit-tree -p HEAD`), so with no commit in between the second is not a descendant of the first and review-package:45 refuses the pair. A per-task package therefore needs the second snapshot to sit on the task's base: an optional parent for snapshot.mjs with a test, or a `git commit-tree -p <base> <second id>^{tree}` line in the step. The final review's range works as it is (branch start to one snapshot, whose parent is HEAD). review-package is vendored (plugins/flows/packs/, overwritten by the weekly sync): never edit it. The package's '## Commits' part will list commits named 'snapshot'.

## 11. sf-5

- **What:** /fix's proof phase reruns the regression test in a scratch git worktree, which has no installed dependencies (no node_modules and so on), and the text doesn't say to install them; a test that imports a package fails there for the wrong reason.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/fix/SKILL.md:110-123 (Phase 5: Prove) lists the scratch worktree, the two runs and its removal; no step installs dependencies, and `grep -i install` finds nothing in that phase.
- **Files:** `plugins/flows/skills/fix/SKILL.md`, `docs/components/flows.md`
- **Note:** One sentence (install the dependencies the repository's own setup command installs, before either run; a failure to install is not the proof). The same gap applies to the mutants' scratch worktree in tests-all.md (sf-6); do both together. Mind the 19,000-character limit of the built file.

## 12. sf-14

- **What:** In /fix's proof, the fresh agent must 'revert only the fix's hunks' in some files (a file that also holds the test, a file an older run lists as untracked at start, or every file when git no longer has the base). That agent saw none of the fixing and is given nothing that tells the fix's hunks from earlier uncommitted work.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/fix/SKILL.md:110-111 ("One fresh agent that saw none of the fixing") and :119-121 ("revert only the fix's hunks instead … When git no longer has the base, do so in every file"); nothing in :106-131 hands the agent the fix's diff or its hunks.
- **Files:** `plugins/flows/skills/fix/SKILL.md`, `docs/components/flows.md`
- **Note:** The session that made the fix knows the hunks: say that it passes the fix's diff (or the hunks to revert) in the agent's prompt. The 'older run' case fades once runs started before the snapshot script are finished, but the gone-base and test-in-same-file cases stay.

## 13. sf-21c

- **What:** When /fix is run inline inside a /fix run (for a review finding without a known cause), it records its approved cause as a second `Picked:` line under the same `### Fix` heading of the run's notes, and the review's intent ('the `Picked:` line under `### Fix`') becomes ambiguous.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/fix/SKILL.md:75 ("recorded as `Picked:` under `### Fix`"), :137 (the review's intent is that line), and :32-38 (**Called inline**), which redirects the `Picked:` line only for an audit file; plugins/flows/skills/review-code/references/fix.md:28-30 offers the inline /fix.
- **Files:** `plugins/flows/skills/fix/SKILL.md`, `docs/components/flows.md`
- **Note:** Older than the smaller-flows run. Simplest: called inline in a run that already has `### Fix`, the options go under a heading named after the label (`### Fix <n>`), like the task line does.

## 14. sf-21b

- **What:** /upgrade says the walkthrough's goals are the breaking changes that hit. A one-task upgrade of only patch and minor bumps has none, so the walkthrough has no rows, and the shared finish rule then calls 'code with no goal' a deviation.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/upgrade/SKILL.md:125: "Walkthrough's goals are the breaking changes that hit, one row each."; :67 defines the one-task path for patch and minor bumps; plugins/flows/steps/finish.toml:10-11: "A goal with no code, or code with no goal, is a deviation: report it."
- **Files:** `plugins/flows/skills/upgrade/SKILL.md`, `docs/components/flows.md`
- **Note:** Older than the smaller-flows run. One clause: without a breaking change that hits, the goal is the bump list itself (one row).

## 15. ff-5b

- **What:** /implement's description says it 'never changes a plan', but the shared rules it runs add tasks to a design run's plan.md: a task the user adds during the build, and a decision reopened at the last gate.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/implement/SKILL.md:3 ('it never plans and never changes a plan') and plugins/flows/README.md:16 ('never plans, never changes a plan'). Against it: plugins/flows/steps/deviations.toml:28-30 ('A task the user adds during the build goes at the end of plan.md') and plugins/flows/steps/decide.toml:36-38 ('add the decision under the next free task number in plan.md'). implement/SKILL.md:91-92 already narrows it for a plan given by path ('stays as it is'), so only the description and the README row overstate.
- **Files:** `plugins/flows/skills/implement/SKILL.md`, `plugins/flows/README.md`
- **Note:** The description is what a user and the model read to pick the command; say e.g. 'never plans; a plan changes only by your decision'. Check the root README.md for a copied row after the build (`npm run build:harnesses` regenerates nothing there, but AGENTS.md asks that descriptions stay true).

## 16. sf-11

- **What:** The snapshot script fails when an untracked file disappears between its listing of new files and adding them (for example a temporary file of a running tool); a second run works, but nothing retries and the flow text doesn't say to run it again.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/flows/scripts/snapshot.mjs:45-48 lists names with `ls-files -o` and passes them to `git update-index --add -z --stdin` without `--remove` or a retry, so a missing name ends in `does not exist and --remove not passed` and exit 1 (:56-60). plugins/flows/steps/deviations.toml:37 covers only a file it can't open. plugins/flows/tests/snapshot.test.mjs has no such case.
- **Files:** `plugins/flows/scripts/snapshot.mjs`, `plugins/flows/tests/snapshot.test.mjs`, `plugins/flows/steps/deviations.toml`, `docs/components/flows.md`
- **Note:** Either pass `--remove` (git then skips a path that is neither in the index nor on disk; verify on the supported git version) or retry once. A race is hard to test directly; a test can't inject between the two git calls without a seam, so decide on the approach with testing in mind.

## 17. sf-12

- **What:** The snapshot script has code comments longer than one line, against the builders' rule that a comment is one line saying only the why.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** plugins/flows/scripts/snapshot.mjs:2-4 (three-line header) and :30-31 (two lines); the rule is plugins/flows/steps/builder-brief.toml:70 ("Comment only the why the code cannot show, in one line").
- **Files:** `plugins/flows/scripts/snapshot.mjs`
- **Note:** Cosmetic. Other scripts here have multi-line headers too (plugins/flows/scripts/glance.mjs:2-5), so shortening only this one buys little; both comments carry real reasons, so shorten, don't delete.

## 18. dg-12a

- **What:** At the gate of a small plan, Sonnet did not build and show the page of the spec or plan in 3 of 3 trial runs, with the old and the new wording of the gate step; Opus always did. The gate step's sentence should make showing the page hold for a small document too.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** wording, small; **choice open**
- **Seen:** plugins/flows/steps/gate.toml:16-17 is still the one sentence from the run: "Before a gate shows a spec or a plan, load `pages` (`diagrams:pages`) and follow it; the gate shows its page beside the usual summary." Last change to the file is the run's own commit 0e71bec7 (#288).
- **Files:** `plugins/flows/steps/gate.toml`, `plugins/shared/diagrams/skills/pages/SKILL.md`, `docs/components/flows.md`
- **Note:** The cause is not known: the old wording failed the same way, so a rewording is a guess until dg-12b measures it. Open choice: firmer text in the step, a line in the pages skill's description/SKILL.md, or accepting that a small plan needs no page. The step is composed into every conductor with a gate (`repeat = true`) and the build checks that the text still names `pages` / `diagrams:pages`. /design-feature's gates use the gate page instead (docs/components/diagrams.md:74-75), so this is about the other conductors.

## 19. hc-5

- **What:** In /design-feature, check how the spec fits the existing code before the user approves it at the first gate. Today that check (the plan review's Fit angle with blast-radius) runs only after the approval, and nearly every run has to reopen the approved design.
- **Source:** `docs/history.md`
- **Kind and size:** feature, medium; **choice open**
- **Seen:** plugins/flows/skills/design-feature/SKILL.md:150-152 (Gate 1 follows the grill; no reviewer runs before it); the Fit reviewer is in plugins/flows/references/plan-review.md:18 and runs in Phase 5 (design-feature/references/evaluate.md:5-11, which says its findings reopen Gate 1). Only half of the research's option is built: the Design section with a wiring map before Gate 1 (SKILL.md:61-66); the other half, 'the plan review's Fit angle runs on the spec before Gate 1', is not (docs/features/conductor-rework/research.md:120-124,173-174). Still happening: all 13 run folders in docs/features/ with a 'Gate 1, spec and Design section approved' line carry 'Reopened', at least 9 naming the plan review (e.g. docs/features/later-flow-fixes/flow.md:44, docs/features/smaller-flows/flow.md:37, docs/features/diagrams-one-place/flow.md:27).
- **Files:** `plugins/flows/skills/design-feature/SKILL.md`, `plugins/flows/skills/design-feature/references/evaluate.md`, `plugins/flows/references/plan-review.md`, `plugins/flows/README.md`, `docs/components/flows.md`, `tools/harness-compiler/test/compose.test.ts`
- **Note:** Open choice: one Fit reviewer on spec plus Design section before Gate 1, the whole plan review moved earlier, or a cheaper self-check; the research listed review load and stale copies as the cost. Many reopenings come from facts found while writing tasks (file lists, names), which a Fit check on the spec may not catch, so decide what counts as success and count reopenings afterwards. Trap: design-feature's SKILL.md may have 19,545 characters and 'is almost there' (docs/components/flows.md:67-70, compose.ts:379), so new text has to go into a stage file under references/, opened with the exact 'Read … now, also if you read it earlier' pointer.

## 20. sf-4

- **What:** The build could strip the alignment spaces from Markdown tables in the built flow files; the formatter puts them back in the sources, so only the build can remove them. About 11,600 characters were measured, but few tokens.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** feature, small; **choice open**
- **Seen:** tools/harness-compiler/src/flows/compose.ts (read in full, 478 lines) has no code that touches table padding. The sources still hold it: a read-only count over plugins/flows (packs excluded) gives about 21,800 padding characters in table rows, 9,507 of them in plugins/flows/skills/factory/references/stop-table.md and 8,351 in the README (not a skill file). docs/features/smaller-flows/grounding/refuted.md:127-129 holds the original measurement and says the stop table also needs scripts/factory.test.mjs changed.
- **Files:** `tools/harness-compiler/src/flows/compose.ts`, `tools/harness-compiler/test/compose.test.ts`, `scripts/factory.test.mjs`, `docs/components/flows.md`, `docs/components/harness-compiler.md`
- **Note:** Worth deciding first whether it pays: every built flow is already under the 19,000-character limit (compose.ts:377), and the saving is bytes, hardly tokens. Risk: built text then differs from source in more than steps and tokens, and tests that compare built tables (scripts/factory.test.mjs reads the stop table) must follow. Could be measured first and dropped.

## 21. sf-8

- **What:** In the flows build, a shared stage file (a file under references/ that holds steps) counts as 'opened by a flow' even when the only skill that opens it is not a conductor, so the 'no flow opens it' error can't fire for it and its skills never reach any conductor's uses list.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** tools/harness-compiler/src/flows/compose.ts:302-311 walks every skill folder and does `opened.add(file)`; the conductor test comes only later at :343 (`if (!isConductor(source)) continue;`), and the error at :349-351 reads `opened`. No test in tools/harness-compiler/test/compose.test.ts covers a non-conductor opener.
- **Files:** `tools/harness-compiler/src/flows/compose.ts`, `tools/harness-compiler/test/compose.test.ts`, `docs/components/flows.md`
- **Note:** Latent only: all 14 skills under plugins/flows/skills are conductors today (each SKILL.md has `disable-model-invocation: true`). The fix is to count a file as opened only for a conductor, plus one test.

## 22. sf-9

- **What:** The flows build recognises a pointer to a shared stage file only in one exact form (the path alone in backticks). A flow that names the file another way (a Markdown link, a path in a longer code span, plain text) doesn't count as opening it, and nothing reports that as long as some other flow opens the file correctly, so that flow silently misses the file's steps in its checks.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** check, small
- **Seen:** tools/harness-compiler/src/flows/compose.ts:55-56 (`OPENS`, "The one form that opens a stage file") and :294; the only error is :349-351, which passes once any flow opens the file. The test at tools/harness-compiler/test/compose.test.ts:400-413 shows it: flow `h` names `<flow-root>/references/s.md` in three other forms and gets `opens: []` with no error.
- **Files:** `tools/harness-compiler/src/flows/compose.ts`, `tools/harness-compiler/test/compose.test.ts`, `docs/components/flows.md`
- **Note:** No source has such a pointer today (grep over plugins/flows for the six stage files in another form finds none). A new check could refuse a `<flow-root>/references/<stage file>` path or a link to a stage file that isn't in the one form; bare names like `building.md` in prose (fix/SKILL.md:33) must stay allowed.

## 23. sf-10

- **What:** A mistyped step line (`[Step: x]`, `[step:x]`, a trailing space) inside a shared stage file is not refused by the build and ships as literal text, because the near-miss check only runs in files that hold the phase table.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** tools/harness-compiler/src/flows/compose.ts:257: the `NEAR_STEP` refusal is guarded by `usesPhases` (the file contains `[step: phases]`); no file under plugins/flows/references/ has that line (grep), yet building.md, deciding.md, executing.md, finishing.md and planning.md hold step lines. The test at tools/harness-compiler/test/compose.test.ts:288-296 asserts 'leaves it alone elsewhere'.
- **Files:** `tools/harness-compiler/src/flows/compose.ts`, `tools/harness-compiler/test/compose.test.ts`, `docs/components/flows.md`
- **Note:** Widen the guard to files under references/ or files that hold at least one valid step line, and keep the existing test's unconverted-skill case passing (it expects a file with only a near-miss line to stay byte-identical).

## 24. sf-15

- **What:** A test named 'an 18,000-byte non-conductor skill with no ## Phase heading is clean' is left over from the old size budget (tokens before the first phase heading); under the new 19,000-character limit its name and number mean nothing.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** tools/harness-compiler/test/compose.test.ts:527-530 still holds it; the current limit is tools/harness-compiler/src/flows/compose.ts:376-379 and has its own tests at compose.test.ts:503-525.
- **Files:** `tools/harness-compiler/test/compose.test.ts`
- **Note:** It is the only test asserting that a non-conductor skill gets no entry in `lengths` (`{ problems: [], lengths: {} }`), so rename it to that or move the assertion into the 19,000 test before deleting it. Do together with sf-16.

## 25. sf-16

- **What:** The length-limit test covers a conductor's SKILL.md, another skill's SKILL.md and a shared references/ file, but not a skill's own references/ file (skills/<name>/references/x.md) over the limit.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** test, tiny
- **Seen:** tools/harness-compiler/test/compose.test.ts:503-511 loops over `['skills/c/SKILL.md', 'skills/w/SKILL.md', 'references/r.md']` only. The limit does apply to such files: compose.ts:194 collects every .md under skills/ recursively and :424-426 checks each composed file.
- **Files:** `tools/harness-compiler/test/compose.test.ts`
- **Note:** Add 'skills/c/references/r.md' to the loop (the SKILL.md of `c` must exist for the helper; check the expected problem count stays 1).

## 26. sf-19

- **What:** The host token `explore` (Claude Code's 'read-only Explore agents') is still defined, but no flow text uses it any more.
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** tools/harness-compiler/src/templates/hosts/claude-code.ts:56 defines it; `git grep '{{explore'` finds it only in tools/harness-compiler/test/compose.test.ts:166 (which defines its own `explore` at :165) and in an old design note under docs/features/flows-compose/.
- **Files:** `tools/harness-compiler/src/templates/hosts/claude-code.ts`, `tools/harness-compiler/test/compose.test.ts`
- **Note:** Deleting line 56 breaks nothing: `HostTokens` is a plain record and the test spreads TOKENS and adds its own. Keep `/Explore agent/` in compose.ts:37, which stops sources from naming the agent directly; after the removal a source that wants Explore agents has no neutral token until one is added back.
