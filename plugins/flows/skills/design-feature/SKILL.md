---
name: design-feature
description: "Design a feature: ground it in the code and in how other projects solve it, draw the wiring, brainstorm with options, write the spec, grill it with domain docs and ADRs, write the plan and evaluate it adversarially. Two approval gates; it stops at the approved plan, which /implement builds. Use for /design-feature [what to design]; no argument resumes the active feature, a run's slug resumes that run, and an approved research.md from /research-feature starts one."
disable-model-invocation: true
argument-hint: "What do you want to design (or a run's slug, or a research.md)?"
uses: superpowers:brainstorming, write-spec:write-spec, mattpocock-picks:grilling, mattpocock-picks:domain-modeling, pstack-picks:architect, pstack-picks:arena, pstack-picks:blast-radius, ponytail:ponytail-review
template: references/flow-template.md
handoff: execute, finish
---

# design-feature

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

This flow adds:

- No task is written before Gate 1, and this run builds nothing: it ends at the approved plan, which /implement builds.
- Every claim about another project or a library cites a source fetched in this session (**Source rules** in
  [prior-art.md](../../references/prior-art.md)).

**A missing piece** (a plugin or a pack file this flow uses):

[step: missing-piece]

## Start or resume

`flow: feature`, template: [flow-template.md](../../references/flow-template.md). A flow.md with no `flow:` line
counts as `feature`.

An approved research report as the argument (`docs/features/<slug>/research.md`, from `/research-feature`) starts a new
run: the report's question is the request, and the slug is its own, never the research run's. Phase 1 links the report as
the prior art and reuses that run's **Grounding**.

[step: state]

[step: start]

A run at `phase: execute` or `finish` is /implement's now: given its slug, name `/implement <slug>` and stop; without an
argument, skip it like a `done` one.

A run resumed after `ground` whose plan.md is missing or has no `## Design` section writes that section (Phase 1's form)
from its **Grounding** before its next gate; past Gate 1, it also records `Reopened <date>: Design section added` on that
gate's line and follows [references/gate-1.md](references/gate-1.md). Without `## Requirements` in its spec.md, its gates show the document page.

## Phase 1: Ground

<!-- runs: pstack `how`, a prior-art agent · output: grounding notes, prior-art report, plan.md's Design section -->

Ask nothing yet. In one message, start both:
[step: ground-code]
[step: prior-art]

As they land, sum up each briefly in flow.md under **Grounding** and **Prior art**, with the source check's counts.

**Design section.** Once the codebase grounding is in (prior art may still be running) and before brainstorming asks
anything, write `plan.md` with only its `## Design` section, from the code you read, not from memory. `### Wiring map`
(what the work touches and what must not change), `### Flow` and `### Files` take the forms in
`references/gate-page.md` of `diagrams:pages` (without it, the headings are enough); `### Seams` and
`### Decisions` start empty, and Phases 2 and 3 fill them. Link it in flow.md under **Artifacts** as
`Plan: plan.md (Design section only until Gate 1)`.
Never recreate an existing plan.md (a reopened Gate 1, or a resumed run): edit its `## Design` section in place, since
it may hold uncommitted tasks. glance runs only once plan.md has tasks (Phase 4).

## Phase 2: Brainstorm

<!-- runs: superpowers `brainstorming`, write-spec, the seam question · output: spec -->

Follow superpowers `brainstorming` with the feature request, and the grounding as context it already has. These
change it:
[step: seams]

- Seam lines go under `### Seams` in plan.md's Design section, not into the spec. The approaches message (**Options**,
  below) names them too, so the user picks each seam with its approach.
- **First message.** It ends with a question, never with the spec draft or a design to take whole, even when nothing
  looks open. Approving a design in chat isn't Gate 1.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "If nothing is open when you write your first message and there's one sensible way, steps 1 to 3 happen in that message (see Your First Message)." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Their approval covers the approach and the design: write the short design doc as approved and go on to the plan." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "After your question, end with the design you'd build if it were your call, so they can take it whole:" -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "If they say so, that's their approval of the approach and the design: write the short design doc as you stated it and go on to the plan." -->
- **Recon.** Only in the codebase, where the grounding leaves a gap; the web recon already runs or is done.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Do recon. Once you have a bit of grounding and looking further would help, go look:" -->
- **Options.** Once you know why they want it, present the approaches, also when the user talks only about outcomes.
  Read [options.md](../../references/options.md) now, also if you read it earlier in this run. Only it has which choices
  you must show, what makes a bigger option worth it and when three agents draft designs. The user picks; record that
  and the rejected options under **Options** in flow.md, as its comment says.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Recommend one and say why, then ask which way they want to go; if they've handed you the how, say you'll go with your pick instead." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Someone who talks about outcomes is handing you the how: make those calls and state each in a line." -->
- **Size.** A quick task (everything that matters is in the request, or a new standalone thing that fits in one file)
  doesn't need this flow: say so and offer to leave it. Only on the user's yes, set `phase: done` with a note and offer
  `/implement <the task as a ticket>`. A small change stays in the flow with a short spec, and every rule here still
  applies. For a change it showed whole, brainstorming writes no draft: write it yourself.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "This is a quick, clear task. Do it, and say what you did." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Build it, and say what you built and which defaults you chose." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "With their yes, make it, test-first where there's behavior to test." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "There's no design doc and no plan for a change you showed whole." -->
- **Skip.** When the user says to skip the questions or just build it, brainstorming ends without a spec. Read
  options.md, as above. Write the spec yourself from the request and the grounding, mark every choice you made as your
  call, and go to Phase 3; the grill stands in for the builder check.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "If they tell you instead to skip the questions or just build it, this skill is done:" -->
- **Spike.** Allowed on the user's yes. Record it in flow.md as throwaway: its code is kept only through the plan.
- **Spec shape.** Once a draft exists (brainstorming's or yours), read
  `<packs>/write-spec/skills/write-spec/SKILL.md` and follow its PRD Structure and Acceptance Criteria guidance for
  these sections only, in this order and gate-page.md's forms: `## Summary` (one or two sentences on what the user
  gets), `## Problem`, `## Goals`, `## Non-goals` and `## Requirements`, each `- **R<n>** <what the user gets>` with
  indented `- Given …` lines. P0 to P2 rank what the feature delivers, all of it: without P0 it isn't worth having, P1
  makes it good, P2 is the polish. What it doesn't deliver is a non-goal, never a P2. Nothing else goes in: no
  technical notes. Skip the rest of write-spec, its questions too; open questions go to the grill.
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Future Considerations (P2): Explicitly out of scope for v1 but we want to design in a way that supports them later." -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "P2s are architectural insurance — they guide design decisions even though you are not building them now." -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Ask the user what they want to spec." -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Ask the user for the following. Be conversational — do not dump all questions at once." -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Constraints: Technical constraints, timeline, regulatory requirements, dependencies" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "If these tools are not connected, work entirely from what the user provides." -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Produce a structured PRD with these sections." -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "User Stories: Standard format" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Success Metrics: Leading indicators (change quickly) and lagging indicators (change over time), with specific targets" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Open Questions: Unresolved questions tagged with who needs to answer (engineering, design, legal, data)" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Timeline Considerations: Hard deadlines, dependencies, and phasing" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Ask the user if any sections need adjustment" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Offer to create follow-up artifacts (design brief, engineering ticket breakdown, stakeholder pitch)" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Note any technical considerations or constraints" -->
  <!-- overrides write-spec/skills/write-spec/SKILL.md: "Write acceptance criteria in Given/When/Then format or as a checklist:" -->
- **Exit.** Once the spec is written (for a project, with the builder check folded in), stop: its approval is Gate 1,
  after the grill. Don't invoke `writing-plans`, whatever brainstorming's hard gate says. Bring the whole Design section
  to the chosen approach, then go to Phase 3.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "4. Invoke the superpowers:writing-plans skill." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "After the design doc is approved, the next step is the plan: invoke superpowers:writing-plans and no other skill." -->

## Phase 3: Grill

<!-- runs: mattpocock `grilling` + `domain-modeling`, a design check · output: sharper spec and Design section, glossary, ADRs -->

Follow `grilling` and `domain-modeling` (both mattpocock-picks) on the spec.

- The design tree is the spec's open and assumed decisions, with one branch per cross-cutting concern: Phase 2's seam
  question. Each answer is that concern's line under **Seams**.
- An ADR's number must be free on the base branch too: check again when it is committed.
- Write every decision into **Decisions** as `- **D<n>** <question>`, `→ <answer>` once settled, and fold what
  it changes for users into the spec. The spec holds no seam lines, decisions or file paths.
- Bring the whole Design section to the grill's answers before Gate 1.

Read [references/gate-1.md](references/gate-1.md) now, also if you read it earlier in this run. Only it has
how a fresh reviewer compares the design with the code, what its findings become, and how Gate 1 is asked.

[step: gate]

## Phase 4: Plan

<!-- runs: superpowers `writing-plans` · output: plan tasks -->

Write the tasks into `plan.md`, below its Design section, from the approved spec and Design section. That section stands
in for writing-plans' header (Goal, Architecture, Tech Stack and Spec), so write no header.
<!-- overrides superpowers/skills/writing-plans/SKILL.md: "Every plan MUST start with this header:" -->

Read `<flow-root>/references/planning.md` now, also if you read it earlier in this run. Only it has
the four lines every task gets, the **Test seams** list and how glance checks the plan.

Every task also gets `**Delivers:** R<n>, …` right below its **Does:** line: the spec requirements it delivers. A
pure-prep task leaves it out and says why in **Does:**.

When a task shows the Design section is wrong (the code doesn't fit its wiring map, Flow or Files), stop, edit it and
say so. **That or any edit that changes what the spec or the Design section decides reopens Gate 1 for that item:** put
`Reopened <date>: <why>` on its Gate line, and do what [references/gate-1.md](references/gate-1.md) says for
a reopened gate. `phase:` stays, unlike the gate step's reset.

## Phase 5: Evaluate

<!-- runs: reviewer subagents per plan-review.md · output: revised plan -->

Read [references/evaluate.md](references/evaluate.md) now, also if you read it earlier in this run. Only it has
which findings reopen Gate 1, what goes beside the Gate 2 page, and how the run ends after Gate 2.

[step: gate]
