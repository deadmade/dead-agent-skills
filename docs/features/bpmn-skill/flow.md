---
flow: feature
phase: execute
now: "All six tasks built; the final review and the finish phase come next. /implement bpmn-skill resumes it."
---

# BPMN skill: flow

## Request

> Hey, so at work im running into more and more issus with needing to draw the process for dummies who dont know the process. I would like to integrate a bpmn skill and maybe js xml or something to help my agents buid beuatiful bpmn diagrams easily

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (six tasks), [prototype.md](prototype.md) holds the measured throwaway code
- ADRs: [0020](../../adr/0020-bpmn-diagrams-come-from-a-process-file.md)
- Glossary: Process file

## Gates

- Gate 1, spec and Design section approved: 2026-12-16. Reopened 2026-12-16: plan review (D11 to D16, box gaps seam, four more files). 2026-12-16, with the plan review answers
- Gate 2, plan approved: 2026-12-16, execution: native

## Skipped

## Grounding

- A new opt-in plugin needs `plugin.json`, a `plugins/catalog.json` entry, a place in `tools/installer/core/options.ts`
  `CATEGORIES`, and edits to three tests with fixed lists (catalog, plugins, codex). Shop is the closest precedent.
- No plugin outside flows ships scripts or npm packages yet. `${PLUGIN_ROOT}` in a skill's Markdown becomes each
  host's path (`tools/harness-compiler/src/transforms/text.ts`); for a SKILL.md outside flows this is untested.
- The diagrams skill installs its pinned npm packages into a user cache folder at first use; plugins can't import from
  each other, so only its pattern can be copied.
- web-mcp's browser opens http(s) only and takes JPEG screenshots; no skill writes SVG or PNG files today.
- No glossary term or ADR covers BPMN or process diagrams.

## Prior art

Source check: 36 confirmed, 7 not supported (corrected in the report), 0 couldn't open.

- A: the agent writes BPMN XML without coordinates, a script lays it out and checks it (claude-bpmn-skill).
- B: the agent writes a small JSON or DSL, a compiler emits the XML (BPMN Assistant, bpmnkit, Sketch Miner).
- C: a stateful MCP server wraps a modeler (bpmn-js-mcp).
- bpmn-auto-layout 1.3.0 lays out only the first pool; 2.0 is an alpha whose docs cover pools, lanes and annotations.
- bpmn-js must keep its visible bpmn.io watermark; its maintainer says rendering needs a real browser, not jsdom.
## Findings

- Baseline before any change (2026-12-16, 596e8230, `npm test` in Git Bash): repo passed, rust not run, node failed 7 tests, all
  `EPERM ... symlink` (AGENTS.md: the machine, not a change): glance "the CLI runs through a symlinked folder", codex
  "migration revalidates symlink", files "clean slate", and four night-city tmTheme tests in harness-setup.

### Proof with fresh agents (Task 6, 2026-12-16)

One run each, fresh sonnet agents in Claude Code. The main session checked that every step, decision and message of the
description is in the result and that the three skill agents opened their picture.

| Process | Time | Draws | Written | Left or wrong |
| --- | --- | --- | --- | --- |
| order | 30 s | 2 | 1,630 bytes | nothing |
| leave request | 38 s | 2 | 1,201 bytes | 1 crossing |
| support ticket | 39 s | 2 | 2,102 bytes | first draw refused (message into an end); 7 crossings |
| support ticket, plain BPMN, no skill | 116 s | none | 13,759 bytes | customer drawn as a department; two labels touch; picture never seen by its agent |

Found by it: two answers of a decision left by the same tip. Fixed, and the three pictures redrawn from the agents'
unchanged process files. User's verdict on the four pictures: "ship it".

## Options

Why, in the user's words (2026-12-16): readers have no problem with BPMN; agents had trouble building it and it took
long. Helping readers (legend, walkthrough) is therefore not a goal.

Measured in a scratch folder, one sample (2 pools, 3 lanes, a loop, a parallel split, 3 message flows, a note),
written without coordinates: bpmn-auto-layout 1.3.0 drew 7 shapes and 0 arrows (the arrows were missing because
the sample had no `incoming`/`outgoing` entries; with them it draws arrows but still drops organisations and departments); 2.0.0-alpha.2 drew all 25 shapes and
23 arrows in 71 ms. The agent's part was 4.4 KB of the finished 15.2 KB. bpmn-js in headless Chrome made a PNG in
0.8 s. Blemishes: two message arrows share a stretch, one label sits inside the wrong pool.

### How the agent builds a diagram

Picked: B, the agent writes a short file of our own and a script turns it into BPMN (2026-12-16). Agents edit the
diagrams, no person does. The skill must be on every machine, not optional.

- A: the agent writes BPMN XML without coordinates; our script lays it out and checks it.
- B (recommended since the test below): the agent writes a short format of our own; our script turns it into BPMN.
- C (smallest): skill text only, which runs bpmn-auto-layout's own command.
- Not offered: an MCP server around a modeler (many tools, state to keep); vendoring claude-bpmn-skill (built on
  bpmn-auto-layout ^0.5.0 with its own lane and pool layout code, which 2.0 makes unnecessary).

Test of B against A (throwaway code in the scratchpad, 2026-12-16): haiku and sonnet each wrote two new processes in
both forms, one attempt, no checking, one run per cell. All 8 files converted and laid out without an error. Time for
both files: haiku 53 s (B) against 79 s (A), sonnet 22 s against 45 s. Size: B 0.9 to 1.4 KB, A 4.6 to 12.8 KB. Logic:
haiku's B ticket file attached an event to another event ("message on sol"), which BPMN forbids and neither the
converter nor the layout caught. The trial format had no way to say "a timer fires but the step goes on", so both B
ticket files worked around it; both A files expressed it. sonnet's B ticket file also sent the renewed report to the
start event instead of the waiting event, so each B ticket file has one real mistake and the A ones none.
Layout: sonnet's B leave request has an arrow routed far around the diagram, so layout quality is an open risk for A
and B alike.

User requirement (2026-12-16): "we really need to make sure that agents actually can see the stuff". Read as: the agent
must look at the drawn picture and fix it before the user gets it. Tested: from the picture of sonnet's messy leave
request, moving two steps to another lane removed the wandering arrow (crossings 3 to 0, detours 2 to 1). The picture
came from the Chrome that web-mcp's agent-browser installs, in 0.8 s. Edge is not installed as a browser on this
machine, so it is untested.

Look-and-fix loop, tested with a fresh sonnet agent on the support ticket (2026-12-16, throwaway): the script's warning
got the misrouted message fixed in round 1; three rounds of reordering did not untangle the arrows. What did help:
laying the same file out in many orders and keeping the tidiest (messy leave request: crossings 3 to 1, shared
stretches 20.2 to 4.8, with no change by the agent; about 0.13 s per try), and better modelling (the timer goes on
beside the step instead of looping back: ticket crossings 10 to 5 together with the tries). Still not solved: dashed
message arrows that share a line. The picture of the result was judged by the author, not by an independent reviewer.

Builder check (2026-12-16): three questions, all for the user or the grill: may the bundle use an alpha library; what
happens when the layout is bad and the short file can't fix it; what proves the goals.

### Is the layout library good enough? (2026-12-16)

Measured with throwaway code on the order, leave and ticket samples; each reader was a fresh sonnet agent that saw only
the pictures. Reader verdicts are one run each.

- Four libraries compared by the author: bpmn-auto-layout 2.0.0-alpha.2 was the cleanest; 1.3.0 is incomplete;
  tramito-layout 2.8.1 puts labels on arrows; yet-another-bpmn-auto-layout 2.0.3 overlaps arrows and runs messages
  through boxes.
- The alpha alone: order "mostly", leave "mostly", ticket "no" (stacked message arrows, labels far away).
- The alpha plus our own spacing of the message arrows: order "mostly", ticket still "no" (solid arrows overlap).
- The alpha's boxes plus libavoid-js 0.5.0 for all arrows: "mostly" on all three ("barely" for the ticket), every arrow
  read correctly. Overlapping stretches 0 on all three, crossings 2, 3 and 6, 16 to 58 ms per diagram.
- Left to fix in the build: labels with a line through them (order), messages that enter an event from the side next to
  a solid arrow (ticket).
- libavoid-js: LGPL-2.1-or-later, WebAssembly, no dependencies, 208,022 downloads in the last month. Used unmodified and
  downloaded from npm, not shipped in this repository.

Maintenance, checked on GitHub and npm on 2026-12-16: bpmn-auto-layout last changed 14 December (its last eight changes
are upkeep), last release 2.0.0-alpha.2 on 24 July, no date found for a finished 2.0; libavoid-js last changed 6 December,
last release 0.5.0 on 26 November.

Picked by the user (2026-12-16): both libraries.

## Plan review

Round 1 (2026-12-16), four reviewers (Correctness fable, Fit opus, Simpler opus, Naming sonnet). No blocking finding. The user
took all ten fixes:

1. Codex's built command path works only from the skill's folder → absolute path of the skill's folder, run from elsewhere in Task 5.
2. Codex's sandbox has no network by default → the skill asks for permission; the failed download names the cause.
3. The viewer drops a step with the id `constructor` without an error → prefixed ids, and the drawn shapes are counted.
4. Colour attributes without declared namespaces are invalid for strict readers → `bpmn-moddle` writes them, both declared
   (checked with the .NET XML reader).
5. A browser that doesn't start ended the search → the next one is tried.
6. The column widening and a second scorer → dropped; one scorer, in Task 3.
7. 30 tries → 10.
8. The leave sample broke our own rule → an event on a step goes into its step's department.
9. Missing tests, and none skipped offline → added.
10. `flows`, `packages()`, "short file", and five texts about the bundle → `arrows`, `packagesFolder()`, "process file", texts in Task 5.

Smaller ones taken: rename errors on Windows, ids used twice in one lane, part picture names, one browser start less, the scan
with `uvx`, two ADR options. Dropped as cosmetic: glossary terms for the file's parts, matching file and function names.
Fix check (2026-12-16, one fresh agent): 8 of 10 PASS. FAIL on 2 (npm's own cache hides a failed download in the test) and 10
("short file" left over); both corrected, as were the four other contradictions it found: `import.meta.main` on older Node,
where the ten tries are tested, what is shuffled, and only the newest Chrome being tried. The same agent rechecked them: all PASS; its two small
remarks (the npm cache setting in the test, the scanner entry for arrows.test.mjs) are in the plan.
The user declined a proof agent in Codex, so the skill is untested in a real Codex session.

## Tasks

- Task 1: base c23d683a19ff59ad9684cad3bd8dc067fd434ac4, untracked at the start: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`, `docs/features/bpmn-skill/flow.md`, `docs/features/bpmn-skill/plan.md`, `docs/features/bpmn-skill/prior-art.md`, `docs/features/bpmn-skill/prototype.md`, `docs/features/bpmn-skill/spec.md`. files clean (size 601 of ~340; adds: convert only)
- Task 2: base e7741d04e73443c01b91cb0954b7ab585aa61c14, untracked at the start: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`, `docs/features/bpmn-skill/flow.md`, `docs/features/bpmn-skill/plan.md`, `docs/features/bpmn-skill/prior-art.md`, `docs/features/bpmn-skill/prototype.md`, `docs/features/bpmn-skill/spec.md`. deviation (size 609 of ~300): see Deviations; files and adds clean
- Task 3: base a6f447b6007f1f67dfcbc1a10a050d5629610490, untracked at the start: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`, `docs/features/bpmn-skill/flow.md`, `docs/features/bpmn-skill/plan.md`, `docs/features/bpmn-skill/prior-art.md`, `docs/features/bpmn-skill/prototype.md`, `docs/features/bpmn-skill/spec.md`. deviation (size 757 of ~370, and the boxes placed without a refused arrow), accepted; files clean, adds clean
- Task 4: base a520a018e16de40111b1c2dd95e1bc5b43dbfca6, untracked at the start: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`, `docs/features/bpmn-skill/flow.md`, `docs/features/bpmn-skill/plan.md`, `docs/features/bpmn-skill/prior-art.md`, `docs/features/bpmn-skill/prototype.md`, `docs/features/bpmn-skill/spec.md`. files clean, size 289 of ~260, adds clean
- Task 5: base 2fe942c0613edad96af81bde7232d45c91335363, untracked at the start: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`, `docs/features/bpmn-skill/flow.md`, `docs/features/bpmn-skill/plan.md`, `docs/features/bpmn-skill/prior-art.md`, `docs/features/bpmn-skill/prototype.md`, `docs/features/bpmn-skill/spec.md`. files clean, size about 165 of ~170, adds clean; npm test: only the 7 known symlink failures, typecheck and skill scan green, rust not run (no Rust changed)
- Task 6: base 5c7df8b4c1fcaddd2af2b0cdb84868250017a776, untracked at the start: `docs/features/bpmn-skill/flow.md`, `docs/features/bpmn-skill/plan.md`, `docs/features/bpmn-skill/prior-art.md`, `docs/features/bpmn-skill/prototype.md`, `docs/features/bpmn-skill/spec.md`. files deviate from the list by the tips fix in Task 3's and Task 5's files, which the plan sends back to them; size 78 for that fix, adds clean
## Rulings

- 2026-12-16, before Task 1: went on with the seven red baseline tests without asking — AGENTS.md documents them as this machine's missing symlink right — if wrong, a real failure hides among those seven.
- 2026-12-16, before Task 1: the main session writes the code, agents only review and prove — Gate 2 picked native execution — if wrong, less parallel work.
- 2026-12-16, Task 1: an event on a step that has its own colour keeps the department's colour — R12 says only that step changes — if wrong, a red step's timer looks detached from it.
- 2026-12-16, Task 1: a message may only leave a task or a message end, and unknown keys such as `colors` are mistakes; the plan lists neither — BPMN forbids the first, and the second would be ignored silently — if wrong, a file is refused that could have been drawn.
- 2026-12-16, Task 3: trying arrangements stops after 30 s once one is done — some 150 elements take the layout library up to 11 s each, and an agent's command times out — if wrong, a very large diagram can differ between two machines, against R2's same file, same diagram
- 2026-12-16, Task 3: docking spots skip places a note or an attached event covers, and an event's name never stays on its left — 400 random processes showed arrows cut straight across and through names there — if wrong, an arrow enters a step from an unusual side
- 2026-12-16, Task 3: no test called 'messy arrows are named' in draw.test.mjs — 'messy names the steps' in arrows.test.mjs already checks the same output of the same command — if wrong, nothing is lost
- 2026-12-16, Task 6: a decision with one arrow on one side and two or three on the other gives each its own tip — the proof showed two answers sharing one, because the router hands tips out first come, first served — if wrong, an answer leaves a decision on an unexpected side

## Parking lot

## Deviations

### Task 2 is 609 lines against ~300

Status: decided 2026-12-16: accepted by the user

What: 609 added lines, over the limit of twice 300. 263 are `package-lock.json`, which npm writes; 346 are written by hand.
Why the plan doesn't hold: the estimate left the lockfile out. Options: accept (recommended, nothing to cut), or trim the tests.

### Task 3 places the boxes without an arrow the layout library refuses, and is 757 lines against ~370

Status: decided 2026-12-16: accepted by the user

What: `bpmn-auto-layout` refuses a whole process when it finds no way for one arrow: 8 of 400 random processes, and an
ordinary one of 11 steps (a loop back under a step with a timer). Four of those eight stayed refused in 200 other
orders. `draw.mjs` now lets it place the boxes without that arrow and puts the arrow back before `arrows.mjs` draws them
all. The plan has no such step. Size: 757 lines, 17 over twice 370; 408 are tests.
Options: accept (recommended), or drop the step, which brings it under the limit but leaves those processes undrawable.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
