# Smaller flows

<!-- glance -->

```
Plan: Smaller flows · 12 tasks · ~3060 lines · 141 files
 1  [1 Stage files count for t…]  [2 A snapshot that holds n…]
 2  [3 Move the rules into sta… ←1]
 3  [4 Shorter rules for the w… ←3]  [12 The skill scan reads th… ←3]
 4  [5 Shorter planning rules … ←4]
 5  [6 Shorter building rules,… ←2,5]
 6  [7 Shorter rules for how a… ←6]
 7  [8 The review runs as an a… ←7]
 8  [9 The build refuses a fil… ←8]
 9  [10 Check that no rule was … ←9]
10  [11 Write down how the flow… ←10]

#   does                                                          files  adds                            size
1   The build treats a stage file as part of every flow that op…  4      `opens` on `Composed`; `lengt…  ~230
2   One small script saves the tree as it is, new files include…  2      `plugins/flows/scripts/snapsh…  ~110
3   The rules for planning, building, finishing and deciding mo…  25     the stage files `planning.md`…  ~900
4   The rules every flow opens with shrink to what a run needs,…  14     nothing new                     ~300
5   The planning rules and the two flows that end in a document…  8      nothing new                     ~240
6   The building rules get shorter, a task's files are compared…  16     nothing new                     ~480
7   Confirming decisions, the commits and handing over the pull…  3      nothing new                     ~110
8   Inside another flow the review is an agent that only report…  16     nothing new                     ~380
9   No flow file of ours can grow past 19,000 characters again,…  2      nothing new                     ~50
10  Agents that wrote none of the new text compare it with toda…  42     nothing new                     ~120
11  The decision and the documentation say how the flows are pu…  6      `docs/adr/0026-flows-open-sta…  ~130
12  The security scan reads the rules that moved into shared fi…  3      one command in `scan-skills`    ~10
```

<!-- /glance -->

## Design

The rules keep their one source, `steps/*.toml`. What changes is where the build puts them: the rules for the whole run
stay in each flow's main file, and the ones for planning, building and finishing go into stage files: shared
files that a flow opens when it gets there. The review becomes an agent the finish rules start.

### Wiring map

| kind            | where                                                          | what                                                                                          | req    |
| --------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------ |
| entry point     | `tools/harness-compiler/src/flows/compose.ts:176`              | pastes steps; already also into files under `references/`                                     | R1     |
| call site       | `tools/harness-compiler/src/emit/build.ts:38`                  | writes the composed files, runs the checks                                                    | R1     |
| call site       | `scripts/check-repo.mjs:99`                                    | composes for the uses check                                                                   | R3     |
| call site       | `scripts/flows-uses.mjs:254`                                   | generates the README tree and flows' dependencies from the uses                               | R3     |
| call site       | `scripts/factory.test.mjs:12`                                  | wants the question and gate rules in each main file                                           | R3     |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:287`              | a step's `requires` and `writes` are checked per file; now per flow with its stage files      | R1     |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:313`              | drops the uses of files under `references/`; a stage file's count for each flow that opens it | R3     |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:232`              | counts gates by the `[step: gate]` lines in the main file                                     | R3     |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:342`              | the limit: today only the text before the first phase                                         | R1     |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:397`              | follows only Markdown links in the main file; also a stage file's own                         | R3     |
| new file        | `plugins/flows/references/planning.md`                         | how a plan is written and checked                                                             | R1     |
| new file        | `plugins/flows/references/building.md`                         | builder brief, deviations                                                                     | R1     |
| new file        | `plugins/flows/references/executing.md`                        | running a plan with the two executors                                                         | R1     |
| new file        | `plugins/flows/references/finishing.md`                        | walkthrough, checks, review, learn                                                            | R1, R4 |
| new file        | `plugins/flows/references/deciding.md`                         | decide and close, also for a /review-code you start                                           | R1     |
| new file        | `plugins/flows/references/supervised.md`                       | whose answer counts, read only in a run /factory started                                      | R1     |
| new file        | `plugins/flows/scripts/snapshot.mjs`                           | saves the tree with its new files, so a task's changes can be compared                        | R7     |
| new file        | `plugins/flows/skills/design-feature/references/evaluate.md`   | how a plan is reviewed, read in that phase                                                    | R1     |
| new file        | `plugins/flows/skills/review-code/references/fix.md`           | fixing the picks, for /review-code and for the flow that started it                           | R4     |
| new file        | `plugins/flows/skills/review-code/references/pr.md`            | reviewing a pull request                                                                      | R1     |
| module touched  | `plugins/flows/steps/finish.toml:12`                           | starts the review as an agent instead of reading it in                                        | R4     |
| module touched  | `plugins/flows/skills/review-code/SKILL.md:58`                 | "called inline" becomes "started by a flow": scope, lenses, verify, report                    | R4     |
| module touched  | `plugins/flows/steps/run-rules.toml:88`                        | the re-read rule moves to the top and names the phase's file                                  | R5     |
| module touched  | `plugins/flows/steps/start.toml:3`                             | searches three folders; now every worktree git names                                          | R7     |
| module touched  | `plugins/flows/steps/deviations.toml:55`                       | the files check compares two snapshots                                                        | R7     |
| module touched  | `tools/harness-compiler/src/templates/hosts/claude-code.ts:51` | the host wording only the review needs gets a token of its own                                | R1     |
| must not change | `plugins/flows/references/build-template.md:1`                 | the run notes' sections and phase keys, so open runs resume                                   | R3     |
| must not change | `plugins/flows/references/flow-template.md:1`                  | the same for /design-feature                                                                  | R3     |
| must not change | `plugins/flows/skills/factory/references/stop-table.md:1`      | the stop names /factory answers by, apart from the size stop                                  | R3     |
| must not change | `plugins/flows/skills/review-code/references/lenses.md:7`      | which review passes run for which change                                                      | R4     |
| module touched  | `docs/adr/0005-agent-limits-and-models.md:34`                  | says an agent can't start agents; no longer true in Claude Code                               | R4     |
| must not change | `tools/harness-compiler/src/lint.ts:17`                        | the sources name no program                                                                   |        |

### Flow

```flow
you     @1,1  You                                  {stage 1}
main    @2,1  Main file | rules and phases         {key, stage 1}
plan    @3,1  Plan rules | stage file                  {new, stage 2}
build   @2,2  Build rules | stage file                 {new, stage 2}
finish  @2,3  Finish rules | stage file                {new, stage 3}
review  @3,3  Review agent    {new, stage 3}
fix     @1,3  You pick fixes                       {stage 3}
you -> main: start                                 {stage 1}
main -> plan: plan                        {new, stage 2}
main -> build: build                       {new, hot, stage 2}
build -> finish: done                        {new, hot, stage 3}
finish -> review: starts                           {new, stage 3}
finish -> fix: report                        {hot, stage 3}
stage 1: You start a flow; its main file holds the rules for the whole run and its own phases.
stage 2: It opens the plan and build rules when it gets there.
stage 3: The finish rules start the review as an agent, and you pick what to fix.
```

### Files

```files
~ tools/harness-compiler/src/flows/compose.ts  one limit for every file, stage files counted for their flows
~ tools/harness-compiler/test/compose.test.ts  its tests
~ tools/harness-compiler/src/emit/build.ts  reports sizes, not only the lead-in
~ tools/harness-compiler/src/cli.ts  prints the lengths
~ tools/harness-compiler/src/templates/hosts/claude-code.md  without the review paragraphs
~ tools/harness-compiler/src/templates/hosts/claude-code.ts  a token for them
+ plugins/flows/references/planning.md  planning
+ plugins/flows/references/building.md  building
+ plugins/flows/references/executing.md  running a plan
+ plugins/flows/references/finishing.md  checks, review, learn
+ plugins/flows/references/deciding.md  decisions, commits, pull request
+ plugins/flows/references/supervised.md  runs /factory started
- plugins/flows/references/resource-index.md  nothing reads what only it says
+ plugins/flows/scripts/snapshot.mjs  saves the tree with its new files
+ plugins/flows/tests/snapshot.test.mjs  its tests
~ plugins/flows/references/build-template.md  comments only
~ plugins/flows/references/flow-template.md  comments only
~ plugins/flows/skills/review-code/references/audit-template.md  comments only
~ plugins/flows/steps/run-rules.toml  shorter, re-read rule first
~ plugins/flows/steps/state.toml  shorter
~ plugins/flows/steps/start.toml  finds a run in any worktree
~ plugins/flows/steps/gate.toml  shorter
~ plugins/flows/steps/missing-piece.toml  a short list
~ plugins/flows/steps/deviations.toml  compares snapshots, executor rules move out
~ plugins/flows/steps/builder-brief.toml  shorter
~ plugins/flows/steps/execute.toml  takes the executor rules
~ plugins/flows/steps/one-task.toml  shorter
~ plugins/flows/steps/worktree.toml  shorter
~ plugins/flows/steps/plan-shape.toml  shorter
~ plugins/flows/steps/plan-check.toml  shorter
~ plugins/flows/steps/seams.toml  shorter
~ plugins/flows/steps/ground-code.toml  shorter
~ plugins/flows/steps/prior-art.toml  shorter
~ plugins/flows/steps/finish.toml  starts the review agent
~ plugins/flows/steps/decide.toml  shorter
~ plugins/flows/steps/close.toml  shorter
~ plugins/flows/steps/call-conductor.toml  only for /learn and /fix
~ plugins/flows/skills/fix/SKILL.md  opens the stage files
~ plugins/flows/skills/implement/SKILL.md  opens the stage files
~ plugins/flows/skills/refactor/SKILL.md  opens the stage files
~ plugins/flows/skills/upgrade/SKILL.md  opens the stage files
~ plugins/flows/skills/design-feature/SKILL.md  opens the plan rules, shorter
+ plugins/flows/skills/design-feature/references/evaluate.md  how a plan is reviewed
~ plugins/flows/skills/research-feature/SKILL.md  shorter
~ plugins/flows/skills/learn/SKILL.md  without the review's host wording
~ plugins/flows/skills/review-code/SKILL.md  can be started by a flow
+ plugins/flows/skills/review-code/references/fix.md  fixing the picks
+ plugins/flows/skills/review-code/references/pr.md  pull requests
~ plugins/flows/skills/review-code/references/docs.md  when the every-claim pass runs
~ plugins/flows/skills/review-code/references/harden-all.md  points to fix.md
~ plugins/flows/skills/review-code/references/lenses.md  the review's host wording, passes without agents
~ plugins/flows/skills/review-code/references/checks.md  run by the main session before the review agent
~ plugins/flows/skills/review-code/references/report.md  what goes back to the flow
~ plugins/flows/skills/factory/references/stop-table.md  without the size stop
~ docs/stop-table.md  without the size stop
~ scripts/factory.test.mjs  looks in supervised.md too
~ scripts/flows-uses.test.mjs  the review's host wording
~ docs/components/flows.md  how the flows are put together
~ docs/adr/0005-agent-limits-and-models.md  agents may start agents
~ docs/adr/0011-conductors-composed-from-flow-steps.md  points to the new decision
+ docs/adr/0026-flows-open-stage-files.md  why one file per flow no longer holds
~ plugins/flows/README.md  the stage files and the review agent
~ GLOSSARY.md  Stage file
+ docs/features/smaller-flows/compare-lines.mjs  proves the move, goes with this folder
+ docs/features/smaller-flows/old-rules.md  rules that go or change, goes with this folder
```

### Seams

- Length limit: resolved in `compose.ts`'s check; never seen by the steps or the flows.
- Where a rule is read (main file or stage file): resolved in each flow's SKILL.md and the stage files, which name the steps; never seen by the steps.
- Who runs the review (an agent or your session): resolved in `steps/finish.toml`; never seen by the lenses, `/learn` or `/factory`.
- Whether an agent can start agents: resolved in review-code's `lenses.md`; never seen by the flows that start the review.
- Where a run's folder is: resolved in `steps/start.toml`; never seen by the flows' own text.

### Decisions

- **D1** Which way do the flows get shorter? → Trim them, and move the shared plan, build and finish rules into files every flow opens at that point (your pick).
- **D2** Does the review run in an agent? → Yes, and nothing else moves to one (your pick).
- **D3** What is the limit? → 19,000 characters for every file of ours a flow opens. Claude Code brings back about 20,000 after a compaction (measured).
- **D4** Who asks you during a review started by a flow? → The main session, before and after it. It runs the checks and settles a red one first, and offers the second-opinion pass; the agent then gets the check run and the intent, and only reports. The every-claim pass is offered with the report and brings its own verification.
- **D5** Who fixes your picks? → The main session, by review-code's fix.md; a fresh agent checks the fixes, as today.
- **D6** Which scripts get written? → One, `snapshot.mjs`: it saves the tree as it is, new files included. `git stash create` leaves them out and fails after `git add -N` (measured). Finding a run and comparing a task's files are plain git commands in the text (changed by D18).
- **D7** How do we show that no rule was lost? → A script proves the move, a list names every rule that goes or changes with its reason, and agents that wrote neither compare old and new (changed by D19).
- **D8** What happens to rules that do nothing? → "Open a todo list" goes: 0 of 51 runs followed it. The run verdict stays, because you asked for it.
- **D9** Where are the build's own decisions confirmed? → Once, at the end of the run. The review's report no longer asks for them too.
- **D10** Which check counts for a fixed finding? → The fresh agent's. The second rule, to re-run whatever found it, goes.
- **D11** Do older runs still resume? → Yes. The notes' sections and phase names stay as they are.
- **D12** Who pushes the branch and opens the pull request? → You, as today: the agent hands you the commands (your pick).
- **D13** Does a task that turns out twice as big as planned still stop the build? → No. It is noted and you see it at the end with the other decisions (your pick).
- **D14** What if the review agent can't start agents? → It runs the passes itself, marked `combined`, and the main session starts the agent that verifies them. That counts as a review. Where no agent can start at all, the review stays skipped, as today.
- **D15** What about the other contradictions found? → Where both sides mean the same, the shorter text settles them. One that would change what a flow does goes on the Parking lot, unless this section names it.
- **D16** What if Claude Code asks before it reads a plugin's file? → Accepted: the flows already read their packs that way. The new files add a few reads.
- **D17** Which of the contradictions that change a flow get fixed now? → Four (your pick): /fix's proof with files git didn't know, a compile error that is the bug, /refactor's first tests that pass at once, and builders who aren't told that private names are fine and side ideas go on the list. The other six stay on the Parking lot.
- **D18** How much does the new script do? → Only the snapshot (your pick, 2026-12-23).
- **D19** Are the rules moved first and reworded after, and what goes on the list of old rules? → Moved word for word first, proven by a script, then reworded in commits of their own. The list holds only rules that go or change (your pick, 2026-12-23).
- **D20** Are the reviewers' other corrections taken as recommended? → Yes, all of them, the size line in this project's own stop table included (your pick, 2026-12-23).

## Global Constraints

- Length limit: resolved in `compose.ts`'s check; never seen by the steps or the flows.
- Where a rule is read (main file or stage file): resolved in each flow's SKILL.md and the stage files, which name the steps; never seen by the steps.
- Who runs the review (an agent or your session): resolved in `steps/finish.toml`; never seen by the lenses, `/learn` or `/factory`.
- Whether an agent can start agents: resolved in review-code's `lenses.md`; never seen by the flows that start the review.
- Where a run's folder is: resolved in `steps/start.toml`; never seen by the flows' own text.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- No stack skill matches (TypeScript, Node scripts and Markdown).
- **Move, then reword** (D19). Task 3 moves text and changes no sentence except the pointers and openings it names.
  Tasks
  4 to 8 reword.
- **Where the wording comes from.** The tables in `docs/features/smaller-flows/grounding/` list every present rule with
  its verdict and its shorter wording. For the files a task edits, apply their rows. `refuted.md` wins over them: a
  refuted row stays as it is today, a narrowed row keeps the words named there, and its "Circular cuts" table says which
  copy stays. A SCRIPT row applies only where `snapshot.mjs` does that work; otherwise its text stays. A LATE row's
  place is the one this plan gives; without one it stays where it is.
- **Same meaning.** A shorter sentence keeps every condition, exception and "never" of the old one. When unsure, keep
  the
  old sentence. Only what the Design section's Decisions name may change what a flow does.
- **The rule list.** `docs/features/smaller-flows/old-rules.md` holds only rules that go or change (D19):
  `| <report>:<row> | gone or changed | <the new wording's place, and the reason> |`. `<report>` is B, R, BC or DC, as
  `refuted.md` names the tables. A row that is only shorter is not listed.
- **The pointer sentence.** A flow sends the agent to a stage file with this sentence and no summary of the rules in it:
  "Read `<flow-root>/references/<name>.md` now, also if you read it earlier in this run. Only it has <two or three
  concrete things it holds>." That path in backticks is the only form that counts as opening a stage file. A flow points
  to a reference of its own with the same sentence around a Markdown link: "Read
  [references/evaluate.md](references/evaluate.md) now, also if …": the build checks a flow's skills through those
  links.
- An `<!-- overrides … -->` marker moves with the sentence it belongs to; none is dropped while its rule stays.
- Sources under `plugins/` name no program (`npm test` lints it). Never edit `.claude-plugin/` or
  `plugins/flows/packs/`.
- `scripts/flows-uses.mjs` `checkShapes` needs these strings where they are: `- Gate <n>, <what>:` in `gate.toml`;
  `Waiting for you` and `Status: decided` in `deviations.toml`; `**Does:**` and `**Depends on:**` in `plan-shape.toml`.
- One build or `npm test` at a time. Format only changed files:
  `npx -y prettier@3 --write --no-config --print-width 120 --single-quote <files>` (not `.toml`).
- Commit messages are one sentence without co-author lines. Stage by path, never `git add -A`, never a bare `git stash`.
- **Every task that edits flow text ends with the same run**, called "the flow checks" below:
  `node scripts/flows-uses.mjs` (it builds too), then `node scripts/test.mjs node`. Expected: no `problem:`, all tests
  pass. The build prints each flow's length; a length a task names is read there.

## Test seams

- `composeFlows(pluginDir, tokens)` and `checkBuilt(dest, target, composed)` in `compose.ts`, on small made-up plugins:
  catches a wrong step, use or length; misses whether the text makes sense.
- `node plugins/flows/scripts/snapshot.mjs` as a command in scratch repositories: catches a file missing from the
  snapshot or a changed tree; misses whether an agent calls it at the right moment.
- `node tools/harness-compiler/src/cli.ts build` on the real flows: catches a broken pointer, a missing step or a file
  that is too long; misses a lost rule, which Tasks 3 and 10 look for.
- `scripts/factory.test.mjs` and `scripts/flows-uses.test.mjs` on the composed flows: catch a lost question, supervisor
  rule or use; miss everything else.

Rewording a flow gets no test of its own.

## Review Focus

- Files git doesn't know yet, or only announced with `git add -N`: the snapshot holds them (Task 2).
- Another repository or worktree inside the checkout: the snapshot leaves it out and doesn't fail on an empty one (Task
  2).
- File names with spaces or umlauts: the snapshot holds them (Task 2).
- A snapshot taken from a subfolder: it covers the whole repository (Task 2).
- A stage file that no flow opens, or a flow that lacks a step its stage file needs: the build refuses it (Task 1).

### Task 1: Stage files count for the flows that open them

**Does:** The build treats a stage file as part of every flow that opens it, and prints how long each flow is.
**Delivers:** R3
**Depends on:** none
**Adds:** `opens` on `Composed`; `lengths` on `Checked` and `Build`, in place of `estimates`
**Size:** ~230

**Files:**

- Modify: `tools/harness-compiler/src/flows/compose.ts`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/cli.ts`
- Modify: `tools/harness-compiler/test/compose.test.ts`

**Interfaces:**

- Produces: `Composed.opens: Record<string, string[]>`, conductor name → its stage files, sorted
  (`references/building.md`).
  A **stage file** is a file under `references/` at flows' root with at least one `[step: …]` line. A flow opens it when
  its SKILL.md, a file under its `skills/<flow>/references/`, or a stage file it opens holds the backticked path
  `<flow-root>/references/<name>.md`, in its own text or in a step pasted into it.
- Produces: a step with `repeat = true` is pasted once per file; each later `[step: <name>]` line in that file becomes
  "The <name> rules above hold here too." The phase table counts gates as before.
- Produces: `Checked.lengths: Record<string, number>`, conductor → characters of its built SKILL.md. `cli.ts` prints
  `<target>/<conductor>: <n> characters`.

- [ ] **Step 1: Write the failing tests** in `compose.test.ts`, with the file's `compose`, `refuses`, `checked`, `step`
      and `usesFlow` helpers:
  - `a stage file's uses count for each flow that opens it, and for no other`: `references/s.md` holds `[step: a]`,
    `steps/a.toml` has `uses = ["pstack-picks:interrogate"]`; flows `f` and `g` name it, `h` doesn't. `uses.f` and
    `uses.g` hold `interrogate`, `uses.h` doesn't; `opens.f` equals `['references/s.md']`.
  - `a stage file named only by another stage file, a flow's own reference or a pasted step counts too`.
  - `requires is met by the main file, a reference of the flow or any stage file it opens`: step `a` requires `b`; `a`
    in
    `s.md`, `b` in `f`'s SKILL.md → composes. Without `b` → refused at `references/s.md`, the message naming `b` and
    `f`.
  - `writes is checked against the template of every flow that opens the file`: `f`'s template has `## Tasks`, `g`'s
    doesn't → refused, naming `g`'s template.
  - `a stage file no flow opens is refused`: message `no flow opens it`, line of its first step.
  - `checkBuilt finds a use that only a stage file names`: no problem; and a pack path in a stage file that is not in
    the
    flow's uses is a problem naming the stage file.
  - `a repeated step is pasted once and named after that`: two `[step: gate]` lines in one file → the text once, then
    "The gate rules above hold here too.", and the phase table still shows Gate 1 and Gate 2.
  - `draws the phase table` expects the short line at its second gate.
  - The two budget tests and the `estimates` in the others read `lengths` (characters); the 4,500-token problem stays
    until Task 9.
- [ ] **Step 2: Run** `node --test tools/harness-compiler/test/compose.test.ts`. Expected: the new tests fail.
- [ ] **Step 3: Implement** in `composeFlows`: the loop over files keeps per file its used steps, its uses and the stage
      files it names; after the loop, once per conductor, collect the opened stage files and run the `requires` and
      `writes` checks (`:283-309`) and the merge of uses (`:313-316`) over the flow's files together. A step used twice
      stays an error per file only. `checkBuilt`'s check 7 (`:397-408`) reads `composed.opens[flow]` beside the one
      level
      of links it follows today.
- [ ] **Step 4: Run** the test file, then `node scripts/flows-uses.mjs`. Expected: all pass, no `problem:`, a length per
      flow, and `git diff --stat plugins/flows/README.md` is empty.
- [ ] **Step 5: Commit** `git commit -m "Count a stage file's steps and skills for every flow that opens it"`

### Task 2: A snapshot that holds new files too

**Does:** One small script saves the tree as it is, new files included, so a task's changes can be compared with where it started.
**Delivers:** R7
**Depends on:** none
**Adds:** `plugins/flows/scripts/snapshot.mjs`, `plugins/flows/tests/snapshot.test.mjs`
**Size:** ~110

**Files:**

- Create: `plugins/flows/scripts/snapshot.mjs`
- Create: `plugins/flows/tests/snapshot.test.mjs`

**Interfaces:**

- Produces: `node "<flow-root>/scripts/snapshot.mjs"`, no arguments, run anywhere inside a repository: prints one commit
  id whose tree is the working tree as it is, untracked files included, ignored files and nested repositories not.
  Outside
  a repository, or in one without a commit: one line on stderr, exit 1.

- [ ] **Step 1: Write the failing tests** in `snapshot.test.mjs`: each makes a scratch repository in `os.tmpdir()`, runs
      the script with `spawnSync`, and drops every `GIT_*` variable from the environment (the commit hook sets some).
  - `holds untracked files, files announced with git add -N, and changes`: `git show <id>:new.txt` gives the content;
    a deleted tracked file isn't in it; an ignored file isn't in it.
  - `leaves the index and the status as they were`: the index file's bytes and `git status --short` are the same.
  - `leaves out a worktree and an empty repository inside the checkout`: exit 0, neither is in `git ls-tree -r <id>`.
  - `holds a file with a space and an umlaut`: `Größe neu.txt`.
  - `holds a change of the same length made right after a commit`: write, commit and rewrite `a.txt` at the same length
    without a pause, take the snapshot 1.1 seconds later.
  - `covers the whole repository from a subfolder`
  - `works without a git identity`: `HOME` set to an empty folder and `GIT_CONFIG_NOSYSTEM=1`.
  - `says why it can't outside a repository and without a commit`: exit 1, one line on stderr.
- [ ] **Step 2: Run** `node --test plugins/flows/tests/snapshot.test.mjs`. Expected: all fail, no such script.
- [ ] **Step 3: Implement** the recipe tested on 2026-12-23, from the repository's root: copy the file
      `git rev-parse --git-path index` names to a temporary file and give the copy the original's file time (else git
      takes a change made in the same second for none, 12 of 12 runs); with `GIT_INDEX_FILE` set to it run `git add -u`,
      then
      `git ls-files -o --exclude-standard -z` without the entries that end in `/` into
      `git update-index --add -z --stdin`, then `git write-tree`; then `git commit-tree -p HEAD` with a fixed author and
      committer; delete the temporary file, also after an error. Node standard library only.
- [ ] **Step 4: Run** the tests, then `node scripts/test.mjs node`. Expected: all pass.
- [ ] **Step 5: Commit** `git commit -m "Add a script that saves the working tree with its new files"`

### Task 3: Move the rules into stage files, word for word

**Does:** The rules for planning, building, finishing and deciding move out of the flows into stage files, and a script proves that every line is still there.
**Delivers:** R1, R3
**Depends on:** Task 1
**Adds:** the stage files `planning.md`, `building.md`, `executing.md`, `finishing.md`, `deciding.md` and the file `supervised.md` in `plugins/flows/references/`; `fix.md` and `pr.md` in review-code's references; `evaluate.md` in design-feature's; the host token `review-host`; `docs/features/smaller-flows/compare-lines.mjs`; `docs/features/smaller-flows/old-rules.md`
**Size:** ~900

**Files:**

- Create: `plugins/flows/references/planning.md`
- Create: `plugins/flows/references/building.md`
- Create: `plugins/flows/references/executing.md`
- Create: `plugins/flows/references/finishing.md`
- Create: `plugins/flows/references/deciding.md`
- Create: `plugins/flows/references/supervised.md`
- Create: `plugins/flows/skills/review-code/references/fix.md`
- Create: `plugins/flows/skills/review-code/references/pr.md`
- Create: `plugins/flows/skills/design-feature/references/evaluate.md`
- Create: `docs/features/smaller-flows/compare-lines.mjs`
- Create: `docs/features/smaller-flows/old-rules.md`
- Modify: `plugins/flows/steps/run-rules.toml`
- Modify: `plugins/flows/steps/gate.toml`
- Modify: `plugins/flows/skills/fix/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `plugins/flows/skills/upgrade/SKILL.md`
- Modify: `plugins/flows/skills/design-feature/SKILL.md`
- Modify: `plugins/flows/skills/review-code/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/lenses.md`
- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.md`
- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.ts`
- Modify: `plugins/flows/README.md`
- Modify: `scripts/factory.test.mjs`
- Modify: `scripts/flows-uses.test.mjs`

**Interfaces:**

- Consumes: how a flow opens a stage file (Task 1).
- Produces, each with one opening line saying when to read it:

  | file           | holds                                             | opened by                                                     |
  | -------------- | ------------------------------------------------- | ------------------------------------------------------------- |
  | `planning.md`  | `before-you-write`, `plan-shape`, `plan-check`    | /design-feature, /refactor, /upgrade                          |
  | `building.md`  | `before-you-write`, `builder-brief`, `deviations` | /fix, /implement, /refactor, /upgrade, review-code's `fix.md` |
  | `executing.md` | `execute`                                         | /implement, /refactor, /upgrade, on the path with a plan      |
  | `finishing.md` | `call-conductor`, `finish`                        | the four build flows                                          |
  | `deciding.md`  | `decide`, `close`                                 | the four build flows, /review-code                            |

  In the main files stay: `worktree`, `one-task`, `seams`, every `[step: gate]`, and /implement's own `plan-check`.
  `[step: call-conductor]` also stays in /review-code's SKILL.md, because its Phase 2 can already offer `/fix`;
  `fix.md`, which holds its Phase 6, refers to that rule without pasting it. No file of /review-code names
  `finishing.md`, whose sections its audit file lacks. `pr.md` holds the whole paragraphs only a pull request needs
  (rows RC6-RC9, RC26, RC70, RC71). `evaluate.md` holds all of /design-feature's Phase 5; the pointer, the phase's
  comment and `[step: gate]` stay. The token `review-host` holds the adapter's three review paragraphs and the
  `uses` the `adapter` token carries today.

- [ ] **Step 1: Save today's built flows** outside the repository: a scratch `git worktree` of `ca1ae8ad`, `npm ci`,
      `npm run build:harnesses`, copy its `.claude-plugin/flows`, remove the worktree.
- [ ] **Step 2: Write `compare-lines.mjs <old flows> <new flows>`:** for each conductor, each non-blank line of the old
      SKILL.md, trimmed, that is in none of: the new SKILL.md, a file under its `references/`, a file under
      `<new flows>/references/` whose path one of those names, or, for a build flow, review-code's references. Prints
      `<conductor>:<old line number>: <line>`, exit 1 when there is any. Run on two copies of the old flows it prints
      nothing; with one line deleted from the second copy it prints that line.
- [ ] **Step 3: Make the two tests look in the new places.** `factory.test.mjs`, first test: each main file still has
      the
      four kinds, `· yes = `, `Only the user approves.`, `<flow-root>/references/supervised.md` and the gate step's new
      sentence; the rules that move are asserted once, on `supervised.md`. `flows-uses.test.mjs:119-123`: the fixture
      uses `{{review-host}}` in place of `[step: host]`. Run both; expected: they fail.
- [ ] **Step 4: Move the text.** Only these sentences change, each listed in `old-rules.md`:
  - `run-rules.toml`, in place of **Whose answer**: "**Only the user approves.** A run /factory started (the message
    says
    so, or flow.md has a `Supervised:` line under **Request**): read `<flow-root>/references/supervised.md` before
    anything else."
  - `supervised.md`: "the one exception to every rule in this file" becomes "the one exception to every rule of the
    flow".
    It also takes the last sentence of `gate.toml`'s record rule.
  - `gate.toml`: "or as **Whose answer** allows" becomes "or, in a supervised run, as `supervised.md` allows".
  - `lenses.md` gets `{{review-host}}` on a line of its own above **Briefs**; "the adapter" there becomes "the host's
    review wording above".
  - "the adapter" in review-code's SKILL.md ("runs forked") changes as in `lenses.md`.
  - Words such as "below" that point to a moved step name the stage file, and a relative link in moved text follows its
    new folder.
  - The adapter's three review paragraphs leave the flows that don't review: the comparison prints them for
    /design-feature, /research-feature, /evaluate, /learn, /audit-prompts and /explain, beside the changed sentences
    above.

  `old-rules.md` lists what no table row covers as `text: <first words>`.

- [ ] **Step 5: Run the flow checks,** then `node docs/features/smaller-flows/compare-lines.mjs <old>
.claude-plugin/flows`.
      Expected: it prints only lines Step 4 names or changes. Any other line goes back in. Also expected: each stage
      file is under
      19,000 characters (`wc -m .claude-plugin/flows/references/*.md`), and each conductor's phase table and `phases:`
      line are the same as before.
- [ ] **Step 6: Commit** `git commit -m "Move the rules for planning, building and finishing into stage files, unchanged"`

### Task 4: Shorter rules for the whole run

**Does:** The rules every flow opens with shrink to what a run needs, a run is found in any worktree, and the flow opens itself again after a compaction.
**Delivers:** R5, R7, R8
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~300

**Files:**

- Modify: `plugins/flows/steps/run-rules.toml`
- Modify: `plugins/flows/steps/state.toml`
- Modify: `plugins/flows/steps/start.toml`
- Modify: `plugins/flows/steps/gate.toml`
- Modify: `plugins/flows/steps/missing-piece.toml`
- Modify: `plugins/flows/steps/ground-code.toml`
- Modify: `plugins/flows/steps/prior-art.toml`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/learn/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/lenses.md`
- Delete: `plugins/flows/references/resource-index.md`
- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.md`
- Modify: `plugins/flows/README.md`
- Modify: `docs/features/smaller-flows/old-rules.md`

- [ ] **Step 1: Reword the seven steps and the adapter** by the rows of `rules-run.md`.
  - `run-rules.toml` starts with: "After a compaction, or on resume: open this file again, then the file its current
    phase names (flow.md's `phase:`, where the run keeps one; else the phase you were in), before you act." The
    old rule at its end goes, and so does the todo list (D8).
  - `missing-piece.toml` becomes a list of four lines (a pack file, web-mcp, Context7, a stack skill); the ping row
    goes, and the host
    security row moves to `lenses.md`.
- [ ] **Step 2: `start.toml` finds a run anywhere.** It keeps its cases and says instead of the three folders:
  - A run's folder is `docs/features/<slug>/` in any worktree `git worktree list` names; outside a repository, in the
    current folder. Of several copies the run's is the one worked on last: the file's time when git shows it as changed
    or
    untracked, else its last commit.
  - Without an argument, one open run in this worktree is resumed. When the only one lies in another worktree, or it has
    a
    `Supervised:` line, ask before taking it over: another session may be working on it.
  - /implement's "the same places, the newest copy" follows this wording.
- [ ] **Step 3: Delete `resource-index.md`** and its three mentions (`run-rules.toml`, `claude-code.md`, `README.md`).
      /learn loses its half-sentence about the host adapter's instruction-file review, which it no longer carries.
- [ ] **Step 4: Run the flow checks.** Expected lengths: /research-feature at most 17,900, /evaluate 14,700, /learn
      13,300, /audit-prompts 11,800, /explain 11,600.
- [ ] **Step 5: Commit** `git commit -m "Shorten the rules every flow opens with and find a run in any worktree"`

### Task 5: Shorter planning rules and /design-feature

**Does:** The planning rules and the two flows that end in a document get shorter.
**Delivers:** R1, R8
**Depends on:** Task 4
**Adds:** nothing new
**Size:** ~240

**Files:**

- Modify: `plugins/flows/steps/plan-shape.toml`
- Modify: `plugins/flows/steps/plan-check.toml`
- Modify: `plugins/flows/steps/seams.toml`
- Modify: `plugins/flows/skills/design-feature/SKILL.md`
- Modify: `plugins/flows/skills/design-feature/references/evaluate.md`
- Modify: `plugins/flows/skills/research-feature/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `docs/features/smaller-flows/old-rules.md`

- [ ] **Step 1: Reword the three steps** by the P, K and S rows of `rules-build.md`. `seams.toml` gives only the form of
      a
      seam line; /design-feature and /refactor say where it goes (error 1 in that report). `plan-shape.toml` describes
      the
      files check as Task 6 leaves it: plain paths compared with `git diff --numstat`.
- [ ] **Step 2: Reword /design-feature and /research-feature** by their rows (DF, RF) in `rules-design-conductors.md`, without
      DF65: `evaluate.md` keeps the two skill names it drops, or the build's check of used skills fails.
- [ ] **Step 3: Run the flow checks.** Expected: /design-feature at most 19,000; the tables put it near 18,500. Over it,
      stop and report `NEEDS_CONTEXT` with the length: what else leaves the file is not this task's call.
- [ ] **Step 4: Commit** `git commit -m "Shorten the planning rules and the two flows that end in a document"`

### Task 6: Shorter building rules, with four mistakes fixed

**Does:** The building rules get shorter, a task's files are compared with a real snapshot, an oversized task no longer stops the build, and four contradictions are put right.
**Delivers:** R1, R7, R9
**Depends on:** Task 2, Task 5
**Adds:** nothing new
**Size:** ~480

**Files:**

- Modify: `plugins/flows/steps/deviations.toml`
- Modify: `plugins/flows/steps/builder-brief.toml`
- Modify: `plugins/flows/steps/execute.toml`
- Modify: `plugins/flows/steps/one-task.toml`
- Modify: `plugins/flows/steps/worktree.toml`
- Modify: `plugins/flows/skills/fix/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `plugins/flows/skills/upgrade/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/lenses.md`
- Modify: `plugins/flows/skills/factory/references/stop-table.md`
- Modify: `docs/stop-table.md`
- Modify: `plugins/flows/references/build-template.md`
- Modify: `plugins/flows/references/flow-template.md`
- Modify: `plugins/flows/skills/review-code/references/audit-template.md`
- Modify: `docs/features/smaller-flows/old-rules.md`

**Interfaces:**

- Consumes: `snapshot.mjs` (Task 2).
- Produces: a task's line in the notes, `Task <N>: base <id>`, then `files clean` or `deviation`, then `size <n> of
~<N>`
  when it is more than twice as big.

- [ ] **Step 1: Reword the five steps** by the D, B, E, O and T rows of `rules-build.md`. What `deviations.toml` says
      only
      to an executor (the overrides of the two executing skills, **Review findings and reports**, copying the executor's
      rulings and deferred minors) moves to `execute.toml`: a one-task flow never opens it.
- [ ] **Step 2: The files check.** When a task starts, `node "<flow-root>/scripts/snapshot.mjs"` prints the base. When
      its
      code is done, run it again and `git -c core.quotePath=false diff --no-renames --numstat <base> <that second id>`:
      each path must be on the task's **Files** list, and the listed paths' lines are its size. The run's own record
      never counts (its folder under `docs/features/`, a review's file under `docs/audits/`), and neither does generated
      output. Files an older run's line lists as untracked at start don't count either. The
      comparison with **Adds:** stays, on `git diff <base> <second id>`.
- [ ] **Step 3: The size stop goes** (D13): out of the numbered deviation classes, both stop tables, and the lean lens's
      sentence about twice a task's `**Size:**`. An oversized task is noted on its line and as one line under
      **Rulings**,
      so Decide shows it once. /refactor's "eighth class" and "the other seven" become the seventh and six.
- [ ] **Step 4: Fix the four contradictions** (D17):
  - `/fix` Phase 5: the scratch worktree is a checkout of a snapshot taken now, nothing copied in by hand; the files go
    back with `git checkout <base> -- <files>`, which now holds files git didn't know then. A file the fix added is
    deleted.
  - `/fix` Phases 4 and 5: "The failure has to be the bug. A compile error counts only when it is the reported bug."
  - `/refactor` Phase 4: the characterization tests pass at once, which is what they are for, with
    `<!-- overrides superpowers/skills/test-driven-development/SKILL.md: "Test passes? You're testing existing behavior. Fix test." -->`.
  - `builder-brief.toml`'s brief clause gets: "Private names aren't deviations. Report a cleanup or idea outside the
    task
    as one line and don't do it." The coordinating session writes that line under **Parking lot**.
- [ ] **Step 5: Reword the four build flows** by their rows in `rules-build-conductors.md`, without F57, F59, I33, RF35, RF36 and U45: the
      lines that say what the review compares with stay, because the review won't share the session (Task 8).
- [ ] **Step 6: Templates, comments only:** the **Tasks** comment gives the new line, and "The user picks at Finish"
      becomes "at Decide". No heading and no phase key changes.
- [ ] **Step 7: Run the flow checks,** then `grep -rn "stash create\|deviations/size" plugins/flows/steps
plugins/flows/skills/fix plugins/flows/skills/factory docs/stop-table.md`. Expected: no hit; /fix, /implement,
      /refactor and /upgrade at most 19,000. The size stop and the four fixes are in `old-rules.md`.
- [ ] **Step 8: Commit** `git commit -m "Shorten the building rules and fix four that contradicted each other"`

### Task 7: Shorter rules for how a run ends

**Does:** Confirming decisions, the commits and handing over the pull request take fewer words.
**Delivers:** R1
**Depends on:** Task 6
**Adds:** nothing new
**Size:** ~110

**Files:**

- Modify: `plugins/flows/steps/decide.toml`
- Modify: `plugins/flows/steps/close.toml`
- Modify: `docs/features/smaller-flows/old-rules.md`

- [ ] **Step 1: Reword the two steps** by the D and C rows of `rules-run.md`. The user pushes and opens the pull request
      (D12); the run verdict stays (D8); "their hooks block it" goes (no such hook ships; E4 in that report).
- [ ] **Step 2: Run the flow checks.**
- [ ] **Step 3: Commit** `git commit -m "Shorten the rules for how a run ends"`

### Task 8: The review runs as an agent

**Does:** Inside another flow the review is an agent that only reports; your session settles the checks before it and fixes your picks after it.
**Delivers:** R4, R7
**Depends on:** Task 7
**Adds:** nothing new
**Size:** ~380

**Files:**

- Modify: `plugins/flows/steps/finish.toml`
- Modify: `plugins/flows/steps/call-conductor.toml`
- Modify: `plugins/flows/references/finishing.md`
- Modify: `plugins/flows/skills/review-code/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/fix.md`
- Modify: `plugins/flows/skills/review-code/references/pr.md`
- Modify: `plugins/flows/skills/review-code/references/lenses.md`
- Modify: `plugins/flows/skills/review-code/references/checks.md`
- Modify: `plugins/flows/skills/review-code/references/report.md`
- Modify: `plugins/flows/skills/review-code/references/docs.md`
- Modify: `plugins/flows/skills/review-code/references/harden-all.md`
- Modify: `plugins/flows/skills/fix/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `plugins/flows/skills/upgrade/SKILL.md`
- Modify: `docs/features/smaller-flows/old-rules.md`

**Interfaces:**

- Produces: what the review agent gets and returns. **Gets:** the target `branch`, flow.md and the sections that hold
  the intent (/fix: the cause under **Findings** and its `Picked:` line; /upgrade: the bump list and the break map;
  /refactor: the shape), the files **Artifacts** links, the check run (commands, commit, `git status --short`), what
  `interrogate` found, whether execution ran natively. **Returns:** the
  screen of `report.md`, the audit file's path, the claims the docs lens didn't check, and one of `verified`,
  `combined, not verified` or `question: <what it would ask>`.

- [ ] **Step 1: `finish.toml`, in this order:**
  1. Walkthrough, as today.
  2. Checks: the main session follows review-code's `checks.md`: a red one is settled with the user, then `interrogate`
     is
     offered when execution ran natively.
  3. Review: one fresh agent on {{model:strongest}} reads /review-code's SKILL.md and does its Phases 1, 3, 4 and 5 as
     "started by a flow". It changes no code and asks nobody: what it would ask, it returns as a `question`; the main
     session asks the user and starts it again with the answer.
  4. On `combined, not verified`, the main session starts one fresh agent for Phase 4, which writes the audit file and
     the
     screen again by `report.md` (D14).
  5. The main session shows the screen as it is and offers the every-claim pass when claims are left. When the user
     takes it, the main session adds the findings to the audit file under the next free numbers and builds the screen again
     by `report.md`. Then
     the picks, at a gate that continues the run's numbering, fixed by `fix.md`. The main session, never the agent,
     writes flow.md: the Verdict line, the audit file and, after the fixes, what was fixed under **Review**, each skipped lens with its reason under
     **Skipped**, so Decide asks about it as today, and `now:`.
  6. Learn, as today.
     "Without subagents:" the review isn't done, recorded as today.
- [ ] **Step 2: /review-code's SKILL.md.** "Called inline" becomes "Started by a flow", with what it gets and returns as
      above. Its "Without subagents" paragraph holds for a review the user started; an agent a flow started is itself
      the
      independent reader, goes on by `lenses.md`, and run-rules' "skipped, not replaced" doesn't apply to it. Started by
      the user, it still has all seven phases and both gates.
- [ ] **Step 3: `lenses.md`:** an agent that can't start agents runs the briefs itself one after another, the Lenses
      line
      says `combined`, and it returns its candidates unverified. Started by a flow, the tests lens takes at most five
      areas and
      lists the rest as not checked instead of asking.
- [ ] **Step 4: `fix.md` starts at the picks:** what `1,3`, `all fix`, `all` and `none` mean, and the `Picks:` line in
      the
      audit file; then the picks as `Fix <n>` tasks under `building.md`; parallel fixes check out the snapshot, which
      holds
      untracked files too, so nothing is copied by hand; one fresh agent checks the fixes, and its check is the one that
      counts (D10). `harden-all.md`'s "Re-run the pass" and its pointer to "the conductor's Phase 6" follow.
- [ ] **Step 5: Reword** `report.md`, `checks.md`, `docs.md`, `lenses.md`, `harden-all.md` and SKILL.md by their rows
      (RP, CK, DC, LN, HD, RC) in `rules-build-conductors.md`, `finish.toml` by the F rows of `rules-run.md` and
      `call-conductor.toml` by the C rows of `rules-build.md`. The sentences about a pull request inside SKILL.md's
      mixed paragraphs move to `pr.md`. Inside a flow, "Waiting on you" doesn't list the build's own decisions: Decide
      asks for
      them once (D9). A review the user starts keeps it. `docs.md` says when the every-claim pass runs now.
- [ ] **Step 6: The four build flows** keep their own intent line beside the pointer to `finishing.md`; "/review-code
      and
      /learn run inline" becomes only /learn, and /fix where `checks.md` or `fix.md` offers it.
- [ ] **Step 7: Run the flow checks.** Expected: /review-code at most 19,000. D4, D9, D10 and D14 are in `old-rules.md`.
- [ ] **Step 8: Commit** `git commit -m "Run the review as an agent when another flow starts it"`

### Task 9: The build refuses a file that is too long

**Does:** No flow file of ours can grow past 19,000 characters again, because the build then fails and names it.
**Delivers:** R1, R6
**Depends on:** Task 8
**Adds:** nothing new
**Size:** ~50

**Files:**

- Modify: `tools/harness-compiler/src/flows/compose.ts`
- Modify: `tools/harness-compiler/test/compose.test.ts`

- [ ] **Step 1: Change the tests.** The two budget tests become:
  - `checkBuilt: a composed file over 19,000 characters is a problem`: a conductor, a skill that is none, and a file
    under
    `references/`, each of 19,001 characters → one problem each, matching `/<file>: 19001 characters, over the limit of
19000/`.
  - `checkBuilt: 19,000 characters are fine, and an umlaut counts as one`: 19,000 times `ü` → no problem.
- [ ] **Step 2: Run** `node --test tools/harness-compiler/test/compose.test.ts`. Expected: both fail.
- [ ] **Step 3: Implement:** `const LIMIT = 19000` replaces `BUDGET`; the check covers every file in `composed.files`,
      as
      built.
- [ ] **Step 4: Run** the tests and the flow checks. Expected: pass. A file over the limit is shortened, never the limit
      raised.
- [ ] **Step 5: Commit** `git commit -m "Fail the build when a flow file is longer than 19,000 characters"`

### Task 10: Check that no rule was lost

**Does:** Agents that wrote none of the new text compare it with today's flows rule by rule, and what is missing goes back in.
**Delivers:** R2, R3
**Depends on:** Task 9
**Adds:** nothing new
**Size:** ~120

**Files:**

- Modify: `docs/features/smaller-flows/old-rules.md`
- Modify: `plugins/flows/steps/builder-brief.toml`
- Modify: `plugins/flows/steps/call-conductor.toml`
- Modify: `plugins/flows/steps/close.toml`
- Modify: `plugins/flows/steps/decide.toml`
- Modify: `plugins/flows/steps/deviations.toml`
- Modify: `plugins/flows/steps/execute.toml`
- Modify: `plugins/flows/steps/finish.toml`
- Modify: `plugins/flows/steps/gate.toml`
- Modify: `plugins/flows/steps/ground-code.toml`
- Modify: `plugins/flows/steps/missing-piece.toml`
- Modify: `plugins/flows/steps/one-task.toml`
- Modify: `plugins/flows/steps/plan-check.toml`
- Modify: `plugins/flows/steps/plan-shape.toml`
- Modify: `plugins/flows/steps/prior-art.toml`
- Modify: `plugins/flows/steps/run-rules.toml`
- Modify: `plugins/flows/steps/seams.toml`
- Modify: `plugins/flows/steps/start.toml`
- Modify: `plugins/flows/steps/state.toml`
- Modify: `plugins/flows/steps/worktree.toml`
- Modify: `plugins/flows/references/supervised.md`
- Modify: `plugins/flows/references/finishing.md`
- Modify: `plugins/flows/references/build-template.md`
- Modify: `plugins/flows/references/flow-template.md`
- Modify: `plugins/flows/skills/review-code/references/audit-template.md`
- Modify: `plugins/flows/skills/review-code/references/harden-all.md`
- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.md`
- Modify: `plugins/flows/skills/design-feature/SKILL.md`
- Modify: `plugins/flows/skills/design-feature/references/evaluate.md`
- Modify: `plugins/flows/skills/fix/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/learn/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `plugins/flows/skills/research-feature/SKILL.md`
- Modify: `plugins/flows/skills/upgrade/SKILL.md`
- Modify: `plugins/flows/skills/review-code/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/fix.md`
- Modify: `plugins/flows/skills/review-code/references/pr.md`
- Modify: `plugins/flows/skills/review-code/references/lenses.md`
- Modify: `plugins/flows/skills/review-code/references/checks.md`
- Modify: `plugins/flows/skills/review-code/references/report.md`
- Modify: `plugins/flows/skills/review-code/references/docs.md`

- [ ] **Step 1: Build today's flows** again as in Task 3 Step 1.
- [ ] **Step 2: Three fresh agents** on `opus`, none of which wrote or reviewed a task: one takes /fix, /implement,
      /refactor and /upgrade, one /review-code with its references, one the other flows. Each gets the old and the new
      built files, `old-rules.md` and the Design section's Decisions, reads the old text line by line, and reports each
      rule
      that is missing, weaker or changed and not on the list, with both places; plus, per flow, whether the phases, the
      `phases:` keys, the gates and the note headings are the same, and whether a run's notes from before the change
      still
      make sense to it.
- [ ] **Step 3: Put each lost rule back** in the source that owns it; of the files above, only those that need it
      change.
      The agent that found it checks it again.
- [ ] **Step 4: Run** `npm test`. Expected: passes, and the lengths Task 4 names still hold.
- [ ] **Step 5: Commit** `git commit -m "Put back the rules the shorter flows had lost"`

### Task 11: Write down how the flows work now

**Does:** The decision and the documentation say how the flows are put together now and why.
**Delivers:** R4
**Depends on:** Task 10
**Adds:** `docs/adr/0026-flows-open-stage-files.md`
**Size:** ~130

**Files:**

- Create: `docs/adr/0026-flows-open-stage-files.md`
- Modify: `docs/adr/0011-conductors-composed-from-flow-steps.md`
- Modify: `docs/adr/0005-agent-limits-and-models.md`
- Modify: `docs/components/flows.md`
- Modify: `plugins/flows/README.md`
- Modify: `GLOSSARY.md`

- [ ] **Step 1: ADR 0026:** why one file per flow no longer holds (four programs, 44,000 to 48,000 characters, what each
      one
      cuts, with the measured numbers from `limits.md`, its correction included), what was picked, what was turned down
      (only trimming, scripts for more steps, everything as an agent), and what it costs: a run reads one or two more
      files, and a pointer nobody follows loses its rules. Check that 0026 is still free on `origin/main`.
- [ ] **Step 2:** ADR 0011 gets a line pointing to it at "Every built conductor is self-contained". ADR 0005's table row
      gets a dated note: Claude Code lets an agent start agents three layers deep by default now.
- [ ] **Step 3: `docs/components/flows.md` and the README:** the stage files and which flow opens which, the pointer
      sentence and why it is fixed, the 19,000 limit, `snapshot.mjs`, the review agent and what happens where it can't
      start
      agents, and `supervised.md` as the home of **Whose answer** (`flows.md:149-153`). "every built SKILL.md carries
      all
      its rules" goes.
- [ ] **Step 4: Run** `npm test` and `npm run typecheck`. Expected: both pass.
- [ ] **Step 5: Commit** `git commit -m "Describe the stage files the flows open and why"`

### Task 12: The skill scan reads the stage files too

**Does:** The security scan reads the rules that moved into shared files again.
**Depends on:** Task 3
**Added:** 2026-12-23, by the user's decision at the end of the run, from the Parking lot.
**Adds:** one command in `scan-skills`
**Size:** ~10

**Files:**

- Modify: `package.json`
- Modify: `docs/components/ci.md`
- Modify: `.github/workflows/test.yml`

- [x] **Step 1:** `scan-skills` also runs `skill-scanner scan .claude-plugin/flows/references --lenient` with the same
      policy.
- [x] **Step 2:** A copy with a planted `curl … | bash` line fails it (exit 1, 3 high findings); the real files pass
      (exit 0).

## After the last task

1. `npm test`, `npm run typecheck`, and `npm run scan-skills` (needs `pipx`; without it, record it as not run).
2. **A copy to try,** beside the installed flows: copy `.claude-plugin/flows` to `~/.claude/skills/flows-next`, change
   `name` in its `.claude-plugin/plugin.json` to `flows-next` and take its `dependencies` out. Claude Code loads such a
   folder without an install (its docs, "Make a plugin load in every session"). Check with `claude plugin list` that it
   is there; if this machine's managed settings refuse it, use `claude --plugin-dir <the copy>`. The commands are then
   `/flows-next:fix` and so on; the installed `/flows:` ones stay. Tell the user how to start it, and that deleting the
   folder removes it. Whether an agent follows the shorter flows as well is not checked before that: say so.
