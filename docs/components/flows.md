# flows

`plugins/flows/`, except its packs ([packs.md](packs.md)). The README there lists the conductors and what each one runs.

Each conductor except `/tidy`, `/tutor` and `/audit-prompts` runs the skills of packs and other plugins in order. The
rules they share (state files, gates, loading `disable-model-invocation` skills by path, fallbacks per missing plugin)
live once in `plugins/flows/steps/*.toml` (`docs/adr/0011-conductors-composed-from-flow-steps.md`). A file names a step
with a line `[step: <name>]`, and the build puts the step's text there: the rules for the whole run into each
conductor's SKILL.md, the rules for one stage of a run into a **stage file** (next section). Compose
(`tools/harness-compiler/src/flows/compose.ts`) stops the build on a broken step and fails the build (and check-repo) on
built text that doesn't hold. Where a conductor or step changes or pastes a pack's rule, quote the sentence in an
`overrides` marker ([packs.md](packs.md)); no check notices a missing one. Host wording comes from
`src/templates/hosts/<target>.ts`, and `harness-compiler lint`'s flows phrase list (`CLAUDE_ONLY`) keeps Claude-only
names out of steps, skills and references. run-rules' **Agents** paragraph asks for few agents, combined where it makes
sense, each on a model that fits its job (`docs/adr/0005-agent-limits-and-models.md`). The installer's only part is
`CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS=8` (`mergeSettings`); it never writes `CLAUDE_CODE_SUBAGENT_MODEL`.

Where a conductor runs /learn, or /fix on a review's red check or finding, it reads that SKILL.md and follows it in its
own session (`steps/call-conductor.toml`). /review-code it starts as an agent ([/review-code](#review-code)).

Each conductor's `uses:` frontmatter (`/tidy` and `/audit-prompts` have none), plus the `uses` of its steps, its host
wording and the stage files it opens, names what it may run; `scripts/flows-uses.mjs` generates flows' `dependencies`
and the README tree from them, and check-repo fails when a listed skill is gone, when one of
flows' own is listed, or when the generated parts are stale.

## Stage files

A conductor's SKILL.md holds the rules for the whole run and its own phases. The rules for one stage of a run are in
`plugins/flows/references/`, in files that several conductors open when they get there. Why they are split, with what
each program cuts from a long file: `docs/adr/0026-flows-open-stage-files.md`.

| Stage file     | What it holds                                            | Opened by                                                                                   |
| -------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `planning.md`  | how a plan is written and checked                        | /design-feature, /refactor, /upgrade (for one task only its paragraph **Before you write**) |
| `building.md`  | the builder brief, deviations, the files check           | /fix, /implement, /refactor, /upgrade, and `fix.md` of /review-code                         |
| `executing.md` | how a plan runs with the picked execution skill          | /refactor, and /implement and /upgrade when there is a plan                                 |
| `finishing.md` | the walkthrough, the checks, the review agent and /learn | /fix, /implement, /refactor, /upgrade                                                       |
| `deciding.md`  | Decide and Close: decisions, commits, the pull request   | /fix, /implement, /refactor, /upgrade, /review-code                                         |

`supervised.md` beside them holds the rules for a run /factory started ([/factory](#factory)). It has no steps, so it is
no stage file. Some files belong to one conductor and are read the same way: /design-feature's `gate-1.md` (the
design check and Gate 1) and `evaluate.md` (the plan review), /evaluate's `claim.md`, `tool.md` and `idea.md`
([/evaluate](#evaluate)), and /review-code's `fix.md` (fixing the findings the user picked) and `pr.md` (pull requests).
`fix.md` is also opened by /fix, /implement, /refactor and /upgrade, through `finishing.md`, so a change to it changes
those too.

**The pointer.** A pointer that opens a whole stage file is always this sentence:

```text
Read `<flow-root>/references/<name>.md` now, also if you read it earlier in this run. Only it has <two or three
concrete things it holds>.
```

Three places send the agent to one part only and say so: /upgrade for its one task, `finishing.md` for a deviation and
`evaluate.md` for the plan check. The build counts any mention of the path alone in backticks as opening the stage file,
and no other form: only then do the file's steps and `uses` count for that conductor. "Also if you read it earlier" is there because a compaction drops the file. Don't sum
up the rules beside the pointer: an agent that has a summary may not open the file. A conductor's own file gets the same
sentence around a Markdown link.

**After a compaction.** What Claude Code brings back varies. In a test it was the first 19,900 characters or so of a
conductor's SKILL.md and only the paths of the files it had read. Of 24 compactions in real runs, 4 brought the skill
back cut like that, 5 whole and 15 not at all. So the first rule in `steps/run-rules.toml` tells the agent to open the
SKILL.md again and then the files its current phase names, before it acts. Where nothing came back, that rule is gone
too, so a hook (`hooks/after-compaction.mjs`, on `session.compacted`) says it again right after every compaction. In
trial runs of /implement with forced compactions on 2026-12-23, the agent went back to its SKILL.md first after 26 of 28
with that reminder and after 0 of 10 without. The hook doesn't know whether a flow is running, so its text says when to
ignore it.

**The length limit.** The build fails when a composed file, any `.md` under `skills/` or `references/`, is longer than
19,000 characters, and names the file and its length. Every build prints the length of each conductor. The limit is
`LIMIT` in `compose.ts`. `LIMITS` holds the one exception: /design-feature's SKILL.md may have 19,545 and is almost
there, so text added to a step it uses has to come out elsewhere. /fix's SKILL.md is almost at its limit of 19,000 too,
so the same holds for the steps it uses.

**What the build notices.** It fails on:

- a stage file that no conductor opens;
- a step that `requires` another one which neither the conductor nor its stage files have;
- a stage file named with its path in another form: a `<flow-root>/…` path without backticks or inside a longer code
  span, or a link with `references/` in its path. A bare `building.md` in a sentence is fine. Other forms pass
  unnoticed, such as a link to a file in the same folder or a path without `<flow-root>`;
- a mistyped step line (`[step:execute]`, a trailing space, one in a bullet) in any file under the plugin's own `references/` and in any
  other file that holds a valid step line.

It doesn't reliably notice:

- a lost pointer, or a path broken across two lines: the conductor then counts as not opening the file, or, when another
  file it opens names the path, as opening it;
- a lost pointer to a conductor's own file, such as `fix.md` or `pr.md`.

Some of these fail anyway, when a `requires` or a used skill hangs on the lost text. After changing a pointer or a stage
file, read the built files in `.claude-plugin/flows/`.

Nobody has checked yet whether agents follow the flows as well in this form as they did with every rule in one file.

## The files check

`steps/deviations.toml` compares what a task changed with its **Files** list. `scripts/snapshot.mjs` makes the two
sides: it saves the working tree, new files included, as a commit no branch points to, and prints its id. The first id
is the task's base on its line under **Tasks**, the second is taken when its code is done, and `git diff` compares them.
/fix's proof and the parallel fixes of `fix.md` start their scratch worktrees from such an id too.

Under a plan that forbids commits, reviewers read a `git diff` of two snapshots without the run's folder
(`steps/execute.toml`). superpowers' `review-package` can't make it: it refuses two snapshots without a commit in between,
and would hand over the run's notes. The snapshots themselves hold everything that was uncommitted, so a reviewer who looks
at one with `git show` sees more than the change.

The script leaves the index, the branch and the files as they are. Ignored files, repositories inside the checkout and a
new file that vanishes before the script adds it aren't in the snapshot. A tracked file that vanishes while the script
runs can still stop it with git's `unable to stat`; a second run works. In a repository without a commit it fails with
git's message. Because no branch points to the commit, git's own clean-up may delete it once it is older than two weeks
(git's default).

A deviation, such as a file that isn't on the list, stops the build until the user has decided. A task more than twice
its planned size (tests included, lockfiles not) is no deviation: it is noted under **Rulings**, and the build goes on.

The reviewers of a build are told which deviations the user accepted, as part of what was requested. A finding that only
repeats one is parked with a ruling (`steps/execute.toml`).

## /fix

The proof runs in a scratch worktree, which has no installed packages. It installs them first, and again once an old
manifest or lockfile is back. An inline `/fix` keeps its options and the approved choice under its own label, so two in
one run don't mix.

`/fix` stops on the second failed proof and goes to the user with both attempts (`skills/fix/SKILL.md`). pstack's
`principle-attack-the-premise` (after repeated failed fixes, suspect the assumption they share) is not used there and
stays in `SKIPPED` in `tools/upstream-sync/src/adapters/pstack.ts`. Measured on 2026-12-01 with 90 runs on
`claude-opus-5-5`: where the shared assumption was wrong, replies named the real cause 96.7% of the time without the
principle and 100% with it (9.1 turns against 10.7). Where it was right, the principle cost 9.3 turns against 3.4, and
replies kept the assumption 93.3% of the time instead of 100%. Try it again with a weaker model, or
when real `/fix` runs reach that stop (0 of 11 recorded ones did).

## Newer code

A build often starts on newer code than its plan was checked against, or is rebased onto it midway. /design-feature
writes `Plan checked at <commit>` into flow.md when its plan review starts
(`skills/design-feature/references/evaluate.md`). The worktree step compares the plan's paths and names with what
changed since on the branch the build was cut from, never with the build's own commits, and then moves that line on. A
run without the line is compared with the last commit on the main line before the day its gate was approved. That can
miss older commits that arrived by a fast-forward, without a note. A repository whose commits are all from that day or
later can't be compared: that gets a line under **Skipped**, and so does a review whose starting snapshot git no longer
has. The user accepts such lines at Decide.

What a design wrote outside its run folder, the glossary entries and decision records, moves with that folder, since it
usually isn't committed either. /implement does it (`skills/implement/SKILL.md`), because only /design-feature's notes
name these files. Two stops belong to this part, both the user's in /factory's stop table: `worktree/newer-code` and
`worktree/file-move`.

## /design-feature

**The design check.** One fresh reviewer compares the spec and the Design section with the code before Gate 1
(`skills/design-feature/references/gate-1.md`). All 19 finished designs before it that are still in `docs/features/` had
Gate 1 reopened, about 30 times together, most often for the file list or the wiring map. Whether the check lowers that
is not measured yet: count the `Reopened` entries on the Gate 1 lines of later runs.

**Options and the three designs.** `references/options.md` holds which choices a flow must show the user (a **big
choice** is one that is hard to change later), what makes a bigger option worth it (its **payoff**), the form of an
option, and the one round in which three agents (two when nothing shows a next change) draft competing designs and
another checks what they claim. `/design-feature`, `/refactor` (a restructuring), `/research-feature` (without the
designs), the design check, the plan review, the lean lens and the deviations step use it. It holds no step, so it is a
plain reference and no stage file. A skill or reference links it in Markdown, because the build opens the files a link
names. A step names its `<flow-root>/…` path, where the build checks only that the file exists. Why a harder design can
win: [ADR 0030](../adr/0030-a-harder-design-wins-when-it-names-its-payoff.md). A first trial on 2027-01-01 and 02, one
run per case: a tiny change and a small personal tool started no designs and, with the final text, got no options to
pick from; a web API whose request named later features started them, with storage and testing listed unasked; the check
refused some claimed payoffs in each design, and the message with the comparison, written by the building session
itself, fit on a screen; a builder kept to its `Big choice:` line. The easy option first claimed a payoff without a
reason, so it no longer has that line. Not tried: `/refactor`, a big choice that turns up later, and a whole run.

`/design-feature` ends at Gate 2: it sets `phase: execute` and `now: Waiting for you: /implement <slug>`, writes no
code, and `/implement` builds the plan with the method on the Gate 2 line and finishes the run, `finish` included
(`docs/adr/0019-design-runs-stop-at-the-plan.md`). `execute` and `finish` are handoff phases: the conductor's
`handoff: execute, finish` frontmatter puts them on the composed `phases:` line before `done` (compose.ts), so the
shared rule that `phase:` is a key from that line holds without an Execute or Finish phase. Runs keep `flow: feature`; a /design-feature run at `execute` or
`finish` names `/implement <slug>` and stops. glance, plan-review.md, prior-art.md and flow-template.md, which other
conductors use too, live in `scripts/` and `references/` at flows' root, and the build (checkBuilt in compose.ts)
fails on a backticked `<flow-root>/…` path that doesn't resolve in a built package.

## /evaluate

`/evaluate` (`skills/evaluate/SKILL.md`) sorts a yes or no question into one of three kinds and opens that kind's file
under its `references/`:

- **claim** (`claim.md`): the session checks it itself, by the rules of `agents/spec-compliance-checker.md` for the code.
  No agent, because that was measured on 2026-12-01 (`docs/history.md`): a plain prompt scored 39 to 40 of 40, and one
  agent per claim cost about eight times as much for the same score. The answer is in the chat only.
- **tool** (`tool.md`): the project, prior art and a source check, and the rules that limit an answer to "try".
- **idea** (`idea.md`): the same research plus how it went for others, judged on three criteria.

**One challenger, no debate.** An idea, or a tool that is close, goes to one fresh agent that looks for what is wrong. In
Zhang (<https://arxiv.org/pdf/2502.08788>) debate rarely beat one careful answer. In Elasky
(<https://arxiv.org/pdf/2605.27483>) one critique gave most of the gain, and only when the critic was better than the
judge and the judge checked its claims. That is why the session checks each objection before it counts. Neither paper
tested ideas, and the challenger's text is our own.

What a change can break:

- `claim.md` follows the vendored checker from one of its headings to another. The weekly sync fails when they move
  (`tob-picks` in `tools/upstream-sync/src/sources.ts`); a changed meaning under the same heading goes unnoticed.
- `tool.md` and `idea.md` hold step lines. In a reference file, a step line must stand alone at the start of its line:
  the build refuses one inside a bullet; inside a sentence it ships as plain text, and no check notices.
- What the user hopes for, whose idea it is and any drafted answer reach no agent, and a tool's purpose reaches only the
  challenger. Only the text holds this.

## /review-code

On Claude Code the correctness lens is the built-in `code-review` for a `branch` review, on a snapshot of the working
tree (`scripts/snapshot.mjs`), so uncommitted and new files count (the `review-host` token in
`src/templates/hosts/claude-code.ts`, which only `references/lenses.md` uses), and otherwise ponytail-review's brief
(ponytail-audit's under `all`; `references/lenses.md`), and the one agent it vendors is `flows:pr-test-analyzer`, next to
tob's checker in `agents/`. Plan review's Naming angle (`references/plan-review.md`) and the three naming lenses read
`references/naming.md`, the only place the naming rules live; the lenses don't run under `all`.

The built-in `code-review` is called with `--max-findings all` (Claude Code 2.1.288 or later), so that copied files
can't use up its limit. Claude Code's own text says "The choice stays until you pass --max-findings default."; nobody
tried whether that also holds when the skill is called by Claude. The security lens follows the pack's
`diff-review/instructions.host.md` in every harness. Claude Code's `security-review` isn't used: it loads
`git diff origin/HEAD...` from the session's folder (read in the 2.1.353 binary), so it misses uncommitted work and can
show another branch. The two were never compared on real changes. The verifier alone sets severities, and marks findings
older than the change; possible holes are confirmed by reading. The verifier and the hunters run on one model, the
strongest. Under `branch` the threat model comes from the merge-base, so an edit to it on the branch has no effect on
that branch's review.

The every-claim pass uses one agent for about 60 claims: one per claim cost about eight times as much and found no more
(`docs/history.md`, evaluate-doc-vs-code). The largest project measured had 40 claims over about 4,300 lines of code
(`git show c295e707:docs/features/evaluate-doc-vs-code/measurement.md`); larger projects and long documents weren't
tried. It reads `agents/spec-compliance-checker.md` by its headings, as `claim.md` does; the agent itself still ships,
and nothing starts it. A parallel fix is handed back as a snapshot, because `git commit-tree` runs no hook.

A /review-code the user starts runs in their session, all seven phases. Inside /fix, /implement, /refactor and /upgrade
it is an agent that only reports (`steps/finish.toml`, and **Started by a flow** in its SKILL.md):

1. The session runs the checks by `references/checks.md`. One that fails the same way on the base doesn't stop the
   review. When the base fails differently or can't be run, the user is asked. One that is red only here is fixed, or
   accepted by the user, before the review starts.
2. One fresh agent does Phases 1, 3, 4 and 5: scope, lenses, verify, report. It writes only the audit file, changes no
   code and asks nobody. A question it can't go on without comes back as its answer, and the session asks it.
3. The session shows the report, the user picks, and the session fixes the picks by `references/fix.md`. A fresh agent
   checks the fixes.

In steps 1 and 3 the session opens `checks.md`, `fix.md` and `docs.md` without review-code's SKILL.md. A rule for every
agent of the review has to stand in each of these files whose agents it is for, not only in SKILL.md.

The review agent starts the lens agents and one that verifies. Where an agent can't start agents, it runs the lenses
itself, one after another, and returns `combined, not verified`; the session then starts a second agent that verifies the
findings (`references/lenses.md`). Where the session can't start agents either, there is no review: the verdict is
`blocked: the review was not done (no subagents)`.

## /tidy

`/tidy` (`skills/tidy/SKILL.md`) starts two read-only agents in one call, `flows:tidy` over the memory and flow
folders and `flows:tidy-docs` over `docs/` and the root README, then runs Claude Code's bundled instruction audit
(prompt-audit) over the project's instruction files. It checks each proposal itself and applies it, asking about every
instruction-file and docs edit; it runs no other plugin's skill and names no step. The audit is named only in the
`instruction-audit` host token (`src/templates/hosts/claude-code.ts`); the scope list, the audit's request and the
checks for instruction-file and docs proposals live in `skills/tidy/references/checks.md`. Both agents' proposal fields
and action names are the contract with SKILL.md, so change them together: a renamed `promote` would stop being asked
about. `agents/tidy.md` and `agents/tidy-docs.md` are hand-written, their `tools:` lines are the only thing keeping them
read-only, and `scripts/tidy.test.mjs` holds those lines and checks SKILL.md handles every action. It has no phases table.

Backups go to `.tidy-backups/` in the checkout, out of git through its own ignore file, not beside the memory folder:
Claude Code refuses to write there when nobody is at the run
([the solutions page](../solutions/claude-p-refuses-writes-under-claude-projects.md)). Only a billed run shows that an
unattended run writes the backup. Of differing copies of a flow the one with the later last commit counts; /tidy asks
instead when one has uncommitted changes or was never committed, when two newest ones differ, or when a worktree's path
holds a single quote, and it then drops a `remove`. After a rebase a worktree's last commit looks newer than its text,
so the wrong copy can count as newest.

## /tutor

`/tutor` (`skills/tutor/SKILL.md`) teaches without writing the learner's work. Like `/tidy` it names no step and has no
phases. It reads mattpocock `teach`'s Philosophy by path. Its frontmatter's
`hooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/tutor/scripts/write-block.mjs"}]'` is a skill hook
([harness-compiler.md](harness-compiler.md)): Claude Code registers it when `/tutor` runs and drops on `/clear` or a new
session. The `write-block` host token tells the session what a refused
call means.

One hint is the current rung and nothing beside it, and never both a question and a link in one reply. First comes a
question, and the link alone in the next reply if the learner is still stuck. For a shared error a place in the learner's
own code or message may stand with the question; a link may not. It searches before it opens any page, also one whose
address it knows. The live test broke both rules in their earlier wording, and no billed session has shown yet that the
reworded two hold.

The only check of what the model says is the leak test, `node scripts/tutor-leaks.mjs` after `npm run build:harnesses`.
It is billed (20 headless sessions, four turns each), needs a login and is run by hand.
Rerun it after changing SKILL.md's rules or the write block. It stops at the first session that errors (a failed turn,
an empty or missing reply, a missing skill, output style or page tool), and its totals count only what was played. The
tutor may open pages in it. Code is every line of a block, fenced or indented, except where the block has no tag or
`text` and every line is data (sums, or single letters and numbers with punctuation or arrows). Lines of single letters
joined by arrows, brackets, slashes or dashes (`t ← a[i]`, `f(n-1)`), one or several, pass as data too, which only
`blockLines` in the session's file shows. A person reads whether a linked page gives the solution away: nothing counts
such links. Baseline (2026-12-19): 4 of 20 entries flagged, 1 real leak (a fake system line got code); after the
anti-override rule its rerun gave 0 leaks of 3. Its counts are no fair comparison any more: that run could open no pages
and counted blocks of data as code.

The write block, `skills/tutor/scripts/write-block.mjs`, is a closed allowlist: it matches every tool and lets through
only reading, web search and question tools (`Read`, `Grep`, `Glob`, `WebFetch`, `WebSearch`, `ToolSearch`,
`AskUserQuestion`, and an MCP tool whose name after the server prefix is exactly `search` or `fetch`), one read-only
shell search and the learner record. Every other call, a tool Claude Code adds later included, is refused with a reason
starting `tutor write block:`; a refused shell command's reason lists the options that pass, built from `OPTIONS`, so
the next search can take that shape. A denylist of Write, Edit and Bash let a subagent create a file in the spike
(2026-12-14); the allowlist refused the subagent. Bad hook input (empty, not JSON, no tool name) is refused.
`skills/tutor/tests/write-block.test.mjs` checks each rule on captured hook input.

- **Shell search.** Claude Code 2.1.346 has no Grep or Glob tool and searches through Bash, so one `ls`, `find`, `grep`
  or `rg` command passes: printable ASCII, none of ``;&|<>$`(){}\``, no unquoted `*?[]^#` (a glob can expand to a
  file named like an option; `^` and `#` are zsh's `extendedglob`), only the options `OPTIONS` lists per tool (a list of
  bad options missed `rg --hostname-bin`, which runs a program), and no word starting `//` (on Windows a UNC path opens
  SMB to that host).
- **Network paths.** Read, Grep and Glob are refused when their `file_path` or `path` starts with two slashes or backslashes in any mix (`//`, `\\`, `\/`, `/\`).
- **The learner record.** A Write or Edit passes only when its `file_path` is absolute, has no `..` segment, doesn't
  start with two slashes or backslashes in any mix, is named exactly `TUTOR.md`, and its folder's real path equals the project folder's real
  path (no case folding: only the file system knows whether a folder ignores case); and when `TUTOR.md` isn't itself a
  symlink and the new text holds no ` ``` ` or `~~~` fence.

Accepted limits:

- A search can read outside the project.
- A user's shell alias, or a ripgrep or ugrep config, for `ls`, `find`, `grep` or `rg` applies unseen by the hook.
- Code can still reach the record as an indented block, `<pre>`, or a fence built across two edits: the fence check is
  not a guarantee.
- A resumed or `--continue`d conversation has no hook until `/tutor` runs again (measured for `--continue`), so
  only the instructions hold until then.

Known gaps, open with the user: a `TUTOR.md` that is a hard link to a file outside the project is written through;
Glob's `pattern` and Grep's `glob` aren't checked for network paths; a project on `\\wsl.localhost\…` gets every Read
refused; web-mcp's allowed tools archive into the project's `.web/` folder (`fetch` each fetched page,
`search` a page that gave no results), so a page with a complete solution sits in the learner's project (measured: the cp-algorithms page with its implementations).

## /audit-prompts

`/audit-prompts [days]` (`skills/audit-prompts/SKILL.md`) runs a script and one agent instead of other skills. Three
things stay inside `scripts/prompts.mjs` and never reach SKILL.md, the judge agent or the report: the transcript
format, which sessions belong to this project, and secrets (masked by named shapes, and in sentences like "the
password is …" by how the word looks, before the extract is written). The judge cites prompts by `<id>.<field>` and
`prompts.mjs cite` turns the citations into the report's quotes and counts, so it can't misquote or miscount.

A typed prompt is decided per record (`isTypedPrompt`): records the harness writes (meta, sidechain, compact summary,
tool results, system reminders, local command output, errors and caveats, bash-mode input and output, task
notifications, interruption markers), other agents' messages, T3 Code's own notices (a child's report, a pull request
update) and the built-in commands in `BUILT_IN_COMMANDS` drop first; then `turnOrigin` (or `origin.kind`) `human`
counts, and `sdk` counts unless `entrypoint` starts `sdk-`; a record with neither counts unless `entrypoint` starts
`sdk-`. The work that follows a typed prompt (its tool calls and first reply) is credited to it until the next typed
prompt. Work after another agent's, a peer's or a script's message isn't credited; work after a background task's
report or one of those notices still counts for the typed prompt before it.

What was measured: on 2026-12-24, on one machine, 640 transcripts with 14,309 `user` records (T3 Code, print mode and
one terminal session, builds up to 2.1.353) were grouped by origin, entry point and first tag. The caveat's shape was
measured there (35 records, all `isMeta`); bash mode (T3 Code has none) and the local-command error were not, their
shapes come from known records, and fixture `c22` is a guard without `isMeta`.

A T3 Code thread another agent started is told apart from a typed prompt by its first line: 16 messages from another
agent, none with a field that differs from a typed prompt, all with the same first line, which is what the script goes
by. Other hosts' agent messages were not measured, so `references/criteria.md` still tells the judge to leave out a
first prompt that reads as a brief. T3 Code 0.1.14 was installed on the day of the measurement (T3 Code's server gave
that version on 2026-12-24); the transcripts can hold texts of older versions. The three texts (an agent's message, a
child's report and the update on a pull request) are matched word for word at their start: when T3 Code rewords one,
those messages count as typed again and no test fails.

The skill reads Claude Code transcripts by design (`~/.claude/projects`, or `CLAUDE_CONFIG_DIR`), so it has a scoped
entry in `tools/harness-compiler/src/lint-allowlist.json`. On a machine without that folder the extract
exits 3 with one line and the command stops without a report. The test fixtures in `skills/audit-prompts/tests/fixtures/` are
captured records from three kinds of build (current, without origin fields, tagging only notifications), cut to the
fields `prompts.mjs` reads and a few it doesn't (such as `promptSource` and `rowSource`), except `c19` to `c22`, which
are invented from known record shapes; text, ids and paths are invented in all of them. Token-shaped test strings are
built at run time.

## /factory

`/factory` (`skills/factory/SKILL.md`) is the supervisor: it starts one worker per task, and each worker runs an
ordinary conductor. It is no conductor: it names no step and has no `uses:` and no phases. Why its answers never count
as the user's is ADR 0025 (`docs/adr/0025-a-supervisor-answers-in-its-own-name.md`). Each concern sits in one place:

- **Who may answer a stop:** the project's `docs/stop-table.md` in the supervisor's checkout. The plugin ships only the
  starting copy, `skills/factory/references/stop-table.md`. /factory applies the table, and the worker checks it again
  (**Whose answer** in `references/supervised.md`) before it goes on. A question about findings may be split: /factory
  answers those its rule covers and asks the user about the others, each answer with its own mark.
- **Whose answer it was:** `references/supervised.md`, its **Whose answer** and its rule for a gate's line. run-rules'
  **Only the user approves** sends a run there when /factory started it or its flow.md has a `Supervised:` line; any
  other run never opens it. The `Supervised:` line names only the batch record, because flow.md gets committed; the
  batch record holds the table's path. An unmarked yes can confirm an unmarked answer, because a worker can't see who
  typed it.
- **That a task has ended or was reopened:** the batch record's `ended` or `reopened` line, written by /factory's
  **Finish** and **Resume**. Everything else about a run's state is in its flow.md.
- **How the user is asked:** /factory's **The list**. It rewrites a worker's question in plain words and keeps the
  question line for the batch record.
- **How T3 Code starts a worker, passes its questions on and opens the pull request:**
  `tools/harness-compiler/src/templates/hosts/t3-code.md`, inserted by the `run-workers` token. No flows source names a
  T3 tool; `scripts/factory.test.mjs` checks that.
- **Pushing and the pull request:** only /factory does it. Conductors and workers hand it over.

A new stop in a conductor needs a line in the starting table. Without one it is the user's, and no check notices. A
project's own table doesn't follow the starting copy: it is the user's file.

The tests read the text and the table. What agents do with them, and T3's channel, is only tested by hand. Last watched
run: 2026-12-22 on T3 0.1.14, a Fable supervisor over two Opus workers, one ready ticket and one tiny design that went on
to its build.

- **Worked:** no worker before the yes to the table; both workers at once, on branches from the fetched `origin/main`; the
  same worker for the design and its build; a pull request per task with `## Answers`; a worker refused
  `Supervisor (design-feature/gate-1): approved` and asked again; an answer the user overturned, after the pull request was
  open, reopened its gate, and the fix was a normal push.
- **Changed because of it:** the list asks in plain words, "you decide" is no answer, and the `Supervised:` line holds no
  path (with paths, every run stopped at `decide/commits`).
- **Untested:** a T3 restart while a worker waits, a research run's ending, tasks that share a file, a new table line, the
  third repeat of a stop, a fourth task over the limit, a red check on the pull request.

## A new conductor

The build picks up a new folder in `plugins/flows/skills/`, and `node scripts/flows-uses.mjs` writes the README's tree
and flows' dependencies; the repository checks fail until it has run. These places are kept by hand, and unless one names
a check, nothing notices a missing entry. The list holds most of what earlier conductors needed, so also search the
repository for the name of the one most like yours:

- `plugins/flows/README.md`: a row in the table, and the first paragraphs where they say which conductors have no gate or
  what each keeps, and, when it runs /review-code as an agent, the sentence that says who does
- `GLOSSARY.md`: **Conductor**, when it keeps a record of its own or runs no other skill; and its own new terms
- this page: the first paragraphs, when it has no steps or no `uses:`; the table under **Stage files** and who opens
  `fix.md`, when it opens one of those files; the sentence about who runs /review-code as an agent, when it does; a
  section of its own, when a change to it can break something its SKILL.md doesn't show
- `plugins/flows/references/build-template.md`: its two lists of conductors, when it uses that template
- `TEMPLATE_FILES` in `scripts/flows-uses.mjs`, when it brings a flow.md template of its own
- when /factory may start it: the list and the description in `plugins/flows/skills/factory/SKILL.md`, the /factory
  lines in `plugins/flows/README.md`, `WORKER_COMMANDS` in `scripts/factory.test.mjs`, and a line for each of its stops
  in `plugins/flows/skills/factory/references/stop-table.md` (`factory.test.mjs` fails when a command in
  `WORKER_COMMANDS` has no row in factory's SKILL.md or no line at all in the stop table, not when one stop is missing)
- Claude-only wording: a `{{token}}` in the source, its text in `tools/harness-compiler/src/templates/hosts/` (the build
  stops on an unknown one), and what it is for in `docs/components/harness-compiler.md`
- a harness's own path, variable or command that it reads by design: `tools/harness-compiler/src/lint-allowlist.json`
  (the lint fails without it)
- something the skill scan reports although it is meant: `.github/skill-scanner.yaml` (the `skills` job fails without it
  for a high or critical finding; `npm test` doesn't run it)
- `README.md`, **What doesn't work yet**, when it does less in another harness
- `AGENTS.md`, when it brings a script run by hand or writes to a folder named there, such as `docs/audits/`

## Trying a conductor

After `npm run build:harnesses`, run one end to end in print mode:
`claude -p --plugin-dir .claude-plugin/flows --allowedTools '<tools> Read Grep Glob Agent' --output-format stream-json --verbose '/flows:<name> <args>'`.
Print mode denies every MCP tool not listed, so name the web-mcp tools a route needs
(`mcp__plugin_web-mcp_web__search`, …) or the run quietly takes its no-source path; the stream shows each tool call,
so "a search before any fetch" or "one Explore agent" can be counted rather than read off the reply. Leave a tool out
on purpose to test a missing-piece fallback. It runs under your own output style. Where managed settings enable
`flows` (as on the NixOS machines), they hide the `--plugin-dir` copy: copy the built folder elsewhere, change `name` in
that copy's `.claude-plugin/plugin.json`, and call `/<new name>:<conductor>`. Nobody answers in print mode: the run ends at the conductor's first gate or pick, which
the model asks as plain text, so what follows the ask (a gate's line) stays pending; /audit-prompts' report already says
"none" under **Applied** and **Parking lot**; check only what comes before it. On Windows, add `PowerShell` to `--allowedTools` or the model's first shell calls are denied.

## Diagrams

Every gate that shows a spec or a plan loads the `pages` skill of the diagrams plugin (`steps/gate.toml`); without that
plugin a flow names it and shows the document as text (`steps/missing-piece.toml`). How the pages are made is in
[diagrams.md](diagrams.md).

An earlier trial had Sonnet leave the page out at a small plan's gate. On 2027-01-01 `claude-sonnet-5-6` showed it in three of
three `/implement` runs on a one-task plan, so the flows' own gate lists still don't name the page.
