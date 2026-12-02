# Mock content for the gate-page layout trial

Sample content, written for the mocks only (not the approved spec). A Gate 1 page shows spec.md plus plan.md's
Design section; every block on the page is derived from these two files by our renderer.

## spec.md (sample)

# /design-feature

## Summary

The design run writes a customer-facing spec and a wired plan, then stops at Gate 2; /implement builds it.

## Problem

Runs of /build-feature approve the spec before anyone knows the wiring: in 21 of 44 runs Gate 1 reopened, and 19 of 22
reasons name the plan review. The user and the agent build before they understand the problem.

## Goals

- G1 The wiring is known before the spec is approved.
- G2 A spec reads as what users get, in under one screen per requirement.
- G3 A gate page can be judged in two minutes.

## Non-goals

- Building inside the design run (moves to /implement).
- A new phase key for parked runs.
- Changing /evaluate, /fix or the bundle beyond the rename's wording.

## Requirements

- **R1** (P0) A design run stops at an approved plan.
  - Given Gate 2 passed, when the run ends, then flow.md shows `phase: execute` and /implement continues it with no new gate.
- **R2** (P0) Agents draw the wiring map before the first question.
  - Given a new run, when Phase 1 ends, then plan.md holds a Design section with entry points, call sites and must-not-change behaviour, each with file:line.
- **R3** (P0) The spec says what users get, not how.
  - Given a written spec, when it is checked, then it has Problem, Goals, Non-goals, Requirements with acceptance criteria and Open questions, and no file paths.
- **R4** (P0) Each gate shows a page built from spec.md and plan.md.
  - Given a requirement or decision with no block on the page, when the page renders, then the render fails and names it.
- **R5** (P1) Decisions and the verdict are asked in chat; the page is read-only.
  - Given a gate with open decisions, when the page renders, then each shows its options and recommendation with no controls, and the agent asks it in chat.
- **R6** (P1) Old runs still resume.
  - Given a flow.md with `flow: feature` from /build-feature, when /design-feature or /implement starts on its slug, then it resumes.

## Open questions

- Q1 (user) Keep write-spec's Success Metrics and Timeline sections? Recommended: drop both.

## plan.md Design section (sample)

### Wiring map

| kind            | where                                                | what                                     |
| --------------- | ---------------------------------------------------- | ---------------------------------------- |
| entry point     | plugins/flows/skills/build-feature/SKILL.md:1        | the conductor, renamed to design-feature |
| entry point     | plugins/flows/skills/implement/SKILL.md:30           | continues a feature run at phase execute |
| call site       | plugins/flows/steps/plan-check.toml:3                | runs glance.mjs by build-feature path    |
| call site       | plugins/flows/steps/prior-art.toml:8                 | plain path to prior-art.md, unchecked    |
| call site       | plugins/flows/skills/diagrams/scripts/check.mjs:13   | imports glance's parse                   |
| module touched  | plugins/flows/skills/diagrams/scripts/render.mjs:452 | today renders Markdown as one column     |
| must not change | plugins/flows/skills/review-code/SKILL.md:83         | intent = first run not done              |
| must not change | plugins/flows/skills/tidy/SKILL.md:51                | remove needs phase done                  |

### Approach

Picked: plan.md starts in Phase 1 with only its Design section; Gate 1 approves spec plus Design.

### Seams

- run state: resolved in flow.md `phase:`; never seen by the gate page renderer.

### Decisions

- **D1** Which phase does a run show after Gate 2? Options: `execute` (recommended: /implement already picks it up) | a new parked phase (a new key in four conductors).
- **D2** May our renderer run upstream's figure modules in-process? Options: yes, with machine.mjs stubbed (recommended: 27 KB, no spawn) | no, port the figures (about 300 lines).
- **D3** Keep write-spec's Success Metrics and Timeline? Options: drop both (recommended) | keep both.

### Files

- - plugins/flows/skills/design-feature/SKILL.md (renamed conductor)
- - plugins/flows/skills/build-feature/SKILL.md
- - plugins/flows/packs/write-spec/ (vendored spec skill, trial)
- - plugins/flows/packs/visual-explainer/ (vendored CSS, JS, figure modules)
- - plugins/flows/scripts/glance.mjs (shared, moved)
- ~ plugins/flows/skills/diagrams/scripts/render.mjs (builds the new page)
- ~ plugins/flows/skills/implement/SKILL.md (picks up a parked run)
- ~ plugins/flows/steps/prior-art.toml (shared paths)

### Flow (the main figure)

You → (starts) Wiring map [new] → (feeds) /design-feature [key] → (writes) spec.md, plan.md [db] → (renders) Gate
page [new] → (approved) /implement. Gone: Execute inside the design run. Steps: 1 wiring map, 2 spec and plan,
3 gate page, 4 /implement.

## Proposed field for graph-first pages (round 2 only)

Not in today's spec or plan format: each requirement, wiring row and decision names the graph box it belongs to, so
the graph can be the page's navigation. If the user likes it, spec.md and plan.md gain one `box:` field per item.

| box              | requirements | wiring rows                                                      | decisions |
| ---------------- | ------------ | ---------------------------------------------------------------- | --------- |
| Wiring map       | R2           | build-feature/SKILL.md:1                                         |           |
| /design-feature  | R3, R6       | plan-check.toml:3, prior-art.toml:8, check.mjs:13                | D3        |
| spec.md, plan.md | R3           |                                                                  |           |
| Gate page        | R4, R5       | render.mjs:452                                                   | D2        |
| /implement       | R1           | implement/SKILL.md:30, review-code/SKILL.md:83, tidy/SKILL.md:51 | D1        |
