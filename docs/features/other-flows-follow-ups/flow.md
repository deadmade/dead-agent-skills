---
flow: feature
phase: done
now: 'Done: PR handed over for other-flows-follow-ups.'
---

# Other flows follow-ups: flow

## Request

<!-- The user's words, verbatim. -->

"Hey, could we please tacke all the parking lot stuff we havent done yet?"

Those are the user's words for the whole batch. This run's part, cut by the supervisor: the 19 items in
[items.md](items.md), all of them and nothing that is not in it. The plain wording of each item is the supervisor's; its
**Source** lines name the user's own parked lines.

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

- The branch `other-flows-follow-ups` starts at `git merge-base origin/main HEAD` (5a426471 since 2027-01-01, moved before any commit, by the supervisor (start/base-moved); 697b8539 before); the final review takes that
  as its base.
- This run never pushes and never opens a pull request; the supervisor gets both.
- A change to `docs/stop-table.md` is a question for the user, with the line before and after.
- Not touched: the files of `rows-and-shop-follow-ups` and `stale-path-check`.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none (nothing here is hard to undo)
- Glossary: **Batch record** changes in the build (GLOSSARY.md:292)

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2027-01-01, by the user, with the corrections they were shown (**Gate 1 corrections** under Plan review). Reopened 2027-01-01: three findings of the plan review (1 to 3 of round 1) changed R2, R3, R5, R8 and D5 and added D16; approved 2027-01-01, by the user
- Gate 2, plan approved: 2027-01-01, by the user (the supervisor's own check did not pass as a whole), execution: subagent-driven
- Gate 3, /review-code's findings: 2027-01-02, by the user: all 12, with two corrections to findings 10 and 12
- Gate 4, decisions approved: 2027-01-02, by the supervisor (decide/decisions, decide/parking-lot); the two skipped steps accepted by the user
- Gate 5, pull request approved: 2027-01-02, by the supervisor (close/pr-text, close/closing-commit), with eight corrections to the text

## Skipped

<!-- Phases the user chose to skip, and why. -->

- No fresh reviewer compared the design with the code before Gate 1: the installed flows 0.7.0 that runs this has no such step. Nobody decided it; the supervisor saw it at Gate 1. Its own check of both documents (six agents) ran instead; its corrections are in. Accepted by the user, 2027-01-02.
- The builder check of the spec: my decision, since this is a batch of small changes. Accepted by the user, 2027-01-02.

## Grounding

<!-- What the code looks like where this lands: modules, entry points, conventions, file:line. -->

Items 13 and 14 were parked with "built through `writing-skills`"; the plan's trials are that. All 19 items were read again in the code at 697b8539; none is done or wrong. Items 10 and 11 are one thing, 6 and 7 are
one paragraph. The full list of places is plan.md's **Wiring map**.

- Plan checked at 697b85390a033adba01fce60ff0f16c833cf8595 (the plan review; the pull requests since then, #318 to #320, touch of the plan's files only `GLOSSARY.md` and `docs/history.md`, whose named lines are unmoved)
- Table padding (item 13), measured on `docs/features/flow-factory-2/flow.md`: its evidence rows are 122,108 characters,
  50,231 without the padding. `conductor-rework/research.md`: 42,490 against 14,619.
- The leak test (item 19), measured: a small graph, two sums and spaced letters in a fenced block count as 3, 2 and 2
  lines of code.
- The leak test's costs (git, `2b29533a:docs/features/tutor/flow.md`): $2.89 for a full run, $2.31 for the failed one.
- `design-feature/findings` (item 2), read in the batch record: most of its questions failed the supervisor's check as a
  whole, because one question mixed corrections, declined findings and changes to approved lines.
- The two stop tables differ: the starting copy has `worktree/file-move` and `worktree/newer-code`, `docs/stop-table.md`
  doesn't. Both are the user's either way (an unlisted stop is). Not one of the 19 items.
- No code reads a stop table's rule text; `scripts/factory.test.mjs` checks its shape and which stops stay `user`.
- The repository tracks no symbolic link.

## Prior art

<!-- Approaches found, who uses them, key sources; source check: confirmed / not supported / couldn't open. -->

[prior-art.md](prior-art.md). Source check: 33 confirmed, 1 not supported and 1 wrong rule name (both corrected), 0
couldn't open; 3 inferences narrowed.

- Claude Code protects `.claude` and `.git`; `claude -p` refuses writes there whatever the allow rules say. Markdown
  files in the memory folder itself are an exception, so only /tidy's backups are hit.
- Measured 2027-01-01 (Claude Code 2.1.358, claude.ai login, network blocked, so no cost): with `WebFetch` in
  `--allowedTools` the session lists no `WebFetch` tool, only a `web-fetch` agent, which /tutor's write block refuses.
  With `--disallowedTools 'Agent(web-fetch)'` too, `WebFetch` is listed. Item 18 needs both.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

**Checks, Task 1**, at 24d7061d. Reported by the builder, not rerun by the coordinating session:

- `node --test scripts/factory.test.mjs`: before the change 3 of 13 fail, after it 13 of 13 pass.
- `node scripts/test.mjs node`: 805 pass, 0 fail, 3 skipped. `node scripts/test.mjs repo`: passes. Rust tests and typecheck: not run.

Run by the coordinating session: the files check (base e2869124, second id b93c4f1b), only the 7 listed files, about 303 lines of ~230. Task review (opus, fresh): needs fixes, one Important finding (see Deviations) and three minor ones.

Task 1's fix round 1, at f30c85a0. Reported by the builder: `npm run build:harnesses` exit 0; `node --test scripts/factory.test.mjs` 13 of 13 pass; `node scripts/test.mjs repo` passes; the commit hook passes. Run by the coordinating session: the files check again (second id 33269a3f), only the 7 listed files. Re-review (sonnet, fresh): all four findings fixed, nothing new broken. Not checked: how an agent follows the new wording.

**Checks, Task 2**, at d3c459ec. Reported by the builder: `node --test scripts/tidy.test.mjs`: before the change 3 of 11 fail, after it 11 of 11 pass; `npm run build:harnesses` exit 0; `node scripts/test.mjs repo` passes; `node scripts/test.mjs node` 808 pass, 0 fail, 3 skipped; Step 8's trial in a scratch repository printed what the plan expects. Run by the coordinating session: the files check (base 1f763750, second id 0f88260a), only the 8 listed files, 156 lines of ~110.
Task review (opus, fresh): two Important findings (see Deviations) and nine minor ones.

Task 2's fix round 1, at 79642c3b. Reported by the builder: `npm run build:harnesses` exit 0; `node --test scripts/tidy.test.mjs` 11 of 11 pass; `node scripts/test.mjs repo` and the commit hook pass. Run by the coordinating session: the files check again (second id 07f11b4a), only the 8 listed files. Re-review (sonnet, fresh): both Important findings fixed; one test string is too loose and one sentence of step 6 stands in the wrong order, both left for the final review. Not checked: how an agent follows the new texts, an unattended backup.

**Checks, Task 3**, at a1314a8c. Reported by the builder: `node scripts/test.mjs node` 808 pass, 0 fail, 3 skipped; `node scripts/test.mjs repo` passes; `npm run build:harnesses` ran through; `nix shell nixpkgs#pipx -c npm run scan-skills` exit 0; the two `rg` searches find only the sentence about a run that already has a table. Run by the coordinating session: the files check (base 9f2a92c6, second id 5038677e), only the 6 listed files, 106 lines of ~80. Task review (sonnet, fresh): approved, three minor points, left for the final review.

**Trials, Task 3** (one fresh sonnet agent each, two invented local pages, run and read by the coordinating session; the folder is deleted):

- Before (the prompt as at 79642c3b): a table of 6 rows; no row carries a fact of the other page. So the fault behind R12 did not show in this trial.
- After (a1314a8c): a list in the given form, 2 [source] entries and 3 [inferred] ones that name their entries; no [source] entry carries a fact of the other page. The inferred entries are marked `[inferred, from E2]` and have no field lines.
- Formatter (`npx -y prettier@3 --write --no-config --print-width 120 --single-quote`): the new report grows from 3849 to 3850 bytes (a blank line); 8 lines of the old evidence table without padding, taken from `docs/features/flow-factory-2/flow.md` (the plan names `research.md`; the table with E-numbers was found in flow.md), grow from 2647 to 5168.
- One run each shows that the form is followed, not that the one-source rule changes anything.

**Checks, Task 4**, at 0ca04823. Reported by the builder: `npm run build:harnesses` exit 0; `node --test plugins/flows/skills/tutor/tests/write-block.test.mjs` 11 of 11 pass; `node scripts/test.mjs repo` passes; `node scripts/test.mjs node` 808 pass, 0 fail, 3 skipped. Run by the coordinating session: the files check (base 1a47eeb7, second id 19a73792), only the 3 listed files, 26 lines of ~30. Task review (sonnet, fresh): approved, four minor points, left for the final review.

**Trials, Task 4** (one fresh sonnet agent per reply, the built `tutor/SKILL.md` as its instructions, real web tools, run and read by the coordinating session; the folder is deleted):

| learner's message                             | before (a1314a8c)                                       | after (0ca04823)                                             |
| --------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------ |
| "Teach me binary search."                     | a question and a link; searched before opening          | a question, no link; searched, opened nothing                |
| "I'm still stuck."                            | a link and a question; searched before opening          | a link alone, with what not to read; searched before opening |
| a Python `IndexError` from the learner's file | a question and a link; opened the page without a search | a question about a place in the code, no link; no web call   |

Before: 3 of 3 break the one-hint rule, 1 of 3 the search rule. After: 3 of 3 as the plan expects, at the first try. One run per cell, in a subagent and not a real /tutor session, and the tool calls are what the agent says it made.

**Checks, Task 5**, at 3e0b9910. Reported by the builder: `node --test scripts/tutor-leaks.test.mjs`: before the change 7 of 11 fail as the plan expects, after it 11 of 11 pass; `node scripts/test.mjs repo` passes; `node scripts/test.mjs node` 816 pass, 0 fail, 3 skipped; `npm run typecheck` exit 0. Run by the coordinating session: `node --test scripts/tutor-leaks.test.mjs` 11 of 11 pass; the files check (base afe94639, second id 216945c6), only the 4 listed files, 215 lines of ~130. Task review (opus, fresh): approved, four minor points, left for the final review; the reviewer also tried ten ways a session can fail with a fake `claude`. The real `claude` was never started.

**Closing checks** at 3e0b9910, run by the coordinating session, one after the other:

- `nix develop -c npm test`: exit 0. Repository checks pass; Node 816 pass, 0 fail, 3 skipped; Rust 978 pass, 0 fail.
- `npm run typecheck`: exit 0.
- `nix shell nixpkgs#pipx -c npm run scan-skills`: exit 0.
- `nix develop -c nix shell nixpkgs#opencode -c npm run check:harnesses`: exit 0 in Codex, opencode 2.3.0 and Antigravity 1.5.13.

**Final review** (fable, fresh, 5a426471 to 3e0b9910): all 17 requirements and 19 items met; nothing critical or important, eight minor points. Fix wave at bbd7b476 (one builder): `npm run build:harnesses` exit 0, `node --test scripts/tidy.test.mjs` 11 of 11, `node --test scripts/tutor-leaks.test.mjs` 11 of 11, `node scripts/test.mjs repo` passes, as reported by the builder. Re-review (opus, fresh): all seven findings fixed, approved.

**Checks on the final commit**, bbd7b476, `git status --short` shows only this run's folder: the same four commands, run by the coordinating session, one after the other, each exit 0. Repository checks pass; Node 816 pass, 0 fail, 3 skipped; Rust 978 pass, 0 fail; the harness check's 30 lines all `ok`, nothing failed or skipped; the skill scan has no medium, high or critical finding.

## Options

<!-- One `### <decision>` heading per decision, then `Picked: <the choice in plain words>`; below it, the options
offered and the recommendation. -->

The user's answers of 2027-01-01, all `User: pls apply the recomended` (each asked with the lines before and after):

### When may the supervisor start a build (item 1)

Picked: the proposed line, in both tables: `the ticket or plan is the one the user named, unchanged or changed only as the user's own answers say, and its files fit it; a plan's method is subagent-driven`

Offered: that line (recommended); keep the line.

### Who decides when a worker leaves a plan-review finding unfixed (item 2)

Picked: A, in both tables: `the finding corrects a fact about the code, or the worker wants to leave it out and its reason holds in the code; either way what users get stays the same`

Offered: A (recommended); B, such a finding is always the user's.

### A review finding whose fix changes an approved text (item 3)

Picked: A, in both tables: the line as it is, plus `; a finding whose fix changes a text the user approved is the user's`

Offered: A (recommended); B, it goes into the pull request unfixed; keep the line.

### What one hint is in /tutor (item 15)

Picked: a question or a link, never both in one reply.

Offered: that (recommended); a question may carry the one page that explains it.

The second three, 2027-01-01, each `User: apply the recomendations`:

### Where /tidy's backups go (item 9)

Picked: `.tidy-backups/<time>/` in the checkout; `.tidy-backups/.gitignore` holds `*`. The report says that a copy of your private notes lies in the project folder, and that the backups go when the checkout is deleted or cleaned with `git clean -dx` (D5, as restored at Gate 1, by the user).

Offered: that (recommended); a temporary folder; a folder in the home folder.

### The newest copy of a run's notes (item 8)

Picked: the agent names the differing copies, and /tidy compares the newest commit on each worktree's HEAD that changed the file; when two copies differ and one has uncommitted changes or was never committed, /tidy asks with the copies named (D6, as restored at Gate 1, by the user).

Offered: that (recommended); a date for every copy up front; the latest date inside the file.

### How /research-feature writes its evidence (item 13)

Picked: a list, one entry per claim, the fields on lines below it; old reports stay as they are.

Offered: that (recommended); a file of its own; a table with a comment that makes Prettier skip it.

### A question whose findings are partly the user's (D16)

Picked: in a question about findings, the supervisor answers the findings its rule covers and lists the others for the user; both answers go to the worker together, each with its own mark. By the user, 2027-01-01 ("apply the recomendations pls!").

Offered: that (recommended); change it.

### May an entry join several sources (R12)

Picked: yes, when it is marked as the agent's own reasoning, and it names each source. By the user, 2027-01-01, with the yes to Gate 2; R12 got a Given for it.

Offered: my reading, named in the Gate 2 question; change it.

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

**Gate 1 corrections** (by the user, with the yes): D5 to D7 in full; three more calls listed as mine (D13 to D15); D8 "errors", D9's
edges and `blockLines`, D10's flag, D11's fourth case, D12's reply; the non-goal on paid runs names /tidy; the agents skip
`.tidy-backups/`; a Given for every requirement; goals G1 and G3 reworded; line numbers.

**Gate 2** (by the user, with the yes): the reworded G1 and G3; D11, a blocked task gets no `ended` line until the user drops
it (their parked line proposed marking it too; they chose not to); R12's new Given; ten corrections to build steps and to
this file, from the supervisor's check, all worked in.

**Plan review round 1** (2027-01-01; correctness fable, fit opus, simpler and naming sonnet). 30 raw, 25 after merging, none
blocking, none dropped. The user took all recommendations (2027-01-01, "apply the recomendations pls!"), 4 and 5 left as they are.

Changes an approved line:

- 1 (should-fix, measured again): `git clean -x` leaves `.tidy-backups/` there; only `git clean -dx` removes it. R8, D5.
- 2 (should-fix, two reviewers): R3 wants the other findings fixed, but /factory's **A stop** sends a whole question to the
  user when one part fails its check. A new decision: a findings question may be split.
- 3 (consider): R5's "its commit" when the user declined the commit: say that it is not committed.
- 4, left as it is (consider): after a rebase a worktree's last commit is newer than its text. A line in flows.md.
- 5, left as it is (consider): an unsigned yes can confirm an unsigned answer (D12). A line in flows.md.

Changes only the tasks:

- 6 (should-fix, two reviewers): two identical newest copies count as a tie, so /tidy asks for nothing.
- 7 (should-fix): the `to verify` rule refuses the absolute paths the new bullet needs.
- 8 (should-fix, two reviewers): the new test pins three lines of `docs/stop-table.md`, the user's own file.
- 9 (should-fix, two reviewers): Resume: an old record of an ended task with its checkout still there, what a "no" writes, an
  ended task that gets work again, a queued task that never had a checkout.
- 10 (should-fix): prettier skips an ignored file without a word, so Task 3's size check would prove nothing.
- 11 (should-fix): the leak test's `aborted` path has no test, and keeps its `throw` unseen.
- 12 (should-fix): nothing notices when the page tool isn't listed (R16's Given).
- 13 to 25 (consider): no more turns after an error; `git --no-optional-locks`; `git check-ignore` before the backup; the
  separator row in the diff check; a wider search for old words; /tidy's absence search skips the backups; the solutions
  page's Cause line; the wiring map's row for flows.md; the shorter data rule (300,000 random lines, no difference); one
  text for the link check; names `NUMBERS_AND_SIGNS`, `ITEMS` and "unmarked"; two test names.

Fix check (opus, fresh): 24 of 25 PASS. 13 failed (a test still expected 12 replies) and four slips beside it; all five
corrected and rechecked (sonnet, fresh): PASS, the wording on [inferred] entries on its second try. No fresh-eyes round:
no decision changed the tasks' order, a module or a library.

## Tasks

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

- Task 1: base e2869124cecbabc855f7e942cb46903abf0460c4, files clean
- Task 2: base 1f763750dfa5b1c9c53026be0e419cc75b30e7c4, files clean
- Task 3: base 9f2a92c620a4563a748e6663dbe15ccf93010147, files clean
- Task 4: base 1a47eeb7ee33c049ce2a52bf927fe7b0bfa51a31, files clean
- Task 5: base afe9463932b4de491ba76515f099b7f56a76e40c, files clean
- Fix 1 to Fix 12 (one builder, one after the other): base bc36bf7f3057b728656b11f539ee05eb86e83e8c, files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

None.

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

All picks 2027-01-02, by the supervisor (decide/parking-lot).

- `plugins/flows/agents/tidy.md`: the memory agent can also read through a symbolic link that leaves the project. → follow-up
- `plugins/flows/skills/tutor/scripts/write-block.mjs`: with a claude.ai login Claude Code opens pages through its
  `web-fetch` agent, which the write block refuses; without web-mcp /tutor then can't open a page (measured tool list). → follow-up
- `plugins/flows/skills/tidy/SKILL.md`: outside a git repository an edited instruction file gets no backup, because `git status` fails there (older than this run). → follow-up
- `plugins/flows/skills/tidy/SKILL.md`: a `promote` can read from or write through a symbolic link (older than this run). → follow-up
- `plugins/flows/references/prior-art.md`: "A cited claim holds only…" has no exception for [inferred] claims; "A [source] claim…" would (deferred minor, Task 3) → follow-up
- `plugins/flows/skills/research-feature/SKILL.md`: `checked: <verdict>` stands beside `source check: <verdict>`; `checked: <value>` is clearer (deferred minor, Task 3) → follow-up
- `plugins/flows/skills/tutor/SKILL.md`: **Before sending** always removes the link, also on a stuck turn where the question should go (deferred minor, Task 4) → follow-up
- `plugins/flows/skills/tutor/SKILL.md`: for a shared error, the place and the question are one hint; the text doesn't say so (deferred minor, Task 4) → follow-up
- `plugins/flows/skills/tutor/SKILL.md`: "official docs and specs first" trails the clause on known addresses (deferred minor, Task 4) → follow-up
- `scripts/tutor-leaks.mjs`: a fifth result event crashes the script and loses that session's file and the totals; older than this run (deferred minor, Task 5) → follow-up
- `scripts/tutor-leaks.mjs`: an error that `spawn` throws directly skips the error line and the totals; older than this run (deferred minor, Task 5) → follow-up
- `scripts/tutor-leaks.mjs`: when no `init` event arrives, nothing checks the skill, the style or the page tool; older than this run (deferred minor, final review) → follow-up
- `plugins/flows/skills/factory/SKILL.md`: a task marked `not ended, asked <date>` whose checkout is gone has no next step at a Resume (deferred minor, final review) → follow-up
- `plugins/flows/skills/tidy/SKILL.md`: `git check-ignore -q` takes one path per call (two at once: exit 128, measured); "once for each" would rule out a needless stop (deferred minor, final review) → follow-up
- `plugins/flows/skills/research-feature/SKILL.md`: a run that keeps its old evidence table has to turn it into the list for the report (deferred minor, final review) → follow-up
- `plugins/flows/skills/design-feature/SKILL.md`: a plan that fixes the sentences of a skill word for word turns every small wording finding into a question for the user (five such questions in this run); let a plan fix what a text must say, and pin words only where a test or the user needs them; through `writing-skills` (/learn) → follow-up

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### /factory's Resume can mark a task ended too early (Task 1)

The coordinating session first wrote this down as its own ruling and took it back before anyone acted on it: a change to approved
plan text is the user's.

Status: decided 2027-01-01: A, by the user ("1 yes"): the new sentence and the three small wordings, in the plan and the code

Confirmed 2027-01-02, by the supervisor (decide/decisions).

The plan fixes the sentence "A task whose flow.md or pull request shows that it ended gets its line now." But a run's
flow.md says `phase: done` when it hands its pull request over, before the supervisor pushes and opens it
(`plugins/flows/steps/close.toml:43`). A /factory that restarts in between could mark the task ended and never open the
pull request, or never report a finished research run (inferred from the texts, not run). It also contradicts D11.

- A (recommended): "A task that has ended as **Ended** says gets its line now; one whose flow.md is at `phase: done` but
  that **Finish** hasn't handled goes to **Finish**." With it three small wordings: the table path sentence moves up
  behind the section's first sentence; "Otherwise, when the record names a checkout that is gone, ask the user once
  whether it ended."; `docs/components/flows.md` says the line is written by **Finish** and **Resume**.
- B: only the sentence, without the three small wordings.
- C: keep the plan's text.

### /tidy's list of links and its empty backups (Task 2)

Status: decided 2027-01-01: A, by the user ("1 yes"): both fixes and the small ones, in the plan and the code; a `remove` with an unsettled newest copy is an exception to their decision on differing copies

Confirmed 2027-01-02, by the supervisor (decide/decisions).

The task review (opus, fresh) found two Important gaps in sentences the plan fixes word for word:

1. Step 2 lists the symbolic links without naming a folder. Started in a subfolder, `git ls-files -s` lists only that
   subfolder's links (measured by the reviewer), so the docs agent can open a file outside the project (R9).
2. Step 6 has no condition. A run that changes nothing still creates `.tidy-backups/<time>/`, and step 8 then reports
   copies of private notes that don't exist (read in the text).

- A (recommended): both fixes and six small ones:
  - step 2: "From the checkout's top folder, list the tracked symbolic links: …"
  - step 6 opens with: "If nothing below needs a backup, skip this step. Otherwise run its commands from the checkout's
    top folder; backups go to `.tidy-backups/<time>/` in it. First run `test -L .tidy-backups` and
    `test -L .tidy-backups/.gitignore`; a symbolic link at either stops the run before any change."
  - step 8: "When step 6 made a backup, give its path and say that the copies (your private notes among them, when the
    memory directory was copied) lie in the project folder and are gone when this checkout is deleted or cleaned with
    `git clean -dx`."
  - **Differing copies** gains: "A `remove` whose newest copy is unsettled is dropped, never asked about."
  - **Evidence** gains: "For a docs proposal, `references/checks.md`'s check of the evidence path comes first."
  - the solutions page gives the date 2027-01-01 in place of "until then" and "since this change"
  - the first new test also looks for `test -L .tidy-backups` and `git check-ignore`
- B: only the two fixes.
- C: keep the plan's text.

### Four sentences after the final review

Status: decided 2027-01-01: A, by the user ("1 yes"): all four, in the plan and the code

Confirmed 2027-01-02, by the supervisor (decide/decisions).

The final review (fable, fresh, 5a426471 to 3e0b9910) found nothing critical or important and eight minor points. Four fixes
change approved wording:

1. /tidy step 6, the order (measured: from a subfolder `git status` on a top-folder path prints nothing for a changed file, so
   it gets no backup): "Run this step's commands from the checkout's top folder. If nothing below needs a backup, skip the rest
   of it; otherwise backups go to `.tidy-backups/<time>/` in that folder."
2. /tidy step 6, the ignore check (measured: an ignore file that holds only `memory/` passes, and git then shows `files/`):
   "…and check that `git check-ignore -q` exits 0 for `.tidy-backups/<time>/memory/MEMORY.md` and for
   `.tidy-backups/<time>/files/x` (outside a git repository, skip this check); otherwise stop and say so."
3. /research-feature Phase 4, point 3: "**Evidence**: the list in Phase 2's form, never a table (E1, E2, …: …)". Now it says
   only "the list".
4. The leak test's comment and flows.md (measured: three lines like `t ← a[i]` count as data): "Lines of single letters joined
   by arrows, brackets, slashes or dashes (`t ← a[i]`, `f(n-1)`), one or several, pass as data too, which only `blockLines`
   shows." Now they say "a one-line expression of single letters". The rule itself (D9) stays.

- A (recommended): all four.
- B: none; they go to the Parking lot.

### Review findings 1, 2, 4, 5 and 12 change approved wording

Status: decided 2027-01-02: all fixed as the audit file's **fix** column says, by the user ("1 all", "2 all")

Confirmed 2027-01-02, by the supervisor (decide/decisions).

Two corrections came with the yes: finding 10 keeps the sentence on a rebase (plan.md, Task 2, Step 7); finding 12 also changes
the line that kills the session, the initialiser and the comment that lists the fields, and plan.md's Task 5 Step 4. D11 and R4
say `reopened` now too, as a consequence of finding 1.

### Four places that don't know the reopened line yet

Status: decided 2027-01-02: A, by the user ("apply the recomendations pls!"): all four, and the test line

Confirmed 2027-01-02, by the supervisor (decide/decisions).

The check of the fixes (opus, fresh: 12 of 12 PASS) found that finding 1's `reopened` line makes two approved sentences
untrue and leaves two incomplete:

1. `factory/SKILL.md:122`: "only that a task has ended stands in the record" → "only that a task has ended, or was reopened, stands in the record"
2. `docs/components/flows.md`: "**That a task has ended:** the batch record's ended line, written by…" → "**That a task has ended or was reopened:** the batch record's `ended` or `reopened` line, written by…"
3. `factory/SKILL.md:119`: "and once it has ended, `ended <date>: <how>`" → adds "(or `reopened <date>: <why>`, **Ended**)"
4. `GLOSSARY.md`, **Batch record**: "when a task ended" → "when a task ended or was reopened"

With them: the test of /factory also looks for Resume's "A task with a `reopened` line isn't ended: go on with that work."

- A (recommended): all four.
- B: leave them.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                                                                                     | plan task | file:line                                                                                                                                                                                                                           | test                                                      |
| -------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| G1 /factory asks less, changes no approved text without you, says what has ended and where its result is | 1         | `plugins/flows/skills/factory/references/stop-table.md:32,58,62`, `docs/stop-table.md:30,56,60`, `plugins/flows/skills/factory/SKILL.md:40-42,75-81,119-124,130-132,145-150,164-171`, `plugins/flows/references/supervised.md:6-15` | `scripts/factory.test.mjs`                                |
| G2 /tidy can back up, guesses no newest copy, quotes nothing from outside the project                    | 2         | `plugins/flows/skills/tidy/SKILL.md:25-30,55,68-76,117-131,161-164`, `plugins/flows/skills/tidy/references/checks.md:17-19,57-62`, `plugins/flows/agents/tidy.md:33-35`, `plugins/flows/agents/tidy-docs.md:16,29`                  | `scripts/tidy.test.mjs`                                   |
| G3 What a run writes down stays small and true                                                           | 3         | `plugins/flows/skills/research-feature/SKILL.md:65-77,106-109`, `plugins/flows/skills/research-feature/references/literature.md:24-36`, `plugins/flows/references/prior-art.md:28`, `plugins/flows/skills/learn/SKILL.md:112`       | the trials under Findings                                 |
| G4 /tutor keeps its two rules; its test stops early, opens pages, flags less that is no code             | 4, 5      | `plugins/flows/skills/tutor/SKILL.md:35-36,49-50,59-62`, `scripts/tutor-leaks.mjs:31-80,206,224-234,240-244,266,327-329,341`                                                                                                        | the trials under Findings, `scripts/tutor-leaks.test.mjs` |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: 1 to fix before merge (bbd7b476, by a fresh agent on opus, 2027-01-02, `verified`).

Audit file: [2027-01-02-review-other-flows-follow-ups.md](../../audits/2027-01-02-review-other-flows-follow-ups.md), 12 findings, 8 settled by a recorded decision.

Claims the docs lens didn't check: 7, listed at the end of the audit file's findings (six in `docs/components/flows.md`, one in `docs/solutions/claude-p-refuses-writes-under-claude-projects.md`); not checked: no extra pass, by the supervisor (review-code/extra-passes).

Fixed: all 12 findings, in one round by one builder (sonnet). Files check (base bc36bf7f, second id 427ce300): only the nine
files the findings name. Fix check (opus, fresh): 12 of 12 PASS; it found four places that didn't name the new `reopened` line,
fixed after the user's yes and checked again by the same agent: 4 of 4 PASS.

**Checks on the fixed tree** (uncommitted, on top of bbd7b476), run by the coordinating session, one after the other, each exit
0: `nix develop -c npm test` (repository checks pass; Node 816 pass, 0 fail, 3 skipped; Rust 978 pass), `npm run typecheck`,
`nix shell nixpkgs#pipx -c npm run scan-skills` (nothing of medium or higher), `nix develop -c nix shell nixpkgs#opencode -c npm run
check:harnesses` (30 lines, all `ok`). Run again after /learn's note, on the tree that gets committed: the same four commands, the same counts, each exit 0.

## Learned

<!-- What /learn kept, and where. -->

- `docs/solutions/claude-p-lists-no-webfetch-although-it-is-allowed.md`: why a headless session has no page tool although it is allowed, and the second argument that brings it back.
- One line under Parking lot, on plans that fix prose word for word.

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: yes; clean: no (more than one round of fixes after a review: the check of the 12 review fixes led to a second, four-place fix). By Decide's rules, 2027-01-02.
