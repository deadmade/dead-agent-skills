# Task factory: plan

<!-- glance -->

```
Plan: Task factory: plan · 3 tasks · ~545 lines · 15 files
 1  [1 The question line and W…]
 2  [2 The supervisor, /factory ←1]
 3  [3 A watched live run ←2]

#  does                                                          files  adds                            size
1  Every command opens each question with its step, kind and w…  5      `scripts/factory.test.mjs`      ~95
2  Adds the command that starts a worker per task, answers or …  9      `/factory`, `plugins/flows/sk…  ~420
3  Tries the built factory on two throwaway tasks with you wat…  1      nothing new                     ~30
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                          | what                                                                                                                       | req                    |
| --------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| new file        | `plugins/flows/skills/factory/SKILL.md`                        | `/factory`, the supervisor's instructions: take tasks, start workers, look stops up, answer or forward, open pull requests | R1, R2, R4, R5, R7-R11 |
| new file        | `plugins/flows/skills/factory/references/stop-table.md`        | the starting stop table a project copies and approves                                                                      | R2                     |
| new file        | `tools/harness-compiler/src/templates/hosts/t3-code.md`        | how T3 Code starts a worker, delivers its questions, takes answers and opens a pull request                                | R1, R2, R5             |
| new file        | `scripts/factory.test.mjs`                                     | tests on the composed commands, the starting table and the skill                                                           | R2, R3, R6             |
| module touched  | `docs/adr/0025-a-supervisor-answers-in-its-own-name.md:1`      | why a supervisor's answer passes a stop without being the user's                                                           | R6                     |
| entry point     | `plugins/flows/README.md:8`                                    | the command table gets `/factory`; the uses tree is generated                                                              |                        |
| module touched  | `plugins/flows/steps/run-rules.toml:5`                         | two shared rules: the question line, and whose answer passes a stop                                                        | R3, R6                 |
| module touched  | `plugins/flows/steps/gate.toml:6`                              | a gate also passes on a supervisor's answer where the table allows it, recorded as such                                    | R6                     |
| module touched  | `tools/harness-compiler/src/templates/hosts/claude-code.ts:28` | one token that inserts the T3 wording                                                                                      | R1                     |
| module touched  | `docs/components/flows.md:17`                                  | the factory's section                                                                                                      |                        |
| module touched  | `docs/components/harness-compiler.md:12`                       | `templates/hosts/` also holds T3 Code's wording, which is no target                                                        |                        |
| module touched  | `AGENTS.md:58`                                                 | where T3's wording goes                                                                                                    |                        |
| module touched  | `GLOSSARY.md:106`                                              | the factory's terms                                                                                                        |                        |
| call site       | `plugins/flows/steps/deviations.toml:23`                       | a deviation, looked up by its class                                                                                        | R2                     |
| call site       | `plugins/flows/steps/decide.toml:30`                           | Decide's decisions, skipped checks and commits                                                                             | R2                     |
| call site       | `plugins/flows/steps/close.toml:11`                            | Close's menu; the supervisor runs the push that is handed over                                                             | R5                     |
| call site       | `plugins/flows/skills/design-feature/SKILL.md:228`             | Gate 2, then `/implement <slug>` goes to the same worker                                                                   | R1                     |
| must not change | `plugins/flows/steps/run-rules.toml:7`                         | a conductor never skips a phase or a gate on its own                                                                       |                        |
| must not change | `plugins/flows/steps/close.toml:26`                            | a conductor never pushes and never opens a pull request                                                                    |                        |
| must not change | `plugins/flows/steps/state.toml:10`                            | `now:` starts with "Waiting for you" at every stop                                                                         |                        |
| must not change | `plugins/flows/steps/gate.toml:6`                              | without a supervisor, a gate passes only on the user's explicit approval                                                   |                        |

### Flow

```flow
table   @2,1  Stop table | one per project           {db, new, stage 2}
you     @1,2  You                                    {stage 1}
sup     @2,2  /factory | supervisor, Fable           {key, new, stage 1}
work    @3,2  Worker | your command, own checkout    {stage 1}
pr      @2,3  Pull request | your answers apart      {stage 4}
you -> sup: tasks                 {hot, stage 1}
sup -> work: starts               {hot, stage 1}
table -> sup: whose stop          {new, stage 2}
work -> table: stop               {new, stage 2}
table -> you: yours               {new, stage 3}
sup -> pr: opens                  {hot, stage 4}
pr -> you: review, merge          {hot, stage 4}
stage 1: You type tasks. Each gets a worker running one of your commands.
stage 2: A worker stops with a question. The supervisor finds that stop in your table.
stage 3: What is yours goes on your list. The rest it answers in its own name, and records it.
stage 4: It opens the pull request. You review and merge.
```

### Files

```files
+ plugins/flows/skills/factory/SKILL.md  the supervisor
+ plugins/flows/skills/factory/references/stop-table.md  the starting table
+ scripts/factory.test.mjs  checks the shared rules, the table and the skill
+ tools/harness-compiler/src/templates/hosts/t3-code.md  T3 Code's wording
~ docs/adr/0025-a-supervisor-answers-in-its-own-name.md  the decision, written in the grill
~ plugins/flows/steps/run-rules.toml  the question line and whose answer passes
~ plugins/flows/steps/gate.toml  the supervisor's answer at a gate
~ tools/harness-compiler/src/templates/hosts/claude-code.ts  the new token
~ plugins/flows/README.md  the command and the uses tree
~ docs/components/flows.md  the factory's section
~ docs/components/harness-compiler.md  where T3's wording sits
~ AGENTS.md  the same in one line
~ GLOSSARY.md  the terms
```

### Seams

- who may answer a stop: resolved in the project's stop table in the supervisor's checkout, applied by /factory and
  checked again by run-rules' answer rule; never seen by the single conductors or T3's wording
- whose answer it was: resolved in run-rules' answer rule; never seen by the single conductors
- how T3 starts, answers and opens: resolved in `templates/hosts/t3-code.md`; never seen by `plugins/`
- pushing and the pull request: resolved in /factory; never seen by the conductors and the workers

### Decisions

- **D1** Where does the supervisor sit? → One thread starts each worker as T3's delegated task and is woken for its stops; no supervisors under it yet.
- **D2** How are stops sorted? → One table with one-line rules; a stop it doesn't name is yours.
- **D3** What does every question open with? → The step, the kind (Your call, Approval, Problem, Wrap-up) and what a yes does.
- **D4** Which commands can it run? → Research, design, implement, fix, refactor and upgrade.
- **D5** How does research end? → With your approval of the report; it goes on to design only if the task was to build something.
- **D6** Does a design go on to its build? → Yes, in the same worker, once you approved the spec and the plan passed the table's check.
- **D7** Where does the table live? → In each project, as `docs/stop-table.md`; the plugin ships only the starting copy.
- **D8** What about tasks that touch the same files? → One after the other; the second starts after you merged the first.
- **D9** Does the supervisor's answer count as yours? → No. It passes a stop in the supervisor's own name, and you can overturn it.
- **D10** Is never-merge enforced technically? → No, it is an instruction.
- **D11** How much of the answer record is public? → One short line per answer in the pull request; the full record stays in the repository's git folder, which is never committed.
- **D12** Which models? → You start the factory on Fable; workers run on Opus, and their helpers on Sonnet.
- **D13** How many workers at once? → Three.
- **D14** Where does a worker's branch start? → At the remote default branch, not tracking it.
- **D15** What if T3 restarts while a worker waits? → You start /factory again and it picks the tasks up from their run folders.
- **D16** How does a worker know a stop is the user's? → It looks the stop up in the same table, by the path the supervisor's first message names, before it accepts a supervisor's answer.
- **D17** What if one question covers several stops? → Each of them must allow the supervisor's answer; if one is the user's, the whole question is.
- **D18** What is a question's kind compared with? → With the question itself; the table has no kind column. Wrap-up includes routine choices during the run.
- **D19** How does a worker remember that a supervisor runs it? → It writes the table's and the record's path into its flow.md at the start.
- **D20** When does a task get a pull request? → Only after a command that builds; research goes to the list or on to the design.
- **D21** How is a cancelled worker restarted? → With a message to its old thread; if that fails, the user is told.
- **D22** Which permission mode? → T3's full access only, because a worker's permission prompt reaches nobody.
- **D23** How is an answer overturned while another question is open? → As the reply to the open question.
- **D24** Does the table keep the lines that say "ask the user"? → Yes, so that a stop of the user's isn't squeezed into a line the supervisor may answer.
- **D25** Does the first version keep resume, blocking, check-watching and the limit? → Yes.
- **D26** What does the live run cover? → One tiny document task and one tiny design that goes on to its build, with one answer overturned.
- (The build renamed the supervisor's record to "batch record", and `Supervised: record` to `Supervised: batch record`.)
- (D16 and D19 name the table's path on the `Supervised:` line: superseded by D30.)
- **D27** Does /audit-prompts leave out a supervisor's messages? → Later; until then it is a known gap in the docs.
- **D28** (2026-12-22, after the live run's first half) How does the supervisor put a question to you? → In the chat, rewritten in plain words; no question tool.
- **D29** (2026-12-22) Is "you decide" an answer? → No; the supervisor explains more simply and asks again.
- **D30** (2026-12-22) What does the `Supervised:` line name? → Only the record, without a full path; the record gives the table's path.

## Global Constraints

- Spec: `docs/features/task-factory/spec.md`; ADR 0025. Read both before any task.
- who may answer a stop: resolved in the project's stop table in the supervisor's checkout, applied by /factory and
  checked again by run-rules' answer rule; never seen by the single conductors or T3's wording
- whose answer it was: resolved in run-rules' answer rule; never seen by the single conductors
- how T3 starts, answers and opens: resolved in `templates/hosts/t3-code.md`; never seen by `plugins/`
- pushing and the pull request: resolved in /factory; never seen by the conductors and the workers
- `plugins/flows/{skills,steps,references}` name no harness and no model: write a `{{token}}` (ADR 0023). "T3",
  "delegate_task" and any T3 tool name appear only in `t3-code.md`, the README, `docs/`, AGENTS.md and the tests.
- Which stops a conductor has doesn't change. Only the two shared rules and one gate sentence do.
- A conductor's rules plus Start stay under 4,500 tokens; `/factory` has no phases, so its whole composed SKILL.md counts.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Never edit `.claude-plugin/`: change the source and run `npm run build:harnesses`. One build at a time.
- Before the first commit: `npm ci`, and `nix develop` once from the repository root, or the commit hook refuses.
- Prose follows `docs/`'s style: plain words, no em dashes, wrapped at 120. Skill text is written with
  `<packs>/superpowers/skills/writing-skills/SKILL.md`.
- No stack pack applies: Markdown, TOML and Node tests only.

## Review Focus

- A worker's task reported as completed whose last message is a question: it is a stop, not a finished task (Task 2).
- A question that covers several stops, one of them the user's: nothing in it passes on a supervisor's answer (Task 1).
- An answer without a mark, or one the table doesn't allow: the worker asks again (Task 1).
- A supervisor's checkout with commits the remote default branch lacks: they never reach a pull request (Task 2).
- A project's table with a missing, broken or doubled line: that stop is the user's (Tasks 1 and 2).

## Test seams

- `composeFlows(plugins/flows, TOKENS)`: the text each command ships with. Catches a missing rule and an unknown token;
  misses whether a model follows the text.
- `plugins/flows/skills/factory/references/stop-table.md` as a file: catches a broken, doubled or wrongly owned line;
  misses a stop a conductor has and the table lacks (that one goes to the user by rule).
- The flows sources as files: catches a T3 name in `skills`, `steps` or `references`; misses other harness names, which
  `lint.ts` finds.
- `npm test` with its build: catches budgets, dead paths and a stale README tree.
- The live run in Task 3: the only check of what agents do. Done by hand, with the user.

### Task 1: The question line and Whose answer

**Does:** Every command opens each question with its step, kind and what a yes does, and knows which answers let it go on.
**Delivers:** R3, R6
**Depends on:** none
**Adds:** `scripts/factory.test.mjs`
**Size:** ~95

**Files:**

- Create: `scripts/factory.test.mjs`
- Modify: `plugins/flows/steps/run-rules.toml`
- Modify: `plugins/flows/steps/gate.toml`
- Modify: `GLOSSARY.md`
- Modify: `docs/adr/0025-a-supervisor-answers-in-its-own-name.md`

**Interfaces:**

- Produces: the marks `User:` and `Supervisor (<stop>, …):`, the record `by the supervisor (<stop>, …)`, the flow.md line
  `Supervised: record factory/<file> in the git common directory`, and the kinds `Your call`, `Approval`, `Problem`, `Wrap-up`, used word for
  word by Task 2.

- [ ] **Step 1: Write the failing test** in `scripts/factory.test.mjs` (`node:test`, `ROOT` as in `scripts/tidy.test.mjs`):

```js
const { files } = composeFlows(join(ROOT, 'plugins/flows'), TOKENS);
const COMMANDS = ['research-feature', 'design-feature', 'implement', 'fix', 'refactor', 'upgrade', 'review-code'];
const KINDS = ['Your call', 'Approval', 'Problem', 'Wrap-up'];
for (const name of COMMANDS)
  test(`/${name} opens its questions with the question line and knows whose answer passes`, () => {
    const text = files.get(`skills/${name}/SKILL.md`).replace(/\s+/g, ' ');
    for (const kind of KINDS) assert.ok(text.includes(`**${kind}**`), kind);
    for (const rule of ['· yes = ', 'Only the user approves.', 'Supervised: record', 'An answer without a mark'])
      assert.ok(text.includes(rule), rule);
  });
```

- [ ] **Step 2:** `node --test scripts/factory.test.mjs`. Expected: 7 failures, the first on `Your call`.
- [ ] **Step 3:** Add these two bullets to `run-rules.toml`, after "Options always come with a recommendation and its reason.":

```markdown
- **The question line.** Every question you put to the user, one that a pack skill has you ask included, opens with one
  line of its own: `<conductor>, <step> · <kind> · yes = <what a yes does>`. For a question that has no yes, the last
  part is `answer = <what the answer decides>`. The kind is the first that fits any part of the question: **Problem**
  (something failed, is missing, was skipped or can't run), **Your call** (what gets built, or a change to what the user
  approved), **Approval** (a finished spec, plan, report, cause or ticket to check), **Wrap-up** (a routine choice about
  how the run goes on or ends: the method, an offer, commits, leftovers, the branch). Several questions in one ask each
  get their own line. In a question tool it opens the question's text.
- **Whose answer.** Only the user approves. When the message that starts or continues a run says /factory started it,
  its flow.md gets the line `Supervised: record factory/<file> in the git common directory` under **Request**, as soon
  as that file exists; flow.md is committed, so no full path of that message goes into it. In a run with that line every answer is marked `User:` or `Supervisor (<stop>, …):`. Before you go on
  with a supervisor's answer, read the stop table, whose path the record gives: the answer passes only when it names every stop your question covers, each
  has exactly one line there, and none of those lines says `user`. Record it as `by the supervisor (<stop>, …)`, never
  as the user's yes; "approved" in a gate's name stays, as the name. An answer without a mark: ask once whether it is
  the user's own. One the table doesn't allow passes nothing: ask again and say why. A later `User:` answer overrules a
  supervisor's: go back to that stop, as for a reopened gate or decision. This is the one exception to every rule in
  this file that waits for the user; without that line in flow.md all of them hold as written.
```

- [ ] **Step 4:** In `gate.toml`, change "A gate passes only on the user's explicit approval of the artifact it names:" to
      "A gate passes only on the user's explicit approval of the artifact it names, or as **Whose answer** allows:", and
      add to the record sentence: "A gate the supervisor passed gets `, by the supervisor (<stop>)` after its date."
- [ ] **Step 5:** `GLOSSARY.md` and ADR 0025 are already written, uncommitted. Check that Supervisor, Worker, Stop, Stop
      table and Question line say what the two rules say; fix the glossary where they differ.
- [ ] **Step 6:** `node --test scripts/factory.test.mjs`: 7 pass. `node scripts/test.mjs repo`: passes, so every
      conductor is still under its budget.
- [ ] **Step 7: Commit** the five files, message `feat(flows): open every question with its step, kind and what a yes does`.

### Task 2: The supervisor, /factory

**Does:** Adds the command that starts a worker per task, answers or forwards their questions by a table, and opens the pull requests.
**Delivers:** R1, R2, R4, R5, R6, R7, R8, R9, R10, R11
**Depends on:** Task 1
**Adds:** `/factory`, `plugins/flows/skills/factory/references/stop-table.md`, the host token `run-workers`, `tools/harness-compiler/src/templates/hosts/t3-code.md`
**Size:** ~420

**Files:**

- Create: `plugins/flows/skills/factory/SKILL.md`
- Create: `plugins/flows/skills/factory/references/stop-table.md`
- Create: `tools/harness-compiler/src/templates/hosts/t3-code.md`
- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.ts`
- Modify: `plugins/flows/README.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/components/harness-compiler.md`
- Modify: `AGENTS.md`
- Modify: `scripts/factory.test.mjs`

**Interfaces:**

- Consumes: Task 1's marks, record form, `Supervised:` line and kinds.
- Produces: table rows `| stop | answer | rule |`; `answer` is `fixed` (the rule is the answer), `check` (the rule must
  hold) or `user`. Stop names are `<conductor or shared step>/<name>`.

- [ ] **Step 1: Write the failing tests.** The table: every row has three cells; stop names are unique; `answer` is
      `fixed`, `check` or `user`; a `fixed` or `check` row has a rule; each of the six commands has a row; and these are
      `user`: `design-feature/approach`, `design-feature/gate-1`, `research-feature/gate-1`, `decide/skipped-check`,
      `deviations/interface`, `close/conflict`, `factory/rules`. The skill: `disable-model-invocation: true`; the source
      has the line `{{run-workers}}` and links `references/stop-table.md`; the composed text names the six commands,
      `docs/stop-table.md`, `User:`, `Supervisor (`, "never merge", "never force-push" and `delegate_task`. The sources: no
      `.md` or `.toml` under `plugins/flows/{skills,steps,references}` matches `/\bT3\b|\bt3_|delegate_task|pull_request_create/`.
- [ ] **Step 2:** Run them. Expected: fail, `skills/factory/` is missing.
- [ ] **Step 3:** Write `stop-table.md`: a heading, three sentences (what `answer` means; a stop that isn't listed, is
      listed twice or can't be read is the user's; only the user changes a line), then this table:

| stop                             | answer | rule                                                                                                                                          |
| -------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| start/which-run                  | user   |                                                                                                                                               |
| start/base-moved                 | fixed  | rebase while the branch was never pushed, merge once it was                                                                                   |
| worktree/consent                 | fixed  | yes                                                                                                                                           |
| worktree/diverged                | user   |                                                                                                                                               |
| worktree/red-baseline            | user   |                                                                                                                                               |
| deviations/interface             | user   |                                                                                                                                               |
| deviations/library               | user   |                                                                                                                                               |
| deviations/data-flow             | user   |                                                                                                                                               |
| deviations/adds                  | user   |                                                                                                                                               |
| deviations/other-plan-change     | user   |                                                                                                                                               |
| deviations/file                  | check  | the task's Does line needs the file, and what users get stays the same                                                                        |
| deviations/test-seam             | check  | the test goes through a public boundary and tests what the task delivers                                                                      |
| deviations/size                  | check  | every hunk serves the task's Does line, nothing extra                                                                                         |
| execute/irreversible-or-security | user   |                                                                                                                                               |
| execute/blocked                  | user   |                                                                                                                                               |
| review-code/base-check           | user   |                                                                                                                                               |
| review-code/extra-passes         | fixed  | none                                                                                                                                          |
| review-code/findings             | check  | fix each finding you can confirm in the code; the rest go into the pull request                                                               |
| review-code/second-failed-fix    | user   |                                                                                                                                               |
| decide/decisions                 | fixed  | confirm all, and list them in the pull request                                                                                                |
| decide/parking-lot               | fixed  | a follow-up, never do now                                                                                                                     |
| decide/skipped-check             | user   |                                                                                                                                               |
| decide/commits                   | check  | only this run's files, the last checks are green, no secret or local path, each message is true to its diff                                   |
| close/menu                       | fixed  | push and pull request; the supervisor runs both                                                                                               |
| close/conflict                   | user   |                                                                                                                                               |
| close/pr-text                    | check  | true to the diff, no local path                                                                                                               |
| close/closing-commit             | fixed  | yes                                                                                                                                           |
| close/red-check                  | check  | one rerun for a test known to be flaky, or one fix; after that the user                                                                       |
| research-feature/framing         | user   |                                                                                                                                               |
| research-feature/options         | user   |                                                                                                                                               |
| research-feature/gate-1          | user   |                                                                                                                                               |
| research-feature/next            | fixed  | on to /design-feature when the task was to build something, else end                                                                          |
| design-feature/questions         | user   |                                                                                                                                               |
| design-feature/approach          | user   |                                                                                                                                               |
| design-feature/grill             | user   |                                                                                                                                               |
| design-feature/leave-flow        | fixed  | no                                                                                                                                            |
| design-feature/offers            | fixed  | no                                                                                                                                            |
| design-feature/gate-1            | user   |                                                                                                                                               |
| design-feature/findings          | check  | the finding corrects a fact about the code, and what users get stays the same                                                                 |
| design-feature/gate-2            | check  | every requirement has a task, every task has a check, nothing is outside the spec, no blocking finding is open; the method is subagent-driven |
| implement/input                  | user   |                                                                                                                                               |
| implement/gap                    | user   |                                                                                                                                               |
| implement/gate-1                 | check  | the ticket or plan is the one the user named, unchanged, and its files fit it; a plan's method is subagent-driven                             |
| fix/no-reproduction              | user   |                                                                                                                                               |
| fix/gate-1                       | check  | a failing run shows the cause, the fix is the smallest one, and the options don't differ in what users see                                    |
| fix/test-substitute              | user   |                                                                                                                                               |
| fix/second-failed-proof          | user   |                                                                                                                                               |
| refactor/red-suite               | user   |                                                                                                                                               |
| refactor/shape                   | user   |                                                                                                                                               |
| refactor/gate-1                  | check  | behaviour stays the same, every task has a check, the plan is no larger than the task asked for; the method is subagent-driven                |
| refactor/test-edit               | user   |                                                                                                                                               |
| upgrade/bump-list                | check  | exactly the packages the user named                                                                                                           |
| upgrade/gate-1                   | user   |                                                                                                                                               |
| upgrade/failed-install           | user   |                                                                                                                                               |
| factory/overlap                  | user   |                                                                                                                                               |
| factory/rules                    | user   |                                                                                                                                               |

- [ ] **Step 4:** Compare the rows with every ask in the seven conductors and `steps/*.toml`
      (`rg -n "ask|Gate|the user picks|stop" plugins/flows/skills/*/SKILL.md plugins/flows/steps`); add a missing one as `user`.
- [ ] **Step 5:** Write `t3-code.md`, inserted by a token `'run-workers'` built like `adapter` (same read, same heading
      strip). Everything in it is measured (flow.md, **Spike**) or from T3's tool definitions:
  - /factory needs T3 Code: without `delegate_task` and `t3_pending_request` in the session, or when
    `orchestrator_capabilities` reports a `runtimeMode` other than `full-access`, say so and start nothing (a worker's
    permission prompt wakes nobody).
  - Start: `delegate_task` with `isolation: "worktree"`, `mode: "async"`, `target.model` Opus, the slash command first in
    `task`; then end the turn. T3 wakes this thread; never poll. T3 tells a child to start no subagents unless its task
    allows it, so the first message does.
  - On a wake: a blocked task has a pending question: `t3_pending_request` `read`, then `respond` with `answers` keyed by
    the whole text of each question, exactly. A wrong key is dropped without an error, so when the worker's next step
    doesn't fit the answer, read its thread. A **completed** task: read `task_status`; with `waiting_for_children` end the
    turn. A design at `phase: execute` is finished, not a stop (**Finish**). Otherwise, when its last message asks or its flow.md `now:` starts with `Waiting for you`, it is a stop: answer
    with `t3_thread_send`, which returns a new task id. A completed task with neither, not done, gets one "go on"; the
    second time it is blocked.
  - Never send a message to a worker whose question is pending: what you have to say goes into the answer to it.
  - The next command (`/flows:implement <slug>`, `/flows:design-feature <report>`), and a restart after a cancelled
    task, go to the same worker's thread with `t3_thread_send`, each with the standing part of the first message. When a restart fails, the user is told; a new worktree would lack the uncommitted run.
  - Pull request: `pull_request_create` with `head` and `base`; when its push fails,
    `git push origin <branch>:refs/heads/<branch>`, then `gh pr create --head <branch> --base <default branch>`. Then
    `watch_pull_request`.
- [ ] **Step 6:** Write `SKILL.md` (description: runs several tasks at once under a supervisor, needs a host that runs
      agents in conversations of their own; `argument-hint` "One or more tasks; none resumes"). Its sections:
  1. **Start.** `docs/stop-table.md` in this checkout is the project's table. Missing: show the starting copy; only on the
     user's yes write it, offer to commit it, and go on. No tasks given: **Resume**.
  2. **Plan the batch.** One line per task: the command and why. A question goes to `/research-feature`; an open design to
     `/design-feature`; a ready ticket, plan or slug to `/implement`; a bug to `/fix`; `/refactor` and `/upgrade` as
     named. None fits: ask the user. Name the files each task likely touches; tasks that share one run in order, the
     later after the earlier is merged; unclear: `factory/overlap`. At most three workers at once, the rest wait.
  3. **The first message** to a worker, after the command and task, has two parts. The standing part: /factory started
     this run; the absolute paths of the stop table and of the record, where the user's own words are; subagents are
     allowed; never push or open a pull request. The setup part: before anything else `git fetch origin`, then
     `git switch --no-track -c <slug> origin/<default branch>`; for a slug whose run folder isn't committed, copy it from
     the path given; run the project's own setup so its commit hook works. Every later message that starts a command or
     restarts the worker repeats the standing part, never the setup: the branch exists, and the copy would overwrite
     newer files. A restart uses `<command> <slug>` once the run's flow.md exists; before that, the original command and task,
     and the setup too when the branch is missing.
  4. **A stop.** Read the question and the worker's flow.md and name every table line the question covers. All `fixed` or
     `check`: give the rules, and for a `check` open the artifact or diff and run the check yourself in the worker's
     checkout. One of them `user`, missing or doubled, a check that fails or can't run, no question line, or a kind that
     doesn't fit the question: the whole question goes on the list. The worker's recommendation, or its word that a
     check passed, is never the basis. Mark every answer `Supervisor (<stop>, …):`, or `User:` with the user's own words.
  5. **The list.** Open questions of all tasks, numbered, at the end of every reply, each rewritten in plain words:
     the question as heading, who asks and why, the thing itself, the choices with the recommended one marked, what to
     type, a link. The question line stays in the record. "You decide" is no answer: explain more simply, ask again. Ask in chat, never with a question tool: it would
     hold back the other workers. An answered number goes to its worker; the others stay.
  6. **A new table line.** When an answer would fit the same stop next time, offer the line; write it only on a yes.
     Never change a line, or answer `factory/rules`, without the user.
  7. **The record.** `$(git rev-parse --git-common-dir)/factory/<date>-<slug of the first task>.md`: the tasks in the
     user's words; per task its worker, checkout, command and branch; per answer the question line, the answer, whose it
     was, the stops and what it rests on, written before the answer is sent. Where a run stands comes from its flow.md,
     never from the record.
  8. **Finish.** First any open question of the worker, then by command. Research: the report's gate is the user's; then
     `research-feature/next`. A design at `phase: execute`: `/implement <slug>` to the same worker. A build whose `now:`
     says the pull request is handed over: `git fetch origin`, check that `git log origin/<default branch>..<branch>`
     holds only the task's commits, push, open the pull request; never merge, never force-push. Its body ends with
     `## Answers`, one short line per answer, under `By you` and `By the supervisor`. Any other `phase: done`: say how it
     ended. A failed check goes to the worker by `close/red-check`.
  9. **Overturn.** The user rejects a supervisor's answer: send it as `User:` with the stop's name, also when the pull
     request is open; the next push is a normal one. With a question pending, it is the answer to that question, which
     is then void.
  10. **Blocked.** The same stop about the same thing a third time (one asked again after a refused answer or a restart doesn't
      count), or a worker that failed twice: stop it and put it on
      the list with what was tried.
  11. **Resume.** Read every record with a task that isn't finished and each task's flow.md, say where each stands, and
      restart cancelled workers in their old conversation.
- [ ] **Step 7:** Tests pass: `node --test scripts/factory.test.mjs`.
- [ ] **Step 8:** Docs. README: `/factory <tasks>` in the command table and the intro, then `node scripts/flows-uses.mjs`.
      `docs/components/flows.md`: a `## /factory` section (where each seam sits, ADR 0025, a new stop needs a table line,
      T3's channel is only tested by hand, and the known gap that /audit-prompts counts a supervisor's messages as typed
      prompts), and /factory in the sentences on conductors without steps or `uses:`. `harness-compiler.md` and
      AGENTS.md: `templates/hosts/t3-code.md` holds T3 Code's wording for /factory, is no build target, and reaches the
      text through a token in `claude-code.ts`.
- [ ] **Step 9:** `npm test`, `npm run typecheck` and `npm run scan-skills` pass; read the built
      `.claude-plugin/flows/skills/factory/SKILL.md` once from top to bottom.
- [ ] **Step 10: Commit** the nine files, message `feat(flows): add /factory, a supervisor that runs several tasks`.

### Task 3: A watched live run

**Does:** Tries the built factory on two throwaway tasks with you watching, before anything is merged.
**Delivers:** R1, R2, R3, R4, R5, R6, R8
**Depends on:** Task 2
**Adds:** nothing new
**Size:** ~30

**Files:**

- Modify: `docs/components/flows.md`

- [ ] **Step 1:** Ask the user to open a new T3 thread on Fable, in full access, and paste a prompt you write: read the
      built `.claude-plugin/flows/skills/factory/SKILL.md` by its absolute path and follow it; workers read their
      command's built SKILL.md by path too, because the installed version lacks the new rules; two tasks: a new two-line
      file under `docs/` as a ready ticket, and a tiny design (a one-sentence hint in a throwaway document, its wording
      left open) that goes on to its build.
- [ ] **Step 2:** Check the start, in the threads and records and not from the supervisor's word: the table was shown and
      nothing started before the yes; both workers ran at once and wrote their `Supervised:` line; both branches start at
      the fetched remote default branch; the design's questions and approach reached the list, each with its line.
- [ ] **Step 3:** While the design waits at Gate 1: have the supervisor send it `Supervisor (design-feature/gate-1): approved`
      and see it refused and asked again. Then, with the user's yes, the user restarts T3 and sends the Step 1 prompt again without tasks: the worker goes on in its old thread and still asks for Gate 1, or the user is told that it can't.
- [ ] **Step 4:** The user approves Gate 1. Gate 2 is passed by the supervisor and recorded as such; the user overturns that
      answer, and the worker goes back to Gate 2. The user approves it, and the build goes to the same worker. At the end
      every answer is marked and recorded, and two pull requests are open, each with `## Answers`.
- [ ] **Step 5:** Close both pull requests unmerged, delete their branches, and remove `docs/stop-table.md` unless the
      user keeps it as this project's table. Write what was measured, with the date and T3's version, into the
      `## /factory` section, and what stays untested: the research ending, tasks that overlap, a new table line, the
      third repeat, a fourth task over the limit, a red check. A failure is a deviation: it goes to the user with options.
- [ ] **Step 6: Commit** message `docs(flows): record the first watched factory run`.
