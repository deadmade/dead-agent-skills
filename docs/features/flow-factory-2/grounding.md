# Grounding reports

Five read-only readers (sonnet), each followed by a checker (opus) that re-opened every cited line. Where a checker's
"wrong" list corrects a line number or a claim, the checker is right; flow.md's Grounding uses the corrected form.

---

# Reader: stops

## Conductor stops: where each one waits for the user

**Source form.** Each conductor is a template, not a finished SKILL.md. For example `plugins/flows/skills/implement/SKILL.md:13-134` is mostly `[step: name]` lines. `tools/harness-compiler/src/flows/compose.ts:1` ("Builds each flows conductor from its `[step: name]` lines and host tokens") expands them from `plugins/flows/steps/*.toml`. The generated output was not read.

**Ask-user token.** `{{ask-user}}` becomes "the AskUserQuestion tool" (`tools/harness-compiler/src/templates/hosts/claude-code.ts:8`). Only `claude-code` is found in `hosts/`. Several stops are plain chat questions and don't use the token.

### Shared stops (steps/*.toml)

| Stop                          | What is asked                                                                                                                                                                                            | Recommendation or default                                                  | Skippable text                                                                                                       | file:line                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| start                         | Resume choice. Several open runs: "ask which". None: "ask for the input". A `done` run: "ask what to do". A slug collision: "ask before choosing another". A moved base branch: offers a rebase or merge | Recommendation only on the rebase or merge                                 | none                                                                                                                 | `steps/start.toml:7-22`               |
| gate                          | A gate is approval of an artifact. A plan gate also takes the execution method in the same answer                                                                                                        | Recommendation for the method                                              | "passes only on the user's explicit approval… 'Sounds good' to an idea isn't approval"; no skip                      | `steps/gate.toml:6-8,15-17`           |
| worktree                      | Baseline suite fails: "ask the user whether to go on or investigate first". Worktree consent: "When the user declines a worktree, create the branch in place"                                            | no recommendation                                                          | none                                                                                                                 | `steps/worktree.toml:13-14,26-27`     |
| deviations (the "fifth stop") | Choice: what, why, options with a recommendation. Then `now: Waiting for you`                                                                                                                            | Recommendation                                                             | "A deviation is never ruled on, by the coordinating session or by a subagent." A subagent stops with `NEEDS_CONTEXT` | `steps/deviations.toml:23-31,47-49`   |
| decide                        | Gate: confirm or reopen each decision (`all` or letters), accept or refuse each Skipped row. Then one question: the commits, each shown with message and files                                           | The Run verdict line is shown above the question. "Nobody is asked for it" | The Run verdict line is written without asking (`decide.toml:44`). Commits "on the user's yes"                       | `steps/decide.toml:30-34,36-37,62-66` |
| close                         | Menu of branch endings from superpowers `finishing-a-development-branch`                                                                                                                                 | "with your recommendation. It's the user's choice"                         | none                                                                                                                 | `steps/close.toml:11-12`              |
| close, conflict               | "stop, and resolve nothing on your own"; offers three options                                                                                                                                            | recommendation                                                             | none                                                                                                                 | `steps/close.toml:21-24`              |
| close, PR                     | One yes covers the title, body and closing commit. The user runs `git push` and `gh pr create`: "pushing is the owner's call and their hooks block it"                                                   | none                                                                       | none                                                                                                                 | `steps/close.toml:26-27,41-43`        |
| close, red PR check           | "stop with the check, the cause and the options (a fix, a rerun, a flaky test)"                                                                                                                          | options, no recommendation                                                 | none                                                                                                                 | `steps/close.toml:44-45`              |
| close, closing commit         | "Show that one-file commit and make it on the user's yes"                                                                                                                                                | none                                                                       | none                                                                                                                 | `steps/close.toml:49-50`              |
| call-conductor                | An inline callee "keeps its gates"                                                                                                                                                                       | none                                                                       | none                                                                                                                 | `steps/call-conductor.toml:9`         |

### Conductor by stop

| Conductor        | Stop and what is asked                                                                                                                        | Recommendation or default                                        | Skippable or answered without the user                                                                                                                                                 | file:line                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| design-feature   | Start or resume (`[step: start]`)                                                                                                             | see above                                                        | none                                                                                                                                                                                   | `design-feature/SKILL.md:46`      |
| design-feature   | First message "ends with a question", never a design to take whole                                                                            | none                                                             | none                                                                                                                                                                                   | `:90-92`                          |
| design-feature   | Options (approaches): the user picks                                                                                                          | "End with your recommendation and why"                           | "The user may skip the Grill for a small change" (`:114`). A user "skip the questions or just build it" leads to a spec written by the agent, with "Gate 1 still applies" (`:119-121`) | `:100-104`                        |
| design-feature   | Offer to leave the flow for a quick task                                                                                                      | none                                                             | acts "Only on the user's yes" (`:111`)                                                                                                                                                 | `:110-112`                        |
| design-feature   | Grill                                                                                                                                         | "Recommended answers are fine here"                              | facts "come from the code… not from the user"                                                                                                                                          | `:162-164`                        |
| design-feature   | Gate 1: each open decision asked with options and a recommendation, then spec and Design approved in one answer                               | recommendation                                                   | none                                                                                                                                                                                   | `:176-183`                        |
| design-feature   | Phase 5 findings: "The user decides each one"                                                                                                 | each with options and a recommendation                           | none                                                                                                                                                                                   | `:216-218`                        |
| design-feature   | Optional `architect` or `arena`                                                                                                               | none                                                             | "Only on the user's yes"                                                                                                                                                               | `:225-226`                        |
| design-feature   | Gate 2: plan and execution method in one answer                                                                                               | recommendation                                                   | none                                                                                                                                                                                   | `:228-235`                        |
| design-feature   | Handoff: stops with `now: Waiting for you: /implement <slug>`                                                                                 | none                                                             | none                                                                                                                                                                                   | `:239-241`                        |
| implement        | Phase 1 gap (ticket or plan): "stop, name it, and offer `/design-feature`". The run leaves `phase: read`                                      | none                                                             | none                                                                                                                                                                                   | `implement/SKILL.md:63,71-77`     |
| implement        | Gate 1: ticket approved, or plan approved with its method. A change the user asks for "stops the run"                                         | recommendation when a method is asked                            | The method is asked "only when it is missing" (`:40`). A ticket asks no method (`:84`)                                                                                                 | `:83-90`                          |
| implement        | Worktree, deviations, Decide and Close                                                                                                        | as in the shared table                                           | as in the shared table                                                                                                                                                                 | `:96,104,132,134`                 |
| fix              | Cannot reproduce: "ask the user for what's missing… Don't go on guessing"                                                                     | none                                                             | none                                                                                                                                                                                   | `fix/SKILL.md:49-51`              |
| fix              | Gate 1: the cause and fix options, "the user approves one"                                                                                    | recommendation                                                   | none                                                                                                                                                                                   | `:75-79`                          |
| fix              | A test-harness substitute "replaces the test on the user's yes"                                                                               | an offer                                                         | none                                                                                                                                                                                   | `:107-111`                        |
| fix              | A second failed proof "stops… goes to the user with both attempts"                                                                            | none                                                             | none                                                                                                                                                                                   | `:134-136`                        |
| refactor         | Red suite on the base: stops and offers `/fix`, with `now: Waiting for you`                                                                   | offers `/fix`                                                    | none                                                                                                                                                                                   | `refactor/SKILL.md:47-50,104`     |
| refactor         | Shape options (restructuring only): "The user picks one"                                                                                      | recommendation                                                   | none                                                                                                                                                                                   | `:67-69`                          |
| refactor         | Gate 1 (a plan gate): the size, the plan and the method are approved                                                                          | recommends a size                                                | none                                                                                                                                                                                   | `:91-96`                          |
| refactor         | A test edit is a deviation; "its recommendation keeps the test"                                                                               | recommendation                                                   | none                                                                                                                                                                                   | `:114-118`                        |
| upgrade          | Bump list: "have the user confirm it in one line before any changelog is read"                                                                | none                                                             | none                                                                                                                                                                                   | `upgrade/SKILL.md:45-47`          |
| upgrade          | Gate 1: bump list, break map and plan or task                                                                                                 | "the targets as listed, or stop a package at an earlier version" | none                                                                                                                                                                                   | `:92-95`                          |
| upgrade          | A failed install or restore: "Nothing after it runs until the user picks one"                                                                 | recommendation                                                   | none                                                                                                                                                                                   | `:107-109`                        |
| review-code      | Intent: "None: ask once in one line"; several candidates: "ask which one"                                                                     | none                                                             | "'none' skips the spec check"                                                                                                                                                          | `review-code/SKILL.md:83-86`      |
| review-code      | Unknown base check: "ask the user whether to go on"; a red check stops the review                                                             | recommendation, offers `/fix`                                    | the review goes on if "accepted by the user"                                                                                                                                           | `references/checks.md:10-13`      |
| review-code      | One question offering the extra passes                                                                                                        | recommendation and cost                                          | "those the user says yes to"                                                                                                                                                           | `:107-111`                        |
| review-code      | Gate 1: pick findings by number (`1,3`, `all fix`, `all`, `none`)                                                                             | none                                                             | Under `pr` "there is nothing to pick"                                                                                                                                                  | `:135-137`                        |
| review-code      | `/fix` offered inline for a pick                                                                                                              | offer                                                            | "On the user's yes"                                                                                                                                                                    | `:170-171`                        |
| review-code      | Fix check fails twice: "goes to the user with both attempts"                                                                                  | none                                                             | none                                                                                                                                                                                   | `:184`                            |
| review-code      | Decide offers `/learn` first, then the decisions gate. Under `pr` the run ends; Close does not run                                            | as in the shared table                                           | none                                                                                                                                                                                   | `:193,199-209`                    |
| research-feature | Frame the question: "ask the user only for what the code and the request don't say, one question at a time", then confirm with `{{ask-user}}` | none                                                             | "Phase 2 starts only on the user's yes"                                                                                                                                                | `research-feature/SKILL.md:54-56` |
| research-feature | Options grilling                                                                                                                              | "Recommended answers are fine"                                   | "The user can skip it by saying so"                                                                                                                                                    | `:91,98`                          |
| research-feature | Gate 1: report approved                                                                                                                       | none                                                             | none                                                                                                                                                                                   | `:119`                            |
| research-feature | Per-line Parking-lot choice (do now, follow-up or drop)                                                                                       | none                                                             | none                                                                                                                                                                                   | `:127-128`                        |
| research-feature | Commit "on the user's yes"                                                                                                                    | none                                                             | none                                                                                                                                                                                   | `:131-133`                        |
| research-feature | Offers `/design-feature`                                                                                                                      | recommendation                                                   | none                                                                                                                                                                                   | `:134-136`                        |
| learn            | None: "Don't ask the user; you decide"                                                                                                        | n/a                                                              | writes memory, glossary and solutions notes "without asking"                                                                                                                           | `learn/SKILL.md:24,83`            |
| evaluate         | One question: a missing argument, before the run. "Never stop to ask anything between the start and the page"                                 | n/a                                                              | what is unknown goes on the page as assumed or unknown                                                                                                                                 | `evaluate/SKILL.md:24-25,42-43`   |
| explain          | "No gates". Asks once if the topic is ambiguous, with the pick listed. Asks for a missing topic                                               | "the one you would pick"                                         | none                                                                                                                                                                                   | `explain/SKILL.md:24,38,44-47`    |
| tidy             | "no gates". Asks only about "strange" proposals, as numbered chat replies (`numbers`, `all`, `none`, `stop`). Always asks about a `close`     | none                                                             | "If nothing is strange, ask nothing" (`:73`). "An unreadable reply counts as `stop`" (`:79`)                                                                                           | `tidy/SKILL.md:10,47,61-80`       |

### Rules that forbid skipping

- `steps/run-rules.toml:7-8`: "Never skip one on your own, and never skip a gate." The user may skip a phase "by saying so". The rule applies to every conductor (`in = "every-conductor"`).
- `run-rules.toml:5`: "The coding agent proposes and recommends; the user decides."
- `run-rules.toml:9`: "Options always come with a recommendation and its reason."
- `run-rules.toml:34-35`: "Preserve all approval gates and wait for real user answers." Checks that cannot run without subagents are skipped, never self-reviewed.
- `gate.toml:7-8`: "Nothing past a gate starts before it passes."
- `deviations.toml:23`: a deviation is never ruled on by the session or a subagent.
- `run-rules.toml:43`: "Commit or push only when the user asks."
- `close.toml:26-27`: the user runs the push.
- `design-feature/SKILL.md:92`: approving "in chat isn't Gate 1".
- `review-code/SKILL.md:40`: "No code changes before Gate 1 passes."

### Rules that let the agent decide

- `learn/SKILL.md:24,83`: it decides and writes without asking.
- `evaluate/SKILL.md:24`: it never asks mid-run.
- `deviations.toml:72-74`: "Every other call the build makes on its own… is one line under **Rulings**". The user confirms or reopens them at Decide (`decide.toml:22-30`).
- `decide.toml:44`: the Run verdict is written without asking.
- `design-feature/SKILL.md:164`: "Recommended answers are fine here."
- `design-feature/SKILL.md:119-121`: a skip request makes the agent write the spec itself, and Gate 1 still applies.
- `execute.toml:25-27`: "More context or a more capable model for the same task stays the executor's call."

### Not found

- No "unattended", "auto-approve" or "non-interactive" mode in any conductor or step. I grepped `steps/*.toml` and `skills/*/SKILL.md` and found none.
- No host other than `claude-code` in `templates/hosts/`.
- `docs/features/flow-factory*` was not opened, as instructed.

Not checked: `references/*.md` (other than `review-code/references/checks.md`), the vendored superpowers pack text that the `<!-- overrides -->` comments name, and `tutor`.

### Checker on "stops"

checked 82 confirmed 79

#### wrong

- CLAIM: `{{ask-user}}` becomes "the AskUserQuestion tool"
  CITED: tools/harness-compiler/src/templates/hosts/claude-code.ts:8
  ACTUAL: Line 8 is " .trimEnd();". The mapping is at line 11: "'ask-user': { text: 'the AskUserQuestion tool', uses: { 'claude-code': ['AskUserQuestion'] } },"
- CLAIM: No "unattended", "auto-approve" or "non-interactive" mode in any conductor or step; grepped steps/_.toml and skills/_/SKILL.md and found none
  CITED: Not found section (grep of steps/_.toml and skills/_/SKILL.md)
  ACTUAL: plugins/flows/skills/evaluate/SKILL.md:11: "This flow answers in one unattended run and one page: adopt, try or skip."
- CLAIM: research-feature options grilling: "The user can skip it by saying so"
  CITED: plugins/flows/skills/research-feature/SKILL.md:91,98
  ACTUAL: Lines 90-91 say "Then run the vote in [references/claim-vote.md] on the rows they name, before any grilling. The user can skip it by saying so; record that under **Skipped**." The skip refers to the claim vote, not the grilling (grilling is lines 96-98).

#### uncited

- Several stops are plain chat questions and don't use the token (general claim, no file:line)
- Only `claude-code` is found in `hosts/` (no citation; true: the folder holds only claude-code.md and claude-code.ts)
- "The generated output was not read" (statement about the report's own method)

#### missing

- Every stop that waits for the user rewrites `now:` to start with `Waiting for you`, so the run reads as waiting on the user; an inline callee writes into its caller's `now:`: plugins/flows/steps/state.toml:10-12
- Resume in a worktree: if the host cannot switch its working directory, the conductor says so and asks the user to start the session in that worktree; also the user may abandon a run (`phase: done`, `now: abandoned: <why>`): plugins/flows/steps/start.toml:17-19,23
- /fix's worktree baseline: a baseline failure that is the reproduction itself is expected and is not asked about; only other failures are: plugins/flows/skills/fix/SKILL.md:91
- /implement given a /design-feature slug whose Gate 2 is open or phase is before `execute` stops and offers `/design-feature <slug>`; on the execute path it asks the method only when Gate 2's `execution:` is missing: plugins/flows/skills/implement/SKILL.md:35,40
- /review-code checks: a caller that says execution ran without per-task reviews also gets pstack `interrogate` offered before the lenses (another offer that waits on the user): plugins/flows/skills/review-code/references/checks.md:24
- research-feature Phase 4: round two of the claim vote may be skipped by the user, and a "do now" doc edit is done in session only on the user's yes: plugins/flows/skills/research-feature/SKILL.md:104-105,129-130
- /evaluate Phase 2: if the prior-art report hasn't landed, the run waits for it "without ending the run on a question"; it also stops with a one-line message and no page when no tool is identified or there is no project: plugins/flows/skills/evaluate/SKILL.md:98,69-70
- /tidy stops without asking when there is no memory directory or the host can't limit a subagent's tools, and when the agent fails or its report is cut off; it commits nothing: plugins/flows/skills/tidy/SKILL.md:17-18,23,106

---

# Reader: state

## Run record and conductor chain: facts

Paths are under `/home/t3/dead-agent-skills`. "Steps" means `plugins/flows/steps/`.

### What flow.md holds

- The run keeps `docs/features/<slug>/flow.md`, copied from the conductor's template. Its frontmatter names `flow:` and `phase:`. "a conductor only resumes its own flow" (steps/state.toml:3-6).
- `now:` is "one plain sentence" saying where the run stands and what comes next. It is rewritten after every phase and at every stop where the run waits (state.toml:10-12).
- `phase:` "names the phase in progress, never the one just finished". It is a key from the composed `phases:` line, and it becomes `done` after the last phase (state.toml:7-8).
- Two templates exist. `plugins/flows/references/flow-template.md` is for feature runs: `flow: feature`, `phase: ground`, and phases `ground | brainstorm | grill | plan | evaluate | execute | finish | done` (lines 6, 12-14). `build-template.md` is for /implement, /fix, /upgrade and /refactor, with `flow:` as the conductor's name and `phase: <first phase>` (lines 3, 10-12).
- Sections in both templates: Request, Artifacts, Gates, Skipped, Grounding, Findings, Options, Plan review, Tasks, Rulings, Parking lot, Deviations, Walkthrough, Review, Learned, Run verdict. The feature template adds Prior art (flow-template.md:21-100; build-template.md:20-87).
- Gate lines read `- Gate <n>, <what>: <date>`. "The date stays empty while the gate is open" (flow-template.md:36-37).
- Deviations carry `Status: open` or `Status: decided <date>` (flow-template.md:82-83).
- The Tasks lines hold `Task <N>: base <sha>` (flow-template.md:69).
- A flow.md with an unfilled placeholder is invalid. For example, a `phase: <first phase>` left as written "is an unknown phase" (state.toml:3-5).

### "Waiting for the user"

- It is a text convention in `now:`: "at such a stop it starts with `Waiting for you`" (state.toml:11-12).
- Examples:
  - `Waiting for you: pick how the branch ends.` (decide.toml:42)
  - `Waiting for you: /implement <slug>` (skills/design-feature/SKILL.md:239-240)
- There is no separate frontmatter field and no status key. Not found in state.toml or either template.
- Close's stops "leave `now:` as Decide set it" (close.toml:15-17).

### Finding and resuming a run

- Folders searched: the repository root, plus worktrees under `.worktrees/*/`, `worktrees/*/` and `.claude/worktrees/*/`. "Where several copies of a flow.md exist, the newest is the run's" (start.toml:3-5).
- With a slug: read the newest copy. A different `flow:` makes the conductor say whose it is and stop. `phase: done` makes it say so and ask (start.toml:7-11).
- Without an argument: it lists flow.md files whose `phase:` isn't `done` and whose `flow:` is its own. One is resumed, several are asked about, none asks for input (start.toml:15-16).
- Resume works in the newest copy's worktree. If the host refuses the switch, it asks the user to start the session there (start.toml:17-19).
- If the branch the run was cut from has moved, it offers a rebase or merge (`git merge-base --is-ancestor`, start.toml:20-22).
- Abandon sets `phase: done` and `now: abandoned: <why>` (start.toml:23).
- /implement resumes a `flow: feature` run, and the `flow:` rule "doesn't apply to it" (skills/implement/SKILL.md:30-33).

### Worktree and branch

- The step runs before any code is written, in the conductor (steps/worktree.toml:8). It uses superpowers `using-git-worktrees` (worktree.toml:2, 13).
- If the user declines, it runs `git switch -c <slug>`. "Never build on the default branch" (worktree.toml:13-14).
- Called inline by another conductor, it never creates one (worktree.toml:12).
- The branch and the worktree are named by `<slug>` (worktree.toml:11, 14).
- A new worktree lacks the uncommitted run folder, so the step copies `docs/features/<slug>/` into it. It checks the copy with `diff -r` and removes the original, so one copy remains (worktree.toml:17-22).
- Spec and plan "aren't committed when written" (steps/run-rules.toml:43-44).
- Failing baseline tests are written under Findings, and the step asks whether to go on (worktree.toml:26-27).
- /design-feature does not make this branch. It writes no code (SKILL.md:239-241). The step appears in /implement at SKILL.md:96.

### Chain between conductors

- Two mechanisms exist.
- **Inline call.** The caller reads the callee's SKILL.md and runs it inside the run (steps/call-conductor.toml:5-6).
  - The callee skips its start and creates no flow.md.
  - It keeps its gates and "stops before its own Finish or Decide".
  - It writes into the outermost flow.md's `now:`, Findings, Deviations and Rulings, and "leaves that run's `phase:` as it is" (call-conductor.toml:8-14).
  - /implement runs /review-code and /learn this way (skills/implement/SKILL.md:117-127). finish.toml:12-18 runs `/review-code branch` inline, stopped after its Phase 6, and then /learn.
- **Handoff by `phase:`.**
  - /design-feature's frontmatter has `handoff: execute, finish` (skills/design-feature/SKILL.md:8). After Gate 2 it sets `phase: execute` and `now: Waiting for you: /implement <slug>`, then ends (SKILL.md:239-241). ADR 0019:10-11 calls `execute` "a handoff phase that /implement owns".
  - /implement on a `flow: feature` run:
    - It stops and offers /design-feature if Gate 2 is open or `phase:` is before `execute`.
    - At `phase: done` it stops.
    - At `finish` it goes to Phase 4.
    - Otherwise it goes to Phase 3 and writes `execute`, then `finish` (skills/implement/SKILL.md:35-42).
  - /implement is always a manual second start (ADR 0019:40). `done` was rejected as a handoff value because it "hides the run from /implement, /review-code's intent lookup and /tidy" (ADR 0019:26-27).
- **research-feature to design-feature.**
  - /research-feature runs /learn inline, then asks about the Parking lot.
  - It sets `phase: done` and commits, then "Offer[s] `/design-feature docs/features/<slug>/research.md`" (skills/research-feature/SKILL.md:125-134).
  - It is an offer only. The new run is separate and starts at the user's command.
- **review-code and learn.** /review-code finds intent from "a `docs/features/*/flow.md` whose `phase:` isn't `done`" (skills/review-code/SKILL.md:83). Neither has a flow.md of its own in the chain (call-conductor.toml:8).
- Sub-skill handoffs are overridden: "don't: come back to the conductor" (run-rules.toml:11-12).

### State a finished run leaves

- Decide writes the **Run verdict** line before any commit. Nobody is asked for it (decide.toml:44-46).
- Its format is `Worked as a whole: <yes | no | not checked…>; clean: … By Decide's rules, <date>.` (decide.toml:59-60).
- The user may correct it, and the line then ends `By the user, <date>.` (decide.toml:64-65).
- Decide's gate outcomes (confirmed or reopened decisions, Parking-lot picks, Skipped acceptances) are written into flow.md. `now:` is set to `Waiting for you: pick how the branch ends.` (decide.toml:40-42).
- Decide commits everything uncommitted on the user's yes. "Nothing is merged, pushed or kept before the commits are made" (decide.toml:62-66).
- Close ends with a one-file "closing commit" that sets `phase: done` and `now:` to one of three forms (close.toml:47-49):
  - `Done: merged into <base>.`
  - `Done: PR handed over for <branch>.`
  - `Done: kept on <branch>.`
- For a local merge, the closing commit is on the base branch (close.toml:16-17, 48).
- A discard deletes the branch and the run folder, so no flow.md is left to mark done (close.toml:49-50).
- Without a flow.md ("the outermost run keeps none"), there is no closing commit (close.toml:50-51).
- History line: AGENTS.md:124-127 says that when a run is finished and nothing links to its folder, a person moves what lasts into other folders, "give[s] the run a line in `docs/history.md` and delete[s] the folder". GLOSSARY.md:124 defines the page. Not found: any step or SKILL.md that writes this line. I grepped `plugins/` for `history.md` and /tidy's skill and agent text. /tidy is the only skill that touches run folders (docs/components/flows.md:53), and I did not trace its actions.

### Who commits, pushes and opens the PR

- Rule: "Commit or push only when the user asks, unless a sub-skill's own step does it with the user's agreement" (run-rules.toml:43-44).
- Commit messages are one sentence with no co-author lines. Never `git add -A` (run-rules.toml:45-47).
- Close: "Decide made the commits. Never run `git push` or a `gh` command that writes; pushing is the owner's call and their hooks block it" (close.toml:26-27).
- At the PR gate: "one yes approves all three" (title, body, closing commit). The agent then "hand[s] over `git push -u origin <branch>`, then `gh pr create …`, one at a time: {{user-runs}}" (close.toml:41-43).
- Close follows superpowers `finishing-a-development-branch` from its Step 2, and shows its options. "It's the user's choice" (close.toml:11-12).
- A merge conflict: "stop, and resolve nothing on your own" (close.toml:21).
- After the PR exists, it watches the checks. A red check leads to systematic-debugging, then a stop with options. "The push of a fix is again the user's to run" (close.toml:44-45).

### What a machine can read from disk

- All of this is convention in prose, with no schema or status field. Not found: any run-status file, exit code or lock.
- **Running:** `phase:` is a phase key other than `done`, and `now:` does not start with `Waiting for you`.
- **Waiting:** `now:` starts with `Waiting for you` (state.toml:11-12). Open gates are also visible as an empty date on a Gate line (flow-template.md:37). Deviations show `Status: open`.
- **Done:** `phase: done` (state.toml:8). `now:` is `Done: …` after Close (close.toml:48-49).
- **Abandoned:** `phase: done` and `now: abandoned: <why>` (start.toml:23).
- **Failed:** not found as a state. A failure shows only in prose:
  - the Run verdict line (`Worked as a whole: no`, decide.toml:48-49);
  - a blocked review Verdict (`blocked:`, decide.toml:49-50);
  - Deviations, or Findings with failing baseline tests (worktree.toml:26-27).
  - A failed run is not marked `done`, so it looks like "running" or "waiting" until someone writes `now:`.
- Stale or ambiguous cases:
  - `now:` may be stale. It is rewritten only "after every phase" and at stops (state.toml:10-12).
  - Several copies of a flow.md can exist, and only the newest is the run's (start.toml:3-5).
  - A /design-feature run at `execute` or `finish` shows `flow: feature`, not `implement` (SKILL.md:239; implement SKILL.md:30-33).
  - After a discard, the run folder is gone (close.toml:49-50).

### Gates and unattended runs

- Every gate waits for the user's real answer. "Never skip a gate" (run-rules.toml:7-8). "Preserve all approval gates and wait for real user answers" (run-rules.toml:35).
- Only the user may skip a phase, by saying so (run-rules.toml:7).
- Not found: any non-interactive or auto-approve mode in the files I read.

Not checked: compose.ts, the `[step: phases]`, `[step: gate]` and `[step: host]` text, /learn's and /fix's SKILL.md in full, and docs/components/flows.md beyond its /design-feature section (lines 32-41). I did not trace /tidy's actions or the `{{user-runs}}` token's expansion.

### Checker on "state"

checked 78 confirmed 74

#### wrong

- CLAIM: Two templates exist (flow-template.md for feature runs, build-template.md for /implement, /fix, /upgrade, /refactor)
  CITED: plugins/flows/references/flow-template.md:6,12-14; build-template.md:3,10-12
  ACTUAL: Those lines are right, but a third flow.md template exists: plugins/flows/skills/research-feature/references/research-template.md:3 "Copy everything below the line into `docs/features/<slug>/flow.md`", :6 "`phase`: frame | search | weigh | report | done", :12 "flow: research". research-feature/SKILL.md:7 names it as `template:`.
- CLAIM: The branch and the worktree are named by <slug>
  CITED: plugins/flows/steps/worktree.toml:11, 14
  ACTUAL: Only the branch is named there: :11 "switch to its branch first (`git switch <slug>`)", :14 "create the branch in place with `git switch -c <slug>`". The step names no worktree; it leaves that to superpowers `using-git-worktrees` (:13).
- CLAIM: /tidy is the only skill that touches run folders
  CITED: docs/components/flows.md:53
  ACTUAL: "`/tidy` (`skills/tidy/SKILL.md`) starts the read-only `flows:tidy` agent over the memory and flow folders, checks each proposal itself and applies it". It does not say "only", and every conductor writes its run folder (state.toml:3).
- CLAIM: Not found: any non-interactive or auto-approve mode in the files I read
  CITED: plugins/flows/steps/run-rules.toml:7-8, 35 (scope note)
  ACTUAL: It is true of the files the report read. But plugins/flows/skills/evaluate/SKILL.md:11 says "This flow answers in one unattended run and one page: adopt, try or skip." One conductor is described as unattended.

#### uncited

- research-feature's offer: "It is an offer only. The new run is separate and starts at the user's command" (no line cited; research-feature/SKILL.md:134-135 supports it)
- Running state: `phase:` is a key other than `done` and `now:` doesn't start with `Waiting for you` (an inference, no citation)
- All of this is convention in prose, with no schema or status field; no run-status file, exit code or lock (not found, nothing cited)
- A failed run is not marked `done`, so it looks like running or waiting until someone writes `now:` (inference)
- AGENTS.md history line: "a person moves what lasts": AGENTS.md:124-126 does not say who does it

#### missing

- Every conductor, including /implement, /design-feature, /research-feature, /review-code, /learn and /fix, has `disable-model-invocation: true` (plugins/flows/skills/design-feature/SKILL.md:4, implement/SKILL.md:4 and the others). The chain has to be started as user-typed slash commands; the model cannot invoke the next one.
- A bare /implement does not pick up a feature run. "On the `finish` and execute paths, the run's `now:` says that `/implement <slug>` resumes it; a bare /implement doesn't." (plugins/flows/skills/implement/SKILL.md:44). Its no-argument search only matches `flow: implement` (start.toml:15-16).
- `phase:` can move backward. A decision reopened at Decide "goes back to the phase that built the code, with `phase:` set to that phase's key", then the checks re-run and Decide starts again (plugins/flows/steps/decide.toml:30-34).
- On resume or after a compaction, the agent re-reads the conductor from the `## Phase` heading named by `phase:` before acting (plugins/flows/steps/run-rules.toml:71). flow.md is updated after every phase with links to every artifact, and "It is how the next session resumes" (plugins/flows/steps/state.toml:9).
- Old flow.md files may lack sections or `now:`. These are added on resume and none is required (plugins/flows/steps/state.toml:13-14). A parser cannot assume `now:` is present.
- A run whose branch was made in place, found on another branch, is switched first with `git switch <slug>` (plugins/flows/steps/worktree.toml:10-11). Start never creates a flow.md over an existing one, and asks before choosing another slug when the derived slug exists (plugins/flows/steps/start.toml:4-5, 14).
- Without subagents, independent checks (reviewers, source check, final review) are skipped, recorded in flow.md and never count as passed. Gates still wait for real answers (plugins/flows/steps/run-rules.toml:32-35).
- /research-feature sets `phase: done` and `now:` before its own commit, because nothing rewrites flow.md after it (plugins/flows/skills/research-feature/SKILL.md:131-133). Its run therefore reads as done while the /design-feature handoff is still only an offer (:134).

---

# Reader: headless

### Headless start and its gotchas

- **Documented command.** Only a "try it" recipe exists: `claude -p --plugin-dir .claude-plugin/flows --allowedTools '<tools> Read Grep Glob Agent' --output-format stream-json --verbose '/flows:<name> <args>'` (docs/components/flows.md:111-112). It is documented as a manual test after `npm run build:harnesses`, not as a production entry point.
- **MCP tools.** "Print mode denies every MCP tool not listed ... or the run quietly takes its no-source path" (flows.md:113-114).
- **Shadowing.** Managed settings that enable `flows` hide the `--plugin-dir` copy. The workaround is to copy the build, rename it in `plugin.json`, and call `/<new name>:<conductor>` (flows.md:62-64).
- **Safe mode.** `claude -p --safe-mode` lists a plugin but loads none of its skills or agents (docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:3-7). It also says flows refuses to load while its `dependencies` are missing (same file:6-7). The fix was `--setting-sources project,local` plus a copy of the build with `dependencies` removed (same file:8-10). The eval that did this "is no longer in the tree" (same file:10). Check the init event's `skills` list before paying for a run (same file:11-12).
- **Queued turns.** With `--input-format stream-json`, messages already waiting on stdin "are answered together in the next turn" (docs/solutions/claude-p-stream-json-queued-turns-merge-into-one.md:6, "observed, not documented"). The fix is to write the next message only after the previous `result` event (same file:8-10).
- **The one script that spawns claude.** `scripts/tutor-leaks.mjs` runs `-p --input-format stream-json --output-format stream-json --verbose --setting-sources project,local --plugin-dir <copy> --allowedTools Read,WebSearch,Bash,Write,Edit --model sonnet` (lines 170-174). It sends turns one at a time (175-178). It is "BILLED ... needs a login; not part of `npm test`" (lines 1-3), and it is for `/tutor`, not a conductor. I found no other script that runs `claude`. The grep covered scripts/, tools/ and .github/.
- **Human gates in conductors.** `steps/gate.toml:6-8`: "Ask with {{ask-user}}, then wait for the answer. A gate passes only on the user's explicit approval ... Nothing past a gate starts before it passes."
- **Deviations.** `steps/deviations.toml:27` says "Only the main session can ask: a subagent that meets a deviation stops and reports". Line 23 says a deviation "is never ruled on" by the session or a subagent.
- **No unattended mode.** Not found: any flag, step or text for an unattended conductor run. I grepped for "unattended", "non-interactive" and "headless" in plugins/flows/steps, plugins/flows/skills and docs/components. The only hit is `plugins/flows/skills/evaluate/SKILL.md:11`, which says the flow "answers in one unattended run".
- **ADR 0009.** It is titled "no-automation-flag" but is about web-mcp's browser flag. It has nothing to do with running a conductor without a person (docs/adr/0009-no-automation-flag.md).

### Run record and resume

- Resume is by slug, or by finding `docs/features/*/flow.md` files whose `phase:` isn't `done`. Files in `worktrees/*/` and `.claude/worktrees/*/` are included, and the newest copy wins (plugins/flows/steps/start.toml:4-22).
- A run can be abandoned with `phase: done` and `now: abandoned: <why>` (start.toml:23).
- Gates are recorded as lines in flow.md (steps/gate.toml:9-14).

### Workflows versus skills

- ADR 0011 line 50: "Conductors stay skills, not Workflows: a Workflow can't take user input mid-run, and the conductors have gates. This was recorded during the `skill-composition` feature and not re-tested."
- ADR 0005:17-18 rejected banning Workflows in flow phases. "A Workflow may run one phase, within its cap, with a model on every `agent()`."
- `run-rules.toml:25` says "Don't start agents by the dozen, also when the host runs a workflow of many agents."

### Agent and model limits

- **Installer settings.** `tools/installer/core/settings.ts:101-105` writes `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS: '8'` and `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: '1'`. A value the user already set wins (`...out.env`). The comment at 97-98 says Claude Code before 2.1.269 ignores the cap.
- **What the cap covers.** ADR 0005:11-14 says concurrency "is the only limit Claude Code enforces, and nothing caps a run's total below 1,000 agents". It also says a plugin cannot ship these settings, because its `settings.json` honours only `agent` and `subagentStatusLine`.
- **Before the cap existed.** ADR 0005:3-4 says a `/research-flow` under ultracode "could start 60 to 250 agents".
- **Rule text.** `run-rules.toml:25-30` is advice only: ask before a run grows large, and name a model per agent. ADR 0005:38-39 says "Most of it is advice".
- **Model precedence.** A model on the call beats the agent's frontmatter, and with no model an agent gets the session's model (ADR 0005:24-33, probed on Claude Code 2.1.311). Workflow agents and `general-purpose` agents lack the Agent and Workflow tools (ADR 0005:34).
- **Rejected options.** Both are in ADR 0005:15-20. `CLAUDE_CODE_SUBAGENT_MODEL` was rejected. A hook that refuses spawns past a count was "Deferred", because it needs the `agent.spawn` mod hook, which "isn't checked yet".
- **Other settings.** The installer sets `cleanupPeriodDays` (settings.ts:124) and `autoCompactWindow` (settings.ts:126-127) unless the user already set them. It adds the `Read(~/.claude/plugins/**)` allow entry and secret-file deny entries (settings.ts:29-44, 108-118). When the web tools are turned off, it denies the built-in `WebFetch` and `WebSearch` (settings.ts:77, 112-114).
- **Permission modes.** I found no permission-mode setting or skip-permissions flag in settings.ts.

### Hooks

- **plugins/default.** One hook exists. `hooks/hooks.json:3-10` registers `session.started` to run `hooks/rules.mjs` (not backgrounded, 10 s timeout). The script only prints `rules.md` to stdout (`rules.mjs:3`).
- **rules.md.** It holds commit rules such as "Never add co-author lines" (rules.md:2) and "A subagent's 'done' ... is a claim" (rules.md:5).
- **plugins/default/agents.** The folder is empty.
- **plugins/flows.** No `hooks/` folder (`find plugins -path '*/hooks*'` found only plugins/default/hooks). The only flows hook is the `/tutor` skill hook, a `tool.starting` allowlist in `skills/tutor/scripts/write-block.mjs` (flows.md:63-64 and 73-76).
- **dcg.** The installer keeps dcg's `PreToolUse` hook when present (settings.ts:60-64, 169-181). The hook itself comes from outside this repo.

### Scheduling, queues and CI

- **Scheduled job.** There is exactly one: `sync.yml:7-8`, `cron: '0 6 * * 1'` (Mondays 06:00 UTC), plus `workflow_dispatch`.
  - What it does: for each vendored upstream it syncs, runs the checks, and opens a PR or an issue (sync.yml:2-4, 60-92).
  - Does it run an agent: no. It installs `@anthropic-ai/claude-code` only "for plugin validate" (sync.yml:71-72). `test.yml:32-33` does the same, pinned to 2.1.316.
- **Other workflows.** `test.yml`, `crates.yml`, `crates-build.yml`, `release.yml` and `title.yml` are not scheduled (docs/components/ci.md:5-33). None invokes `claude -p` or `claude` as an agent. I grepped .github/workflows/*.yml for "claude".
- **Approval clicks.** PRs opened with the workflow token wait for a human to click "Approve workflows to run" (ci.md:30-31).
- **Queue, backlog, intake, scheduler.** Not found. I grepped md, ts, mjs, toml and yml for backlog, intake, queue, scheduler, cron, unattended, autonomous, non-interactive and headless. I excluded node_modules, target, the two flow-factory feature folders and `.claude/worktrees/`. I found nothing that holds tasks or schedules conductor runs.
- **Only task-shaped inputs.** A conductor takes one argument, a slug or description, through `/flows:<name> <args>` (flows.md:112). The sync tool opens an issue per new upstream skill (sync.yml:3), but nothing consumes those issues.

### Checker on "headless"

checked 46 confirmed 40

#### wrong

- CLAIM: Managed settings that enable flows hide the --plugin-dir copy; workaround is copy, rename in plugin.json, call /<new name>:<conductor>
  CITED: docs/components/flows.md:62-64
  ACTUAL: Lines 62-64 are about /tutor's skill hook: "Its frontmatter's `hooks: '[{"event":"tool.starting",...` is a skill hook". The shadowing text is at flows.md:116-118: "Where managed settings enable `flows` (as on the NixOS machines), they hide the `--plugin-dir` copy: copy the built folder elsewhere, change `name` in that copy's `.claude-plugin/plugin.json`, and call `/<new name>:<conductor>`."
- CLAIM: tutor-leaks.mjs sends turns one at a time
  CITED: scripts/tutor-leaks.mjs:175-178
  ACTUAL: Lines 175-178 are the end of the args array and `const run = { turns, init: undefined, ... }`. The one-at-a-time behaviour is in the comment at 165-166 ("The turns go in one at a time, each after the previous result") and in send() at 185-189.
- CLAIM: tutor-leaks.mjs's claude arguments (-p --input-format stream-json ... --model sonnet)
  CITED: scripts/tutor-leaks.mjs:170-174
  ACTUAL: Lines 170-171 copy the output style and write settings.local.json. The args array is at 173-177: "...['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'], ...['--setting-sources', 'project,local', '--plugin-dir', copy], ...['--allowedTools', 'Read,WebSearch,Bash,Write,Edit', '--model', 'sonnet']". The flags match, but the line range is off.
- CLAIM: I found no other script that runs `claude` (grep over scripts/, tools/, .github/)
  CITED: scripts/tutor-leaks.mjs (grep)
  ACTUAL: scripts/check-repo.mjs:61 runs `startSync(claude, ['plugin', 'validate', target])`, and tools/installer/system/proc.ts:92-99 `export function claude(input, ...args)` spawns `which('claude')` with `start(file, args)`. Neither runs claude as an agent, but both run it.
- CLAIM: `run-rules.toml:25` says "Don't start agents by the dozen..."
  CITED: plugins/flows/steps/run-rules.toml:25
  ACTUAL: Line 25 is blank. The sentence is at line 26: "**Agents.** Don't start agents by the dozen, also when the host runs a workflow of many agents." (Off by one, so a minor slip.)
- CLAIM: Resume covers files in worktrees/_/ and .claude/worktrees/_/
  CITED: plugins/flows/steps/start.toml:4-22
  ACTUAL: Line 3 also lists a third place the report leaves out: "found in the repository root or a worktree under `.worktrees/*/`, `worktrees/*/` or `.claude/worktrees/*/`". This is incomplete, not contradicted.

#### uncited

- The grep for other claude-spawning scripts "covered scripts/, tools/ and .github/" (no command or output cited; check-repo.mjs and proc.ts were missed)
- No unattended mode: grep for "unattended", "non-interactive", "headless" in plugins/flows/steps, plugins/flows/skills and docs/components (no output shown)
- plugins/default/agents is empty (true: it holds only .gitkeep, but nothing is cited)
- dcg's hook itself comes from outside this repo
- Permission modes: no permission-mode setting or skip-permissions flag in settings.ts (true from reading 95-128, but the claim is not cited)
- Queue, backlog, intake, scheduler: not found (grep over md, ts, mjs, toml, yml; no output cited)
- Nothing consumes the issues the sync opens
- The print-mode recipe is a manual test, not a production entry point (an interpretation of flows.md:109-112)
- tutor-leaks.mjs is for /tutor, not a conductor (follows from tutor-leaks.mjs:1-2 and 172, but nothing is cited)

#### missing

- The {{ask-user}} token that gates and deviations use becomes Claude Code's AskUserQuestion tool. An unattended runner has to answer or intercept that tool call. tools/harness-compiler/src/templates/hosts/claude-code.ts:11
- run-rules says to keep every approval gate even without subagents and never to skip one: "Preserve all approval gates and wait for real user answers" (run-rules.toml:35) and "Never skip one on your own, and never skip a gate" (run-rules.toml:7-8). The user may skip a phase by saying so (run-rules.toml:7). plugins/flows/steps/run-rules.toml:7-8,35
- /evaluate is described as never asking once started: "it never stops to ask once the run has started". It is the one conductor written for an unattended run. plugins/flows/skills/evaluate/SKILL.md:3
- /design-feature stops at Gate 2 with `phase: execute`, a handoff phase that /implement owns, so a feature needs two starts. Gate decisions are asked in chat, and the gate page holds no controls. docs/adr/0019-design-runs-stop-at-the-plan.md:8-11,20-21,40
- An open deviation sets flow.md's `now:` to `Waiting for you: …` and records `Status: open`. That is a machine-readable waiting state in the run record. plugins/flows/steps/deviations.toml:23-25
- On resume, when the newest copy of a run is in a worktree and the host cannot switch its working directory, the conductor asks the user to start the session in that worktree. The runner's cwd therefore matters. plugins/flows/steps/start.toml:17-19
- Some host tokens assume a person or a specific tool. `user-runs` becomes "a `! <command>` line to type" and `watch-checks` uses `Monitor`. The model tokens map to haiku/sonnet/opus/fable. tools/harness-compiler/src/templates/hosts/claude-code.ts:18-23
- The installer turns on Code Mode (CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1), which Claude Code reads only from user settings and which "asks once before the first Code Mode session". That is an interactive prompt an unattended start could hit. tutor-leaks.mjs avoids user settings with --setting-sources project,local and aborts when the init event lacks the skill (tutor-leaks.mjs:175,191-196). tools/installer/core/settings.ts:99-103

---

# Reader: packs

## Reusable material in the flows packs for a factory (facts only)

### Inventory

All paths are under `/home/t3/dead-agent-skills/plugins/flows/packs/`. The folder layout is `<pack>/skills/<name>/SKILL.md`. No pack carries an `agents/` folder. `docs/components/packs.md:8-10` says "Agents, workflows and hooks of an upstream aren't vendored". `docs/components/packs.md:3-6` says packs are not marketplace plugins and "nothing there loads on its own". Conductors read them by path.

- **superpowers** (12): verification-before-completion, writing-plans, test-driven-development, using-git-worktrees, using-superpowers, executing-plans, brainstorming, writing-skills, finishing-a-development-branch, subagent-driven-development, requesting-code-review, systematic-debugging.
- **ponytail** (4): ponytail, ponytail-review, ponytail-audit, ponytail-debt.
- **mattpocock-picks** (6): domain-modeling, improve-codebase-architecture, grilling, codebase-design, teach, setup-matt-pocock-skills.
- **pstack-picks** (12): teach, interrogate, recall, blast-radius, arena, why, unslop, architect, how, plus three `principle-*` skills (boundary-discipline, redesign-from-first-principles, separate-before-serializing-shared-state).
- **tob-picks** (4): property-based-testing, mutation-testing, spec-to-code-compliance, sharp-edges.
- **anthropic-picks** (1): claude-md-improver.
- **write-spec** (1): write-spec.
- **security-audit** (1): security-audit. `docs/components/packs.md:28-29` says only its `.md` and `.json` files are vendored.
- **paper-lookup** (1): paper-lookup. It searches scholarly APIs (`paper-lookup/skills/paper-lookup/SKILL.md:3`).

`plugins/flows/references/resource-index.md:1-15` only gives path templates (for example `packs/<pack>/skills/<skill>/SKILL.md`, line 9). It has no skill list. The Claude Code plugin docs for hosts are not part of this subsystem.

### Skills that run without pausing or rule instead of asking

- **superpowers subagent-driven-development**
  - `SKILL.md:17`: "Do not pause to check in with your human partner between tasks. Execute all tasks from the plan without stopping."
  - `SKILL.md:19-21` (rulings): "A running plan does not wait on a human. Conflicts, ambiguities, plan defects, a cap you would have asked to exceed — decide them." Decisions go in the ledger as `Ruling: <what> — <why> — <cost if wrong>`.
  - `SKILL.md:27-31` (stop list): "Four things stop you, and only these: an irreversible or destructive operation; a security-sensitive action; a side effect outside this worktree that norms say you ask about first (a merge, a push to a shared branch, a publish); and a plan so broken that every path forward is a guess."
  - Its per-task loop dispatches an implementer, then a task reviewer. A fix loop runs up to 5 rounds (`references/fix-loop.md:20-21`). At the cap the controller adjudicates and parks findings instead of asking (`fix-loop.md:59-75`). Parking a "Real and load-bearing" finding is ruled out; it must be ruled on.
- **superpowers executing-plans**
  - It is the inline variant (`SKILL.md:8-10`).
  - It has the same rulings text (`:36-41`) and the same four stop reasons (`:43-47`). `:31-34` says "Execute all tasks from the plan without stopping."
  - `:24-26`: "if you are on `main` or `master`, your first action is to create a branch."
- **superpowers finishing-a-development-branch**
  - It still presents a menu: "present exactly these 3 options" (merge locally, push and PR, keep) (`:92-104`).
  - For uncommitted files in a worktree (`:15-25`): "If you ask and get no answer (… the session is non-interactive, or they don't reply), the answer is **keep them**."
  - If tests fail, it stops (`:33`). A failing merged result stops everything (`:141`, `:284`).
- **superpowers using-git-worktrees**
  - `:45`: "If not, ask for consent before creating a worktree." It honors any declared preference without asking (`:49`).
  - It asks on a diverged base (`:75`) and on baseline test failure (`:152`, `:178`).
  - On a sandbox permission error it falls back to working in place (`:122`).
- **superpowers dispatching-parallel-agents**: not found. It sits in `skippedSkills` at `tools/upstream-sync/src/adapters/release.ts:26`, so it is not vendored.
- **pstack arena** (`pstack-picks/skills/arena/SKILL.md:3`): "Spawn N parallel candidates at the same task, pick a base, graft the strongest parts of the losers." Candidates run with `run_in_background: true` (`:24`).

### Skills that split work into tickets or tasks

- mattpocock `to-tickets`, `to-spec`, `to-questionnaire`, `handoff` and `implement-spec` are not found in `mattpocock-picks/skills/`. They are in the `SKIPPED` list at `tools/upstream-sync/src/adapters/mattpocock.ts:21-43`. `implement-spec` carries the comment "parallel implementers, no gates" (`:28`).
- `superpowers/skills/writing-plans/SKILL.md:3` is "Use when you have a spec or requirements for a multi-step task". It is the closest vendored decomposer. `subagent-driven-development` runs a `scripts/task-brief PLAN_FILE N` per task (`SKILL.md:207-210`).
- `write-spec` turns an idea into a spec (`write-spec/skills/write-spec/SKILL.md:3`). `docs/components/packs.md:24-26` says `/design-feature` strips its interview.

### Skills that loop until a check passes

- `subagent-driven-development/references/fix-loop.md:20-21`: a fix round is one fix dispatch plus one scoped re-review, five rounds maximum per task. Its ledger line is `fix round <R>/5` (`:54`).
- `test-driven-development` and `systematic-debugging` are vendored. Their descriptions (`SKILL.md:3`) are "Use when implementing any feature or bugfix" and "Use when encountering any bug, test failure". I did not read their loop rules.
- The mattpocock `tdd` and pstack `tdd` skills are skipped (`mattpocock.ts:32`; pstack `SKIPPED`, `pstack.ts:25-`).

### Skills that review or verify

- `verification-before-completion/SKILL.md:17`: "NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE". `:112-113` applies it before commit, PR creation, task completion and moving to the next task.
- `requesting-code-review` (`:3`), `subagent-driven-development/references/final-review.md` and `cannot-verify.md` (the controller must resolve each item itself).
- `pstack interrogate` (`:3`): "Adversaries try to break a change or design, and only findings proven by a run survive." Its line 15 says to "Ask the user when the intent is un[clear]". The line is cut off in my output.
- `pstack blast-radius`, `tob spec-to-code-compliance`, `tob mutation-testing`, `tob property-based-testing`, `tob sharp-edges`, `security-audit` (guidance mode), `ponytail-review`, `ponytail-audit` (a one-shot report that changes nothing, `:3-7`) and `ponytail-debt`.

### Autonomy levels

- ponytail's levels are scope-discipline levels, not autonomy levels (`ponytail/skills/ponytail/SKILL.md:48-52`).
  - lite: "Build what was asked. Name the smaller option in one line and let the user pick."
  - full is the default.
  - ultra: "Also question the request: before building, push back on any part the need does not justify."
  - Skill-wide: "Active for the whole session until the user says 'stop ponytail'" (`:17`).
- ponytail `task-to-pr`, `gain` and `help` are skipped (`release.ts:20`). I found no vendored skill that defines autonomy levels.

### Skills that always wait for a human

- `grilling` (`mattpocock-picks/skills/grilling/SKILL.md`): "Ask the whole frontier in one round… Then wait for the user's answers." It also says "Do not act on it until the user confirms."
- `brainstorming` is described as "You MUST use this before any creative work" (`:3`). `docs/components/packs.md:47-49` says v7.0.2 added a chat approval that would bypass `/design-feature`'s Gate 1.

### Upstream skills present upstream but not picked up

The sources are the skip lists in the sync adapters (`docs/components/packs.md:8-10`).

- **superpowers:** diagnosing-superpowers, dispatching-parallel-agents, receiving-code-review (`release.ts:26`).
- **ponytail:** ponytail-gain, ponytail-help, ponytail-task-to-pr (`release.ts:20`).
- **mattpocock** (`mattpocock.ts:21-43`):
  - ask-matt, code-review, diagnosing-bugs, grill-with-docs, implement, implement-spec, pr, prototype, research, resolving-merge-conflicts, retro, tdd.
  - to-spec, to-tickets, triage, wayfinder, wizard, grill-me, handoff, to-questionnaire, wait-what, writing-for-agents.
- **pstack** (`pstack.ts:25-`): automate-me, bro, create-verification-skill, figure-it-out, maintain-verification-skill, make-bot-ui, no-comments, poteto-mode, reflect, setup-pstack, show-me-your-work, swarm, tdd, technical-writing, typescript-best-practices, and a list of `principle-*` skills. I did not read the whole list.
- **tob:** many upstream plugins are skipped (`tob.ts:14-`). I did not read the full list.
- `THIRD_PARTY.md` records the license and sync adapter per pack. It has no skip lists.

### Not found

- Any vendored agent definition. The one exception is `plugins/flows/agents/spec-compliance-checker.md`, written by the tob adapter (`docs/components/packs.md:21-22`).
- Any pack skill that mentions a queue, a scheduler, multi-task orchestration, or a run record. I did not grep for these terms. This claim rests on the skill lists above.

### Checker on "packs"

checked 46 confirmed 44

#### wrong

- CLAIM: Not found: any vendored agent definition. The one exception is plugins/flows/agents/spec-compliance-checker.md, written by the tob adapter
  CITED: docs/components/packs.md:21-22
  ACTUAL: packs.md:21-22 does say the tob adapter writes spec-compliance-checker.md, but plugins/flows/agents/ also holds pr-test-analyzer.md, which is vendored too. THIRD_PARTY.md:101-102: "`plugins/flows/agents/pr-test-analyzer.md` (Apache License 2.0, Copyright Anthropic, PBC; `LICENSE`), with its `description:` rewritten ... It is synced by `tools/upstream-sync/src/adapters/self-review.ts`". So there are two vendored agents, not one exception.
- CLAIM: THIRD_PARTY.md records the license and sync adapter per pack. It has no skip lists.
  CITED: THIRD_PARTY.md (no line)
  ACTUAL: Mostly true, but THIRD_PARTY.md:82 does mention skips for csharp-skills: "dropped, skipped and unmapped skills and agent mentions." For paper-lookup, the license file it names is `skills/paper-lookup/LICENSE.md` (THIRD_PARTY.md:10). The pack folder has no top-level LICENSE or UPSTREAM file, which every other pack has.

#### uncited

- Conductors read the packs by path (only the neighbouring packs.md:3-6 is cited; the statement itself is at packs.md:6)
- The per-task loop of subagent-driven-development dispatches an implementer, then a task reviewer (stated at SKILL.md:8, which the report doesn't cite)
- The Claude Code plugin docs for hosts are not part of this subsystem
- The review/verify list cites no lines: pstack blast-radius, tob spec-to-code-compliance, mutation-testing, property-based-testing, sharp-edges, security-audit (guidance mode), ponytail-review, ponytail-debt
- I found no vendored skill that defines autonomy levels
- No pack skill mentions a queue, a scheduler, multi-task orchestration or a run record (the report says itself that it didn't grep for these)
- The inventory counts for each pack: they match the folder listing, but the report cites nothing for them except sources.ts by way of packs.md:13-14

#### missing

- pstack's SKIPPED list includes principles that bear directly on unattended runs and are not vendored: 'principle-never-block-on-the-human' (tools/upstream-sync/src/adapters/pstack.ts:55), 'principle-outcome-oriented-execution' (:56), 'principle-sequence-verifiable-units' (:57), 'principle-make-operations-idempotent' (:51). Two skipped skills are also relevant: 'swarm' (:37) and 'automate-me' (:26).
- arena and interrogate set `disable-model-invocation: true` (plugins/flows/packs/pstack-picks/skills/arena/SKILL.md:4). The port note says the Skill tool can't load the sibling skills: they must be read by path at `${CLAUDE_SKILL_DIR}/../<name>/SKILL.md` (arena/SKILL.md:7).
- subagent-driven-development can resume from a ledger at `<workspace>/progress.md`. Tasks with a `Task <N>: complete` line are skipped, a task whose last line is a fix round resumes at the next round, and a ledger that names a different plan is left alone (plugins/flows/packs/superpowers/skills/subagent-driven-development/references/resuming.md:3-12).
- While idle, subagent-driven-development waits in bounded stretches of five to ten minutes. Between stretches it posts one status line and reconciles its live children, chasing any that finished without reporting (subagent-driven-development/SKILL.md:195-200).
- In the fix loop, rounds 1-3 resume the original implementer. Rounds 4-5 dispatch a fresh implementer on a more capable model, and the report file is the persistent memory (subagent-driven-development/references/fix-loop.md:23-34).
- finishing-a-development-branch asks the user to confirm the base branch before a merge if it isn't already known (finishing-a-development-branch/SKILL.md:88-90). It force-pushes only on the human partner's explicit request (:286).
- brainstorming blocks on human approval: "Nothing gets built until your human partner approves the design" (superpowers/skills/brainstorming/SKILL.md:307; approval steps also at :35 and :97).
- interrogate reports findings and does not apply fixes: "Report the findings. Do not apply fixes." (pstack-picks/skills/interrogate/SKILL.md:11).

---

# Reader: why

## Why: interactive conductors, plans-only design runs, no push

`gh` worked (read-only). Several commits are squash merges, so the PR bodies carry the stated reasons.

### 1. Why the conductors are interactive skills with gates

- **Origin.**
  - `27aed1f6` (2026-10-10) added /feature-flow. Its commit message says it runs the chain "with two approval gates and no hook lock. /dev-feature stays the strict mode."
  - The same commit has the line "Claude proposes and recommends; the user decides" and the rule "A gate passes only on the user's explicit approval of the artifact it names".
  - `6be96be1` (PR #48, 2026-10-17) renamed this into the flows plugin. Its PR body says conductors "stop at approval gates and resume from a state file".
- **Reason for skills, not Workflows.**
  - The first recording is in the skill-composition run notes in `9336fd9f` (PR #72, 2026-10-23), at `docs/features/skill-composition/flow.md`. That file is no longer in the tree. The line reads: "Workflows can't take user input mid-run, so gated conductors stay skills."
  - ADR 0011 repeats it as an amendment at `docs/adr/0011-conductors-composed-from-flow-steps.md:93-94`. The wording is "Conductors stay skills, not Workflows: a Workflow can't take user input mid-run, and the conductors have gates. This was recorded during the `skill-composition` feature and not re-tested." The ADR landed in `9a189265` (2026-11-09).
  - No commit or PR records a test of that claim. The ADR itself says it was "not re-tested".
- **Why not a script.** Not recorded. I found no commit, PR or ADR that weighs a script against a skill.
- **Strengthened.**
  - `plugins/flows/steps/gate.toml:5-8` says "Ask with {{ask-user}}, then wait for the answer."
  - `plugins/flows/steps/run-rules.toml:35` says "Preserve all approval gates and wait for real user answers."
  - ADR 0019 (`docs/adr/0019-design-runs-stop-at-the-plan.md:114-116`) says that on the gate page "every decision on it, including the verdict, is asked in chat."
  - ADR 0019 also records that a "pasted reply is a second channel the agent must trust as data".
- **Weakened.** One conductor has no gate.
  - /evaluate (`ab811916`, PR #153, 2026-11-09) is "one unattended run and one page". Its spec says "Never stop to ask anything between the start of the run and the page", with the anti-goal "A run that waits on the user."
  - The same spec rejects the gated /research-feature shape: "adds a stop for a page that changes nothing by itself".
  - The PR gives the reason as "those runs stall: Symposium and Strix at brainstorm, Petri at grounding."
  - It is still in the tree at `plugins/flows/skills/evaluate/SKILL.md:11,24`.
  - Its review in the same commit names the risk of unattended runs: the run fetches URLs that an article chose, and web-mcp's fetch accepts private addresses.
- **Agent limits.** ADR 0005 (`docs/adr/0005-agent-limits-and-models.md:3,7`) was written for ultracode runs that could start "60 to 250 agents". It caps concurrency at 8 and rejected "Banning Workflows in flow phases". That keeps Workflows allowed inside a phase, but it does not make conductors Workflows.

### 2. Why design runs stop at the plan

- **Introduced.** `96081d2d` (PR #222, 2026-12-10) renamed /build-feature to /design-feature and stopped it at Gate 2. ADR 0019 records the reason.
- **Reason, quoted from `docs/adr/0019-design-runs-stop-at-the-plan.md:3-6`.**
  - "Gate 1 reopened in 21 of 44 runs, and 19 of 22 reasons named the plan review."
  - "The user's account: the agent pushed to build before either of them understood the problem and the wiring."
- **Alternatives rejected** (`:119-121`):
  - Keeping one conductor from request to merge. The stated reason is "the reopen count above."
  - A new phase key, or `phase: done` at Gate 2. `done` hides the run from /implement, /review-code and /tidy.
- **Cost accepted** (`:134`): "/design-feature and /implement are always two starts; a small feature costs one more command."
- **Before this.** /feature-flow ran from request to execute and finish (`27aed1f6`). /build-feature "took a run from request to merged code" (ADR 0019 line 3).
- **Later changes.** Not found. I saw no commit that weakens or reverses the stop.
- **Unattended mode.** Not discussed for this decision.

### 3. Why the agent never pushes or opens the PR

- **Earlier wording.** `27aed1f6` and `6be96be1` (2026-10-10, 10-17) set "Commit or push only when the user asks". `6be96be1` also had a /verify description saying it "Never opens a PR or pushes on its own."
- **Hard rule.** `9336fd9f` (PR #72, 2026-10-23) added /integrate and wrote the rule into the shared flow rules: "**Never** run `git push` or a `gh` command that writes (`gh pr create`, `gh pr merge`, …), and never push a CI fix: the owner's sandbox and hooks block them, and pushing is the owner's call. Hand each to the user as a `!` line to type."
  - That is the only stated reason: the owner's sandbox and hooks block pushes, and the push is the owner's call.
  - A fuller reason is not recorded in the PR body or commit messages.
- **Current text.**
  - `plugins/flows/steps/close.toml:7-8` keeps the rule, via `26a21a4e` (PR #114, 2026-11-06). That commit folded /integrate into /review-code's finishing step.
  - `close.toml:22-24` has the agent show the title, body and closing commit at one gate. It then hands over `git push -u origin <branch>` and `gh pr create`, "one at a time", with the user running each.
  - `close.toml:25-26` applies the same rule to CI fixes: "The push of a fix is again the user's to run."
  - `run-rules.toml:43` says "Commit or push only when the user asks".
  - `plugins/flows/steps/decide.toml:66` says "Nothing is merged, pushed or kept before the commits are made."
- **Strengthened.** `close.toml:8` still cites "their hooks block it" as the reason.
- **Weakened.** Not found.
- **Unattended mode.** Not found.

### Unattended or automatic mode in the history

- **Search.** I searched commit messages and diffs for headless, unattended, autonomous, auto mode, factory, queue, ralph and loop.
- **Not found.** I found no ADR, PR or commit that proposes, tests or rejects an automatic mode for the gated conductors. No ralph-style loop or conductor queue was found either.
- **Matches that are unrelated.** "Headless" and "queue" hit browser and web-mcp work. "Autonomous" hit vendored upstream skill text. `9336fd9f` has the research table row "A fixed three-phase pipeline beat autonomous agents" (Agentless, FSE 2025), but it is a literature note, not a decision.
- **Closest relatives.** /evaluate is the only unattended conductor. `docs/solutions/claude-p-*.md` records `claude -p` probes. The `claude -p --safe-mode` note says the plugin's skills do not load there.
- **Excluded.** My `-S` searches also hit "t3 checkpoint" refs from 2026-12-21. I did not open them, per the instruction to ignore the flow-factory folders.

### Checker on "why"

checked 38 confirmed 29

#### wrong

- CLAIM: ADR 0011's amendment is at docs/adr/0011-conductors-composed-from-flow-steps.md:93-94
  CITED: docs/adr/0011-conductors-composed-from-flow-steps.md:93-94
  ACTUAL: The file has 51 lines. The quoted text is at lines 50-51: "Conductors stay skills, not Workflows: a Workflow can't take user input mid-run, and the conductors have gates. This was recorded during the `skill-composition` feature and not re-tested."
- CLAIM: The ADR landed in 9a189265 (2026-11-09)
  CITED: 9a189265
  ACTUAL: git log --diff-filter=A --follow shows the ADR file was first added in 26a21a4e (2026-11-06, #114). 9a189265 (#155, 'give each ADR its own number') is the oldest commit that adds the 'not re-tested' text, so only the amendment wording dates from it.
- CLAIM: ADR 0019 says every decision on the gate page, including the verdict, is asked in chat, at :114-116
  CITED: docs/adr/0019-design-runs-stop-at-the-plan.md:114-116
  ACTUAL: The file has 46 lines. The text is at lines 20-21: "Each gate shows a read-only gate page ... and every decision on it, including the verdict, is asked in chat."
- CLAIM: The rejected alternatives are at ADR 0019 :119-121
  CITED: docs/adr/0019-design-runs-stop-at-the-plan.md:119-121
  ACTUAL: No such lines. They are at 25-27: "Keep one conductor from request to merge. Rejected: the reopen count above." and "A new phase key ... or `phase: done` at Gate 2. Rejected: `done` hides the run from /implement, /review-code's intent lookup and /tidy"
- CLAIM: The accepted cost is at ADR 0019 :134
  CITED: docs/adr/0019-design-runs-stop-at-the-plan.md:134
  ACTUAL: No such line. It is at line 40: "/design-feature and /implement are always two starts; a small feature costs one more command."
- CLAIM: close.toml:7-8 keeps the never-push rule
  CITED: plugins/flows/steps/close.toml:7-8
  ACTUAL: Lines 7-8 are `requires = ["decide"]` and a blank line. The rule is at lines 26-27: "Never run `git push` or a `gh` command that writes; pushing is the owner's call and their hooks block it."
- CLAIM: close.toml:22-24 has the PR gate and the handover of git push / gh pr create one at a time
  CITED: plugins/flows/steps/close.toml:22-24
  ACTUAL: Lines 21-24 are about a merge conflict ("**A merge conflict** ... stop, and resolve nothing on your own"). The PR gate and handover are at lines 41-43.
- CLAIM: close.toml:25-26 says the push of a CI fix is again the user's to run
  CITED: plugins/flows/steps/close.toml:25-26
  ACTUAL: Lines 25-26 are the start of the "**Push and PR**" paragraph. "The push of a fix is again the user's to run." is at line 45.
- CLAIM: close.toml:8 still cites 'their hooks block it'
  CITED: plugins/flows/steps/close.toml:8
  ACTUAL: Line 8 is `text = '''`. The phrase is at line 27.

#### uncited

- No commit or PR records a test of the claim that Workflows can't take user input mid-run (only the ADR's own 'not re-tested' is cited)
- Why not a script: no commit, PR or ADR weighs a script against a skill
- Later changes to the design stop: no commit weakens or reverses it
- Unattended mode is not discussed for the design-stop decision
- A fuller reason for the no-push rule is not recorded in PR bodies or commit messages
- Weakened (no-push): not found; Unattended mode (no-push): not found
- The search over headless/unattended/autonomous/auto mode/factory/queue/ralph/loop found no ADR, PR or commit on an automatic mode for gated conductors, and no ralph-style loop or conductor queue
- 'Headless' and 'queue' hits are browser/web-mcp work; 'Autonomous' hits are vendored upstream text
- -S searches also hit 't3 checkpoint' refs from 2026-12-21
- /evaluate is the only unattended conductor
- docs/solutions/claude-p-*.md records claude -p probes (no line cited)

#### missing

- The gate ask is compiled into a specific Claude Code tool: the {{ask-user}} token in gate.toml renders as 'the AskUserQuestion tool' (tools/harness-compiler/src/templates/hosts/claude-code.ts:11), so a runner without that tool has no way to answer a gate.
- The push/PR handover renders as 'a `! <command>` line to type' ({{user-runs}}, tools/harness-compiler/src/templates/hosts/claude-code.ts:23; used at plugins/flows/steps/close.toml:43), and CI watching renders as `Monitor` on `gh pr checks <pr> --watch` (claude-code.ts:22).
- A gate passes only on the user's explicit approval of the named artifact: '"Sounds good" to an idea isn't approval of a document. Nothing past a gate starts before it passes.' Each gate is also recorded as a dated line under **Gates** in flow.md (plugins/flows/steps/gate.toml:6-11).
- The plan gate asks for approval and a choice of execution method (subagent-driven or native executing-plans) in the same answer (plugins/flows/steps/gate.toml:15-17).
- Every conductor sets `disable-model-invocation: true` (for example plugins/flows/skills/design-feature/SKILL.md:4 and plugins/flows/skills/evaluate/SKILL.md:4), so the model cannot invoke them; the user has to start each one.
- Under `claude -p --safe-mode`, plugin skills and agents do not load, and flows refuses to load while its `dependencies` are missing. The recorded workaround is `--setting-sources project,local` plus `--plugin-dir` on a copy with `dependencies` removed (docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:6-10).
- With `claude -p --input-format stream-json`, user messages queued on stdin merge into one turn. The next message must be written only after the previous `result` event (docs/solutions/claude-p-stream-json-queued-turns-merge-into-one.md:3-11).
- Decide's commits are made only on the user's yes, and nothing is merged, pushed or kept before then (plugins/flows/steps/decide.toml:62-66). Close's merge-conflict stop resolves nothing on its own (plugins/flows/steps/close.toml:21-24). These are further user stops after the plan gates.
