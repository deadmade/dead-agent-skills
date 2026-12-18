# Superpowers v7.1.0 follow-up: plan

<!-- glance -->
```
Plan: Superpowers v7.1.0 follow-up: plan · 6 tasks · ~50 lines · 7 files
 1  [1 The builder brief names…]  [2 Execute names the closi…]  [3 The executor's Rulings …]
     [4 Close keeps its PR body…]  [5 The worktree step descr…]
 2  [6 Tighten the deferred-mi… ←1,3]

#  does                                                          files  adds         size
1  The builder brief goes to whoever fixes a failed closing-se…  1      nothing new  ~12
2  Execute's text says the executor runs the checks in the pla…  1      nothing new  ~5
3  When the executor finishes, whether or not it deleted its w…  1      nothing new  ~13
4  Close's PR body gets no "Deferred items" section, and Close…  1      nothing new  ~9
5  The worktree step says a native tool's worktree starts at H…  1      nothing new  ~5
6  The Rulings paragraph says plainly when the copy happens an…  2      nothing new  ~6
```
<!-- /glance -->

## Design

### Wiring map

#### Plan header in every brief (issue item 1)

| kind           | where                                                                                    | what                                                                                          | req |
| -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --- |
| entry point    | `plugins/flows/packs/superpowers/skills/subagent-driven-development/scripts/task-brief:139` | Pass 2 prepends the plan header (up to the first Task heading, or an earlier Phase/Group-style heading), under "From the plan header"        | R3 |
| call site      | `plugins/flows/packs/superpowers/skills/subagent-driven-development/SKILL.md:207`         | the controller runs `task-brief` before every implementer dispatch                            | R3 |
| call site      | `plugins/flows/packs/superpowers/skills/subagent-driven-development/implementer-prompt.md:16` | the implementer is told the header's Global Constraints bind it                          | R3 |
| module touched | `plugins/flows/steps/builder-brief.toml:11`                                              | the brief clause pastes the plan's Global Constraints again, beside the header                | R3 |
| must not change | `plugins/flows/steps/plan-shape.toml:6`                                                 | plan.md's header stays the glance block, the Design section, Global Constraints and Test seams (D1) | R3 |

#### Deferred minors (issue item 2)

| kind           | where                                                                                    | what                                                                                          | req |
| -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --- |
| call site      | `plugins/flows/packs/superpowers/skills/subagent-driven-development/references/fix-loop.md:9` | task review's Minor findings go to the ledger as `minor (deferred)`                      | R1, R2 |
| call site      | `plugins/flows/packs/superpowers/skills/subagent-driven-development/references/final-review.md:44` | Finish lists `Ruling:` and `minor (deferred)` lines in the executor's final message  | R1, R2 |
| call site      | `plugins/flows/packs/superpowers/skills/executing-plans/SKILL.md:296`                     | the native final review's Minor findings go to the ledger and the final message              | R1, R2 |
| call site      | `plugins/flows/packs/superpowers/skills/finishing-a-development-branch/SKILL.md:165`      | finishing copies deferred minors and parked findings into the PR body as "Deferred items"    | R1, R2 |
| module touched | `plugins/flows/steps/deviations.toml:72`                                                 | **Rulings** copies only ledger `Ruling:` lines into flow.md before the workspace is deleted  | R1, R2 |
| module touched | `plugins/flows/steps/close.toml:27`                                                      | the PR body is the template or `## Summary` and `## Testing`, nothing else                   | R1, R2 |
| must not change | `plugins/flows/steps/decide.toml:22`                                                    | Decide's Decisions read only flow.md (Rulings, Deviations, Parking lot, shortcuts)           | R1, R2 |

#### Closing-sections fix subagent (issue item 3)

| kind           | where                                                                                    | what                                                                                          | req |
| -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --- |
| call site      | `plugins/flows/packs/superpowers/skills/subagent-driven-development/references/final-review.md:6` | runs the checks in the plan's sections after the last task, a fix subagent on a failure | R4 |
| call site      | `plugins/flows/packs/superpowers/skills/executing-plans/SKILL.md:253`                     | native: the main session fixes a failed closing check itself                                 | R4 |
| module touched | `plugins/flows/steps/builder-brief.toml:7`                                               | lists who gets the builder brief; the closing-sections fixer isn't on it                     | R4 |
| module touched | `plugins/flows/steps/execute.toml:13`                                                    | Execute's text on the execution skill: now also the closing-sections check before the final review | R4 |

#### Finishing's never-committed-files stop (issue item 4)

| kind           | where                                                                                    | what                                                                                          | req |
| -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --- |
| call site      | `plugins/flows/packs/superpowers/skills/finishing-a-development-branch/SKILL.md:227`      | after a local merge, uncommitted files or `.superpowers/` dirs stop cleanup with options a–d | R5 |
| module touched | `plugins/flows/steps/close.toml:15`                                                      | lists Close's stops (menu, merge conflict, PR gate, push) that leave `now:` as Decide set it | R5 |
| must not change | `plugins/flows/steps/close.toml:41`                                                     | the closing commit sets `phase: done` once the pick is carried out                           | R5 |

#### Worktree base check (issue item 5)

| kind           | where                                                                                    | what                                                                                          | req |
| -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --- |
| call site      | `plugins/flows/packs/superpowers/skills/using-git-worktrees/SKILL.md:63`                  | a native tool's worktree is fast-forwarded to `START_HEAD`, or stops on `DIVERGED:`          | R6 |
| module touched | `plugins/flows/steps/worktree.toml:17`                                                   | "A new worktree is cut from HEAD", then the run folder is copied in                          | R6 |
| must not change | `plugins/flows/steps/worktree.toml:18`                                                  | the run folder is copied, `diff -r` checked, and the main checkout's copy removed            | R6 |

### Flow

```flow
you     @1,1  You                                  {stage 1}
impl    @2,1  /implement | composed steps          {key, stage 1}
wt      @3,1  Worktree step | base check           {stage 1}
brief   @1,2  Builder brief | per brief            {stage 2}
exec    @2,2  Execute | SDD or executing-plans     {key, stage 2}
tb      @3,2  task-brief | plan header + task      {stage 2}
flow    @1,3  flow.md | Rulings, Parking lot       {db, stage 3}
ledger  @2,3  Executor | final message lists  {stage 3}
close   @1,4  Close | menu, never-committed stop {stage 4}
you -> impl: starts                    {stage 1}
impl -> wt: sets up the branch         {stage 1}
impl -> exec: runs the plan            {hot, stage 2}
exec -> tb: writes each brief          {stage 2}
exec -> brief: pastes into every brief {stage 2}
exec -> ledger: finishes               {stage 3}
ledger -> flow: lists copied          {hot, stage 3}
flow -> close: Decide, then Close      {hot, stage 4}
stage 1: /implement sets up the run's branch or worktree.
stage 2: Execute briefs every builder: task-brief's header plus the builder brief.
stage 3: The executor's Rulings and Deferred minors lists reach flow.md when it finishes.
stage 4: Close ends the branch from what flow.md holds.
```

### Files

```files
~ plugins/flows/steps/builder-brief.toml  no second Global Constraints copy where the brief file holds them; names the closing-sections fix
~ plugins/flows/steps/deviations.toml  the executor's Rulings and Deferred minors lists reach flow.md when it finishes
~ plugins/flows/steps/execute.toml  names the closing-sections check the executor runs before the final review
~ plugins/flows/steps/close.toml  the PR body's deferred items and finishing's never-committed-files stop
~ plugins/flows/steps/worktree.toml  the base check a native worktree gets
```

### Seams

- Deferred findings' record: resolved in `plugins/flows/steps/deviations.toml` (copied into flow.md's Parking lot);
  never seen by `plugins/flows/steps/close.toml` or the PR body.

### Decisions

- **D1** Plan header in every brief: accept it, or make it smaller → accept it; the builder brief stops pasting Global
  Constraints where a task-brief file already carries them.
- **D2** Deferred minors: the PR's "Deferred items" section, or flow.md → copied into flow.md's Parking lot; a marker
  overrides finishing's "Deferred items" paragraph.
- **D3** Parking-lot line form for a deferred minor → the file in backticks, a colon, the one-liner, then
  (deferred minor, Task N); "final review" in place of Task N for the final review's; the task's heading when the
  finding names no file.
- **D4** Which briefs drop the Global Constraints paste → any brief whose task-brief file holds the plan's
  `## Global Constraints` heading (the implementer's and the task reviewer's, `implementer-prompt.md:15`,
  `task-reviewer-prompt.md:192`); every other brief keeps it. Reopened 2026-12-18 by D10.
- **D5** Files list for the closing-sections fixer → the union of the plan's Files lists, as for the final review's
  single fixer.
- **D6** Finishing's never-committed-files stop: override any option → no; Close lists it among its stops, options
  unchanged, `now:` as Decide set it; it comes after the merge, and the closing commit goes on the base branch whatever
  the answer (D13).
- **D7** Worktree base check: override it → no; the worktree step says a new worktree starts at HEAD or a commit after
  it, and that a diverged base stops and asks.
- **D8** Markers on pack sentences flows only describes (items 3-5) → yes, each quotes the sentence it relies on, so a
  sync that rewrites it fails check-repo.
- **D9** Where the closing-sections check is named → Execute says the executor runs it before the final review; the
  builder brief's list names who fixes a failing one (a fix subagent, or the main session in native execution).
- **D10** task-brief can leave Global Constraints out of the header (a heading starting Chunk, Phase, Stage, Group and
  the like ends it; measured by the Correctness reviewer) → the builder brief pastes them unless the brief file holds
  the `## Global Constraints` heading; a marker quotes task-brief's "Its Global Constraints bind this task."
- **D11** Rulings and deferred minors are copied only when the executor deletes its workspace, which it skips when the
  final review isn't clean or doesn't run → copy from the executor's final message ("Rulings I made", "Deferred
  minors"), which the pack says are exhaustive, when it finishes; skip lines already in flow.md and findings the final
  review's fixes resolved.
- **D12** The task reviewer's own `[GLOBAL_CONSTRAINTS]` slot → stays as the pack has it; flows adds no copy of its
  own (D10's rule).
- **D13** Where the never-committed-files stop sits against the closing commit → after the merge; the closing commit
  goes on the base branch whatever the answer.
- **D14** Task 6 (prove the markers fail on drift) → dropped; `scripts/flows-uses.test.mjs` already proves a stale
  quote fails, and each task's check proves its quotes hold.

## Global Constraints

- Deferred findings' record: resolved in `plugins/flows/steps/deviations.toml` (copied into flow.md's Parking lot);
  never seen by `plugins/flows/steps/close.toml` or the PR body.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Never edit `plugins/flows/packs/`: it is vendored and every sync overwrites it.
- Every new marker has the form `<!-- overrides superpowers/<path in pack>: "<sentence>" -->`, on its own line right
  after the text that relies on it, and quotes a sentence that is in the pack today (bold marks and line wraps don't
  matter; `checkOverrides` in `scripts/flows-uses.mjs` compares after dropping `*` and `_` and collapsing whitespace).
- Step text stays harness-neutral: no Claude-only names (`harness-compiler lint`).
- No stack pack applies (TOML step text only; `plugins/flows/references/stack-packs.md` has no row for it).
- In a fresh worktree run `npm ci` once before any check.

## Review Focus

- A builder brief whose task-brief file lacks the `## Global Constraints` heading, or that hands over no such file (a
  fix wave, the final review's fixer, the closing-sections fix), must still carry Global Constraints (D10).
- A deferred minor that names no file still gets a Parking-lot line (the task's heading in place of the file), and a
  run whose final review isn't clean, or doesn't run, still copies both lists (D11): Task 3.

## Test seams

- `node scripts/test.mjs --strict repo` (check-repo: `checkOverrides`, the harness build with compose's `checkBuilt`,
  `harness-compiler lint`): catches a marker that quotes a sentence the pack doesn't hold, a step that doesn't compose,
  and Claude-only wording; misses whether the prose says the right thing.

## Tasks

### Task 1: The builder brief names the closing-sections fix and pastes Global Constraints only where missing

**Does:** The builder brief goes to whoever fixes a failed closing-sections check, and leaves Global Constraints out of a
brief whose task-brief file already holds them.
**Delivers:** R3, R4, R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~12

**Files:**

- Modify: `plugins/flows/steps/builder-brief.toml`

- [ ] **Step 1: Name the fix.** In the paragraph that lists who gets the brief (lines 7-9), after "The final review's
      single fix subagent gets it with the union of the plan's **Files** lists as its list.", add: so does whoever
      fixes a failing check in the plan's sections after the last task (a fix subagent, or the main session in native
      execution). Below the paragraph add
      `<!-- overrides superpowers/skills/subagent-driven-development/references/final-review.md: "dispatching a fix subagent if a check fails" -->`.
- [ ] **Step 2: Paste only where missing.** In **The brief clause** (line 12), after "the plan's **Global
      Constraints** (the seam lines included)", add: unless the brief hands over a task-brief file that holds the
      plan's `## Global Constraints` heading (task-brief ends the header early at a heading such as `Phase 2` or
      `Group …`, so check the file). Below the bullet add
      `<!-- overrides superpowers/skills/subagent-driven-development/scripts/task-brief: "Its Global Constraints bind this task." -->`
      and
      `<!-- overrides superpowers/skills/subagent-driven-development/implementer-prompt.md: "It opens with the plan header, whose Global Constraints bind you;" -->`.
- [ ] **Step 3: Check.** Run `node scripts/test.mjs --strict repo`. Expected: exit 0, "repo checks passed".
- [ ] **Step 4: Commit.**
      `git add -- plugins/flows/steps/builder-brief.toml && git commit -m "Name the closing-sections fix in the builder brief and paste Global Constraints only where the brief lacks them."`

### Task 2: Execute names the closing-sections check

**Does:** Execute's text says the executor runs the checks in the plan's sections after the last task before its final
review.
**Delivers:** R4, R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~5

**Files:**

- Modify: `plugins/flows/steps/execute.toml`

- [ ] **Step 1: Add the sentence.** After the first paragraph of `### Execute` (its markers end at line 18), add one
      sentence: before its final review the executor runs the checks named in the plan's sections after the last task,
      which no task brief holds. Below it add
      `<!-- overrides superpowers/skills/subagent-driven-development/references/final-review.md: "Before building the review package, finish the plan's own closing sections." -->`
      and
      `<!-- overrides superpowers/skills/executing-plans/SKILL.md: "Before the review package, finish the plan's closing sections." -->`.
- [ ] **Step 2: Check.** Run `node scripts/test.mjs --strict repo`. Expected: exit 0.
- [ ] **Step 3: Commit.**
      `git add -- plugins/flows/steps/execute.toml && git commit -m "Name the closing-sections check in Execute."`

### Task 3: The executor's Rulings and deferred minors reach flow.md when it finishes

**Does:** When the executor finishes, whether or not it deleted its workspace, every line of its final message's
"Rulings I made" and "Deferred minors" lists is copied into flow.md, so Decide asks about each.
**Delivers:** R1, R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~13

**Files:**

- Modify: `plugins/flows/steps/deviations.toml`

- [ ] **Step 1: Move the copy.** In **Rulings** (lines 72-77), replace the sentence that copies ledger `Ruling:` lines
      "Before either executor … deletes its workspace" with: when the executor finishes (where Execute stops it before
      finishing), whether or not it deleted its workspace, copy each line of its final message's "Rulings I made" list
      missing from **Rulings** into it, one dated line each, and each line of its "Deferred minors" list missing from
      **Parking lot** into it as `` `<file>`: <one-liner> (deferred minor, Task <N>) ``, with "final review" in place
      of `Task <N>` for the final review's and the task's heading in place of the file when the finding names none.
      Leave out a deferred minor the final review's fixes resolved. Keep "Decide reads only flow.md." Below it add
      `` <!-- overrides superpowers/skills/subagent-driven-development/references/final-review.md: "and every `minor (deferred)` line under "Deferred minors". Both lists are exhaustive" --> ``,
      `` <!-- overrides superpowers/skills/executing-plans/SKILL.md: "and every `minor (deferred)` line under "Deferred minors". Both lists are exhaustive." --> ``
      ,
      `<!-- overrides superpowers/skills/subagent-driven-development/references/final-review.md: "into your final message under "Rulings I made", in the order you made them" -->`
      and
      `` <!-- overrides superpowers/skills/subagent-driven-development/references/fix-loop.md: "Record Minor findings in the progress ledger as you go (`Task <N>: minor (deferred): <one-liner>`)" --> ``.
- [ ] **Step 2: Check.** Run `node scripts/test.mjs --strict repo`. Expected: exit 0.
- [ ] **Step 3: Commit.**
      `git add -- plugins/flows/steps/deviations.toml && git commit -m "Copy the executor's Rulings and deferred minors into flow.md when it finishes."`

### Task 4: Close keeps its PR body and names finishing's never-committed-files stop

**Does:** Close's PR body gets no "Deferred items" section, and Close lists finishing's stop for never-committed files
among the stops that leave `now:` as Decide set it.
**Delivers:** R2, R5, R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~9

**Files:**

- Modify: `plugins/flows/steps/close.toml`

- [ ] **Step 1: The stop.** In the sentence listing Close's stops (lines 15-16), add "finishing's stop before removing
      a worktree that holds never-committed files" to the list in parentheses, and say it comes after a local merge,
      with the closing commit made on the base branch whatever the answer. Below the paragraph add
      `<!-- overrides superpowers/skills/finishing-a-development-branch/SKILL.md: "Act only on the choice they pick." -->`.
- [ ] **Step 2: The PR body.** After the body bullet (lines 28-33), add a bullet: deferred minors are in flow.md's
      Parking lot and were decided at Decide; the body gets no "Deferred items" section. Below it add
      `<!-- overrides superpowers/skills/finishing-a-development-branch/SKILL.md: "If a plan executor's final message listed deferred minors or parked findings, copy those lines into the PR description under "Deferred items"" -->`.
- [ ] **Step 3: Check.** Run `node scripts/test.mjs --strict repo`. Expected: exit 0.
- [ ] **Step 4: Commit.**
      `git add -- plugins/flows/steps/close.toml && git commit -m "Keep Close's PR body and name finishing's never-committed-files stop."`

### Task 5: The worktree step describes the worktree base check

**Does:** The worktree step says a native tool's worktree starts at HEAD or a commit after it, and that a diverged base
stops and asks the user.
**Delivers:** R6, R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~5

**Files:**

- Modify: `plugins/flows/steps/worktree.toml`

- [ ] **Step 1: Reword.** Line 17's "A new worktree is cut from HEAD" becomes: a new worktree starts at HEAD or a commit
      after it (the skill moves a native tool's worktree forward to HEAD when it is behind, and stops to ask when the
      two have diverged). The rest of the paragraph stays. Below the paragraph add
      `` <!-- overrides superpowers/skills/using-git-worktrees/SKILL.md: "A native tool may start the new worktree from the remote default branch instead of `<START_HEAD>`" --> ``
      and
      `<!-- overrides superpowers/skills/using-git-worktrees/SKILL.md: "stop and ask your human partner which commit to build on before resetting anything." -->`.
- [ ] **Step 2: Check.** Run `node scripts/test.mjs --strict repo`. Expected: exit 0.
- [ ] **Step 3: Commit.**
      `git add -- plugins/flows/steps/worktree.toml && git commit -m "Describe the worktree base check in the worktree step."`

### Task 6: Tighten the deferred-minor copy rule and guard the native wording

**Does:** The Rulings paragraph says plainly when the copy happens and how a final-review minor without a file is
written, and markers guard the executing-plans sentences the steps rely on.
**Depends on:** Task 1, Task 3
**Added:** 2026-12-18, by the user's decision at Decide (Parking lot a, b, e).
**Adds:** nothing new
**Size:** ~6

**Files:**

- Modify: `plugins/flows/steps/deviations.toml`
- Modify: `plugins/flows/steps/builder-brief.toml`

- [ ] **Step 1:** In **Rulings**, "finishes (where Execute stops it before finishing)" becomes "finishes (at the point
      where Execute stops it, before `finishing-a-development-branch`)"; after "the task's heading in place of the file
      when the finding names none" add ", or "final review" when a final-review finding names none". Add
      `<!-- overrides superpowers/skills/executing-plans/SKILL.md: "into your final message under "Rulings I made", in the order you made them" -->`.
- [ ] **Step 2:** In builder-brief.toml, below the final-review.md marker after the fixer paragraph, add
      `<!-- overrides superpowers/skills/executing-plans/SKILL.md: "fix any failure like a failing step before building the package." -->`.
- [ ] **Step 3: Check.** Run `node scripts/test.mjs --strict repo`. Expected: exit 0.
