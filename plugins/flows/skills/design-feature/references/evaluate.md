# Evaluate

Read this when plan.md has its tasks and glance accepts it, before the plan review starts.

Follow [plan-review.md](../../../references/plan-review.md): four reviewer subagents with different angles, then
you synthesize and screen. Fit uses pstack `blast-radius`, and the Simpler angle is ponytail `ponytail-review`.
Present the findings, each with options and a recommendation. The user decides each one; you edit the plan, and the
spec or the Design section too if a decision changes them (say so: that edit reopens Gate 1 for that item, recorded on
its Gate line as `Reopened <date>: <why>`, and the gate page is built again for it). Write each finding into the
Design section's **Decisions** as `- **D<n>** <question>` while it is open and add `→ <answer>` once decided, so the
page counts what is open and lists what is decided. A new decision line that changes only tasks does not reopen
Gate 1; one whose answer changes the wiring map, the Flow, the Files, the Seams or an earlier decision does. Unlike
the gate step's phase reset, a Design-section reopen keeps `phase: evaluate` while the Design section is edited and
Gate 1 is approved again.

Optional, for a large or ambiguous design, offer before the review: pstack `architect` (sketch types and signatures
first) or `arena` (several models draft the plan, best one wins). Only on the user's yes.

**Gate 2, plan approved:** the plan and the execution method, in one answer. Before it, re-run glance on the edited plan
(Phase 4; the command is in `<flow-root>/references/planning.md`)
and show the Gate 2 page (the gate page, gate 2). It shows the tasks in build order, which requirements each
one delivers, the files one line each with their task ids, what must not change and what is decided. The message
beside it shows glance's block and the **Test seams** list, with plan.md linked rather than pasted. Each plan-review
finding still open and the execution method are asked in chat, with options and a recommendation. A finding's answer
goes into the Design section's **Decisions** (Phase 5) before the page is built again; the execution method is not a
design decision and goes only on the Gate 2 line as `execution:`, where /implement reads it. Approving the plan
approves the seams.

**After Gate 2** the run stops: set `phase: execute`, the handoff phase /implement runs, and
`now: Waiting for you: /implement <slug>`, then end. This run writes no code; /implement builds the plan with the
method on the Gate 2 line and finishes the run.
