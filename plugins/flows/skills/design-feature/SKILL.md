---
name: design-feature
description: "Design a feature through the skill chain: ground in the code and in how other projects solve it, draw the wiring, brainstorm with options, write the spec, grill it with domain docs and ADRs, write the plan and evaluate it adversarially. Two approval gates, no lock; it stops at the approved plan, which /implement builds. Use for /design-feature [what to design]; no argument resumes the active feature, a run's slug resumes that run, and an approved research.md from /research-feature starts a run from that report."
disable-model-invocation: true
argument-hint: "What do you want to design (or a run's slug, or a research.md)?"
uses: superpowers:brainstorming, write-spec:write-spec, mattpocock-picks:grilling, mattpocock-picks:domain-modeling, pstack-picks:architect, pstack-picks:arena, pstack-picks:blast-radius, ponytail:ponytail-review
template: references/flow-template.md
handoff: execute, finish
---

# design-feature

One entry point that runs the skills this marketplace already ships, in order, stops at two gates for the user and
ends at the approved plan, which /implement builds.

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

This flow adds:

- No task is written before Gate 1 (the Design section is, in Phase 1) and nothing is built in this
  run: it ends at the approved plan, and /implement builds it.
- Every claim about another project or a library cites a source fetched in this session (rules in
  [prior-art.md](../../references/prior-art.md)).

**A missing piece** (a plugin or a pack file this flow uses):

[step: missing-piece]

## Start or resume

`flow: feature`, template: [flow-template.md](../../references/flow-template.md). A flow.md with no `flow:` line
is an older run of this conductor: treat it as `feature`.

An argument that hands over an approved research report (`docs/features/<slug>/research.md`, from
`/research-feature`) starts a new run, with the report's question as the request and a slug of its own, never the
research run's. Phase 1 links the report as the prior art and reuses that run's **Grounding**.

[step: state]

[step: start]

A run whose `phase:` is `execute` or `finish` is /implement's now: given its slug, name `/implement <slug>` and stop.
Without an argument, skip such runs when you look for one to resume, as you skip `done` ones.

A run resumed after `ground` that has no plan.md, or one without a `## Design` section, writes that section (Phase 1's
form) from its **Grounding** before its next gate; if it is already past Gate 1, it also records
`Reopened <date>: Design section added` on the Gate 1 line. Its gates show the gate page only if its spec.md also has
`## Requirements`; an older spec keeps today's diagrams page.

## Phase 1: Ground

<!-- runs: pstack `how`, a prior-art agent · output: grounding notes, prior-art report, plan.md's Design section -->

Ask nothing yet. In one message, start both:
[step: ground-code]
[step: prior-art]

Phase 2 starts with questions, so the report has time to land. Write a short summary of each into flow.md under
**Grounding** and **Prior art** as they land, including the source check's counts.

**Design section.** Once the codebase grounding is in (the prior-art report may still be running), write `plan.md`
with only its `## Design` section, before brainstorming asks anything. Its `### Wiring map` names the entry points,
call sites and modules the work touches, and the behaviour that must not change, each with `file:line`. Its
`### Flow` is the flow graph the gate page draws first. Its `### Files` marks each touched file new, changed, removed or
moved. Write all three in the forms `<flow-root>/skills/diagrams/references/gate-page.md` gives.
`### Seams` and `### Decisions` start empty; Phases 2 and 3 fill them. Draw it from the code you read, not from
memory, and link it in flow.md under **Artifacts** as `Plan: plan.md (Design section only until Gate 1)`.
When plan.md already exists (a reopened Gate 1, or a resumed run), edit its `## Design` section in place and
never recreate the file: it may already hold tasks that are not committed. glance and the plan check start in
Phase 4, once plan.md has tasks: an edit to the Design section alone is not glance-checked.

## Phase 2: Brainstorm

<!-- runs: superpowers `brainstorming`, write-spec, the seam question · output: spec -->

Follow superpowers `brainstorming` with the feature request. Hand it the grounding as context it already has. These
change it:
[step: seams]

- Instead of the spec, as the step above says, seam lines go into plan.md's Design section under `### Seams`: the
  spec says what users get.
- The approaches message (**Options**, below) names the seam of each cross-cutting concern, so the user picks it with
  the approach.
- **First message.** It ends with a question, never with the spec draft or a design to take whole ("If I were
  designing this myself"), even when nothing looks open: the report needs the time, and the approaches come from it.
  Approving a design in chat isn't Gate 1, which is the user's review of the written spec and the Design section.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "If nothing is open when you write your first message and there's one sensible way, steps 1 to 3 happen in that message (see Your First Message)." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Their approval covers the approach and the design: write the short design doc as approved and go on to the plan." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "After your question, end with the design you'd build if it were your call, so they can take it whole:" -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "If they say so, that's their approval of the approach and the design: write the short design doc as you stated it and go on to the plan." -->
- **Recon.** It may look further in the codebase when the grounding leaves a gap. It doesn't search the web: the web
  recon is already running (or done, from a research run), with its source check.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Do recon. Once you have a bit of grounding and looking further would help, go look:" -->
- **Options.** Brainstorming wants the user describing before seeing options; keep that. Once you know why they want
  it, present the approaches from the prior-art report, also when the user talks only about outcomes: per option, the
  shape in two lines, who does it this way (links), trade-offs for _this_ codebase, rough effort. End with your
  recommendation and why. The user picks; record the choice and the rejected options in flow.md under **Options**, one
  `### <decision>` with `Picked: <the choice in plain words>`.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Recommend one and say why, then ask which way they want to go; if they've handed you the how, say you'll go with your pick instead." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Someone who talks about outcomes is handing you the how: make those calls and state each in a line." -->

[step: smallest-option]

- **Size.** A quick task (everything that matters is in the request, or a new standalone thing that fits in one file)
  doesn't need this flow: say so and offer to leave it. Only on the user's yes, set `phase: done` with a note and offer
  `/implement <the task as a ticket>`. A small change stays in the flow: its short spec draft is the spec, and Gate 1,
  the seam lines and the plan's Global Constraints all apply. For a change small enough to show whole, brainstorming
  writes no draft: write it yourself. The user may skip the Grill for a small change; record that in flow.md.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "This is a quick, clear task. Do it, and say what you did." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "Build it, and say what you built and which defaults you chose." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "With their yes, make it, test-first where there's behavior to test." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "There's no design doc and no plan for a change you showed whole." -->
- **Skip.** If the user tells brainstorming to skip the questions or just build it, brainstorming ends without a spec.
  Write it yourself from the request and the grounding, mark every choice you made as your call, and go to Phase 3;
  the grill stands in for the builder check. Gate 1 still applies.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "If they tell you instead to skip the questions or just build it, this skill is done:" -->
- **Spike.** A spike the user agrees to is allowed. Record it in flow.md as throwaway: it isn't building, it doesn't
  pass Gate 2, and keeping its code goes through the plan like any other code.
- **Spec shape.** brainstorming asks every question; write-spec only shapes the text. When the spec draft is written
  (brainstorming's, or your own under **Skip** or for a change shown whole), read write-spec at
  `<packs>/write-spec/skills/write-spec/SKILL.md` and follow its PRD Structure and Acceptance Criteria guidance for
  these sections only, in this order: `## Summary` (one or two sentences on what the user gets; write-spec has no such
  section), `## Problem`, `## Goals`
  (`- G<n> <goal>`), `## Non-goals` and `## Requirements`, split into `### P0`, `### P1` and `### P2`, each
  requirement `- **R<n>** <what the user gets>` with indented `- Given …, when …, then …` lines. P0 to P2 rank what
  the feature delivers, all of it: P0 must work for the feature to be worth having, P1 makes it good, P2 is the polish
  last. Anything the feature doesn't deliver is a non-goal, never a P2. Nothing else goes in: no user stories, success
  metrics, timeline, open questions or technical notes. Skip its own interview (the questions were brainstorming's),
  its connector step and its follow-up offers; open questions go to the grill and the chat, and Gate 1 is the review.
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
- **Exit.** Once the spec is written (for a project, with the builder check folded in), stop: Gate 1 is the user's
  review of it and the Design section, after the grill. Don't invoke `writing-plans`, even though brainstorming's
  hard gate says to. Revise plan.md's Design section (wiring map, Flow, files block, Decisions) to the chosen
  approach before Gate 1. Link the spec in flow.md and go to Phase 3.
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "4. Invoke the superpowers:writing-plans skill." -->
  <!-- overrides superpowers/skills/brainstorming/SKILL.md: "After the design doc is approved, the next step is the plan: invoke superpowers:writing-plans and no other skill." -->

## Phase 3: Grill

<!-- runs: mattpocock `grilling` + `domain-modeling` · output: sharper spec and Design section, glossary, ADRs -->

Follow `grilling` and `domain-modeling` (both mattpocock-picks; this is what `grill-with-docs` does) on the spec.
The design tree is the spec's open and assumed decisions; facts come from the code and the prior-art report, not
from the user. Recommended answers are fine here.

- The tree has one branch per cross-cutting concern: the seam question from Phase 2. Each answer is that concern's
  seam line, in the Design section's **Seams**.
- Resolved terms go into `GLOSSARY.md` (or the one `GLOSSARY-MAP.md` points at) as they happen; ADRs only under
  domain-modeling's three conditions. Link them in flow.md. An ADR takes the next free number in `docs/adr/` on the
  base branch; check again when it is committed, since another branch may have taken that number meanwhile.
- Write every settled decision into the Design section's **Decisions** as `- **D<n>** <question> → <answer>`, and
  fold what it changes for users into the spec. The spec holds no seam lines, decisions or file paths. A decision
  still open stays in the list without an answer. The spec and the Design section are what the plan is written from.
- Revise plan.md's Design section (wiring map, Flow, files block, Decisions) to the grill's answers before Gate 1.

**Gate 1, spec and Design section approved:** when the frontier is empty, ask each decision or question still open
with {{ask-user}}, giving its options and your recommendation. Write each answer into the Design section's
**Decisions** before the page is built. Then show the gate page (gate 1) beside a five-line summary of what changed,
and ask the user to approve spec.md and plan.md's Design section in one answer. The page is read-only: it holds no
answers or controls and only counts what is still open, which at Gate 1 is nothing by design: every open
decision was asked first. Tasks are written only after this gate.

[step: gate]

## Phase 4: Plan

<!-- runs: superpowers `writing-plans` · output: plan tasks -->

Write the tasks into `plan.md`, below its Design section, from the approved spec and Design section. When writing a
task shows the Design section is wrong (the code doesn't fit the wiring map, the Flow or the Files), stop, edit the
Design section, and say so: that edit reopens Gate 1 for that item, recorded on its Gate line as
`Reopened <date>: <why>`, and the gate page (gate 1) is built again and approved before the tasks go on. Unlike the
gate step's phase reset, a Design-section reopen keeps `phase: plan` while the Design section is edited and Gate 1 is
approved again.

plan.md already exists: edit it, never recreate it. Its Design section stands in for writing-plans' header (Goal,
Architecture, Tech Stack and Spec), so write no header; the tasks go below `## Design`.
<!-- overrides superpowers/skills/writing-plans/SKILL.md: "Every plan MUST start with this header:" -->

[step: before-you-write]

[step: plan-shape]

Every task also gets `**Delivers:** R<n>, …` right below its **Does:** line: the spec requirements it delivers. A
pure-prep task leaves it out and says why in **Does:**. Gate 2's page marks a requirement no task delivers. The seam
lines plan-shape copies are the Design section's **Seams**.

[step: plan-check]

## Phase 5: Evaluate

<!-- runs: reviewer subagents per plan-review.md · output: revised plan -->

Follow [plan-review.md](../../references/plan-review.md): four reviewer subagents with different angles, then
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
(Phase 4) and show the Gate 2 page (the gate page, gate 2). It shows the tasks in build order, which requirements each
one delivers, the files one line each with their task ids, what must not change and what is decided. The message
beside it shows glance's block and the **Test seams** list, with plan.md linked rather than pasted. Each plan-review
finding still open and the execution method are asked in chat, with options and a recommendation. A finding's answer
goes into the Design section's **Decisions** (Phase 5) before the page is built again; the execution method is not a
design decision and goes only on the Gate 2 line as `execution:`, where /implement reads it. Approving the plan
approves the seams.

[step: gate]

**After Gate 2** the run stops: set `phase: execute`, the handoff phase /implement runs, and
`now: Waiting for you: /implement <slug>`, then end. This run writes no code; /implement builds the plan with the
method on the Gate 2 line and finishes the run.
