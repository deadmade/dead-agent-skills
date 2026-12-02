---
flow: feature
phase: execute
now: Waiting for you: /implement design-feature
---

# /design-feature (rename, write-spec, Design section, visual-explainer gate page): flow

## Request

> Part A of the approved research report docs/features/conductor-rework/research.md. Use the slug `design-feature`.
>
> Scope (the report's recommendations 1-4): rename /build-feature to /design-feature. It writes a customer-facing spec
> with Anthropic's write-spec, vendored as a pack as a trial. Its plan gets a Design section holding the wiring map
> (entry points, call sites, modules touched, behaviour that must not change, file:line), drawn by agents before
> brainstorming's questions. It ends at Gate 2, and /implement builds. Vendor visual-explainer for the gate page, plus
> our own drift check that every requirement and decision in spec.md/plan.md appears on the page.
>
> Out of scope, running in parallel threads from the same base:
>
> - B `evaluate-doc-vs-code` (recs 5-6, doubt-driven-development).
> - C `conductor-repairs` (rec 7 agent-review out of the bundle, rec 8 pstack dangling names, the /fix
>   attack-the-premise trial, the /research-feature claim vote for late rows).
>
> Prior art: the research report and its linked reports are the prior art. Skip the prior-art agent.
>
> Grounding: reuse the research run's flow.md Grounding, plus the extra grounding (2026-12-01) in
> /home/deadmade/projects/dead-claude-skills/.claude/worktrees/conductor-rework/docs/features/conductor-rework-split/flow.md
> (sections "Rename", "Vendoring the three upstream skills" and "Gate page today"; that file is untracked in the other
> worktree, so read it by that absolute path). Run only what those don't cover.
>
> Findings to settle in brainstorming:
>
> - A parked state at Gate 2: `phase: done` would hide the run from /implement, /review-code and /tidy.
> - glance.mjs, plan-review.md, prior-art.md and flow-template.md live in build-feature's folder but are used by other
>   conductors. `steps/prior-art.toml:8` is a plain path no check catches.
> - The page becomes a second copy and loses today's derived path and symbol checks.
> - visual-explainer's upstream folder is a symlink, ships a 678 KB pele.mjs and spawns xdg-open.
>
> Coordination: B edits /evaluate and spec-compliance.md. C edits research-feature, fix, plugins/default and the pstack
> sync. Keep your edits in those files to the rename's wording, to ease the merge.

## Artifacts

- Page mapping (workflow, 4 sonnet readers, 1 synthesizer, 1 critic; 2026-12-01): [page-mapping.md](page-mapping.md), its check [page-mapping-check.md](page-mapping-check.md) (overrides the mapping where they differ), readers `page-reader-*.md`
- Prior art: [research.md](../conductor-rework/research.md) (approved 2026-12-01; its run:
  [flow.md](../conductor-rework/flow.md))

- Spec: [spec.md](spec.md) (draft 2026-12-01, grill running)
- Plan: [plan.md](plan.md) (Design section only until Gate 1); wiring sweep [wiring-table.md](wiring-table.md) from [wiring-results.json](wiring-results.json) via [wiring-table.mjs](wiring-table.mjs)
- ADRs: [0019 design runs stop at the plan](../../adr/0019-design-runs-stop-at-the-plan.md) (draft; renumbered from 0018 after the rebase onto origin/main af99638e, whose 0018 is plugins-carry-their-binaries)
- Glossary: Design section, Wiring map, Gate page, Hand-off phase (GLOSSARY.md, Flows)

## Gates

- Gate 1, spec and Design section approved: 2026-12-01 (gate-1.html; D12-D17 folded items approved with it). Reopened 2026-12-02: plan review changed the Design section (F7 path check in checkBuilt, F9 step→stage, D18 reopen keeps phase, files-block.mjs, ADR 0019) and the spec (R1 history list, R14 scanner clause); approved again with Gate 2: 2026-12-02
- Gate 2, plan approved: 2026-12-02, execution: subagent-driven (gate-2.html from the plan's own gate-page code; approved with the Gate 2 fixes, D19-D21)

## Skipped

- Prior-art agent and its source check: the approved research report is the prior art (each of its reports has its
  own source check). At the user's request.

## Grounding

Reuses the research run's [Grounding](../conductor-rework/flow.md#grounding) and the split run's extra grounding of
2026-12-01 (`conductor-rework-split/flow.md` in the `conductor-rework` worktree, untracked there): sections "Rename",
"Vendoring the three upstream skills" and "Gate page today". Base: `74e5f758` on branch `design-feature`.

Added 2026-12-01 by the main session (read, not run; upstream read with `gh api` at the pins, untrusted data):

**visual-explainer at `916b212`.**

- The symlink is `skills/visual-explainer` (the only `120000` entry in the tree); the real folder is
  `plugins/visual-explainer/`, so a sparse clone of that path has no symlink (_verified_, git tree).
- The plan page has its own renderer, `plan/render.mjs` (41 KB). It imports `kit/{html,flow,ask,files}.mjs`, and
  `flow.mjs` imports `kit/machine.mjs`; nothing on that path imports `kit/vendor/pele.mjs`, which only the general
  `kit/render.mjs` uses (_verified_, import lines). It reads `plan/plan.css`, `plan/plan.js`, `kit/reply.js`.
- Its checks (_verified_, `plan/render.mjs:140-200`, `kit/files.mjs`): `at="path:line"` must name a file under
  `--root` and a line that exists; `<ve-code src lines>` quotes real lines and errors on a missing file or range;
  secrets-named files are refused; claim length, exhibits per claim, 2-5 decisions, `<title>` required. A source
  error writes nothing.
- `xdg-open`/`open` is spawned only with `--open` (`plan/render.mjs:521-525,554`). `kit/machine.mjs:50` runs a
  state-machine model in a child `node` (`spawnSync`, `models: true` by default in `renderPlan`, `:58`); the CLI
  can't turn it off, an importing script can. Google Fonts `<link>` at `plan/render.mjs:457-459`.
- The page is a source the agent writes (`.src.html` of `<ve-claim>`, `<ve-ask>`, `<ve-files>`, `<ve-calls>`), not
  rendered from Markdown: level-1 claims are behaviours ("what can someone now do or see?"), level 2 the how,
  level 3 `at="path:line"` (`references/plans.md`). Decisions are `<ve-ask>`; the reader sends back one pasted
  Markdown reply, which the skill treats as data.
- SKILL.md names Pi, MCP tools and `/generate-*` commands, and `~/.agents/diagrams/` as the output folder.

**write-spec at `0f94653`** (file last changed 2026-03-13). One SKILL.md; links `../../CONNECTORS.md` and
`~~project tracker`-style placeholders, whose steps self-skip ("Do not ask the user to connect tools"). Sections:
Problem Statement, Goals, Non-Goals, User Stories, Requirements P0/P1/P2 with acceptance criteria (Given/When/Then or
checklist), Success Metrics, Open Questions, Timeline. Asks: "Be conversational — do not dump all questions at once."
Ends offering follow-up artifacts. Requirements carry no IDs. The plugin folder holds LICENSE (Apache-2.0).

**Run lookups** (_verified_). /review-code's intent is the first `docs/features/*/flow.md` whose `phase:` isn't
`done` (`review-code/SKILL.md:83`). /implement continues a `flow: feature` run whose `phase:` is `execute`; it stops
when Gate 2 is open or `phase:` is before `execute`, and at `finish` it sends the user back to /build-feature
(`implement/SKILL.md:30-41`). /tidy's `remove` needs `phase: done` everywhere (`tidy/SKILL.md:51-53`).

**Wiring today.** pstack `how` returns Overview, Key Concepts, How It Works, Where Things Live, Gotchas (prose, Explore
agents on sonnet, explainer on fable). No vendored code-explorer (feature-dev's is unvendored). The research's E16
form is entry points with file:line, flow, data transforms.

**Domain docs.** `GLOSSARY.md` has a Flows section (Conductor, Evaluation page, Flow step, Host token); next free ADR
is 0018 (0019 after the rebase, plan review F1).

## Prior art

The research report, [research.md](../conductor-rework/research.md): pick 2B renamed (/design-feature: spec + plan,
ends at Gate 2; /implement builds), write-spec vendored (E29), Design section with the wiring map (E15, E16, E17,
E25), visual-explainer for the gate page plus a drift check (E31, E32, E33). Spec-side reports:
[prior-art-spec.md](../conductor-rework/prior-art-spec.md), [round2-spec-skills.md](../conductor-rework/round2-spec-skills.md),
[round2-page-skills.md](../conductor-rework/round2-page-skills.md), each with its source check.

## Findings

## Options

### Where the how lives before Gate 1

Picked: A, plan.md starts in Phase 1 with only its Design section (the wiring map, then the approach and seam lines
from brainstorming and the grill); Gate 1 approves spec.md plus that Design section; tasks come after (2026-12-01).

- A, Design section from Phase 1, approved at Gate 1 (recommended: the wiring is known at Gate 1, E25).
- B, wiring map in flow.md until Phase 4; a short decisions tail in the spec.
- C, smallest: spec stays customer-facing only; approach and seams in flow.md Options until Phase 4.

### visual-explainer: what gets vendored

The user (2026-12-01): "only vendor the html, visual stuff in. I dont need to open a browser no node process on my
machine". No browser opening, no spawned node process (`kit/machine.mjs`), no MCP, pptx, video, Pi extension.

Picked: restyle ours (2026-12-01). Vendor only visual-explainer's CSS, client JS (decisions and reply UI), template
and style rules; our own render.mjs builds the page from spec.md/plan.md in that look, so the page is derived, can't
drift and keeps today's path and symbol checks; node runs only as today (one script that writes a file). The user
added: "pls add great visulisatzion like their repo! thats rteally important not slop".

- Restyle ours (recommended: derived page, no second copy, checks kept).
- Their renderer, tamed (models off, no `--open`; the agent writes a second copy; our drift check compares).
- No script at all (the agent hand-writes the HTML; nothing validates it).

Reopened (grill, 2026-12-01): Picked: ideas only; nothing vendored (the page went read-only, which dropped the reply
and decision UI, and [Gate page graph](#gate-page-graph-who-places-boxes-and-draws-arrows) dropped flow.mjs); symbol
check dropped (Q5).

### Gate page layout

Picked: gate-v7 ([gate-v7-large.html](mocks/gate-v7-large.html), [gate-v7.html](mocks/gate-v7.html)), the user
(2026-12-01): "lets lock this design in". Read-only; decisions and the verdict in chat; no `box:` field.

History. Two mocks of this run's own content, rendered with upstream's renderers in the scratchpad (one-off, no
`--open`, `machine.mjs` and `look.mjs` stubbed): the plan style and the kit style. The user (2026-12-01): "we need a
third design. All of them are not good ... second one literaly just doesnt use 50% of the space but here I like the
graph and the easy comment but I feel its hard to navigate the first design idk its really bad". Kept: the
step-through graph, easy commenting. Rejected: half-empty width (kit), hard navigation (plan page). A third design is
being drafted as mocks (workflow, 2026-12-01): four layouts (cockpit, scrolly, board, trace) from
[mocks/content.md](mocks/content.md), two judges (totals trace 106, cockpit 105, scrolly 104, board 104; one ranked
cockpit first, the other trace), the top two polished: [design-trace-v2.html](mocks/design-trace-v2.html),
[design-cockpit-v2.html](mocks/design-cockpit-v2.html); scores and notes in [judging.json](mocks/judging.json). Both
polishers removed links content.md does not give (requirement-to-figure-box, decision-affects-requirement).
The user, looking at both in Helium: "im not sure, I look at both at them and just get overwhelmend". Asked what
they want first: "the graph would be the best upfront". Next: graph-first mocks with less on the first screen.
Round 2 (workflow, 2026-12-01): two graph-first mocks, graph-nav (click a box, one side panel) and
graph-then-steps; both judges picked graph-nav (48-43, 50-47); polished: [calm-graph-nav-v2.html](mocks/calm-graph-nav-v2.html),
scores in [judging-calm.json](mocks/judging-calm.json). It needs a proposed `box:` field per requirement, wiring row
and decision (mapping in [mocks/content.md](mocks/content.md)).
The user on calm-graph-nav-v2: "now its clean but im unsure if it actually scales and also finding everything is like
super fucking hard". Round 3 (workflow `gate-page-findability`, 2026-12-01): a large sample
([mocks/content-large.md](mocks/content-large.md), flows-compose scale), two all-visible graph-first layouts (map +
index strip, outline rail), each at small and large size, judged by findability tasks with action counts. Totals
map-index 116, outline 108 (judges split: 61-52 for map-index, 56-55 for outline; outline finds faster, map-index is calmer
and its graph scales better). Polished: [find-map-index-large-v2.html](mocks/find-map-index-large-v2.html) and the small
[find-map-index-v2.html](mocks/find-map-index-v2.html); scores in [judging-find.txt](mocks/judging-find.txt). The user: "look at the fucking page"; looked myself (14,000px, wiring rows, full
option cards for picked decisions, the why at the bottom, about 70 comment links, a graph at 60% width). The user: "yeah
and pls full page". v3: [find-map-index-large-v3.html](mocks/find-map-index-large-v3.html) (6,818px) and
[find-map-index-v3.html](mocks/find-map-index-v3.html): full width, file:line rows one per item beside the requirements
in a fold, picked decisions one line, problem and goals up top, comment on hover.
The user (2026-12-01): "do you have access to what I write into there? I would like to move the decission making to
the chat". Answer: no; the page keeps answers and comments in the browser's localStorage, which reaches the agent only
through a pasted Copy reply. Picked: decisions move to the chat (AskUserQuestion, as the gates already do); the page
becomes read-only (no answer controls, comments or reply builder; ids stay prominent so the reader can name them in
chat). That drops vendoring reply.js, ask.js, ask.css and plan.js. v4 mocks: find-map-index{,-large}-v4.html. Looked at both myself (large 1440 top and end, 390; small 1440 dark): 5,971px at
1440, no controls left, open decisions read-only with a, b, c options and "asked in chat", ids copy on click. Sample
R5 rewritten to the chat decision in the small page and content.md.
The user on v4: "the graph still awesome but everything else just shit like its almost impossible to keep an overview
and there are so many different file change stuff. Why a search, why two seperate table of contents, why still open
questions these maybe should be in the code". `box:` field: "skip" (not adopted). Next, v5: the graph plus a short
read of the spec; no search, no tables of contents, no file:line rows, no open questions (asked in chat). Built: [gate-v5-large.html](mocks/gate-v5-large.html) (2,211px at 1440) and
[gate-v5.html](mocks/gate-v5.html) (1,063px); looked at both myself (1440 light and dark, 390).
The user on v5: "that is a huge step forward But I kinda would like it a bit cleaner, a bit more refined". Round
(workflow `gate-page-refine`, 2026-12-01): three refinement takes on the same content (editorial, swiss grid, quiet
instrument), two judges, winner polished to gate-v7. Totals instrument 107, swiss 107, editorial 88 (one judge each for
instrument and swiss; editorial doubled the length); instrument polished with swiss's grid into
[gate-v7-large.html](mocks/gate-v7-large.html) (2,604px) and [gate-v7.html](mocks/gate-v7.html); scores in
[judging-refine.txt](mocks/judging-refine.txt). Looked at both myself (1440 light and dark, 390).

### Gate page graph: who places boxes and draws arrows

Picked: vendor visual-explainer's `kit/flow.mjs` (the agent gives each box a grid spot; `machine.mjs` stubbed), restyled to
gate-v7, plus our own check that fails the render when an arrow crosses a box (2026-12-01, asked in chat).

- Agent sets grid spots, our own renderer draws (recommended: about 300-400 lines, v7 look, nothing vendored).
- Vendor flow.mjs (picked: keeps the vendoring; we stub, restyle and add the crossing check).
- Automatic layout, ELK.js bundled (about 1.5 MB per page, less control).

Reopened in the grill (2026-12-01): flow.mjs can't draw gate-v7 (fixed 140x64 boxes, one elbow, one layout;
[grill-results.json](grill-results.json), critic "D4 vs D5", verified). Picked: our own drawer from v7's code, with the
crossing check; nothing from visual-explainer is vendored (asked in chat). This drops the request's "vendor
visual-explainer" part: its ideas are kept, its code is not.

### Where a design run stops after Gate 2

Picked: `phase: execute` with `now: Waiting for you: /implement <slug>`; /implement, /review-code and /tidy unchanged
but for wording (2026-12-01).

- phase: execute (recommended).
- A new parked phase key (four conductors and the template learn it).

Reopened in the grill (2026-12-01, R2 split, folded without a question): /implement is no longer unchanged but for
wording. It resumes a run at `finish` itself instead of sending the user back, and its `now:` names only
`/implement <slug>`. /review-code and /tidy stay unchanged but for wording.

### write-spec adaptation

Picked: trim to the gate page's sections through override markers: Summary (not a write-spec section; added by
override, as spec R7 requires), Problem, Goals, Non-goals, Requirements (P0-P2, Given/When/Then) with R ids; drop Success Metrics and Timeline; save to `docs/features/<slug>/spec.md`; open questions
to the grill and the chat; skip the connector steps (2026-12-01).

- Trim (recommended).
- As it ships (all eight sections).

### Shared files in build-feature's folder

Picked: move glance.mjs, plan-review.md, prior-art.md and flow-template.md to `plugins/flows/scripts/` and
`plugins/flows/references/`, plus a check-repo rule that every `<flow-root>/…` path in steps and skills exists
(2026-12-01).

- Move plus path check (recommended).
- Move with the folder, paths renamed by hand.

### Grill: Flow syntax (Q1)

Picked (recommended answer, grill): a `flow` fence in the Design section with one item per line: box
`<id> @<col>,<row> <Title>[ | <sub>][ {flags}]`, arrow `<from> -> <to>[: <label>][ {flags}]`, `step <N>: <caption>`;
unknown lines fail the render with their plan.md line. Prototyped against flow.mjs in the scratchpad; the syntax carries
over to our drawer.

### Grill: Gate 2 page (Q2)

Picked: the v7 page in plan mode (tasks in build order, requirement coverage, files one line each with task ids, must
not change, decided); plan-review findings and the execution method asked in chat (2026-12-01).

- v7 in plan mode (recommended).
- Today's diagrams page (CDN, spawns node).

### Grill: scope of the new page (Q3)

Picked: only /design-feature's gates; the shared gate step stays as it is and flows:diagrams branches on a spec.md
with a Design-section plan.md (2026-12-01).

- Only /design-feature (recommended).
- Every spec/plan gate.

### Grill: symbol check (Q5)

Picked: drop the tree-sitter symbol check and the Mermaid check on /design-feature's gates; keep the path checks
in-process (planMap and existsSync); /flows:diagrams stays available on request (2026-12-01).

- Drop, keep path checks (recommended).
- Keep (spawns node, npm cache).

### Grill: fixes folded into the spec without a question

R2 split (runs at execute or finish go to /implement, which also resumes finish); `execute` listed by /design-feature
as the hand-off phase /implement owns; the decided list lives in the Design section; Gate 1 reopens when Plan or
Evaluate changes the Design; R14 rewritten as an outcome over imports, `template:`, `<flow-root>` paths and scanner
suppressions (plugins/flows/scripts must ship: catalog resources); R16 one interview; must-not-change from the wiring
rows (Q4); R8 says where the page appears. Refuted and not folded: none of the three refuted problems changed the spec
beyond wording.

Picked (folded, 2026-12-01; plan.md D12-D17): must-not-change from the wiring rows (D12); /implement resumes execute
and finish (D13); Gate 1 reopens on a Design change (D14); decisions live in the Design section (D15); brainstorming
is the one interview (D16); `scripts` joins flows' catalog resources (D17). Each goes to the user at Gate 1.

## Plan review

### Plan review round 1 (2026-12-01)

Four reviewers (Correctness and Simpler on opus, Fit and Naming on sonnet), a fresh ruling agent on each blocking or
should-fix finding, one synthesis (workflow `design-feature-plan-review`). Blocking: none. Two duplicates merged (the
reopen phase key, old runs without a Design section); nothing dropped. Full findings, sources and options:
`review1.txt` in the session scratchpad, summarized here.

Should-fix, all applied as recommended (the user, in chat: "Apply all ten"):

- F1 origin/main moved ahead (agent-review removed, pstack sync repaired, ADR 0018 taken): branch rebased onto
  af99638e (the research commit dropped as already upstream), ADR renumbered 0019, cites, counts and anchors refreshed.
- F2 drift regexes looser than the parsers; duplicate ids and unknown wiring kinds fail; tests.
- F3 override marker on writing-plans' "Every plan MUST start with this header:": plan.md is edited in place.
- F4 a Gate 1 reopen keeps `phase:` at plan or evaluate; Phase 1 edits an existing plan.md in place.
- F5 an old run resumed after ground writes its Design section from its Grounding before its next gate.
- F6 a test with one open decision; Gate 1's page counts zero by design.
- F7 the `<flow-root>` path check moves into compose.ts's checkBuilt (Design: compose.ts:356 row becomes module
  touched; Gate 1 reopen item).
- F8 P0-P2 all in scope for the run, with override markers on write-spec's P2 lines.
- F9 the graph's `step` becomes `stage` (Design: Flow fence and D8; Gate 1 reopen item).
- F10 "the Gate 2 page", never "plan mode".

Consider: F11-F15, F17 and F19-F24, F26-F28 applied as recommended; F16 (two PRs) and F18 (one graph layout) skipped;
F25 (slug equals the conductor name) kept (the user: "Cheap ones, skip F16/F18").

The three open Deviations accepted as recommended. files-block.mjs joins the Design's Files fence (Gate 1 reopen
item).

Fix check (workflow `design-feature-plan-fixes`): F2-F10 and the accepted consider fixes PASS; F1 FAIL on three
leftovers (an assert message order, the THIRD_PARTY row, wiring-table.md's pre-rebase cites). Fresh eyes (opus,
sonnet; both ran the gate-page code built from the plan): no blocking. Fixed without a question, as plain bugs: four
tests whose `^`-anchored RegExp never matches `Error: …`, a TDZ on `where` in Task 14's client, Task 19's `git add` of
a removed path, no step revising the Design section after the approach pick and the grill, a scratch folder name that
already exists. Asked in chat, each as recommended (2026-12-01):

- Reopen phase: explicit exception in /design-feature's text, a Design-section reopen keeps `phase: plan` or
  `evaluate`; new D18 (Gate 1 reopen item); gate.toml untouched.
- Moves: a Delete plus Create pair "via git mv"; Task 4 (glance's Move verb) cut; shared steps untouched.
- Seams: /design-feature's line opens "Instead of the spec, as the step above says"; seams.toml untouched.
- Audits: R1's history list adds audit reports (and the rename notes and gate-page fixtures the Deviations accepted);
  a spec edit, Gate 1 reopen item.

Round 2 fixes, fix check and a second fresh-eyes round: workflow `design-feature-plan-fixes-2`. Fix check: all ten
PASS; the gate-page code assembled from the plan passes its 17 tests (jsdom included), glance 32, check and render 73.
Second fresh eyes (opus, sonnet): no blocking; one should-fix from both (an old run's spec has no Requirements, so the
gate page refuses it) and cheap considers. The branch was rebased again onto c295e707 (run B, #204), cleanly.

Looking at the Gate 2 page built by the plan's own code, I found two bugs: the Gate 2 rows sat in one 1/12 grid column
(titles one word per line), and the phone graph clipped arrow labels behind boxes. Both fixed in the plan.

Asked in chat at Gate 2 (2026-12-02), each as recommended:

- Old runs: the gate page only for a spec with `## Requirements` and a plan with `## Design`; others keep the
  diagrams page (D19).
- Small fixes, all applied: `execute, finish` on the phases line (D20); glance from Phase 4; must-not-change rows
  keyed on where plus what; a move's destination checked; task files missing from the Design's Files fence marked at
  Gate 2; gate-page.mjs scanned in its own task; R14's scanner clause reworded (spec edit).
- Mock file: the run folder, GLOSSARY.md and ADR 0019 are committed at the hand-off so /implement has
  `mocks/gate-v7.html` (D21).
- Not changed: write-spec follows upstream main (a failed marker is the alarm); line cites after the rebase (every
  edit matches on quoted text).

Gate 2 fixes and their fix check: workflow `design-feature-gate2-fixes`.

## Tasks

## Rulings

## Parking lot

## Deviations

- Gate 1 shows this run's own spec and Design section in the locked gate-v7 look ([gate-1.html](gate-1.html), built by an agent from the v7 template) instead of the diagrams page the gate step names: the user rejected that page style during brainstorming, and the new renderer is what this run builds.
- Gate 2 shows [gate-2.html](gate-2.html), written by gate-page.mjs assembled in the scratchpad from the plan's own
  code (Tasks 8-14), not the diagrams page; [gate-1-final.html](gate-1-final.html) is the same script's Gate 1 page
  for the approved documents. On a phone the graph uses the turned grid and scrolls sideways (R17), where the
  hand-laid mock had one column.
- The run ends at Gate 2 as its own spec requires (R3): Execute and Finish are /implement's. The run folder, GLOSSARY.md
  and ADR 0019 are committed at the hand-off (D21) so /implement's worktree has `mocks/gate-v7.html`.

### R1's history list gains the README rename notes and the gate-page fixtures

Status: decided 2026-12-01, as recommended (plan review round 1, asked in chat)

R1 allows `/build-feature` only in history: ADRs, CHANGELOG and old run folders. The plan keeps it in three more
places: the 2026-11 rename note at `plugins/flows/README.md:144` (`/feature-flow` is `/build-feature`), the 2026-12
note Task 22 adds, and the gate page's fixtures `plugins/flows/skills/diagrams/tests/fixtures/gate-page/` (snapshots
of this run's Gate 1 documents). Task 25's search allows exactly these.

- Count them as history (recommended): a rename note has to name the old command, and the fixtures are frozen
  documents.
- Reword the notes and regenerate the fixtures without the old name: loses what the notes are for.

### Where Gate 2's answers go (R10)

Status: decided 2026-12-01, as recommended (plan review round 1, asked in chat)

R10 says each open item at a gate is asked in chat and its answer written to the Design section's decision list. At
Gate 2 the open items are the plan-review findings and the execution method. Task 17 writes each finding into
**Decisions** (open as `- **D<n>** <question>`, decided with `→ <answer>`), so the page counts and lists them. The
execution method stays on the Gate 2 line (`execution:`, gate.toml), where /implement reads it; it is not a design
decision. Under R6, a new decision that changes only tasks does not reopen Gate 1; one whose answer changes the wiring
map, Flow, Files, Seams or an earlier decision does.

- As above (recommended).
- Every new decision reopens Gate 1: each plan-review finding would send the run back through Gate 1.

### files-block.mjs, a file the Design's Files fence doesn't list

Status: decided 2026-12-01, as recommended (plan review round 1, asked in chat)

check.mjs imports `node:child_process` at its top, so the gate page importing `parseFilesBlock` from it would load
the spawning code the Design's R12 row rules out. Task 9 moves the parser into
`plugins/flows/skills/diagrams/scripts/files-block.mjs` (no imports), which check.mjs re-exports and the gate page
imports. A test follows every module the page loads and fails on `node:child_process` or an npm package.

- Split the parser out, without reopening Gate 1 (recommended): it serves the approved R12 row.
- Give gate-page.mjs its own copy of the parser: two parsers of one format can drift.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
