# Gate 1

Read this when the grill's questions are settled, before Gate 1, and each time Gate 1 is reopened.

**The check.** One fresh agent on {{model:strongest}} compares the design with the code. It gets spec.md, plan.md's Design
section, the request, the **Grounding** and **Prior art** sections of flow.md, the ADRs, the sections **Big choices** and
**Payoff** of [options.md](../../../references/options.md), this angle, and the reviewer prompt tail of
[plan-review.md](../../../references/plan-review.md), with "design" in place of "plan":

```
Compare this design with the code it changes; there are no tasks yet. Look for: a contradiction with existing code
(file:line); a wrong path, line, caller, name or fact; a file the design has to change and doesn't list (a test that
pins a text or a behaviour, a doc that becomes untrue, another caller of a changed interface); a responsibility in the
wrong module; a change in behaviour the design doesn't name (callers, data, formats, configs); a part of the request
that neither document covers; a decision that can't work as described; a big choice, as options.md defines it, that no
"Big choice:" line names, or one marked "(my call)" that had more than one sensible way; a payoff whose reason doesn't
count by options.md; a design that is too easy, as it defines that. Try what you can in a scratch copy, and change
nothing in the repository.
```

**Its findings.** Check each one against its source yourself; drop one you can't trace and say so. Correct a wrong fact
in both documents at once and list it beside the gate page. What needs a choice becomes an open line under
**Decisions**, asked below. Log every check under **Plan review** in flow.md as `### Design check, <date>`, with its
findings or "no findings". When the user skipped the questions, list the choices marked `my call` once beside the gate
page instead of asking each.

**Without subagents** the check is skipped: write `design check: not checked (no subagents)` under **Skipped**.

**Gate 1, spec and Design section approved:** when the frontier is empty and the findings are worked in, ask each open
decision or question, with its options (for a big choice, by [options.md](../../../references/options.md)), write the
answers into **Decisions**, and bring the spec and the whole Design section to them. Then build the gate page (gate 1),
show it beside a five-line summary of what changed, and ask the user to approve spec.md and plan.md's Design section in
one answer.

**A reopened Gate 1** goes through that gate again, for the changed items. The check runs again only when a decision
changed the design's shape (a new module, a new library or another approach), or when it never ran on this Design section.
