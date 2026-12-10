# /design-feature: spec

## Summary

/build-feature becomes /design-feature: it draws the wiring first, writes a spec of what users get and a plan of how,
shows each gate as one calm read-only page, and stops at the approved plan; /implement builds it.

Part A of the approved research report [research.md](../conductor-rework/research.md) (recommendations 1-4). The
run's decisions and rejected options are in [flow.md](flow.md#options); the grill's evidence is in
[grill-results.json](grill-results.json).

## Problem

/build-feature asks the user to approve a spec before anyone knows the wiring, then pushes on to build. In the research
run's count, Gate 1 reopened in 21 of 44 runs, and 19 of 22 reasons name the plan review: the spec was approved, then
the plan found the code didn't fit it. The user: "the agent wants so hard to let me build it ... but I feel often I and
the agent itself didnt really understand the problem and all the wiring." The gate pages don't help: they are the
Markdown in one column, they load from a CDN and start node processes, and the decisions sit in the text.

## Goals

- G1 The wiring is known before the spec is approved.
- G2 The spec says what the user gets and the plan says how; neither repeats the other.
- G3 A gate can be judged from one calm page: the flow first, then what you get, then what must not change.
- G4 The design run ends at an approved plan; building is a separate, deliberate step.

## Non-goals

- Building inside the design run: /implement builds.
- A new phase key for parked runs.
- Changing /evaluate, /fix, research-feature, plugins/default or the pstack sync beyond the rename's wording (parallel
  runs B and C own them).
- Answering decisions or writing comments on the page: it is read-only; decisions and the verdict are asked in chat.
- Changing the gate page of any other conductor: /implement, /refactor and /upgrade keep today's diagrams page.
- Vendoring visual-explainer code. Its ideas (new, gone and key boxes, a step player, a figure-first page) are used;
  the user picked our own drawer once its `flow.mjs` proved unable to draw the locked design.

## Requirements

### P0

- **R1** The conductor is called /design-feature.
  - Given the built flows plugin for either harness, when its skills are listed, then /design-feature is there and
    /build-feature is not, and no doc, step, conductor or test names /build-feature except history (ADRs, CHANGELOG,
    audit reports, old run folders, rename notes, the gate page's test fixtures).
- **R2** Old and new runs land in the right conductor.
  - Given a `flow: feature` run at ground through evaluate, when /design-feature starts on its slug, then it resumes at
    that phase.
  - Given a `flow: feature` run at execute or finish, when /design-feature starts on its slug, then it names
    `/implement <slug>` and stops; a bare /design-feature skips such runs when it looks for one to resume.
  - Given a `flow: feature` run at execute or finish, old or new, when /implement starts on its slug, then it resumes
    that phase itself, finish included.
- **R3** The design run stops at an approved plan.
  - Given Gate 2 is approved, when the run ends, then flow.md shows `phase: execute` and
    `now: Waiting for you: /implement <slug>`, and the design run wrote no code; `execute` is a valid key for the run
    because /design-feature lists it as the hand-off phase /implement owns.
- **R4** /implement builds a design run with no new gate.
  - Given a run at `phase: execute` with Gate 2 approved, when /implement starts on its slug, then it executes the plan
    with the execution method on the Gate 2 line and finishes the run.
- **R5** Agents draw the Design section before brainstorming asks anything.
  - Given a new run, when Phase 1 ends, then plan.md holds only a Design section with the wiring map (entry points,
    call sites, modules touched, behaviour that must not change, each with `file:line`), the Flow block and a files
    block marking each touched file new, changed or removed; brainstorming's first question comes after it.
- **R6** Gate 1 approves the spec and the Design section together.
  - Given the grill is done, when Gate 1 is asked, then the user approves spec.md and plan.md's Design section in one
    answer, and tasks are written only after.
  - Given Gate 1 is approved, when a Plan or Evaluate decision changes the Design section, then Gate 1 reopens for
    that item and its Gate line records `Reopened <date>: <why>`.
- **R7** The spec says what users get, not how.
  - Given a spec the run wrote, when it is read, then it has Summary, Problem, Goals, Non-goals and Requirements (P0-P2,
    each with an R id and Given/When/Then) and nothing else; seam lines, decisions and file paths live in plan.md's
    Design section.
- **R8** /design-feature's gates show the gate page.
  - Given Gate 1, when it is asked, then the page shows, from spec.md and the Design section: the summary, the problem,
    the flow graph, goals and non-goals, what you get, must not change, decided, and the file counts.
  - Given Gate 2, when it is asked, then the page shows the summary, the problem and the graph, then the tasks in build
    order, which requirements each task delivers (a requirement no task delivers is marked), the files one line each
    with their task ids, must not change, and decided.
  - The page appears inline when the host can render HTML in the conversation, otherwise as a path beside the chat
    summary.
- **R9** The page can't drift from the documents.
  - Given a requirement, goal, decided decision or must-not-change row the gate's page should show, when the page
    renders with no line for it, then the render fails and names it.
- **R10** Every gate decision is asked in chat.
  - Given open decisions or questions at a gate, when the gate is asked, then each is asked in chat with its options
    and a recommendation, the answer is written to the Design section's decision list, and the page only counts what
    is open ("3 decisions are asked in chat").

### P1

- **R11** The graph never draws an arrow through a box.
  - Given a Flow whose arrow would cross a box, when the page renders, then the render fails and names the arrow and
    its plan.md line.
- **R12** The page runs nothing on the user's machine beyond one script that writes a file.
  - Given a /design-feature gate, when the page is built, then no browser opens, no package is installed, no child
    process starts, and the page loads no remote URL and no web font.
- **R13** The page's checks stay in-process.
  - Given a wiring or must-not-change row, or a task's file, that doesn't exist (or a `+` file that already does),
    when the page renders, then the render fails and names it.
- **R14** Moved shared files keep working for every conductor.
  - Given glance.mjs and its test, plan-review.md, prior-art.md and flow-template.md moved out of the conductor's
    folder, when the build, `npm test` and scan-skills run, then every reference to them (JS imports, `template:`
    frontmatter, backticked `<flow-root>/…` paths in steps and skills) resolves in both built packages, or the run
    fails and names it; scanner suppressions are updated by hand and the scan is rerun.
- **R15** write-spec stays synced and attributed.
  - Given the write-spec pack, when the weekly sync runs, then it updates through its adapter; a sync that removes a
    sentence an override marker quotes fails check-repo and names the marker; the pack carries its upstream LICENSE and
    THIRD_PARTY.md names Apache-2.0.
- **R16** One interview.
  - Given Phase 2, when the spec is written, then brainstorming asks the questions and write-spec only shapes the text;
    write-spec's own interview, connector steps and follow-up offers do not run.

### P2

- **R17** The page reads on a phone.
  - Given a 390px-wide screen, when the page opens, then nothing scrolls sideways except the graph.
