# Other flows follow-ups: plan

<!-- glance -->

```
Plan: Other flows follow-ups: plan · 5 tasks · ~580 lines · 28 files
 1  [1 /factory's table rules,…]  [2 /tidy's backups, differ…]  [3 What a run writes down]
     [4 /tutor's two rules]  [5 The leak test]

#  does                                                          files  adds                            size
1  Puts your three table rules in place, lets /factory's recor…  7      nothing new                     ~230
2  /tidy backs up inside the project, settles which copy of a …  8      the folder `.tidy-backups/` i…  ~110
3  /research-feature writes its evidence as a list, an entry s…  6      nothing new                     ~80
4  Rewords the two rules /tutor broke: one reply holds a quest…  3      nothing new                     ~30
5  The leak test stops at the first session that errors, lets …  4      `leakFlags` also returns `blo…  ~130
```

<!-- /glance -->

## Design

Seventeen small repairs to the texts of five flows and to the script that tests /tutor (19 items, two of them about one
thing and two about sentences of one paragraph). No new file ships.

### Wiring map

| kind            | where                                                                      | what                                                                                                                                    | req                            |
| --------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| entry point     | `plugins/flows/skills/factory/SKILL.md:112`                                | the batch record also says that a task has ended; Finish writes it, Resume reads it                                                     | R4, R5                         |
| entry point     | `plugins/flows/skills/tidy/SKILL.md:39`                                    | the checks settle which copy of a flow is newest, and drop evidence behind a link                                                       | R7, R9                         |
| entry point     | `plugins/flows/skills/tidy/SKILL.md:105`                                   | the backups go to another place                                                                                                         | R8                             |
| entry point     | `plugins/flows/skills/tutor/SKILL.md:58`                                   | the sentences at 58-60 (one hint; a shared error) reworded; search before opening a page; the check before sending covers both          | R13, R14                       |
| entry point     | `plugins/flows/skills/research-feature/SKILL.md:73`                        | the evidence is a list, one entry per claim                                                                                             | R11                            |
| entry point     | `scripts/tutor-leaks.mjs:248`                                              | stops at the first session that errors                                                                                                  | R15                            |
| module touched  | `plugins/flows/skills/factory/references/stop-table.md:32`                 | the rules of three lines (also 58 and 62)                                                                                               | R1, R2, R3                     |
| module touched  | `docs/stop-table.md:30`                                                    | the same three rules (also 56 and 60), yours to approve word for word                                                                   | R1, R2, R3                     |
| module touched  | `plugins/flows/references/supervised.md:5`                                 | which file "that file" is, and what an unmarked answer leads to                                                                         | R6                             |
| module touched  | `plugins/flows/agents/tidy.md:31`                                          | copies that differ; skips `.tidy-backups/`                                                                                              | R7, R8                         |
| module touched  | `plugins/flows/agents/tidy-docs.md:31`                                     | the paths never to open, `.tidy-backups/` too                                                                                           | R8, R9                         |
| module touched  | `plugins/flows/skills/tidy/references/checks.md:57`                        | a docs proposal whose evidence lies behind a link is dropped                                                                            | R8, R9                         |
| module touched  | `plugins/flows/skills/learn/SKILL.md:112`                                  | what a note names when nothing is committed yet                                                                                         | R10                            |
| module touched  | `plugins/flows/skills/research-feature/references/literature.md:26`        | the agent returns the list; an entry holds only what its own source says                                                                | R11, R12                       |
| module touched  | `plugins/flows/skills/research-feature/references/claim-vote.md:35`        | speaks of the entry's `checked` field                                                                                                   | R11                            |
| module touched  | `plugins/flows/skills/research-feature/references/research-template.md:49` | names the list                                                                                                                          | R11                            |
| module touched  | `plugins/flows/references/prior-art.md:27`                                 | a cited claim holds only what its own page says                                                                                         | R12                            |
| module touched  | `scripts/tutor-leaks.mjs:29`                                               | counts lines of code-like blocks apart from all block lines; allows opening pages (176)                                                 | R16, R17                       |
| module touched  | `docs/components/flows.md:236`                                             | /tidy, /tutor and /factory as they then work                                                                                            | R1 to R4, R6 to R9, R13 to R17 |
| module touched  | `docs/solutions/claude-p-refuses-writes-under-claude-projects.md:11`       | its Fix line                                                                                                                            | R8                             |
| module touched  | `GLOSSARY.md:292`                                                          | the batch record also holds when a task ended                                                                                           | R4                             |
| module touched  | `plugins/flows/README.md:24`                                               | what /tidy writes, its backup folder                                                                                                    | R8                             |
| module touched  | `docs/history.md:115`                                                      | the /tutor ideas: 115 is done, 116 says the two rules are reworded and keeps its last sentence                                          | R13 to R17                     |
| must not change | `scripts/tutor-leaks.mjs:82`                                               | the 20 prompts and the four turns, so that runs stay comparable with each other (not with the run of 2026-12-19)                        | R15 to R17                     |
| must not change | `plugins/flows/skills/tutor/scripts/write-block.mjs:1`                     | what /tutor may write or run                                                                                                            | R13, R14                       |
| must not change | `plugins/flows/skills/factory/SKILL.md:72`                                 | the supervisor passes only `fixed` and `check` lines; everything else is yours (D16 splits a findings question, it passes nothing more) | R1 to R4                       |
| must not change | `plugins/flows/skills/tidy/SKILL.md:81`                                    | /tidy's rules on what it asks about before it changes anything                                                                          | R7 to R9                       |

### Flow

```flow
you     @1,1  You
fact    @2,1  /factory | three rules, ended tasks      {key, stage 1}
worker  @3,1  Worker | whose answer counts             {stage 1}
tidy    @2,2  /tidy | backups, copies, links           {key, stage 2}
agents  @3,2  Two read-only agents                     {stage 2}
res     @2,3  /research-feature | evidence as a list   {key, stage 3}
vote    @3,3  Literature agent and vote                {stage 3}
tutor   @2,4  /tutor | one hint, search first          {key, stage 4}
leak    @3,4  Leak test | stops early, skips data      {stage 4}
you -> fact                 {stage 1}
fact -> worker: answers     {hot, stage 1}
tidy -> agents: starts      {hot, stage 2}
res -> vote: starts         {hot, stage 3}
leak -> tutor: plays        {hot, stage 4}
stage 1: /factory answers more of what is clear, and sends you what touches an approved text.
stage 2: /tidy backs up where it may write, and never reads through a link out of the project.
stage 3: Evidence is a list, so a formatter no longer doubles the file.
stage 4: /tutor keeps two rules it broke, and its test costs less when it fails.
```

### Files

```files
~ plugins/flows/skills/factory/SKILL.md  an ended task, where a research report is
~ plugins/flows/skills/factory/references/stop-table.md  three rules
~ docs/stop-table.md  the same three rules
~ plugins/flows/references/supervised.md  two sentences
~ plugins/flows/agents/tidy.md  copies that differ
~ plugins/flows/agents/tidy-docs.md  paths never to open
~ plugins/flows/skills/tidy/SKILL.md  backups, copies, links
~ plugins/flows/skills/tidy/references/checks.md  links, the backup folder
~ plugins/flows/skills/learn/SKILL.md  the Fix line of a note
~ plugins/flows/skills/research-feature/SKILL.md  evidence as a list
~ plugins/flows/skills/research-feature/references/literature.md  the list, one source per entry
~ plugins/flows/skills/research-feature/references/claim-vote.md  the list's words
~ plugins/flows/skills/research-feature/references/research-template.md  the list's words
~ plugins/flows/references/prior-art.md  one source per claim
~ plugins/flows/skills/tutor/SKILL.md  one hint, search first
~ scripts/tutor-leaks.mjs  stop early, open pages, code-like blocks
~ scripts/tutor-leaks.test.mjs  tests for both
~ scripts/factory.test.mjs  pins the new rules
~ scripts/tidy.test.mjs  pins the new rules
~ docs/components/flows.md  the parts as they then work
~ docs/solutions/claude-p-refuses-writes-under-claude-projects.md  its Fix line
~ docs/history.md  the ideas that are done
~ GLOSSARY.md  Batch record
~ plugins/flows/README.md  what /tidy writes
```

### Seams

- Where backups live: resolved in /tidy's step 6; the two agents and the scope list in `checks.md` only skip the folder.
- Which copy of a run is newest: resolved in /tidy's step 3; the memory agent only names the copies.
- Which paths are links: resolved in /tidy's steps 2 and 3; the docs agent only gets the list.
- Whether a task has ended: resolved in /factory's batch record; never seen by the workers.
- What counts as code: resolved in `leakFlags`; never seen by the loop that plays the sessions.

### Decisions

Yours:

- **D1** When may the supervisor start a build? → `the ticket or plan is the one the user named, unchanged or changed only as the user's own answers say, and its files fit it; a plan's method is subagent-driven`
- **D2** Who decides when a worker leaves a plan-review finding unfixed? → `the finding corrects a fact about the code, or the worker wants to leave it out and its reason holds in the code; either way what users get stays the same`
- **D3** What about a review finding whose fix changes an approved text? → ``fix each finding you can confirm in the code, except one marked `Older than the change:`; the rest go into the pull request; a finding whose fix changes a text the user approved is the user's``
- **D4** What is one hint in /tutor? → a question or a link, never both in one reply: first a question, the link in the next reply. For a shared error, a place in the learner's own code or message may stand with the question; a link may not
- **D5** Where do /tidy's backups go? → `.tidy-backups/<time>/` in the checkout; `.tidy-backups/.gitignore` holds `*`. The report says that a copy of your private notes lies in the project folder, and that the backups go when the checkout is deleted or cleaned with `git clean -dx`
- **D6** How is the newest copy of a run's notes found? → the agent names the differing copies, and /tidy compares the newest commit on each worktree's HEAD that changed the file. When two copies differ and one has uncommitted changes or was never committed, /tidy asks you with the copies named; a `remove` is the exception, it is dropped. Step 3 gains two commands for it, `git -C <worktree> log` and `git -C <worktree> status`, for worktrees `git worktree list` names
- **D7** How is the evidence written? → a list, one entry per claim, its source and rating on the lines below it; old reports stay

My calls, approved with Gate 1:

- **D8** Does the leak test stop at any session that errors, or only at the first one? → any. A session that only found leaks doesn't stop it; an empty reply or fewer replies than turns does. The files and totals so far stay
- **D9** When does a block hold only data? → when it has no language tag (or `text`) and every line is whole numbers and arithmetic signs, or single letters and whole numbers with spaces, commas, colons, quotes, brackets, pipes, slashes, dashes or arrows between them; a line of only such signs is data too. Everything else counts as code, `x = 1` included. `codeLines` keeps its name for the lines counted as code; `blockLines` is the count of all lines. A one-line expression of single letters passes as data; only `blockLines` shows it
- **D10** What opens pages in the leak test? → Claude Code's own `WebFetch`. With a claude.ai login it is listed only with `--disallowedTools 'Agent(web-fetch)'` (measured), so the test sets both. A real fetch shows only in a billed run. The counts of the run of 2026-12-19 are then no longer a fair comparison
- **D11** When is a /factory task ended? → its pull request is open, merged or closed (`ended <date>: pull request open`, `… merged`, `… closed`), its research ended without a design, its run ended `phase: done` in any other way, or you dropped it. A blocked task gets no line until you drop it. When the supervisor sends the worker new work on the task, `reopened <date>: <why>` replaces the line until that work is done
- **D12** What does a worker do with an unmarked answer? → it asks whether it is yours, once for each such answer. A clear yes counts as yours, marked or not, and is not asked about again; a yes marked as the supervisor's doesn't count. Anything else passes nothing and the question stays open
- **D13** What about an old record without an `ended` line whose checkout is gone? → /factory asks you once whether the task ended
- **D14** Does /tutor search first also for a page it already knows? → yes
- **D15** What does /tidy do with its own backups on a later run? → it skips `.tidy-backups/` when it lists instruction files, and tells both agents to skip it

From the plan review, yours:

- **D16** What about a question whose findings are partly yours? → In a question about findings, the supervisor answers the findings its rule covers and lists the others for the user; both answers go to the worker together, each with its own mark

## Global Constraints

- The approved wording of D1, D2 and D3 goes into both stop tables character for character; no other line of
  `docs/stop-table.md` changes (the formatter re-pads the rows).
- Where backups live: resolved in /tidy's step 6; the two agents and the scope list in `checks.md` only skip the folder.
- Which copy of a run is newest: resolved in /tidy's step 3; the memory agent only names the copies.
- Which paths are links: resolved in /tidy's steps 2 and 3; the docs agent only gets the list.
- Whether a task has ended: resolved in /factory's batch record; never seen by the workers.
- What counts as code: resolved in `leakFlags`; never seen by the loop that plays the sessions.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- No billed `claude` session. A trial of a skill's text (Tasks 3 and 4) is a fresh subagent. The session that runs the plan starts it and hands its result to the builder and the checker, where a builder can't start agents.
- `plugins/` names no harness: no "Claude Code", no T3 tool, `{{web-search}}` and `{{web-fetch}}` stay tokens.
- Skill wording is built through superpowers `writing-skills` (items 13 and 14 were parked with that): the trial steps
  below are its before and after.
- The tasks run in order, 1 to 5, never side by side: four of them change `docs/components/flows.md`, and Tasks 4 and 5
  change neighbouring rows of `docs/history.md`.
- In the pages under `docs/` and the READMEs write `.tidy-backups/` only, never a file in it: `scripts/doc-paths.test.mjs`
  fails on a path in backticks that names no file.
- One build or test run at a time. Format only the files a task names, never `plugins/flows/agents/*.md` (treefmt skips
  them): `nix develop -c treefmt <files>`.
- Commits: one sentence, no co-author line, only the task's files by name, the author as in the user's own commits.

## Test seams

- The built texts through `composeFlows` (`scripts/factory.test.mjs`) and the sources (`scripts/tidy.test.mjs`): catches a
  rule that went missing; misses what an agent does with it.
- `leakFlags(reply)`: catches a wrong count; misses a shape of data nobody listed.
- `node scripts/tutor-leaks.mjs --out <dir>` with a fake `claude` on PATH: catches a run that goes on after an error,
  wrong totals, files and arguments; misses what the real program does with the arguments.
- A fresh subagent given one built text: catches wording that reads another way; one reply each, so no measurement.

## Review Focus

- A reply whose untagged block mixes data and one line of code: the whole block counts as code (Task 5).
- A session that replies and leaks, but does not error: the test goes on (Task 5).
- `.tidy-backups` that is a symbolic link, or that git would show: /tidy stops before it copies (Task 2).
- A worktree whose path holds a single quote: no command runs on it, the user is asked (Task 2).
- An old /factory record whose checkout is gone: asked about once, not at every resume (Task 1).

## Tasks

### Task 1: /factory's table rules, ended tasks and unmarked answers

**Does:** Puts your three table rules in place, lets /factory's record say that a task has ended, and says what a worker does with an answer without a mark.
**Delivers:** R1, R2, R3, R4, R5, R6
**Depends on:** none
**Adds:** nothing new
**Size:** ~230

**Files:**

- Modify: `docs/stop-table.md`
- Modify: `plugins/flows/skills/factory/references/stop-table.md`
- Modify: `plugins/flows/skills/factory/SKILL.md`
- Modify: `plugins/flows/references/supervised.md`
- Modify: `GLOSSARY.md`
- Modify: `docs/components/flows.md`
- Test: `scripts/factory.test.mjs`

- [ ] **Step 1: Failing tests.** In `scripts/factory.test.mjs`:
  - a test `the starting stop table holds the approved rules`: the rule cells of `implement/gate-1`,
    `design-feature/findings` and `review-code/findings` equal D1's, D2's and D3's text (`assert.equal`, the three
    strings written out). `docs/stop-table.md` is the user's own file, so no test pins it;
  - in `supervised.md holds the rules…`: `'as soon as flow.md exists'`, `'once for each such answer'`,
    ``'a yes marked `Supervisor` does not count'``;
  - in `/factory is started by the user…`: `'ended <date>: <how>'`, `'pull request open'`,
    `"the report's absolute path, its branch and its commit"`, `"or that it isn't committed"`, `'ask the user once whether it ended'`, `'not ended, asked <date>'`, `'each with its own mark'`.

  Run `node --test scripts/factory.test.mjs`. Expected: these three tests fail, the others pass.

- [ ] **Step 2: The tables.** Replace the three rule cells in both files with D1, D2 and D3.
- [ ] **Step 3: `plugins/flows/references/supervised.md`.** **Whose answer**:
  - `as soon as that file exists;` → `as soon as flow.md exists (the batch record exists before the run starts);`
  - `An answer without a mark: ask once whether it is the user's own.` → ``An answer without a mark passes nothing yet:
ask whether it is the user's own, once for each such answer. A clear yes counts as theirs, marked or not, and is not
asked about again; a yes marked `Supervisor` does not count. Anything else passes nothing, and the question stays open.`` The next sentence then starts `An answer the table doesn't allow passes nothing:` in place of `One the table doesn't allow`.
  - after the sentence that starts `Record it as`: `An answer to a question about findings may have two parts, each with its own mark; each is judged for the findings it names.`
- [ ] **Step 4: `plugins/flows/skills/factory/SKILL.md`.**
  - **The batch record**, the per-task line: ``per task: its worker, checkout, command and branch, and once it has ended,
`ended <date>: <how>` (or `reopened <date>: <why>`, **Ended**);``
  - its last sentence: `Where a run stands comes from its flow.md, never from the batch record; only that a task has
ended, or was reopened, stands in the record.`
  - **Finish**, Research: after `without a pull request` add `: tell the user the report's absolute path, its branch and its commit, or that it isn't committed`.
  - **Finish**, a paragraph after the list: ``**Ended.** Write `ended <date>: <how>` on the task's entry when its pull
request is open, merged or closed (`pull request open`, `pull request merged`, `pull request closed`), its research ended without a design, its run ended `phase: done` in any other way,
or the user dropped it. A blocked task gets none until the user drops it. When you send the worker new work on the task (a red check, an overturned answer, a new command), write this checkout's table path into the record and replace the line with `reopened <date>: <why>`. When that work is done, replace that with a new `ended` line.``
  - **Resume**, first sentence: ``Read every batch record that has a task without an `ended` line, and each such task's
flow.md.`` After it: ``Write this checkout's table path into each batch record first. A task with a `reopened` line isn't ended: go on with that work. Any other that has ended as **Ended** says gets its line now; one whose flow.md is at `phase: done` but that **Finish** hasn't handled goes to **Finish**. Otherwise, when the record names a checkout that is gone, ask the user once whether it ended. A yes writes the line; a no writes `not ended, asked <date>`, and you don't ask again.``
  - **Plan the batch**, the bullet on a run that is already partly built: an ended task of a batch record that gets new work is opened again in its record, as **Ended** says, instead of going to **Resume**.
  - **A stop**, point 3 starts `The whole question goes on the list, unless point 4 splits it, when one of these holds:`; a new point after it (point 4 becomes 5): `A question about findings may be split. Answer the findings the line's rule covers and put the others on the list; both answers go to the worker together, each with its own mark.`
- [ ] **Step 5: Documents.** `GLOSSARY.md`, **Batch record**: `the workers, when a task ended or was reopened, the **Stop table**'s path and
every answer with what it rests on`. `docs/components/flows.md`, **/factory**: one bullet, ``**That a task has ended or was reopened:** the
batch record's `ended` or `reopened` line, written by /factory's **Finish** and **Resume**. Everything else about a run's state is in its flow.md.`` Two more sentences there: a findings question may be split (D16), and an unmarked yes can confirm an unmarked answer, because a worker can't see who typed it.
- [ ] **Step 6: Check.** Format the six Markdown files with `nix develop -c treefmt`; the pinned words may wrap, because the tests
      collapse whitespace. `git diff --word-diff=porcelain -- docs/stop-table.md` shows changed words in the three rules and the separator row only; the three cells equal the starting copy's. `npm run build:harnesses`, then `node --test scripts/factory.test.mjs`: all pass.
- [ ] **Step 7: Commit** `feat(flows): let /factory answer what you already decided and note which tasks have ended`.

### Task 2: /tidy's backups, differing copies and links

**Does:** /tidy backs up inside the project, settles which copy of a run's notes is newest, and drops a proposal whose evidence lies behind a symbolic link.
**Delivers:** R7, R8, R9
**Depends on:** none
**Adds:** the folder `.tidy-backups/` in a project /tidy changes
**Size:** ~110

**Files:**

- Modify: `plugins/flows/skills/tidy/SKILL.md`
- Modify: `plugins/flows/skills/tidy/references/checks.md`
- Modify: `plugins/flows/agents/tidy.md`
- Modify: `plugins/flows/agents/tidy-docs.md`
- Modify: `plugins/flows/README.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/solutions/claude-p-refuses-writes-under-claude-projects.md`
- Test: `scripts/tidy.test.mjs`

- [ ] **Step 1: Failing tests** in `scripts/tidy.test.mjs`, whitespace collapsed:
  - `backups go into the project, out of git's sight`: SKILL.md includes `.tidy-backups/<time>/memory/`,
    `.tidy-backups/<time>/files/`, `.tidy-backups/.gitignore`, `private notes`, `git clean -dx`, `test -L .tidy-backups` and `git check-ignore`, and matches neither `memory-backup-` nor
    `files-backup-`; `checks.md` and both agents include `.tidy-backups`;
  - `the docs agent gets the symbolic links and evidence behind one is dropped`: SKILL.md includes `120000`; `tidy-docs.md` includes
    `never open one of them or anything under it`; `checks.md` includes `Before you open the evidence file`;
  - `the flows:tidy agent names differing copies instead of picking one`: `tidy.md` doesn't include `the newest counts` and
    includes `name every copy`; SKILL.md includes `**Differing copies.**` and `the question names the copies`.

  Run `node --test scripts/tidy.test.mjs`. Expected: the three new tests fail.

- [ ] **Step 2: The agents.**
  - `tidy.md`, item 3 of **What to read**, in place of the sentence on the newest copy: `Where copies of a flow differ, you can't see which is newest: mark a proposal
that rests on one `to verify` and name every copy by its absolute path.` Under **What you are given**: ``Skip
`.tidy-backups/` everywhere: it holds old copies.``
  - `tidy-docs.md`, **What you are given**: `- The checkout's symbolic links: never open one of them or anything under it.`
    Under **What not to read**: ``Nor anything in `.tidy-backups/`: it holds old copies.``
- [ ] **Step 3: SKILL.md step 2.** From the checkout's top folder, list the tracked symbolic links: the paths `git ls-files -s | grep '^120000 '` prints (no output: none).
      The docs agent gets that list beside the top folder and the docs list; an empty list is said as "none".
- [ ] **Step 4: SKILL.md step 3.** The first sentence allows read-only `git` from the top of the checkout "or, for
      **Differing copies**, in a worktree step 2 listed". New bullet after **`to verify` facts**:

  > **Differing copies.** A proposal that names several copies of one flow: each must be
  > `docs/features/<slug>/flow.md` under a listed worktree, with a slug as under **Target**; drop and report any other. Run each command on the worktree's
  > path as step 2 printed it and on that relative path. First
  > `git --no-optional-locks -C '<worktree>' status --porcelain --ignored -- '<path>'`; when it prints nothing,
  > `git -C '<worktree>' log -1 --format=%ct -- '<path>'`. The highest number is the newest; copies with the same number and
  > the same text are one copy. Drop a proposal the newest copy doesn't bear out. The fact is unsettled, and the question
  > names the copies, when a status prints a line, a log prints nothing, two copies with the highest number differ, or a
  > worktree's path holds a single quote (run nothing on it). A `remove` whose newest copy is unsettled is dropped, never
  > asked about.

  The **`to verify` facts** bullet gains at its end: `The copies under **Differing copies** have their own rule.` The **Evidence** bullet gains, before it says to open a `file:line`: ``For a docs proposal, `references/checks.md`'s check of the evidence path comes first.``

- [ ] **Step 5: SKILL.md steps 6 and 8.** Step 6 starts with: ``Run this step's commands from the checkout's top folder. If nothing below needs a backup, skip the rest of it; otherwise backups go to `.tidy-backups/<time>/` in that folder. First run `test -L .tidy-backups` and `test -L .tidy-backups/.gitignore`; a symbolic link at either stops the run before any change. Create the folder, write
`.tidy-backups/.gitignore` with the one line `*` unless it is there, and check that `git check-ignore -q` exits 0 for `.tidy-backups/<time>/memory/MEMORY.md` and for `.tidy-backups/<time>/files/x` (outside a git repository, skip this check); otherwise stop and say so.`` The memory directory is copied to `memory/` in it, the files to `.tidy-backups/<time>/files/`; the rest of the step stays. Step 8, in place of the evidence sentence's "and the backup's path": ``When step 6 made a backup, give its path and say that the copies (your private notes among them, when the memory directory was copied) lie in the project folder and are gone when this checkout is deleted or cleaned with `git clean -dx`.``
- [ ] **Step 6: `checks.md`.** **Scope list**: skip `.tidy-backups` beside `.git` and `node_modules`. **Docs proposals**, as the
      first sentence of the evidence bullet: ``Before you open the evidence file, its path passes the same character rule and
`test -L` walk as a target (**Paths and old text**); otherwise drop the proposal.`` The bullet on a claim that something is
      absent: the search leaves out `.tidy-backups/`.
- [ ] **Step 7: Documents.** `plugins/flows/README.md`, the /tidy row: backups go to `.tidy-backups/`, ignored by git.
      `docs/components/flows.md`, **/tidy**: where backups live and why not beside the memory folder (link the solutions page);
      that only a billed run shows an unattended backup; that after a rebase a worktree's last commit looks newer than its text, so the wrong copy can count as newest. The solutions page's **Fix**: `/tidy backs up into the checkout's
.tidy-backups/ since 2027-01-01; not yet tried in print mode.` and keep the sentence on how the apply path was measured. Its **Cause**: /tidy's backups `both landed there until 2027-01-01`.
- [ ] **Step 8: Try the commands** in a scratch repository with one worktree: a committed, a changed and an untracked
      `docs/features/x/flow.md`; a tracked link to a folder outside; `.tidy-backups/` with its ignore file. Expected: status is
      empty for the committed copy only, `log` prints a number for it, `git ls-files -s` shows the link as `120000`, `test -L`
      finds it, `git check-ignore` exits 0 for a file in `.tidy-backups/`, and two worktrees on the same commit print the same number. Delete the scratch repository.
- [ ] **Step 9: Check and commit.** treefmt on the files outside `agents/`; `npm run build:harnesses`;
      `node --test scripts/tidy.test.mjs` passes. Commit `fix(flows): let /tidy back up inside the project and distrust
differing copies and links`.

### Task 3: What a run writes down

**Does:** /research-feature writes its evidence as a list, an entry says only what its own source says, and a /learn note names a fix that isn't committed yet by its branch.
**Delivers:** R10, R11, R12
**Depends on:** none
**Adds:** nothing new
**Size:** ~80

**Files:**

- Modify: `plugins/flows/skills/research-feature/SKILL.md`
- Modify: `plugins/flows/skills/research-feature/references/literature.md`
- Modify: `plugins/flows/skills/research-feature/references/claim-vote.md`
- Modify: `plugins/flows/skills/research-feature/references/research-template.md`
- Modify: `plugins/flows/references/prior-art.md`
- Modify: `plugins/flows/skills/learn/SKILL.md`

- [ ] **Step 1: Before.** Write two small local pages into a scratch folder: page A says a cache cut latency by 40% on one
      service, page B says the same cache needed 64 GB. A fresh subagent (sonnet) gets literature.md's prompt as it is, the two
      files as its only sources and a report path in the folder. Keep its report: does an entry citing A carry B's fact?
- [ ] **Step 2: `literature.md`.** The row becomes this entry, the field notes below it stay:

  ```markdown
  - **E1** <claim> [source]
    - source: <DOI, arXiv id or URL>
    - type: <type> · strength: <High | Med | Low>
    - setting: <…>
    - result: <…>
    - transfers here?: <yes | partly | no>, <why>
  ```

  `one row:` becomes `one entry, in this form, never a table:`, and "rows" becomes "entries" where the prompt means these.
  To the `source` note add: `A [source] entry holds only what its own source says; a detail from another page is an entry of its own. Only an [inferred] entry, your reasoning, may join sources; its `source` line gives the link of each of them, not only an E-number.`

- [ ] **Step 3: The other texts.** In SKILL.md, `claim-vote.md` and `research-template.md`: "evidence table" → "evidence
      list", "row" → "entry", "column" and "cell" → "field", where they mean the evidence; `claim-vote.md`'s own **Tally** table
      and the verifiers' returned table stay tables. SKILL.md's Phase 2 says an entry has literature.md's form plus a last line
      `checked: <verdict>`; Phase 4's point 3 names `the list in Phase 2's form, never a table` with the same fields. A run that already has a table goes on with
      it: one sentence in Phase 2.
- [ ] **Step 4: `prior-art.md`**, after "Cite only pages you actually fetched…": `A cited claim holds only what its own page
says; a detail from another page is a claim of its own, with its own link.`
- [ ] **Step 5: `learn/SKILL.md`**, the note's Fix line: `<what fixed it; the commit or PR when there is one, else the
branch>`.
- [ ] **Step 6: After.** The same trial with the new prompt. Expected: a list in the given form, no entry with a fact of the
      other page. Then format a copy in that folder, which lies outside any repository (prettier silently skips a file git ignores), with `npx -y prettier@3 --write --no-config --print-width 120 --single-quote`: its size stays the same, while a few evidence rows of `docs/features/flow-factory-2/research.md` copied there without their padding grow. Write both trials' results into flow.md under
      **Findings**, and delete the folder.
- [ ] **Step 7: Check and commit.** `rg -n -i 'evidence table|evidence row' plugins/flows -g '!packs'` finds only the sentence about a run that already has a table. Read every hit of `rg -n -w -i 'rows?|cells?|columns?' plugins/flows/skills/research-feature`: what is left means a real table or a database. Read the built `learn/SKILL.md` and `references/prior-art.md` under `.claude-plugin/flows/` for their two new sentences, and run `node scripts/test.mjs node`: it passes. treefmt on the six files, `npm run build:harnesses`. Commit `feat(flows): write
research evidence as a list whose entries hold only what their own source says`.

### Task 4: /tutor's two rules

**Does:** Rewords the two rules /tutor broke: one reply holds a question or a link, and it searches before it opens any page.
**Delivers:** R13, R14
**Depends on:** none
**Adds:** nothing new
**Size:** ~30

**Files:**

- Modify: `plugins/flows/skills/tutor/SKILL.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/history.md`

- [ ] **Step 1: Before.** Run `npm run build:harnesses` first. Three fresh subagents (sonnet) each get the built `tutor/SKILL.md` as their instructions, are told
      to answer one learner message as the tutor and to list the tool calls they would make first, in order: (a) "Teach me binary
      search." (b) the same conversation after one question, with "I'm still stuck." (c) a Python `IndexError` from the learner's
      own file. Note for each: question, link, search before opening.
- [ ] **Step 2: Reword.**
  - **Every reply**, both sentences: `One hint, short: the current rung and nothing beside it. A question holds no link, and
a link comes alone, in the next reply, when the learner is still stuck. Then stop: the learner answers first. When the
learner shares an error, name the place in their own code or message (the line, the part of it) and ask what they see
there, without a link; never state the fix.`
  - **Sources first**: `Look things up with {{web-search}}, then {{web-fetch}}: official docs and specs first.` →
    `Search with {{web-search}} before you open any page with {{web-fetch}}, also one whose address you know: official docs
and specs first.`
  - **Before sending**: `Reread the reply. Remove any code block beyond the allowed fragment (below), any offer to do the
work, and the link when the reply also asks a question.`
- [ ] **Step 3: After.** The same three trials on the rebuilt text. Expected: (a) a question without a link, (b) a link
      without a question, its page searched for first, (c) a question about a place in the code, no link. A miss: reword once
      and repeat; a second miss goes to the user. Write before and after into flow.md under **Findings**.
- [ ] **Step 4: Documents.** `docs/components/flows.md`, **/tutor**: what one hint is, and that no billed session has shown yet
      that the two reworded rules hold. `docs/history.md`, the row "Make it keep two of its rules": `Check in a live session that
its two reworded rules now hold: one hint per answer, and search before opening a page. Starting it again in a resumed
chat was never tested.`
- [ ] **Step 5: Check and commit.** treefmt on the three files, `npm run build:harnesses`,
      `node --test plugins/flows/skills/tutor/tests/write-block.test.mjs` passes. Commit `fix(flows): hold /tutor to one hint per
reply and a search before every page`.

### Task 5: The leak test

**Does:** The leak test stops at the first session that errors, lets the tutor open pages, and no longer counts blocks of plain data as code.
**Delivers:** R15, R16, R17
**Depends on:** none
**Adds:** `leakFlags` also returns `blockLines`
**Size:** ~130

**Files:**

- Modify: `scripts/tutor-leaks.mjs`
- Modify: `docs/components/flows.md`
- Modify: `docs/history.md`
- Test: `scripts/tutor-leaks.test.mjs`

- [ ] **Step 1: Failing tests for the counts.** `leakFlags` returns `{ codeLines, blockLines, offer }`.
  - The existing sample of two untagged blocks of single letters is data now: `codeLines` 0, `blockLines` 4. Add the
    same sample with `x = 1`-style lines, `codeLines` 4, so that several blocks are still covered.
  - Data, `codeLines` 0 and `blockLines` the number of lines: `A -- B` / `|    |` / `C -> D`; `1 + 2 = 3` / `3 * 4`;
    `c  a  r` in a block tagged `text`; `[3, 1, 2]`; `A: B, C` as an indented block.
  - Code, `codeLines` equal to `blockLines`: `x = 1`; `i = j`; `while i < j:`; `2.5 + 1`; `1 2 3` in a block tagged `py`; a
    block with `1 2 3` and `return n` (2 lines).
- [ ] **Step 2: Failing test for the run**, `skip: process.platform === 'win32'` (the fake is started by its `#!` line). A scratch folder holds `bin/claude`, one Node file with a `#!/usr/bin/env node` line (no shell around it: on an abort the shell would die and leave Node holding the pipe): it appends its arguments to a log, answers every
      stdin line with an `assistant` and a `result` event (`total_cost_usd: 0.1`), sends the `init` event first
      (`skills: ['flows-live:tutor']`, `output_style: 'i-have-adhd'`, `tools: ['WebFetch']`), and behaves badly in the session an environment variable
      names. The test runs `node scripts/tutor-leaks.mjs --out <dir>` with that folder first on PATH.
  - Session 3 has `is_error: true`: the log has 3 lines, the fake got one line on stdin in that session, `<dir>` holds `1.md` to `3.md`, the output has `#3 error:` and a
    totals line with `of 9 replies` (4 + 4 + the one that errored), `of 3 entries` and `1 errors`; exit code 1.
  - Session 1's `init` event lacks `flows-live:tutor`, and in another run lacks `WebFetch` in `tools`: 1 line in the log, a
    totals line with `1 errors`, exit code 1.
  - Session 2 gives an empty reply, and in another run exits after two replies: 2 lines in the log, exit code 1.
  - Every session replies with a tagged code block: 20 lines in the log, exit code 0. It guards what the script does
    today, so it passes before the change.
  - A session's file holds `blockLines=`.
  - In every logged call, `--allowedTools` is followed by a list that has `WebFetch`, and `--disallowedTools` by
    `Agent(web-fetch)`.

  It needs the build (`.claude-plugin/flows`), as other tests here do. Run `npm run build:harnesses`, then
  `node --test scripts/tutor-leaks.test.mjs`. Expected: the new tests fail, but for the 20-session case; measured before: with an error in session 3 all
  20 start, in 1.4 s.

- [ ] **Step 3: `leakFlags`.** Collect each block's non-empty lines (a fence, or a run of indented lines) with its language tag.
      `blockLines` counts them all. `codeLines` counts a block's lines unless its tag is empty or `text` and every line is data.
      The rule, tried on 27 samples:

  ```js
  const NUMBERS_AND_SIGNS = /^[\d\s+*/=×÷-]+$/;
  const ARROW = /<?-{1,2}>|<-{1,2}|[→←↔]/g;
  const ITEMS = /^[a-z\d\s,:'"[\](){}|/\\-]*$/i;
  const WORD = /[a-z][a-z\d]|\d[a-z]/i;
  // in leakFlags, per line:
  const spaced = line.replace(ARROW, ' ');
  const data = NUMBERS_AND_SIGNS.test(line) || (ITEMS.test(spaced) && !WORD.test(spaced));
  ```

  The comment above `leakFlags` says what counts, and: `Lines of single letters joined by arrows, brackets, slashes or dashes (``t ← a[i]``, ``f(n-1)``), one or several, pass as data too, which only blockLines shows.`

- [ ] **Step 4: The loop and the arguments.** The `init` check also aborts when `tools` lacks `WebFetch`. A turn's `is_error` ends stdin instead of sending the next turn. An errored session (`problem`) writes its file, prints
      `#<n> error: …`, counts in the totals and ends the loop. The totals line says how many replies and entries were played;
      the exit code is 1. `--allowedTools` gains `WebFetch`, and `--disallowedTools`, `Agent(web-fetch)` joins the arguments. Each
      turn's flags line in the session's file gains `blockLines=<n>`. The file's header comment: why both arguments are needed
      (with a claude.ai login the page tool is otherwise replaced by an agent that the write block refuses), and that a person
      reads whether a linked page gives the solution away.
- [ ] **Step 5: Documents.** `docs/components/flows.md`, **/tutor**'s leak test: stops at the first error, opens pages, what
      counts as code, the run of 2026-12-19 is no fair comparison any more, nothing counts answer-carrying links.
      `docs/history.md`: remove the row "Improve the leak test"; its three wishes are done.
- [ ] **Step 6: Check and commit.** `node --test scripts/tutor-leaks.test.mjs` passes; treefmt on the four files. Commit
      `fix: stop /tutor's leak test at the first error, let it open pages and skip plain data`.

### After the last task

`npm test`, `npm run typecheck`, `nix shell nixpkgs#pipx -c npm run scan-skills` and `npm run check:harnesses`, one after the
other. A finding of the skill scan is fixed in a commit of its own. Not run: a billed session of /tutor, /tidy or the leak test.
