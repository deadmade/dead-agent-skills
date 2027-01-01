---
name: review-code
description: 'Review a branch before it merges, the whole repo, or a pull request: run its checks once, settle the intent, pick review lenses from what the diff touches (correctness, lean and spec, tests, docs, security, risk, naming: domain, pattern, meaning), verify every finding, and report on one screen with the full table in docs/audits/. Fixes only what you pick, then confirms the decisions the build made on its own, makes the commits and offers how to integrate; a pull request is only reported on. Never posts or pushes. Use for /review-code [branch|all|pr <number>] [base].'
disable-model-invocation: true
argument-hint: '[branch|all|pr <number>] [base branch or commit]'
uses: superpowers:verification-before-completion, superpowers:systematic-debugging, superpowers:test-driven-development, ponytail:ponytail-review, ponytail:ponytail-audit, pstack-picks:blast-radius, pstack-picks:principle-boundary-discipline, tob-picks:spec-to-code-compliance, tob-picks:mutation-testing, tob-picks:property-based-testing, tob-picks:sharp-edges, security-audit:security-audit, mattpocock-picks:improve-codebase-architecture, mattpocock-picks:grilling, mattpocock-picks:domain-modeling, mattpocock-picks:codebase-design
template: skills/review-code/references/audit-template.md
---

# review-code

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

This flow adds:

- **Never post:** the report stays in chat and in `docs/audits/`.
- **The diff** is the working tree against the merge-base, untracked files included: `git diff <merge-base>` plus
  `git ls-files --others --exclude-standard`.
- **Under `pr`:** Read [references/pr.md](references/pr.md) now, also if you read it earlier in this run. Only it has
  the diff command, the untrusted-data line for every agent's prompt and what a pull request changes in each phase.
- **Lenses are independent.** A lens gets only the diff command, the file list, the intent, the repo's standards and
  its brief (the security lens also the tree's path and the threat model; the lean lens also flow.md's path, when there
  is a run, for the `Big choice:` lines under **Deviations**), never another lens's findings, except inside a `combined`
  agent ([references/lenses.md](references/lenses.md)). A built-in review that the host's review wording in lenses.md
  says "runs forked" counts as fresh.

**Without subagents,** in a review the user started: the lenses, the verifier and the fix check are skipped, the repo's
own checks (Phase 2) still run, and the verdict is `blocked: the review was not done (no subagents)`. An agent a flow
started is itself the independent reader: when it can't start agents, it goes on by lenses.md, and "skip an independent
check" doesn't apply to it.

**A missing piece:**

[step: missing-piece]

## Start

- **Started by the user,** the argument is the target, `branch` (the default), `all` or `pr <number>`, then an optional
  base. All seven phases run in this session, with both gates.
- **Started by a flow** (your prompt says so), you are the agent that reviews its branch. Do Phases 1, 3, 4 and 5, then
  return. You change no code, write only the audit file, never flow.md, and ask nobody: the flow's session has
  settled the checks, and it asks for the picks and fixes them.
  - **You get** the target `branch`, the absolute path of its tree, the base, flow.md and the sections that hold the
    intent, the files its **Artifacts** links, the check run (the commands, each one's result, what the user accepted,
    the commit and `git status --short`), what `interrogate` found, and whether execution ran natively. Work in that
    tree, whatever folder you start in, and give its path to every agent you start. What `interrogate` found joins the
    candidates in Phase 4.
  - **You return** the screen of report.md, the audit file's path, the claims the docs lens didn't check, and `verified`
    or `combined, not verified` (lenses.md says when). Or you stop early and return only `empty diff` (Phase 1) or
    `question: <what you would ask>`. A question is only what the review can't go on without, such as an unclear
    intent: return it as soon as you meet it. A choice about a finding (fix the code or the doc) goes into that finding.

/review-code keeps no flow.md: wherever a step here, `building.md` or `deciding.md` says flow.md, its audit file
(Phase 5) stands in, without `now:`. Its gate lines are numbered in the order reached: the report's gate under
**Findings**, after the `Picks:` line; an inline /fix's gate under **Findings** with its pick; Decide's gate under
**Run verdict**.

## Phase 1: Scope

<!-- runs: the target, the intent question · output: base, diff, intent -->

- **branch:** the base is a named base, else `origin/HEAD`, else `origin/main` or `origin/master`. The scope is the
  working tree against `git merge-base <base> HEAD`, untracked files included, plus what the change should have
  touched and didn't: the tests of changed code, the docs that describe it.
- **all:** every tracked file.
- **pr:** as pr.md says.
- Either way, skip content the repo marks as vendored or generated (CLAUDE.md, a `THIRD_PARTY.md`, a sync script):
  a finding there names the upstream or the sync transform, never the copied file.
- Say the scope in one line (`branch: feat-x ← main, 12 files, +340 −95, 4 commits + uncommitted`,
  `all: 340 files, vendored skipped` or `pr 42: feat-x → main, 5 files`). An empty diff: say so and stop; started by a
  flow, return `empty diff`.

The intent (under `pr`, pr.md instead) is what a calling flow hands over: the spec and the plan of a build flow, a
ticket, or the cause /fix fixed. Otherwise, first match: a `docs/features/*/flow.md` whose `phase:` isn't `done`, with
the spec and plan it links (several: ask which one); issue refs in the commit messages; a path the user names. None: ask
once in one line. "none" skips the spec check, and the report says so. Ask now, while Phase 2 runs; no lens starts
before the intent is settled.

The standards (under `pr`, pr.md instead) are every applicable AGENTS.md and CLAUDE.md (root and changed folders),
CONTRIBUTING.md and similar.

## Phase 2: Checks

<!-- runs: the repo's documented checks, superpowers `verification-before-completion` · output: every check green or pre-existing, or unknown or red and accepted; or a stop; one run -->

Follow [references/checks.md](references/checks.md); under `pr`, pr.md instead.

## Phase 3: Lenses

<!-- runs: the lenses lenses.md picks · output: candidate findings -->

Once the checks are done and the intent is settled, follow [references/lenses.md](references/lenses.md): it says which
lenses run for this diff, with their briefs and models. In one message, start them all. The prompt of every agent this
review starts, the verifier and the passes' agents included, ends with: "Return every finding in full in your answer
(the structured result, when you are asked for one); a separate findings tool doesn't reach the reader." Only the
built-in review doesn't get it: its call has no room for it. Say in one line which ran and which were skipped, and why,
and write the skipped ones under **Skipped**.

Then, in a review the user started, offer in one question, with your recommendation and each one's cost in agents, the
passes the lenses can't run themselves: under `all`, those in lenses.md **`all`**
([references/tests-all.md](references/tests-all.md), [references/harden-all.md](references/harden-all.md)); and the
every-claim pass ([references/docs.md](references/docs.md) **Every claim**) when the docs lens returned claims it didn't
check. Run those the user says yes to; their findings join the candidates. For the hardening pass, pick its domain
files first, as harden-all.md says, so that the offer names the number of agents and their model.

## Phase 4: Verify

<!-- runs: one fresh agent · output: confirmed or plausible, each with a case -->

One fresh agent on {{model:strongest}} that ran no lens gets every candidate, each with the lens or pass that returned
it (merged: the same issue from two lenses is one, citing both), the diff command (under `all`, the scope) and the cited
files, and [naming.md](../../references/naming.md) when a naming candidate is among them, and the threat model when a
security candidate is (lenses.md says which), and the paths of the rule files for the kinds of findings among them
(named below). Its prompt ends with Phase 3's sentence about the answer. Except under `pr` (pr.md), it also gets every
decision record of the run the intent came from, each by path: the spec, the plan, flow.md's `Picked:` lines, Rulings,
Deviations and Parking lot, and every other note in that run's folder that records a decision (port notes, reference
notes). Per candidate it reads the lines and marks it **confirmed** (it read the line, and the failure follows for the
stated case) or **plausible** (likely, not shown). A candidate without a concrete case is dropped and counted. The case
is the input or situation that leads to the wrong result; for an architecture finding, the change that gets harder and
the files it touches; for code against a `Big choice:` line, that line and the code; for a claim no test checks, the
change to the code that no test would notice; for an `undecidable` claim, the two ways to read it; for behaviour no doc
names, what its user can't find out; for a property candidate, the kind of input no test tries; for code to delete, what
works the same without it. A candidate a recorded decision settles (the code does what the decision chose; of several on
one choice, only the newest counts) is dropped, citing the decision's `file:line`, and listed by report.md so the user
can reopen the decision.

For a security candidate it reads every step from the input to the damage, and runs nothing to prove it: `confirmed`
when it read them all, `plausible` when one can't be read, and the finding names that step.

It also sets each finding's severity, whatever the lens proposed, by the rule file of its kind: naming.md for a naming
finding, [docs.md](references/docs.md) **Severity and fixes** for a docs finding,
[tests-all.md](references/tests-all.md) for one of the deep tests, and for a security finding of the lens **Severity and
confidence** in `<packs>/security-audit/skills/security-audit/diff-review/instructions.host.md`. A hunter's candidate
comes without a severity and gets one by the anchors after "Calibrate overall severity with these anchors" in
`<packs>/security-audit/skills/security-audit/SKILL.md`, a `plausible` one too. One that both found takes the lens's
scale. Any other finding: by what goes wrong and how often the code gets there.

A finding is **older than the change** when the same wrong result was there at the merge-base; read the place there
before you mark it. What the change made wrong isn't older, also when its own lines didn't change: a doc line, a
caller, a stored value. Nor is a problem the change makes worse (it can now be reached, or a check that limited it is
gone). Under `all` nothing is marked.

## Phase 5: Report

<!-- runs: report.md · output: one screen, `docs/audits/…` -->

Follow [references/report.md](references/report.md). An agent a flow started returns here.

**Gate 1, report:** the user picks findings by number; under `pr`, pr.md says what the gate approves. Before you ask,
except under `pr`: Read [references/fix.md](references/fix.md) now, also if you read it earlier in this run. Only it has
what `all fix` and the other picks mean, the `Picks:` line and how a pick is fixed and checked.

[step: gate]

## Phase 6: Fix

<!-- runs: the picks, test-first where behaviour changes; one fresh fix-check agent · output: fixes, re-checked -->

Fix the picks by [references/fix.md](references/fix.md). For an inline `/fix` or `/learn`:

[step: call-conductor]

## Phase 7: Decide

<!-- runs: the decisions gate, superpowers `finishing-a-development-branch` · output: decisions, commits, how the branch ends -->

Offer `/learn` first and run it inline.

[step: gate]

**Under `pr`:** Read [references/pr.md](references/pr.md) now, also if you read it earlier in this run. Only it has
where Decide reads instead of the local tree, the one commit it offers and where the run ends.

Read `<flow-root>/references/deciding.md` now, also if you read it earlier in this run. Only it has
the verdict table, the **Run verdict** line and the closing commit.
