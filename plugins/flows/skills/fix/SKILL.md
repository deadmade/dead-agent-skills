---
name: fix
description: 'Fix a bug from symptom to verified branch: reproduce it, map where it lives and what a fix could break, search upstream for the same issue, find the root cause with systematic debugging, approve it, write the failing regression test first, fix, prove the fix in a scratch worktree, then /review-code and /learn. Resumable. Use for /fix [symptom, error or issue]; no argument resumes.'
disable-model-invocation: true
argument-hint: 'What is broken? (symptom, error text, issue link)'
uses: pstack-picks:how, pstack-picks:why, pstack-picks:blast-radius, superpowers:systematic-debugging, superpowers:test-driven-development
template: references/build-template.md
---

# fix

No fix before its cause is approved, and none without a test, or a runnable check the user agreed to, that
failed first.

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

**A missing piece:**

[step: missing-piece]

## Start or resume

`flow: fix`, template: [build-template.md](../../references/build-template.md). The slug comes from the symptom
(`login-timeout-on-retry`). Fetch an issue link (`gh`, a GitHub MCP, or {{web-fetch}}).

**Called inline** (for a review's red check or finding, or by another conductor), this start doesn't run: the caller
hands over the symptom and the label of its task. In a review that label is `Fix <n>`, or `Check <n>` for a red check,
and it replaces `Task 1` in the task line below and in the Rulings and the files check of `building.md`:
`<label>: base <id>` is written once, here, and its **Files** list is the one this run's gate picks. Phase 4 works in
the caller's tree and on its branch, never in a worktree of its own. An audit file has no **Options** or **Grounding**:
the grounding, the options and the `Picked:` line go under **Findings** with the reproduction. In a flow.md the options
and that line go under `### <label>`, never `### Fix`. The run stops after Phase 5.

[step: state]

[step: start]

## Phase 1: Reproduce

<!-- runs: the symptom, run · output: a command that shows the bug -->

Find the shortest command or test that shows the bug, and run it. Record it and its output under **Findings**. A bug
that shows only sometimes: 20 runs, and the failure count is the reproduction. Can't reproduce: say what was tried, ask
the user for what's missing (input, environment, version). Don't go on guessing.

## Phase 2: Ground

<!-- runs: pstack `how` + `blast-radius`, upstream search · output: where it lives, known issues -->

In one message, written under **Grounding**:

- `pstack-picks:how` on the code path the reproduction runs through, and `git log` on it: a recent change there is the
  first suspect. `pstack-picks:why` when that code looks deliberate.
- `pstack-picks:blast-radius` on that code.
- When a dependency is involved: search the error text and the dependency's issue tracker with {{web-search}}. A
  known upstream bug changes the fix (pin, upgrade, work around); cite it.

## Phase 3: Cause

<!-- runs: superpowers `systematic-debugging` · output: root cause with evidence, the fix options -->

Follow superpowers `systematic-debugging` with the reproduction and the grounding, through its Phase 3 only: its
Phase 4 comes after the gate. An edit made to test a hypothesis is reverted before the gate. The phase ends with a root
cause backed by evidence (a log line, a value, a bisect), not a guess. Write both under **Findings**.
<!-- overrides superpowers/skills/systematic-debugging/SKILL.md: "Did it work? Yes → Phase 4" -->

Write the options under **Options** as `### Fix`: each with what blast-radius says it touches and the files it
changes, the regression test's file included, then your recommendation. The gate shows the cause and all of that; the
user approves one (`- Gate 1, cause approved: <date>`), recorded as `Picked:` under `### Fix`.
`systematic-debugging`'s `defense-in-depth.md` (validation at every layer) applies only as an option the user picks;
otherwise the cause is fixed once.
<!-- overrides superpowers/skills/systematic-debugging/defense-in-depth.md: "Core principle: Validate at EVERY layer data passes through. Make the bug structurally impossible." -->
<!-- overrides superpowers/skills/systematic-debugging/root-cause-tracing.md: "BETTER: Also add defense-in-depth" -->

[step: gate]

## Phase 4: Fix

<!-- runs: superpowers `test-driven-development`, in this session · output: failing test, then the fix -->

[step: worktree]

A baseline failure that is the reproduction itself is expected: record it, and ask only about the others.

Read `<flow-root>/references/building.md` now, also if you read it earlier in this run. Only it has
the builder brief, the list of deviations and the files check.

[step: one-task]

In this order, by superpowers `test-driven-development`:

1. **The regression test.** It reproduces the bug and fails for the stated cause: show the output. The failure has to be
   the bug. A compile error counts only when it is the reported bug. A crash on the way to the fixed line doesn't count.
   When the test would need a harness the repo doesn't have, production-only state or timing it can't control, say so
   and offer the nearest runnable check instead (a script or command whose output shows the bug); it replaces the test
   on the user's yes, recorded under **Options**, and Phase 5 runs it the same way.
2. **The smallest fix** that makes it pass.
3. **The full suite.**

## Phase 5: Prove

<!-- runs: one fresh agent, in a scratch worktree · output: the test before and after the fix, with output -->

The regression test fails on the code before the fix and passes with it. One fresh agent that saw none of the fixing
reruns both and reports each command and its output. It never touches the user's tree. Its prompt holds the fix's
hunks as a diff when step 3 reverts only those:

1. A scratch `git worktree` of a snapshot taken now (`node "<flow-root>/scripts/snapshot.mjs"` prints its id). It holds
   the new files too, so nothing is copied in by hand. Nothing there is committed. Install the dependencies the
   repository's own way; a failed install is no result: report it.
2. With the fix: the test, or the agreed check.
3. Before the fix: every file on the **Files** list but the test goes back to the task's base, the id on its line under
   **Tasks**. Delete the files the fix added first, then `git checkout <base> -- <the other files>`: with an added file
   in its list, it restores nothing. That snapshot keeps any earlier uncommitted work, files git didn't know then
   included. In two kinds of file, revert only the fix's hunks instead: one that also holds the
   test (a Rust `#[cfg(test)]` module), and one that an older run's line lists as untracked at start, which its base
   lacks. When git no longer has the base, do so in every file. Install again when a manifest or lockfile went back.
   Then the same run. The failure has to be the bug. A compile error counts only when it is the reported bug. A crash on
   the way doesn't count.
4. `git worktree remove --force <scratch>`.

A bug that shows only sometimes is proven by 20 runs each way: before the fix it fails at least once, with the fix
never. A proof that doesn't come out as stated sends the run back to Phase 3: the failed fix is reverted (the test
kept) before its gate reopens. A second failed proof goes to the user instead, with both attempts, their commands and
output.

Without subagents: the rerun is an independent check, so it is skipped and recorded under **Skipped**
(`fresh proof: no subagents`). Phase 4's runs are then the only evidence, marked as the author's.

## Phase 6: Finish

<!-- runs: `/review-code`, `/learn` · output: walkthrough, review, lessons, branch handled -->

/review-code's intent is the cause and the fix: the cause under **Findings** and the `Picked:` line under `### Fix`.

Read `<flow-root>/references/finishing.md` now, also if you read it earlier in this run. Only it has
what the review agent gets and returns, who fixes its findings and what is recorded of it.

**Once /learn is done:** Read `<flow-root>/references/deciding.md` now, also if you read it earlier in this run.
Only it has the verdict table, the **Run verdict** line and the closing commit.
