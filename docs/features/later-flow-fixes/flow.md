---
flow: feature
phase: done
now: 'Done: PR handed over for fix/flow-proof-and-agent-rules.'
---

# Later flow fixes: flow

## Request

The user pasted the ten contradictions the run `smaller-flows` found in the flows' texts. Four are marked "Yes" and get
fixed there. The six marked "Later" are this run:

> - All building flows: Your last two approvals (decisions, pull request) have no rule for being written down. Only 3 of 5
>   runs I checked noted the decisions one.
> - All building flows: The build's own decisions are copied to the notes only after their original file is deleted. After a
>   compaction, some could be lost.
> - /review-code: Claude Code's built-in review needs everything committed, so it never runs inside a build. The flow uses
>   its own review instead.
> - /review-code all: The extra security and cleanup pass partly repeats the normal bug review.
> - /tidy: It bans all but a few commands, then asks for one that isn't on the list.
> - /learn: It wants proof that a suggested check works, before that check exists.
>
> let's pls tackle the later problems ( we wait for the other solution to finish )

"The other solution" is the run `smaller-flows` (worktree `.claude/worktrees/smaller-flows`, thread "Reduce Oversized
Provider Flow Files"). It rewrites the same texts, so nothing here is built before it is merged.

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Comparison: [trial.md](trial.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2026-12-23, Reopened 2026-12-23: the plan review moves the rule about answers to
  another file and corrects the wiring map (D12 to D18), approved again: 2026-12-23
- Gate 2, plan approved: 2026-12-23, execution: native
- Gate 3, /review-code's findings: 2026-12-23, all four to fix
- Gate 4, decisions approved: 2026-12-23
- Gate 5, pull request approved: 2026-12-23

## Skipped

<!-- Phases the user chose to skip, and why. -->

- risk lens of /review-code: no migration, public interface, wire format, config or hot path changed — accepted 2026-12-23
- the three naming lenses: the change adds and renames no names — accepted 2026-12-23

## Grounding

Measured or read on 2026-12-22 at ca1ae8ad; four reports in [grounding/](grounding/), the last one
([refuted.md](grounding/refuted.md)) by an agent that tried to disprove the others.

- **Last two approvals** ([records.md](grounding/records.md)): 25 of 57 finished builds have a line for the decisions gate, 2
  of 51 for the pull request. Nothing reads these lines, and the yes shows elsewhere in all but one run. One case matters:
  in a run /factory supervises, that line is the only place that says the supervisor answered, not the user.
- **The build's own decisions**: the text copies after the deletion and from a list that was written in 0 of 6 finishes. All
  6 copied from the ledger first anyway. No decision was lost; 6 small review notes were, none through the order. One
  compaction came 19 seconds before a copy, and the ledger saved it. The copy must also happen when nothing is deleted
  (finding F2 of `superpowers-v7-1-follow-up`).
- **Built-in review** ([builtin-review.md](grounding/builtin-review.md)): ran in 1 of 55 reviews. In 21 of the other 54 only
  the run's notes were uncommitted, in 28 real code was. It never sees files git doesn't know, so notes don't disturb it but
  new code is missed. Nobody ever compared it with the brief that runs today.
- **`all`** ([repeats-and-rules.md](grounding/repeats-and-rules.md)): the bloat pass runs ponytail-audit, which now hunts what the
  correctness, lean, tests and security lenses hunt; three small things are its own. The other hardening passes each find
  something nothing else does. No `all` run was ever recorded.
- **/tidy**: the list breaks twice, `grep` and the temporary file. A blank line in that file matches every line. No recorded
  run here.
- **/learn**: 1 of 15 parked checks reads as if a check had run that was never built.
- **Rechecked 2026-12-23 at 6000826d**, after `smaller-flows` (#283), #284 and #285 were merged; the branch was moved up to
  it. All six are still there, read in the merged text (verified):
  - approvals: `steps/decide.toml` lists what is written once Ready, without the gate's own line; `steps/close.toml` names a
    gate for the pull request and lets nothing write flow.md before the closing commit, without saying that commit holds the line;
  - decisions copy: moved to `steps/execute.toml`, now with the deferred minors, still from the executor's final message
    and after its workspace is deleted;
  - built-in review: same condition, now in the `review-host` token of `hosts/claude-code.ts`. A build's review now runs in
    an agent of its own, still before anything is committed. The Codex, Antigravity and opencode package carries the same
    Claude wording, and those programs don't have that skill (inferred);
  - `all`, /tidy and /learn: the same sentences.
  - New bound: a composed flow file may not be longer than 19,000 characters.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

**Extra review (pstack `interrogate`, 2026-12-23, by the user's pick; fable, opus, sonnet and haiku, each in its own worktree
at 4ccfa39f): no verified finding.** The four they reported, each checked again; they also go to /review-code's verifier:

- The built-in review reads the wrong files when the reviewed tree isn't the session's folder (opus): not so in the trial
  (measured). It ran in this checkout, reviewed another worktree and read every file from the snapshot's id with
  `git show` and `git grep`. One run, so no guarantee.
- Two "ends with" rules for one prompt (sonnet): both can be followed, the brief's tail first and the sentence last; the
  trial's reviewer did so. The naming tail doesn't differ on this point.
- The run's own notes are in the snapshot (sonnet): decided, D11.
- The agent that checks one claim doesn't answer in full (haiku): decided, task 5; its short record is meant to name the lines.

## Options

<!-- One `### <decision>` heading per decision, then `Picked: <the choice in plain words>`; below it, the options
offered and the recommendation. -->

### Claude Code's built-in review

Picked: the built-in review in every build, on a snapshot of the uncommitted work (2026-12-23, after the comparison). First pick
the same day: compare first. Both review old changes with known bugs. If the built-in clearly wins, a script makes it
work in every build; if not, it is dropped. My recommendation was to drop it at once.

- **Drop it:** the flow's own correctness brief always runs, plus one line: each deleted line, is its guard still there.
- **Compare first:** the trial is throwaway: it builds nothing and passes no gate. Its cases and rule are in
  [trial.md](trial.md), written before the first run.
  Result: 75% of the known bugs against 56% for the flow's own on the same model and 41% as it runs today; one found bug
  short of the rule for keeping it.
- **Our own text with the built-in's method** (your question, 2026-12-23): copying its text isn't allowed, so an agent wrote one
  that saw neither it nor the cases. 53% on the stronger model, 34% on today's: no replacement.
- **Allow it when only the run's notes are uncommitted:** would have helped 21 of 55 reviews, and keeps two bug reviews.

### Findings that get lost

Picked: fix it in this run (2026-12-23). Every reviewer of /review-code is told to write its findings in the answer itself;
in the comparison 11 of 24 runs had handed them to a reporting tool.

### The other five

One fix each, shown on 2026-12-23, no objection so far; they are approved with the spec.

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

### Plan review round 1 (2026-12-23)

Four reviewers (correctness 9, fit 7, simpler 8, naming 5): 29 findings, none blocking. Four were found twice (the "never
through a tool" clash, the place of that rule, /learn's Phase 3, the searches), one is dropped: another folder name for this
run, since the approvals and links already use this one. 24 are left. The user's
decision on 2026-12-23, for each: my recommendation ("All of them"), as the arrows say.

Measured for it, 2026-12-23, one run in T3 Code: an agent called the built-in on a snapshot of another repository. The findings
came back in the call's own result, as text with file, line and scenario; 2 of 2 planted bugs and a third real one. So the two
worries about a late result and a separate findings tool don't happen in a build here; a terminal session wasn't tried.

Also read: the built design-feature/SKILL.md has 19,518 of its 19,545 characters, so the rule about answers can't go into the
shared step `run-rules`.

1. A late or empty result of the built-in (correctness 1, 2) → say: wait for its findings; none come back → today's brief.
2. "Never through a reporting tool" forbids what a workflow's reviewers must use, and the verifier never reads it (correctness
   3; fit 1, 2; simpler 2) → word it by purpose, once, in review-code/SKILL.md; lenses.md's and naming.md's endings stay.
3. The pull request's approval is written before the yes (correctness 4) → on the yes, with who answered.
4. Under `all`, lean loses "search the whole tree before calling code unused" (correctness 5) → add it.
5. Small diffs, and an agent that can't start agents (fit 3) → the extra checks stay in the one agent; the second case takes
   today's brief.
6. /learn Phase 3 (fit 7, simpler 1) → drop that edit.
7. The trial (simpler 4; correctness 1, 2) → one run instead of two, started as an agent, the way a build does.
8. Small ones: copy after the final review's fixes (fit 4); ledger gone → a Skipped line (correctness 6); no empty line before
   the quote either (correctness 8); /tidy looks in git history only (fit 5); "takes its diff from that id" (correctness 9);
   unread files on the Not checked line (fit 6); no comparison numbers in flows.md, they go to history.md when the run ends
   (simpler 3); no text searches as checks (simpler 5, correctness 7); shorter README row (simpler 6); four guard comments that
   guard nothing are replaced (simpler 7); the answers rule goes into Task 1 (simpler 8); "decisions approved" (naming 1);
   "ledger" (naming 2), Task 2's title (naming 3), the lens names (naming 4).

**Fix check** (one fresh agent, 2026-12-23): every taken point passes except part of 2, plus two new problems and three wrong
line numbers. All fixed the same day, not checked again:

- a build starts the every-claim pass without opening SKILL.md → the sentence also goes into docs.md;
- the ledger-gone sentence cut the list off from its introduction → it now follows the list;
- the trial could pass although the built-in's findings were lost → it also looks at the built-in's own result.

## Tasks

<!-- One line per task: `Task <N>: base <sha>`, untracked at start: <files or none>, then `files clean` or
`deviation` (see Deviations). -->

- Task 1: base 6000826d, untracked at start: this run's folder (docs/features/later-flow-fixes/) — files clean
- Task 2: base ed1de8dc, untracked at start: this run's folder — files clean. Trial (one review, 2026-12-23, measured): the built-in was called as `high ed1de8dc..7de09b0b` and returned its findings directly; 2 of 2 planted bugs, one in a new untracked file; the extra checks ran in the combined agent; staged files and branches unchanged.
- Task 3: base 0592632d, untracked at start: this run's folder — files clean
- Task 4: base 00cb49bd, untracked at start: this run's folder — files clean
- Task 5: base 2d37c777, untracked at start: this run's folder — files clean
- Fix 1: base 4ccfa39f, untracked at start: this run's folder, the review report — files clean
- Fix 2: base 4ccfa39f, as Fix 1 — files clean
- Fix 3: base 4ccfa39f, as Fix 1 — files clean
- Fix 4: base 4ccfa39f, as Fix 1 — files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-23, all tasks: the build skill's test-first method wasn't loaded — every task changes only instruction text, and the plan says no new test file — a wrong sentence shows only when an agent follows it — confirmed
- 2026-12-23, final review: what its reviewer set aside stays as it is — each point is settled by D5 or D11, was so before this run, or is in the plan's Review Focus — the case without the built-in review installed is still untried and could misbehave — confirmed
- 2026-12-23, /review-code: bugs were hunted twice, by the brief of the installed flow and by the built-in on a snapshot, as this branch will do it — a second trial on a larger change — one more agent — confirmed

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Finish. -->

- Nine more mistakes of the same kinds, in [repeats-and-rules.md](grounding/repeats-and-rules.md) under "Found nearby" (eleven
  rows; this run fixed /tidy's empty line and the README's security scan), and the security pack asking for approval a
  second time. A follow-up.
- `plugins/flows/skills/review-code/`: unclear spots the trial's reviewer named, all older than this run: no model for the verifier; who decides when its severity disagrees with naming.md; whether a finding on untouched code is dropped; the docs lens's row in the table misses new undocumented commands; the combined agent isn't told to follow the tests agent's file; `security-review` picks up the wrong branch's diff when the tree is another worktree. A follow-up.
- `plugins/flows/references/spec-compliance.md`: step 2 gives the claim checker no path for the analysis it must write (older than this run). A follow-up.
- `docs/history.md`: this run's line, with the comparison's result (the built-in found 24 of 32 known bugs, today's brief 13 on sonnet and 18 on opus, our own rewrite 17), once this folder goes; the runs before it keep theirs too. A follow-up.

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### The sentence about answers is missing in one place, and two of its neighbours can be clearer

Status: decided 2026-12-23: all three, as recommended (task 5) — confirmed

Found by the build's final review (2026-12-23); each was checked against the files (verified), none seen happening.

- a. `plugins/flows/skills/review-code/references/fix.md`, the prompt of the agent that checks fixes: a build opens this file
  without SKILL.md, so that agent is never told to write its findings in its answer (R4). The file is on no task's list.
  Recommended: end that prompt with the sentence.
- b. `plugins/flows/skills/review-code/SKILL.md`: "every agent this review starts" includes the agents that check one claim
  each, which are meant to answer with a short record only, and the built-in review, whose call has no room for it.
  Recommended: name both as exceptions.
- c. `plugins/flows/steps/execute.toml`: when the ledger is gone, the text gives up, although the same lists may still be in
  the build's last message. Recommended: copy from there first.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                                      | plan task | file:line                                                                                               | test                                                |
| --------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| G1, R1: your last two approvals get a line                | 1         | `plugins/flows/steps/decide.toml:47`, `plugins/flows/steps/close.toml:46`                               | none, by the plan                                   |
| G2, R2: the build's own decisions are copied in time      | 1, 5      | `plugins/flows/steps/execute.toml:52`, `:62`                                                            | none, by the plan                                   |
| G3, R3: the built-in review in every build, on a snapshot | 2         | `tools/harness-compiler/src/templates/hosts/claude-code.ts:21`                                          | two live reviews (2 of 2 planted bugs; this branch) |
| G3, R4: findings are in the answer                        | 1, 5      | `plugins/flows/skills/review-code/SKILL.md:98`, `:116`, `references/docs.md:44`, `references/fix.md:38` | both live reviews                                   |
| G4, R5: `all` without the repeated pass                   | 3         | `plugins/flows/skills/review-code/references/lenses.md:98`, `references/harden-all.md:9`                | none, by the plan                                   |
| G4, R6: /tidy within its own rules                        | 4         | `plugins/flows/skills/tidy/SKILL.md:41`, `:59`, `:66`                                                   | the search command tried by the reviewers           |
| G4, R7: /learn never claims a check ran                   | 4         | `plugins/flows/skills/learn/SKILL.md:79`                                                                | none, by the plan                                   |
| R8: the docs say what the flows do                        | 2, 3      | `docs/components/flows.md:121`, `plugins/flows/README.md:20`, `docs/history.md`                         | none, by the plan                                   |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: ready, 0 to fix before merge, 4 small ones worth doing. All four fixed the same day; a fresh agent
passed each fix, and all checks are green on the fixed tree.
Report: [2026-12-23-review-later-flow-fixes.md](../../audits/2026-12-23-review-later-flow-fixes.md)

## Learned

<!-- What /learn kept, and where. -->

- `docs/components/flows.md`, /review-code: a build opens three of the review's files without its SKILL.md, so a rule for all
  its agents has to stand in those too. Missed twice in this run (plan review for docs.md, final review for fix.md).

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: yes; clean: yes. By Decide's rules, 2026-12-23.
