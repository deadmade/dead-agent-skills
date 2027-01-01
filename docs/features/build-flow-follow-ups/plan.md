# Build flow follow-ups: plan

<!-- glance -->

```
Plan: Build flow follow-ups: plan · 8 tasks · ~409 lines · 33 files
 1  [1 The snapshot script sur…]  [2 The build refuses more …]  [5 Reviews work without co…]
 2  [3 A fresh reviewer checks… ←2]  [6 /fix's proof installs p… ←2]
 3  [4 A run finds its notes a… ←3]
 4  [7 Try the page at a small… ←3,4,5,6]
 5  [8 The docs say how it wor… ←7]

#  does                                                          files  adds                            size
1  The script that saves the working tree no longer fails when…  2      nothing new                     ~32
2  Building the flows stops with the file and line when a step…  3      nothing new                     ~62
3  /design-feature has one fresh agent compare the design with…  4      `plugins/flows/skills/design-…  ~50
4  A build compares its plan with code that changed since, tak…  8      two lines in /factory's start…  ~66
5  A build that may not commit is reviewed from saved states, …  4      nothing new                     ~47
6  /fix's proof installs packages and knows which lines are th…  4      nothing new                     ~27
7  Six paid runs at most show whether naming the page in a flo…  5      nothing new                     ~45
8  The component page, one decision record and the list of ope…  3      nothing new                     ~80
```

<!-- /glance -->

## Design

Every `plugins/flows/` text below is a source: the build pastes the steps into the files agents read.

### Wiring map

| kind            | where                                                                                          | what                                                                                                                | req          |
| --------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------ |
| entry point     | `plugins/flows/skills/design-feature/SKILL.md:150`                                             | Gate 1: its paragraph moves into the new gate-1.md                                                                  | R1           |
| entry point     | `plugins/flows/steps/start.toml:4`                                                             | which copy of a run counts                                                                                          | R7           |
| entry point     | `plugins/flows/steps/worktree.toml:10`                                                         | where a build works, a newer base, also after a rebase                                                              | R2, R3, R8   |
| call site       | `plugins/flows/skills/design-feature/references/evaluate.md:5`                                 | records the commit the plan review reads; a reopened Gate 1 goes to gate-1.md through Phase 4                       | R1, R2       |
| call site       | `plugins/flows/skills/design-feature/SKILL.md:170`                                             | Phase 4's reopened Gate 1 goes to gate-1.md; so does an old run that adds its Design section after Gate 1 (line 47) | R1           |
| call site       | `plugins/flows/steps/builder-brief.toml:17`                                                    | the **Files** list a reviewer gets includes the files you accepted                                                  | R5           |
| call site       | `plugins/flows/steps/execute.toml:36`                                                          | what the executor's reviewers get, and a build without commits                                                      | R4, R5       |
| call site       | `plugins/flows/steps/deviations.toml:44`                                                       | lock files don't count in Size                                                                                      | R9           |
| call site       | `plugins/flows/skills/fix/SKILL.md:110`                                                        | the proof installs packages, again once the old code is back, and gets the fix's lines                              | R6           |
| call site       | `plugins/flows/skills/fix/SKILL.md:32`                                                         | an inline /fix keeps its cause under its own label                                                                  | R7           |
| module touched  | `plugins/flows/scripts/snapshot.mjs:22`                                                        | skips a file that vanished, shorter comments                                                                        | R11, R15     |
| module touched  | `plugins/flows/steps/plan-shape.toml:17`                                                       | a task's size includes its tests                                                                                    | R9           |
| module touched  | `plugins/flows/steps/decide.toml:18`                                                           | the Checks row names **Findings**                                                                                   | R7           |
| module touched  | `plugins/flows/skills/implement/SKILL.md:76`                                                   | the plan gate's list names the page; the description; the glossary and decision records come along                  | R3, R13, R14 |
| module touched  | `plugins/flows/skills/upgrade/SKILL.md:87`                                                     | the plan gate's list names the page; the walkthrough's one row                                                      | R10, R13     |
| module touched  | `plugins/flows/skills/refactor/SKILL.md:81`                                                    | the plan gate's list names the page                                                                                 | R13          |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:257`                                              | near-miss step lines, who opens a stage file, other pointer forms                                                   | R12          |
| module touched  | `plugins/flows/skills/factory/references/stop-table.md:14`                                     | lines for the two new stops, both yours                                                                             | R2, R3       |
| module touched  | `plugins/flows/references/flow-template.md:32`                                                 | the Glossary line names the terms the run wrote                                                                     | R3           |
| module touched  | `tools/harness-compiler/src/templates/hosts/claude-code.ts:55`                                 | the unused `explore` token goes                                                                                     | R15          |
| module touched  | `plugins/flows/skills/factory/SKILL.md:59`                                                     | a worker's setup leaves the glossary and decision records to /implement, which moves them                           | R3           |
| new file        | `plugins/flows/skills/design-feature/references/gate-1.md`                                     | the design check, then Gate 1                                                                                       | R1           |
| must not change | `plugins/flows/packs/superpowers/skills/subagent-driven-development/scripts/review-package:44` | vendored: it takes two commits where the second follows the first                                                   | R4           |
| must not change | `plugins/flows/skills/review-code/references/fix.md:29`                                        | calls the snapshot script without an argument, as /fix's proof does                                                 | R4           |
| must not change | `plugins/flows/references/plan-review.md:9`                                                    | the four plan reviewers after Gate 1; the design check borrows only its prompt tail                                 | R1           |
| must not change | `plugins/flows/steps/gate.toml:16`                                                             | the rule that a gate shows the page; it holds already, only the flows' own lists leave the page out                 | R13          |
| must not change | `tools/harness-compiler/src/flows/compose.ts:379`                                              | the length limits: 19,000, and 19,545 for /design-feature                                                           | R1           |
| must not change | `tools/harness-compiler/src/flows/compose.ts:37`                                               | sources still may not name Explore agents                                                                           | R15          |

### Flow

```flow
you     @1,1  You                                             {stage 1}
design  @2,1  /design-feature | spec and design               {stage 1}
check   @3,1  Design check | one fresh reviewer, reads code   {new, key, stage 1}
gate1   @4,1  Gate 1 | open findings are questions            {stage 1}
plan    @4,2  Plan and its review | records the commit        {stage 2}
start   @3,2  Build starts | newer code? glossary along?      {key, stage 2}
task    @2,2  Task | snapshot before and after                {stage 3}
review  @1,2  Task review | knows what you accepted           {stage 3}
snap    @2,3  snapshot.mjs | saves the folder, no commit      {stage 3}
you -> design: starts           {stage 1}
design -> check: before you     {new, hot, stage 1}
check -> gate1                  {new, hot, stage 1}
gate1 -> plan: approved         {hot, stage 2}
plan -> start: /implement       {hot, stage 2}
start -> task                   {hot, stage 3}
task -> snap: saves             {stage 3}
snap -> review: plain git diff  {new, stage 3}
stage 1: A fresh reviewer compares the design with the code before you approve it.
stage 2: The build compares the plan with the code as it is now, and takes the glossary along.
stage 3: Each task is reviewed from two snapshots when the plan forbids commits.
```

### Files

```files
+ plugins/flows/skills/design-feature/references/gate-1.md  the design check, and Gate 1's paragraph from SKILL.md
~ plugins/flows/skills/design-feature/SKILL.md  opens gate-1.md where Gate 1's paragraph stood, when Gate 1 is reopened, and for an old run
~ plugins/flows/skills/design-feature/references/evaluate.md  writes `Plan checked at <commit>`
~ plugins/flows/skills/fix/SKILL.md  the proof, and an inline /fix's heading
~ plugins/flows/skills/implement/SKILL.md  the description, the page in the plan gate's list, the glossary and decision records
~ plugins/flows/skills/upgrade/SKILL.md  the walkthrough's one row, the page in the plan gate's list
~ plugins/flows/skills/refactor/SKILL.md  the page in the plan gate's list
~ plugins/flows/skills/factory/references/stop-table.md  lines for the new stops, `worktree/file-move` and `worktree/newer-code`
~ plugins/flows/skills/factory/SKILL.md  who moves the glossary and decision records
~ plugins/flows/steps/worktree.toml  own folder, newer base
~ plugins/flows/steps/start.toml  which copy of a run counts
~ plugins/flows/steps/decide.toml  where the check results stand
~ plugins/flows/steps/deviations.toml  lock files
~ plugins/flows/steps/plan-shape.toml  tests in the size
~ plugins/flows/steps/execute.toml  accepted deviations, a build without commits
~ plugins/flows/steps/builder-brief.toml  accepted files are on the list
~ plugins/flows/references/build-template.md  the comment under Findings
~ plugins/flows/references/flow-template.md  the comments under Findings and Plan review, the terms on the Glossary line
~ plugins/flows/scripts/snapshot.mjs  a vanished file, one-line comments
~ plugins/flows/tests/snapshot.test.mjs  the vanished file
~ plugins/flows/README.md  the rows of /design-feature and /implement
~ tools/harness-compiler/src/flows/compose.ts  three checks
    ~ composeFlows  near misses, and who opens a stage file
    ~ checkBuilt  a stage file named in another form
~ tools/harness-compiler/src/templates/hosts/claude-code.ts  without `explore`
    ~ TOKENS  without `explore`
~ tools/harness-compiler/test/compose.test.ts  the three checks, the renamed test, the missing length case
~ GLOSSARY.md  the term **Design check**
~ docs/components/flows.md  how the parts work now
~ docs/adr/0026-flows-open-stage-files.md  one sentence: what the build notices now
~ docs/history.md  the four ideas that are done
~ docs/features/build-flow-follow-ups/flow.md  the run's record, with the trial's result
```

### Seams

- Whether a build may commit: resolved in `steps/execute.toml`; never seen by `review-package`, `snapshot.mjs` or the
  reviewers.
- Which commit a plan was checked at: written by /design-feature's `evaluate.md` and, after each comparison, by
  `steps/worktree.toml`, which reads it; never seen by the executor or its agents.
- What the user already accepted: resolved in `steps/execute.toml` from **Deviations**; never seen by `snapshot.mjs` or the
  vendored prompts.
- What counts as opening a stage file: resolved in `compose.ts`; never seen by the flows' texts.

### Decisions

- **D1** When is a design checked against the code? → By one fresh reviewer before Gate 1; the four plan reviewers stay (the user, 2027-01-01)
- **D2** What about the page at a small plan's gate? → Name it in each flow's own list and try it with Sonnet in at most six runs; the text goes out again if it doesn't help (the user, 2027-01-01)
- **D3** Does the build remove alignment spaces? → No: 4,214 characters in seven files; the other 9,463 are in a table /factory copies into projects (the user, 2027-01-01)
- **D4** Are the other 23 items done with the six named calls? → Yes (the user, 2027-01-01)
- **D5** What does the design check do with a finding? → A wrong fact (path, line, caller, missing file) is corrected at once and listed at Gate 1; anything that needs a choice is asked with Gate 1's questions
- **D6** Does the design check run again when Gate 1 is reopened? → Only when a decision changed the design's shape (a new module, a new library, another approach), or when it never ran on this Design section, as in an older run. Each place that reopens Gate 1 leads to gate-1.md (changed after the plan review, 2027-01-01)
- **D7** Which commits does a build compare? → From the one in `Plan checked at <commit>`, which /design-feature writes when the plan review starts; without that line, the last commit on the main line before the day the plan or the file list was first approved. To the commit the branch was cut from, or was just rebased onto or merged with, so the build's own commits never count. Before the first task and after each rebase or merge; then the build moves that line on, once every misfit stands under **Deviations** (changed after the plan review, 2027-01-01)
- **D8** Which uncommitted files move along? → Those on flow.md's `ADRs:` and `Glossary:` lines, nothing else; the Glossary line names the terms the run wrote, so other edits show. /implement moves them, since only /design-feature's notes have these lines, also in a worker /factory started: its setup copies the run's folder and leaves them to /implement, so the question reaches you. Edits that aren't the run's move only on your yes; where the build's folder has another version, only the run's own entries are added to it. The original goes only once everything in it has arrived (changed after the plan review, 2027-01-01)
- **D9** How does a build without commits get its reviews? → With a plain `git diff` of two snapshots, without the run's folder unless the task lists a file there: a task's base and second id, for a fix the last one reviewed and a new one, at the end the first task's base and a new one. So no package holds the run's notes or what was uncommitted before the build. The snapshots themselves do hold it, so the reviewer is told not to open them (changed after the plan review, 2027-01-01)
- **D10** How do reviewers learn of accepted deviations? → As part of what was asked for: the accepted ones that touch the task, all of them for the final review, accepted files on the **Files** list they get; never as something to ignore. A finding that says nothing more is parked in the pack's own form, `Ruling: <why the code stands>`, so you see it at Decide (changed after the plan review, 2027-01-01)
- **D11** How is a vanished file tested? → The test puts a `git` of its own first on PATH that deletes the file right after the listing; no hook in the script. Skipped on Windows
- **D12** Which flows name the page in their list? → /implement, /upgrade and /refactor, whose gate shows a plan; a ticket and a bug's cause have no page
- **D13** When does the trial end early? → When all three runs with today's text show the page: then no text changes
- **D14** Which pack sentences do these steps change? → Each gets its `overrides` marker: "Record BASE", "Commit your work", the two that call `review-package` for a task and a fix, and the final review's `MERGE_BASE HEAD` in both executors (D9), "Everything else enters the loop" and "Adjudicate only at the cap" (D10)
- **D15** When does /fix's proof install packages? → Before the first run, and again once the old files are back when a manifest or lock file is among them
- **D16** What counts as a mistyped step line? → Today's near misses and a step line inside a bullet, in every file under `references/` and every file that holds a valid step line
- **D17** Which shared files must be named in the one form? → Only those that hold steps (**Stage files**); a bare `building.md` in a sentence stays allowed
- **D18** Does this need an architecture record? → No new one: every choice here is easy to reverse
- **D19** What happens with the plan review's findings? → Fixed as recommended (flow.md, Plan review round 1); three stay: the number check for decision records, the trial before the last checks, the words `Plan checked at` (the user and the supervisor, 2027-01-01)

## Global Constraints

- Whether a build may commit: resolved in `steps/execute.toml`; never seen by `review-package`, `snapshot.mjs` or the
  reviewers.
- Which commit a plan was checked at: written by /design-feature's `evaluate.md` and, after each comparison, by
  `steps/worktree.toml`, which reads it; never seen by the executor or its agents.
- What the user already accepted: resolved in `steps/execute.toml` from **Deviations**; never seen by `snapshot.mjs` or the
  vendored prompts.
- What counts as opening a stage file: resolved in `compose.ts`; never seen by the flows' texts.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- No language skill of `stack-packs.md` fits: the code is TypeScript and plain Node scripts.
- The wording is settled: each text comes from a patch in `docs/features/build-flow-follow-ups/drafts/`, applied from the
  root with `git apply --3way <patch>`. All eight, as revised after the plan review, were built and tested together on 2027-01-01 at
  e51b0378. A patch that doesn't apply is reported, not rewritten. Another wording is a deviation.
- Edit sources only, never `.claude-plugin/` or `.agents/`, and never `plugins/flows/packs/`.
- One build or `npm test` at a time in this checkout.
- Built files stay under 19,000 characters, /design-feature's SKILL.md under 19,545.
- A commit message is one sentence without a co-author line. This machine has no git identity: commit with
  `git -c user.name=… -c user.email=…`, both copied from `git log -1 --author=deadmade --format='%an %ae'`. Nothing is pushed.
- This repository's own `docs/stop-table.md` is the user's and stays as it is.

## Test seams

- `plugins/flows/scripts/snapshot.mjs` as a command: catches a lost or failing file and a missing error
  message; misses how an agent uses the id.
- `composeFlows(pluginDir, tokens)`: catches a mistyped step line and a stage file no conductor opens; misses whether an
  agent follows a pointer.
- `checkBuilt(dest, target, composed)`: catches a stage file named in another form and a file over its limit; misses a path
  broken across two lines.

## Review Focus

- A file name with spaces or outside UTF-8 still goes into the snapshot once `--remove` is passed: the existing tests on
  such names stay green (Task 1).
- A bare `building.md` in a sentence, and a path to a shared file without steps, stay allowed (Task 2).
- A file with only a mistyped step line outside `references/` stays as it is, since it may be prose (Task 2).
- A branch merged after the plan's approval that holds older commits: the merge is read, not missed (Task 4).
- A build on a branch cut from `origin/main` while the local `main` is behind: the comparison ends at the branch's own
  starting commit, not at the old `main` (Task 4).
- A review package under a plan that forbids commits holds neither the run's notes nor the user's own uncommitted files
  (Task 5). Its text tells a reviewer not to open the snapshots; that is no breach of the seam, since it never says that the build may not commit. Two markers go beyond D14's list on purpose: the **DONE** line and the final review's re-review call `review-package` too.

### Task 1: The snapshot script survives a vanished file

**Does:** The script that saves the working tree no longer fails when a file disappears while it runs.
**Delivers:** R11, R15
**Depends on:** none
**Adds:** nothing new
**Size:** ~32

**Files:**

- Modify: `plugins/flows/scripts/snapshot.mjs`
- Test: `plugins/flows/tests/snapshot.test.mjs`

- [ ] **Step 1:** Apply `drafts/1-snapshot-tests.patch`.
- [ ] **Step 2:** `node --test plugins/flows/tests/snapshot.test.mjs`. Expected: one fails (the vanished file), the others
      pass.
- [ ] **Step 3:** In `snapshot.mjs`, `update-index` gets `--remove` beside `--add`, with a one-line comment that a file
      deleted since the listing is left out. The comment at the top and the one on the index's time become one line each:
      the first points to **The files check** in `docs/components/flows.md`, the second keeps its reason.
- [ ] **Step 4:** The same command. Expected: all pass.
- [ ] **Step 5:** Commit: `fix: let a snapshot skip a file that vanishes meanwhile`.

### Task 2: The build refuses more mistakes in a flow's text

**Does:** Building the flows stops with the file and line when a step line is mistyped or a shared file is named in a way that doesn't count, and no longer lets a skill nobody runs as a flow hide an unused file.
**Delivers:** R12, R15
**Depends on:** none
**Adds:** nothing new
**Size:** ~62

**Files:**

- Modify: `tools/harness-compiler/src/flows/compose.ts`
- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.ts`
- Test: `tools/harness-compiler/test/compose.test.ts`

- [ ] **Step 1:** Apply `drafts/2-build-tests.patch`.
- [ ] **Step 2:** `node --test tools/harness-compiler/test/compose.test.ts`. Expected: 3 fail (near-miss step line, a stage
      file no flow opens, a stage file named in another form), the others pass.
- [ ] **Step 3, near misses:** `NEAR_STEP` also allows a list marker (`-`, `*`, `+` or `1.`) before the bracket. The refusal
      runs in every file under the plugin's own `references/` (not each skill's) and in every file whose body has a line matching `STEP`, in place of
      `usesPhases`.
- [ ] **Step 4, who opens:** in the loop over `own`, only a conductor (`isConductor(source)`) adds what it reached to
      `opened`. `reached` itself stays as it is for every skill. The message stays "has steps, but no flow opens it".
- [ ] **Step 5, other forms:** `checkBuilt` takes the stage files from `composed.opens`. On each line, after the `OPENS` matches
      are taken out, a `FLOW_ROOT_PATH` match or a `LINK` target that is a stage file is the problem
      `names the stage file <file> in a form that doesn't open it; write` followed by the path in the one form.
- [ ] **Step 6:** Delete the `explore` line from `TOKENS`. `/Explore agent/` in `CLAUDE_ONLY` stays.
- [ ] **Step 7:** `node --test tools/harness-compiler/test/compose.test.ts && npm run typecheck && npm run build:harnesses`.
      Expected: all pass, no line starting `problem:`.
- [ ] **Step 8:** Commit: `fix: refuse a mistyped step line and a stage file named in another form`.

### Task 3: A fresh reviewer checks a design before Gate 1

**Does:** /design-feature has one fresh agent compare the design with the code before it asks for approval, and writes down which commit the plan was checked at.
**Delivers:** R1, R2
**Depends on:** Task 2
**Adds:** `plugins/flows/skills/design-feature/references/gate-1.md`
**Size:** ~50

**Files:**

- Create: `plugins/flows/skills/design-feature/references/gate-1.md`
- Modify: `plugins/flows/skills/design-feature/SKILL.md`
- Modify: `plugins/flows/skills/design-feature/references/evaluate.md`
- Modify: `GLOSSARY.md`

- [ ] **Step 1:** Apply `drafts/3-gate-1.patch`.
- [ ] **Step 2:** `npm run build:harnesses`. Expected: exit 0, `claude-code/design-feature` under 19,545 characters (19,428 after this
      task, 19,482 after Task 4).
- [ ] **Step 3:** Read `.claude-plugin/flows/skills/design-feature/SKILL.md`, Phases 3 to 5, and the two reference files as an
      agent would: Gate 1 is described once, and each place that reopens it leads to gate-1.md (evaluate.md through Phase 4).
- [ ] **Step 4:** Commit: `feat: compare a design with the code before asking for its approval`.

### Task 4: A run finds its notes and starts on code its plan fits

**Does:** A build compares its plan with code that changed since, takes the glossary and decision records along, never mistakes the main checkout for its own folder, and picks the right copy of its notes.
**Delivers:** R2, R3, R7, R8
**Depends on:** Task 3
**Adds:** two lines in /factory's starting stop table: `worktree/file-move`, `worktree/newer-code`
**Size:** ~66

**Files:**

- Modify: `plugins/flows/steps/worktree.toml`
- Modify: `plugins/flows/steps/start.toml`
- Modify: `plugins/flows/steps/decide.toml`
- Modify: `plugins/flows/references/build-template.md`
- Modify: `plugins/flows/references/flow-template.md`
- Modify: `plugins/flows/skills/factory/references/stop-table.md`
- Modify: `plugins/flows/skills/factory/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`

- [ ] **Step 1:** Apply `drafts/4-run-notes.patch`.
- [ ] **Step 2:** `npm run build:harnesses && node --test scripts/factory.test.mjs`. Expected: exit 0, no `problem:` line, all pass,
      `claude-code/fix` under 19,000.
- [ ] **Step 3:** In a new scratch repository play **Newer code** by its text, with the gate on day 20: `main` has a commit
      of day 19, a side branch has a later one of day 19 and is merged into `main` on day 22, and the build's branch, cut
      from that merge, has one commit of its own. Expected: `<old>` is `main`'s commit of day 19, and the list holds the side
      branch's file and not the build's. Then add a commit to `main` and rebase onto it, with `Plan checked at` naming the
      merge. Expected: the list holds only that commit's file.
- [ ] **Step 4:** The same with a clone whose `origin/main` is one commit ahead of its `main`, the build's branch cut from
      `origin/main`, and `Plan checked at` naming the local `main`. Expected: the list holds the newer commit's file. With
      `main` alone it would be empty.
- [ ] **Step 5:** In a scratch repository with a worktree, play the move in `skills/implement/SKILL.md` by its text: a changed
      tracked glossary and a new untracked record; then a glossary with a foreign edit, answered yes and no; then a
      worktree whose `HEAD` has a newer glossary, answered yes and no. Expected: no entry of the run, of the user or of the
      newer version is lost in any case, and the original stays on each no.
- [ ] **Step 6:** Commit: `fix: compare a plan with newer code and take the glossary along when a build starts`.

### Task 5: Reviews work without commits, and a task's size counts its tests, not lock files

**Does:** A build that may not commit is reviewed from saved states, reviewers know which changes to the plan the user accepted, and a task's size counts tests but not lock files.
**Delivers:** R4, R5, R9
**Depends on:** none
**Adds:** nothing new
**Size:** ~47

**Files:**

- Modify: `plugins/flows/steps/execute.toml`
- Modify: `plugins/flows/steps/builder-brief.toml`
- Modify: `plugins/flows/steps/deviations.toml`
- Modify: `plugins/flows/steps/plan-shape.toml`

- [ ] **Step 1:** Apply `drafts/5-reviews.patch`.
- [ ] **Step 2:** `npm run build:harnesses`. Expected: exit 0, no `problem:` line.
- [ ] **Step 3:** In a scratch repository with one commit that holds `docs/features/x/plan.md` and `flow.md`, and an
      uncommitted `mine.txt`, play two tasks and a fix without a commit, by the new text in `execute.toml`: after each base
      snapshot write the task's line into `flow.md`, and run the diffs once from a subfolder. Expected: each package holds
      only its own change, the final one holds all three, and none holds `flow.md` or `mine.txt`.
- [ ] **Step 4:** Two more cases there: a task that lists `docs/features/x/notes.md` and changes it, where its package and the
      final one hold that file; and a first id git doesn't have (a made-up one), where the final package starts from the oldest id git still has and a task's review is skipped.
- [ ] **Step 5:** Commit: `fix: review builds without commits and tell reviewers what was accepted`.

### Task 6: /fix's proof installs packages, and /upgrade and /implement say what holds

**Does:** /fix's proof installs packages and knows which lines are the fix, an upgrade without breaking changes has a result row, and /implement's description is true.
**Delivers:** R1, R6, R7, R10, R14
**Depends on:** Task 2
**Adds:** nothing new
**Size:** ~27

**Files:**

- Modify: `plugins/flows/skills/fix/SKILL.md`
- Modify: `plugins/flows/skills/upgrade/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/README.md`

- [ ] **Step 1:** Apply `drafts/6-fix-upgrade-implement.patch`.
- [ ] **Step 2:** `npm run build:harnesses`. Expected: exit 0, no `problem:` line, `claude-code/fix` under 19,000 (18,036 after this
      task alone, 18,995 with Task 4).
- [ ] **Step 3:** Play the proof by its text in a scratch Node project whose `package.json` depends on `file:./dep1`
      (exports 1) before the fix and on `file:./dep2` (exports 2) after it, with a test that expects 2, `node_modules` in `.gitignore`, and `npm install --offline`. Expected: it passes with the fix, and fails before it because 1 isn't 2. Without the first
      install the module is missing; without the second the old code passes.
- [ ] **Step 4:** Commit: `fix: let a proof install its packages and correct what three flows say`.

### Task 7: Try the page at a small plan's gate with Sonnet

**Does:** Six paid runs at most show whether naming the page in a flow's own list makes Sonnet show it; the new text stays only if it does.
**Delivers:** R13
**Depends on:** Task 3, Task 4, Task 5, Task 6
**Adds:** nothing new
**Size:** ~45

**Files:**

- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/upgrade/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/features/build-flow-follow-ups/flow.md`

The coordinating session runs the trial itself. `trial/run.sh` makes one run: a toy project, `/implement` on `trial/plan.md`,
Sonnet 5.6, with a hard stop at 1.50 dollars (agents it starts count; a run can pass the stop by a little). It prints a line:
`loaded` and `diagrams` (the copies under test were used), `rendered` and `named` (the page was written, and the last
message names it), `gate` and `cost`.

**Cost, for every run:** the user agreed to at most six runs of about 1 dollar. Stop and ask them before the next run when a
run was ended by the hard stop (`end` names the budget) or cost more than 1.20 dollars, or when another run at 1.20 would take the runs so far past 6 dollars. Runs go one at a time, and there is never a seventh.

A run takes minutes: start `run.sh` in the background or with the longest timeout. When it prints no line, or one
without a cost, wait until the log ends with a `result` event and take the cost from there; without one, count 1.50
dollars and ask before the next run. Never start the same run again while the first may still be going.

A run shows the page when `rendered` and `named` are both true; read the log before you count a false one, since a command
with its path in a variable isn't recognised. A run where `loaded` or `diagrams` is false is repaired before the next one. It and a run that doesn't reach the gate (a failed login, for example) are no result, and count towards the six. Compare only runs with a result, as shares, and write the counts into the result. A side with fewer than two results decides nothing: then the text stays as it is today.

- [ ] **Step 1:** `npm run build:harnesses`, then copy `.claude-plugin/flows`, `diagrams` and `web-mcp` into the scratchpad as
      `old/`. Run `run.sh` once with them, as `t7old1`.
- [ ] **Step 2:** Two more runs, `t7old2` and `t7old3`. When all of them that have a result, at least two, show the page: skip to Step 5, no text changes.
- [ ] **Step 3:** Apply `drafts/7-page.patch`, build, copy the three packages as `new/`, and make three runs, `t7new1` to
      `t7new3`.
- [ ] **Step 4:** A larger share of the new runs shows the page: keep the patch. Otherwise take it back with
      `git apply -R --index drafts/7-page.patch` and build again; `git status --short` then shows none of the three
      SKILL.md files.
- [ ] **Step 5:** Write the results, with model, date and cost, under **Findings** in flow.md, and two sentences into **Diagrams**
      at the end of `docs/components/flows.md`: what was tried and what came out.
- [ ] **Step 6:** Commit, by the outcome. The patch stays: `fix: name the page in what a plan's gate shows`. It went out
      again, or was never applied: `docs: record the trial of the page at a small plan's gate`.

### Task 8: The docs say how it works now

**Does:** The component page, one decision record and the list of open ideas match the new behaviour, and all checks run once over everything.
**Delivers:** R1, R2, R3, R4, R5, R6, R7, R9, R11, R12
**Depends on:** Task 7
**Adds:** nothing new
**Size:** ~80

**Files:**

- Modify: `docs/components/flows.md`
- Modify: `docs/adr/0026-flows-open-stage-files.md`
- Modify: `docs/history.md`

- [ ] **Step 1:** Apply `drafts/8-docs.patch`.
- [ ] **Step 2:** Read the changed paragraphs against the code. AGENTS.md needs no change unless one of its sentences is now
      untrue.
- [ ] **Step 3:** One after another: `npm test`, `npm run typecheck`,
      `nix shell nixpkgs#pipx -c npm run scan-skills`, `npm run check:harnesses`. Expected: all green; a check that can't run
      here is listed under **Skipped** with its reason.
- [ ] **Step 4:** Commit: `docs: describe the design check, newer code and reviews without commits`.
