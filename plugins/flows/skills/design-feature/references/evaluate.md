# Evaluate

Read this when plan.md has its tasks and glance accepts it, before the plan review starts.

When a round of the plan review starts, write `Plan checked at <git rev-parse HEAD>` under **Grounding** in flow.md, in
place of an older one: the build compares its code with that commit. Otherwise, as on a resume, the line stays as it is.

Follow [plan-review.md](../../../references/plan-review.md): four reviewer subagents with different angles, then
you synthesize and screen. Fit uses pstack `blast-radius`, and the Right size angle is ponytail `ponytail-review`.
When the user's decision on a finding changes the spec or the Design section, edit that too, not only the plan, and say
so: that edit reopens Gate 1 for that item as Phase 4 says, with `phase: evaluate` kept. Write each finding into the
Design section's **Decisions** as `- **D<n>** <question>` while it is open and add `→ <answer>` once decided. A new
decision line that changes only tasks does not reopen Gate 1; one whose answer changes the wiring map, the Flow, the
Files, the Seams or an earlier decision does.

Optional, for a large or ambiguous design, offer before the review: pstack `architect` (sketch types and signatures
first) or `arena` (several models draft the plan, best one wins). Only on the user's yes.

**Gate 2, plan approved:** the plan and the execution method, in one answer. Before it, re-run glance on the edited plan
(the command is in `<flow-root>/references/planning.md`) and build the gate page (gate 2). Beside the page, show
glance's block and the **Test seams** list, with plan.md linked rather than pasted. Ask each plan-review finding still
open and the execution method in chat. A finding's answer goes into **Decisions** before the page is built again; the
method goes only on the Gate 2 line, not into **Decisions**. Approving the plan approves the test seams.

**After Gate 2** the run stops: set `phase: execute`, the handoff phase /implement runs, and
`now: Waiting for you: /implement <slug>`, then end.
