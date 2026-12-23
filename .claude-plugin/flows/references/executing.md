# Executing a plan

Read this when an approved plan is about to be built, before its first task starts.

### Execute

Read the execution skill the plan's gate picked by path and follow it: superpowers `subagent-driven-development`
(subagent-driven) or `executing-plans` (native). It works in the branch or worktree the worktree step set up, with the
builder brief pasted into every brief it writes. Stop where it would invoke `finishing-a-development-branch`, and come
back to this flow's next step.

Before its final review, the executor runs the checks named in the plan's sections after the last task, which no task
brief holds.

**The fifth stop** (**Deviations** in `building.md`) adds to the four that the execution skill names. For deviations it
overrides the skill's continuous execution and its rulings, and a plan correction that is a deviation goes to the user
too.

**Review findings and reports.** Where `subagent-driven-development` rules on what review or a subagent turns up, a
deviation still goes to the user, not a ruling: a finding whose fix is a deviation, in the fix loop (a plan-mandated
finding), at the breaker and in the final review's fix wave, and a `NEEDS_CONTEXT` that carries a deviation. The
session doesn't supply the missing decision itself.

A BLOCKED task is split into smaller tasks only through a deviation: splitting it changes the plan.

Without subagents: native execution only, and its final review is skipped, not done by the main session itself; record
it under **Skipped** as `final review: not checked (no subagents)`.

**Rulings and deferred minors.** Once the final review and its fixes are done, or the review is skipped, and before the
executor may delete its workspace, copy from its ledger (`progress.md` in that workspace) into flow.md, also when the
workspace stays:

- each `Ruling:` line missing from **Rulings**, one dated line each;
- each `minor (deferred)` line missing from **Parking lot**, as
  `` `<file>`: <one-liner> (deferred minor, Task <N>) ``, with "final review" in place of `Task <N>` for the final
  review's. A finding that names no file gets its task's heading in place of the file, or "final review" when it is the
  final review's. Leave out a minor the final review's fixes resolved.

If the ledger is already gone, copy the rulings and the deferred minors from the executor's final message. When they
aren't there either, write `rulings and deferred minors not copied: ledger gone` under **Skipped**.
