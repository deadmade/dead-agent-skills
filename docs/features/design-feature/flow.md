---
flow: feature
phase: finish
now: 'Waiting for you: pick how the branch ends.'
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
- Gate 3, review-code: report picks: 2026-12-06 (Picks: 1-14, 27; "All fix + 14, 27")

## Skipped

- Prior-art agent and its source check: the approved research report is the prior art (each of its reports has its
  own source check). At the user's request. Accepted 2026-12-06.
- The skill scan of `tools/installer/assets`: no installer file changed on the branch. Accepted 2026-12-06.
- A browser look at the gate page after the review fixes (0ef748ac renamed the keys the page script reads): the
  gate-page tests run that script in a DOM (layouts, labels, the Gate 2 lists) and pass; no screen was rendered. Accepted 2026-12-06.
- pstack `interrogate`: not offered, since execution ran subagent-driven with per-task reviews. Accepted 2026-12-06.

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

Bases are `git stash create` snapshots (flow.md's own edits); none had untracked files at start. Ledger:
`.superpowers/sdd/plan/progress.md` (git-ignored).

- Task 1: base b2778a38; files clean (size 34 of ~30); 42cbdd52, review clean
- Task 2: base 6d856f27; files clean (24 of ~26); 23eb011d, review clean
- Task 3: base 6fafaa71; files clean (58 of ~63); 55724a3a, review clean
- Task 4: base d90f44bb; files clean (26 of ~30); 4ea9b730, review clean
- Task 5: base 977cff73; files clean (91 of ~85); c7b3d201, review clean
- Task 6: base ba766052; files clean (494 of ~500); 5afbe844, review clean
- Task 7: base e5e137e8; files clean (32 of ~33); 11ee9600, review clean
- Task 8: base dd561555; files clean (641 of ~621); 54f4fc71, review clean
- Task 9: base 8390974e; files clean (152 of ~115); 93a95538, review clean
- Task 10: base 8232f919; files clean (232 of ~150); ebd43945, review clean
- Task 11: base d9afe46f; files clean (209 of ~195); 0deba784, review clean
- Task 12: base 86ea749e; files clean (831 of ~650); 3b722c81, review clean
- Task 13: base 71044f7d; deviation (size 416 of ~200), decided under Deviations; 30ba1350, review clean
- Task 14: base dd0e7bae; files clean (109 of ~80); 5684250a, review clean
- Task 15: base fae76f22; files clean (49 of ~36); 94cc25e3, review clean
- Task 16: base c7d9800d; files clean (34 of ~38); 1cf8aad7, review clean
- Task 17: base 2a02efae; files clean (20 of ~24); 7e6cc521, review clean
- Task 18: base 1692efff; files clean (61 of ~84); d0dea285, review clean
- Task 19: base 93251138; files clean (27 of ~32); 7e2e60b2, review clean
- Task 20: base 3e6cd46e; files clean (16 of ~14); fca17ecf, review clean
- Task 21: base ae7cb337; files clean (10 of ~11); e9fb6260, review clean
- Task 22: base 1171317f; files clean (21 of ~16); 5ed35750, review clean
- Task 23: base bc9114d4; files clean (66 of ~60); cebd836f, review clean
- Task 24: base ae1f3776; files clean; no commit (verification only: build, npm test, typecheck, lint, rename grep, skill scan green)
- Merge of origin/main (8e1aa423, #206-#214), 2026-12-05, at the user's request: 11039e66. Seven conflicts resolved
  by hand (catalog, run-rules Packs list, AGENTS.md, README.md, flows README, docs/components/flows.md,
  repo-scripts.test.mjs), uses tree regenerated; typecheck and `npm test` (repo, node, rust) passed before the commit.
- Fix 1-14, 27 (review-code picks, Gate 3): base 8db4f256, untracked at start: .serena/; one fix agent, a fresh fix check (workflow `wf_19aafc35-cf4`); commits f4e36af6..fa0dfaf5. The rest of Fixes 2-4 (the data-key renames, a decided deviation) in 0ef748ac, rechecked by a fresh agent: all three pass, gate-page tests 25/25. Every pick passes its fix check.

## Rulings

Pre-flight scan (opus, 2026-12-02): `.superpowers/sdd/plan/preflight.md` (git-ignored; 69 rows, 8 findings).

- 2026-12-02, Task 11: its test finds the glance rename line by `'-> plugins/flows/scripts/glance.mjs'`, not by the old path (P1) — Task 8 and R1 keep `/build-feature` out of gate-page.test.mjs, and Task 24's grep would hit it — a missed line lookup fails the test loudly. Confirmed 2026-12-06.
- 2026-12-02, Task 23: GLOSSARY's four entries are checked with `git diff 9e34ba82 -- GLOSSARY.md`, matched on text (P2) — they were committed in b2778a38 — none. Confirmed 2026-12-06.
- 2026-12-02, all tasks: the base commit is 9e34ba82 (#205), not af99638e, and every anchor matches on quoted text (P3) — #204 and #205 moved line cites — a wrong anchor fails the edit, not silently. Confirmed 2026-12-06.
- 2026-12-02, Task 12: the module-scope `esc` copy of the page script's `esc` stays (P5) — the page's client script must stand alone — two five-line copies to keep in step. Confirmed 2026-12-06.
- 2026-12-02, Tasks 3, 10, 11, 13: the single-caller functions the plan names (`delivers`, `routeArrows`, `checkPaths`, `checkDrift`, `readTasks`, …) stay (P6) — each is a named test seam, not a convenience helper — none. Confirmed 2026-12-06.
- 2026-12-02, Task 14: the diagrams SKILL.md pointer says to skip the rest of the file except step 4 of Steps (P7) — gate-page.md's step 3 relies on that step — a reader shows the page the old way. Confirmed 2026-12-06.
- 2026-12-02, Task 8: the plan fixture is 233 lines, not 231 (P8) — the awk output includes the prettier-ignore line and a blank — none. Confirmed 2026-12-06.
- 2026-12-02, Task 12: hallmark isn't installed in this session; the builder reads the vendored `plugins/opt-in/hallmark/` skill by path — same text — none. Confirmed 2026-12-06.
- 2026-12-02, all tasks: the build runs as one sequential workflow (ultracode on); a haiku agent runs the files check script (`.superpowers/sdd/plan/fcheck.sh`) for the coordinator, and fix rounds dispatch a fresh implementer with the report file instead of resuming one — the workflow can't resume an agent — a fix round re-reads more context. Confirmed 2026-12-06.
- 2026-12-05, merge: conflicts resolved by keeping both sides' intent (main's removals of serena, hallmark, night-city,
  headroom-trim; anthropic-picks beside write-spec in the Packs lists; this branch's `scripts` resource and
  /design-feature wording); `serena` dropped from the /understand row; main's Mermaid note kept in its paragraph —
  main removed what those lines named — a wrong pick shows as a stale doc line. Confirmed 2026-12-06.
- 2026-12-05, final review: Task 3's plan-mandated finding (glance.test.mjs's `--check` half runs a plan without a
  Delivers line) goes to the final review to judge like any finding — cheap to fix — a weaker test if dropped. Confirmed 2026-12-06.
- 2026-12-05, final review: its Important finding (the gate page used after the hand-off fails R13's path checks on
  the built tree, and step 2 tells the agent to fix the approved documents) missed the fix wave through a routing
  bug in the controller's workflow; ruled real and fixed by one more fix agent with a scoped re-review, prose only —
  an agent could rewrite an approved Design section — one extra fix round. Confirmed 2026-12-06.
- 2026-12-05, final review: three Minors fixed with it (design-feature's Size bullet still building a quick task, the
  gate-page test's temp folders never removed, glance's `--check` test on a plan without Delivers) — each
  contradicts the run rule, litters every test run or tests nothing new — none. Confirmed 2026-12-06.
- 2026-12-06, Decide: the branch's one new `shortcut:` (`tools/harness-compiler/src/flows/compose.ts:375`: a `<flow-root>` path outside backticks or broken across a line isn't checked) stays. Confirmed 2026-12-06.

## Parking lot

- `plugins/flows/tests/glance.test.mjs:328`: the `glance-delivers-` temp folder is never removed (pre-existing; final re-review, out of scope). Pick 2026-12-06: follow-up.
- `.serena/` (untracked in this worktree): leftover of serena, which main removed (#206) and no longer ignores; delete it by hand. Pick 2026-12-06: drop (delete it by hand).
- `/implement` (skill fix, through superpowers `writing-skills`): the per-task reviewer and the final review aren't handed the run's decided deviations, so Task 13's accepted size came back as a finding, and the final review's one Important finding was set aside because it named a deviation (caught only by re-reading the report). Hand reviewers the decided **Deviations**, and send a finding to the fix wave unless it matches a decided one. Pick 2026-12-06: follow-up.

## Deviations

- Gate 1 shows this run's own spec and Design section in the locked gate-v7 look ([gate-1.html](gate-1.html), built by an agent from the v7 template) instead of the diagrams page the gate step names: the user rejected that page style during brainstorming, and the new renderer is what this run builds.
- Gate 2 shows [gate-2.html](gate-2.html), written by gate-page.mjs assembled in the scratchpad from the plan's own
  code (Tasks 8-14), not the diagrams page; [gate-1-final.html](gate-1-final.html) is the same script's Gate 1 page
  for the approved documents. On a phone the graph uses the turned grid and scrolls sideways (R17), where the
  hand-laid mock had one column.
- The run ends at Gate 2 as its own spec requires (R3): Execute and Finish are /implement's. The run folder, GLOSSARY.md
  and ADR 0019 are committed at the hand-off (D21) so /implement's worktree has `mocks/gate-v7.html`.

### Edits outside Task 12's and Task 24's Files lists (pre-flight P4)

Status: decided 2026-12-02: pre-approved, as recommended. Task 12 may add a gate-page.mjs suppression to
Decide 2026-12-06: confirmed.
`.github/skill-scanner.yaml` (in the Design's Files fence) if its scan finds a benign issue; Task 24 fixes any
`build-feature` leftover its grep finds. Each such edit is recorded under Rulings and shown at Decide.

### Renaming the gate page's data keys (review Fixes 2, 3, 4; class 1)

Status: decided 2026-12-06: rename them (the user picked "Rename").
Decide 2026-12-06: confirmed.

The naming picks 2, 3 and 4 are done for every private name (f4e36af6, fa0dfaf5), and the fix check failed only the
rest: the keys of `pageData`'s returned object, which the plan names (Task 9 `data.graph`, Task 10
`data.graph.layouts = { full, wide, col }`, Task 13 `data.tasks = { list, cover, files }`). Renaming them changes an
exported test seam's result shape. Only `gatePage`, the page's own script and gate-page.test.mjs read it.

- Rename (recommended): `data.graph` → `data.flowGraph`, `data.files` → `data.fileCounts`, `data.tasks {list, cover,
files}` → `data.plan {tasks, coverage, files}`, layout `col` → `stack` (GEOM, `is-stack`); one commit in
  gate-page.mjs and its test, plus the Produces lines in plan.md.
- Keep the keys as the plan names them; the three findings stay partly open in the audit file.

### research-feature still says building is /design-feature's job (final review, class 4)

Status: decided 2026-12-06: reword it here, picked at Gate 3 as review finding 8 (Fix 8).
Decide 2026-12-06: confirmed.

`plugins/flows/skills/research-feature/SKILL.md:28` says "building and measuring is `/design-feature`'s job". Since
/design-feature stops at the plan, that is wrong. The spec gave research-feature's wording beyond the rename to run C,
which merged (#201) without it.

- Reword it here (recommended): "designing is `/design-feature`'s job, building `/implement`'s"; one phrase.
- Leave it for a later change.

### Task 13's diff is 416 lines against ~200 (size, class 7)

Status: decided 2026-12-02: accepted, as recommended (the overshoot is the re-indent of rows the plan wraps).
Decide 2026-12-06: confirmed.

Commit 30ba1350 (Gate 2 tasks on the page) adds 337 and removes 79 lines in its two listed files. The plan's own Step 4
wraps the Goals and What-you-get rows in `if (!DATA.tasks)`, and prettier re-indents those ~65 lines, which counts
them twice. Ignoring whitespace (`git diff -w`) it is 161 + 119 = 280, within twice ~200. Files clean; nothing outside
the plan's code (report: `.superpowers/sdd/plan/task-13-report.md`).

- Accept the size (recommended): the overshoot is re-indentation of code the plan itself wraps, not new code.
- Have the task redone smaller (e.g. an early `return` instead of wrapping): a change to the plan's Step 4 code.

### R1's history list gains the README rename notes and the gate-page fixtures

Status: decided 2026-12-01, as recommended (plan review round 1, asked in chat)
Decide 2026-12-06: confirmed.

R1 allows `/build-feature` only in history: ADRs, CHANGELOG and old run folders. The plan keeps it in three more
places: the 2026-11 rename note at `plugins/flows/README.md:144` (`/feature-flow` is `/build-feature`), the 2026-12
note Task 22 adds, and the gate page's fixtures `plugins/flows/skills/diagrams/tests/fixtures/gate-page/` (snapshots
of this run's Gate 1 documents). Task 25's search allows exactly these.

- Count them as history (recommended): a rename note has to name the old command, and the fixtures are frozen
  documents.
- Reword the notes and regenerate the fixtures without the old name: loses what the notes are for.

### Where Gate 2's answers go (R10)

Status: decided 2026-12-01, as recommended (plan review round 1, asked in chat)
Decide 2026-12-06: confirmed.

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
Decide 2026-12-06: confirmed.

check.mjs imports `node:child_process` at its top, so the gate page importing `parseFilesBlock` from it would load
the spawning code the Design's R12 row rules out. Task 9 moves the parser into
`plugins/flows/skills/diagrams/scripts/files-block.mjs` (no imports), which check.mjs re-exports and the gate page
imports. A test follows every module the page loads and fails on `node:child_process` or an npm package.

- Split the parser out, without reopening Gate 1 (recommended): it serves the approved R12 row.
- Give gate-page.mjs its own copy of the parser: two parsers of one format can drift.

## Walkthrough

| goal                                                                                                                                                                                                                                                                                                                                                                   | plan task                                                                                                                                                 | file:line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G1 The wiring is known before the spec is approved                                                                                                                                                                                                                                                                                                                     | No Delivers line names a goal. Derived through R5 and R6: Task 15 (Phase 1 Design section, Gate 1 approves it with the spec), Task 16 (Phase 4/5 reopen). | plugins/flows/skills/design-feature/SKILL.md:60,67-76 (Design section written before brainstorming asks); :168-173 (Gate 1 approves spec.md and the Design section in one answer)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | prose, no test seam (the form the page needs is checked by plugins/flows/skills/diagrams/tests/gate-page.test.mjs:39 "Gate 1 reads this run's spec and Design section")                                                                                                                                                                                                                                                                                                                                |
| G2 The spec says what users get and the plan says how; neither repeats the other                                                                                                                                                                                                                                                                                       | Derived through R7: Task 7 (write-spec shapes the spec), Task 15 (seams, decisions and paths go to the Design section).                                   | plugins/flows/skills/design-feature/SKILL.md:86-87 (seam lines to ### Seams); :118-142 (Spec shape: five sections only, plus the override markers); :163-165 (the spec holds no seam lines, decisions or file paths)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | prose, no test seam. Only the quoted write-spec sentences are guarded: scripts/flows-uses.test.mjs:157 "the real conductors pass, and flows depends on exactly what they use on Claude Code" (runs checkOverrides on the real repo; passes on HEAD).                                                                                                                                                                                                                                                   |
| G3 A gate can be judged from one calm page: the flow first, then what you get, then what must not change                                                                                                                                                                                                                                                               | Derived through R8-R13 and R17: Tasks 3, 8, 9, 10, 11, 12, 13, 14, 16.                                                                                    | plugins/flows/skills/diagrams/scripts/gate-page.mjs:480-508 (pageData), :697-717 (BODY: flow figure before the reading part), :976-1033 (Gate 1 reading part), :1034-1118 (Gate 2), :1120-1160 (Must not change, Decided); plugins/flows/skills/diagrams/SKILL.md:15-22                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | plugins/flows/skills/diagrams/tests/gate-page.test.mjs:374 "the Gate 1 page draws every box and arrow and gives each section its lines"; :518 "the Gate 2 page lists tasks in build order, what each delivers and each file once with its task ids"                                                                                                                                                                                                                                                    |
| G4 The design run ends at an approved plan; building is a separate, deliberate step                                                                                                                                                                                                                                                                                    | Derived through R2-R4: Tasks 17, 18, 19.                                                                                                                  | plugins/flows/skills/design-feature/SKILL.md:8 (handoff: execute, finish), :231-233 (After Gate 2: stop at phase: execute); tools/harness-compiler/src/flows/compose.ts:242-243; plugins/flows/skills/implement/SKILL.md:35-44                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | tools/harness-compiler/test/compose.test.ts:356 "lists a handoff phase on the phases line and strips its key" (the phase key only); the stop itself is prose, no test seam                                                                                                                                                                                                                                                                                                                             |
| R1 The conductor is called /design-feature; no doc, step, conductor or test names /build-feature except history                                                                                                                                                                                                                                                        | Tasks 18, 19, 20, 21, 23; Task 24 verifies                                                                                                                | plugins/flows/skills/design-feature/SKILL.md:2,3,11 (folder renamed from build-feature); plugins/flows/skills/implement/SKILL.md:3,5,6,11,27,30,35,63,74,87; plugins/flows/skills/research-feature/SKILL.md:3,28,130,135; plugins/flows/skills/understand/SKILL.md:81; plugins/flows/skills/evaluate/SKILL.md:124; plugins/flows/skills/review-code/references/harden-all.md:39; tools/upstream-sync/src/adapters/mattpocock.ts:39; plugins/flows/README.md:11,35,143; AGENTS.md:23; README.md:55; docs/components/flows.md:5,51; THIRD_PARTY.md:161; docs/adr/0019-design-runs-stop-at-the-plan.md                                                                                                                                            | No test names it. The build produces skills/design-feature in both packages (checked on HEAD: .claude-plugin/flows/skills and .agents/plugins/flows/skills hold design-feature and no build-feature); scripts/repo-scripts.test.mjs:78 uses a new sample path; Task 24 Step 6 git grep, run once. rg on HEAD finds only history: ADR 0019:3, plugins/flows/README.md:138 and :143, the gate-page fixtures.                                                                                             |
| R2 Old and new runs land in the right conductor (resume ground..evaluate; execute/finish name /implement <slug>; /implement resumes execute and finish)                                                                                                                                                                                                                | Tasks 18, 19; Task 24 verifies                                                                                                                            | plugins/flows/skills/design-feature/SKILL.md:37-38 (flow: feature, a missing flow: line is feature), :46 ([step: start], steps/start.toml unchanged), :48-49 (a run at execute or finish: name /implement <slug>, a bare resume skips it), :51-54 (older run without a Design section); plugins/flows/skills/implement/SKILL.md:30-44 (finish resumed at Phase 4, execute at Phase 3); plugins/flows/references/flow-template.md:6                                                                                                                                                                                                                                                                                                             | prose, no test seam (compose.test.ts:356 only covers the phases line that carries the resume keys)                                                                                                                                                                                                                                                                                                                                                                                                     |
| R3 The design run stops at an approved plan: phase: execute, now: Waiting for you: /implement <slug>, no code written                                                                                                                                                                                                                                                  | Tasks 17, 18, 21, 23; Task 24 verifies                                                                                                                    | plugins/flows/skills/design-feature/SKILL.md:8 (handoff), :26-27 (nothing built), :231-233 (After Gate 2); tools/harness-compiler/src/flows/compose.ts:202,242-243 (handoff key stripped and listed before done); plugins/flows/README.md:11,143; docs/components/flows.md:51-58; GLOSSARY.md:186; docs/adr/0019-design-runs-stop-at-the-plan.md                                                                                                                                                                                                                                                                                                                                                                                               | tools/harness-compiler/test/compose.test.ts:356 "lists a handoff phase on the phases line and strips its key" (passes on HEAD; built phases line is `ground \| brainstorm \| grill \| plan \| evaluate \| execute \| finish \| done` in both packages); the stop text is prose, no test seam                                                                                                                                                                                                           |
| R4 /implement builds a design run at phase: execute with Gate 2 approved, with no new gate, using the Gate 2 execution method, and finishes it                                                                                                                                                                                                                         | Task 19; Task 24 verifies                                                                                                                                 | plugins/flows/skills/implement/SKILL.md:35-42 (offer /design-feature when Gate 2 is open; execute path goes to Phase 3 with the run's plan.md and Gate 2's `execution:`; writes execute then finish), :44 (now: names /implement <slug>)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | prose, no test seam                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| R5 Agents draw the Design section (wiring map, Flow block, files block) before brainstorming asks anything                                                                                                                                                                                                                                                             | Task 15                                                                                                                                                   | plugins/flows/skills/design-feature/SKILL.md:60 (Ask nothing yet), :67-76 (Design section: Wiring map with file:line, Flow, Files new/changed/removed/moved; written before brainstorming), :78-82; plugins/flows/skills/diagrams/references/gate-page.md:34-48 (the forms); plugins/flows/skills/diagrams/scripts/gate-page.mjs:176-228 (readDesign fails a missing section, fence or Flow)                                                                                                                                                                                                                                                                                                                                                   | The agent's order is prose, no test seam. The section's form is covered by gate-page.test.mjs:39 "Gate 1 reads this run's spec and Design section" and :89 "the flow fence gives the boxes on their grid spots, the arrows and the stage captions".                                                                                                                                                                                                                                                    |
| R6 Gate 1 approves spec.md and the Design section in one answer, tasks only after; a later Plan or Evaluate change reopens Gate 1 with `Reopened <date>: <why>`                                                                                                                                                                                                        | Tasks 15, 16                                                                                                                                              | plugins/flows/skills/design-feature/SKILL.md:168-173 (Gate 1, one answer, tasks after), :181-186 (Phase 4 reopen), :208-215 (Phase 5 reopen, D18 phase exception), :175/:229 ([step: gate]); plugins/flows/references/flow-template.md:39 (`Gate 1, spec and Design section approved:`)                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prose, no test seam (scripts/flows-uses.test.mjs:274 "checkShapes on the real repo returns []" only keeps the gate-line shape in the template)                                                                                                                                                                                                                                                                                                                                                         |
| R7 The spec says what users get, not how: Summary, Problem, Goals, Non-goals, Requirements (P0-P2, R ids, Given/When/Then) and nothing else                                                                                                                                                                                                                            | Tasks 7, 15                                                                                                                                               | plugins/flows/skills/design-feature/SKILL.md:6 (uses write-spec:write-spec), :86-87, :118-142 (Spec shape and the overrides markers), :163-165; plugins/flows/skills/diagrams/scripts/gate-page.mjs:76-101 (readSpec requires the sections the page reads)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | prose, no test seam. scripts/flows-uses.test.mjs:157 (checkOverrides on the real repo; passes on HEAD) keeps each quoted write-spec sentence present; gate-page.test.mjs:39 reads this run's own spec.                                                                                                                                                                                                                                                                                                 |
| R8 Both /design-feature gates show the gate page (Gate 1: summary, problem, flow, goals/non-goals, what you get, must not change, decided, file counts; Gate 2: summary, problem, graph, tasks in build order, requirement-to-task coverage with undelivered marked, files with task ids, must not change, decided); inline when the host can render HTML, else a path | Tasks 3, 8, 9, 12, 13, 14, 16 (Task 15 for the Gate 1 text)                                                                                               | plugins/flows/skills/diagrams/scripts/gate-page.mjs:480-508 (pageData), :437-477 (readTasks), :752-760 (summary, problem, in-chat count), :976-1033 (Gate 1 sections), :1034-1117 (Tasks, Coverage with `no task delivers it`, Files with task ids), :1120-1160 (Must not change, Decided), :1162-1182 (file counts); plugins/flows/scripts/glance.mjs:71-77,157-164,186 (delivers(), parse, layers export); plugins/flows/skills/diagrams/SKILL.md:15-22,81-82,97-98; plugins/flows/skills/diagrams/references/gate-page.md:1-32; plugins/flows/skills/design-feature/SKILL.md:170-173,196-198,220-227                                                                                                                                        | gate-page.test.mjs:39, :374, :518, :563 "the Gate 2 page marks a task file that the Design section's Files fence doesn't list", :586; plugins/flows/tests/glance.test.mjs:311 (layers), :321, :325, :334, :338 (Delivers parse). Inline-or-path is prose, no test seam.                                                                                                                                                                                                                                |
| R9 The page can't drift from the documents: a requirement, goal, decided decision or must-not-change row with no line fails the render and names it                                                                                                                                                                                                                    | Task 11                                                                                                                                                   | plugins/flows/skills/diagrams/scripts/gate-page.mjs:396-430 (KINDS, checkDrift), :502 (called from pageData)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | gate-page.test.mjs:242 "a requirement or goal the page would leave out fails the render and names it"; :282 "an id written in another shape, a repeated id and an unknown wiring kind each fail the render"; :313 "two must-not-change rows citing one line both pass, and the same row given twice fails"                                                                                                                                                                                             |
| R10 Every gate decision is asked in chat with options and a recommendation, the answer is written to the Design section's decision list, and the page only counts what is open                                                                                                                                                                                         | Tasks 8, 15, 16                                                                                                                                           | plugins/flows/skills/design-feature/SKILL.md:168-173 (Gate 1), :208-215 (Phase 5 writes each finding as a D line, open until `→ <answer>`), :223-227 (Gate 2); plugins/flows/skills/diagrams/scripts/gate-page.mjs:195-198 (a D line with no `→` is open), :755-758 ("N decisions are asked in chat"), :1140-1160 (Decided lists answered ones only)                                                                                                                                                                                                                                                                                                                                                                                           | gate-page.test.mjs:387 "an open decision is counted as asked in chat and left out of Decided"; asking in chat is prose, no test seam                                                                                                                                                                                                                                                                                                                                                                   |
| R11 The graph never draws an arrow through a box; the render fails naming the arrow and its plan.md line                                                                                                                                                                                                                                                               | Task 10                                                                                                                                                   | plugins/flows/skills/diagrams/scripts/gate-page.mjs:275-294 (routeArrows: line, then hv or vh, else a problem), :316-352 (place: a label on a box fails per layout), :233-237 (GEOM)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | gate-page.test.mjs:203 "an arrow that would cross a box fails the render, naming the arrow and its plan.md line"; :210, :223, :233 (label on a box); :432 (every width)                                                                                                                                                                                                                                                                                                                                |
| R12 The page runs nothing beyond one script that writes a file: no browser, no install, no child process, no remote URL, no web font                                                                                                                                                                                                                                   | Tasks 12, 14                                                                                                                                              | plugins/flows/skills/diagrams/scripts/gate-page.mjs:6-19 (imports only node:fs, node:path, node:url, glance.mjs, files-block.mjs), :1199-1216 (self-contained HTML, no link/src/@font-face), :1222-1246 (run writes via a temp file and rename); plugins/flows/skills/diagrams/scripts/files-block.mjs:1-46 (no imports); plugins/flows/skills/diagrams/scripts/check.mjs:13-16; plugins/flows/skills/diagrams/SKILL.md:15-22 (gate page skips check.mjs and render.mjs)                                                                                                                                                                                                                                                                       | gate-page.test.mjs:416 "the page loads nothing from outside, and nothing the script loads can start a process or needs npm" (walks the module graph); :470 "the CLI writes the page from the working directory; on a problem it writes nothing and exits 1, 2 or 3"                                                                                                                                                                                                                                    |
| R13 The page's checks stay in-process: a wiring row, must-not-change row or task file that doesn't exist (or a `+` file that already does) fails the render and names it                                                                                                                                                                                               | Tasks 11, 13                                                                                                                                              | plugins/flows/skills/diagrams/scripts/gate-page.mjs:355-374 (checkPath), :379-393 (checkPaths: wiring rows, `+`, `>` new paths), :437-477 (readTasks: Create must not exist, others must; moves checked as Delete then Create)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | gate-page.test.mjs:257 "a missing path, a line past its file end or a new path that exists fails with its plan.md line"; :333 "a move whose new path already exists fails with its plan.md line"; :586; :602 "the Gate 2 page fails on a requirement spec.md lacks, a created file that exists and a changed one that does not"                                                                                                                                                                        |
| R14 Moved shared files (glance.mjs and its test, plan-review.md, prior-art.md, flow-template.md) keep working for every conductor; every reference resolves in both built packages or the build fails                                                                                                                                                                  | Tasks 1, 2, 4; Task 24 verifies                                                                                                                           | tools/harness-compiler/src/flows/compose.ts:343-344,372-382 (backticked <flow-root> path check), :294-296 (template file must exist); plugins/catalog.json:12 (`scripts` resource); plugins/flows/scripts/glance.mjs; plugins/flows/tests/glance.test.mjs; plugins/flows/references/{flow-template,plan-review,prior-art}.md (plan-review.md:20 sibling naming.md link); plugins/flows/steps/plan-check.toml:3,10; plugins/flows/steps/prior-art.toml:7-9; plugins/flows/skills/design-feature/SKILL.md:7,29,37; plugins/flows/skills/implement/SKILL.md:6; plugins/flows/skills/refactor/SKILL.md:82; plugins/flows/skills/diagrams/scripts/check.mjs:13; scripts/flows-uses.mjs:134; .github/skill-scanner.yaml (glance suppression deleted) | tools/harness-compiler/test/compose.test.ts:439 "checkBuilt: a backticked <flow-root> path that doesn't resolve is a problem; placeholders and prose are not"; plugins/flows/tests/glance.test.mjs:272 "the CLI runs through a symlinked folder"; plugins/flows/skills/diagrams/tests/check.test.mjs:188 "leaves no node_modules in the skill folder" (new layout); scripts/flows-uses.test.mjs:254,274; scripts/repo-scripts.test.mjs:78. Scanner rerun is not in npm test (needs uvx).               |
| R15 write-spec stays synced and attributed: an adapter syncs it, a vanished quoted sentence fails check-repo naming the marker, the pack carries its Apache-2.0 LICENSE, THIRD_PARTY.md names it                                                                                                                                                                       | Tasks 5, 6, 22                                                                                                                                            | tools/upstream-sync/src/adapters/write-spec.ts:16-19,21-49; tools/upstream-sync/src/sources.ts:15,305-320; plugins/flows/packs/write-spec/{LICENSE,UPSTREAM,skills/write-spec/SKILL.md}; plugins/flows/steps/run-rules.toml:52-54; THIRD_PARTY.md:22-30; docs/components/packs.md:24-28,46-50; plugins/flows/skills/design-feature/SKILL.md:128-142 (the markers checkOverrides reads)                                                                                                                                                                                                                                                                                                                                                         | tools/upstream-sync/src/adapters/write-spec.test.mjs:32,36,40 (dropConnectorsLink); tools/upstream-sync/src/application.test.mjs:51-54 "all registered sources validate the current tree and all adapters are represented" (15 sources, 11 adapters, runs the source's check incl. LICENSE); scripts/repo-facts.test.mjs:43 "run-rules names exactly the packs that exist"; scripts/flows-uses.test.mjs:157 and :178 (checkOverrides names file and line). The sparse clone in run() has no test seam. |
| R16 One interview: brainstorming asks, write-spec only shapes the text; its interview, connector steps and follow-up offers don't run                                                                                                                                                                                                                                  | Task 7                                                                                                                                                    | plugins/flows/skills/design-feature/SKILL.md:6 (uses), :82, :118-127 ("brainstorming asks every question; write-spec only shapes the text"; skip its interview, connector step and follow-up offers), :130-131,:133,:139-140 (overrides markers for interview, connectors, follow-ups)                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prose, no test seam. The markers' quoted sentences are guarded by scripts/flows-uses.test.mjs:157 (passes on HEAD: checkOverrides returns []).                                                                                                                                                                                                                                                                                                                                                         |
| R17 The page reads on a 390px phone: nothing scrolls sideways except the graph                                                                                                                                                                                                                                                                                         | Tasks 10, 12                                                                                                                                              | plugins/flows/skills/diagrams/scripts/gate-page.mjs:233-237 (GEOM.col, the turned grid), :673-692 (narrow layout: one column, :691 .plot overflow-x: auto), :778 (col keeps its own width inside .plot), :885 (pick chooses full, wide or col by plot width)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | gate-page.test.mjs:432 "at any window width the graph is drawn at most one layout unit to a pixel: no label on a box, no title shrunk" (358 px plot gives `col`); :223 "on the phone a box fits its title...". No test seam for the sideways scroll itself (jsdom has no layout); the plan makes it a look at 390 px.                                                                                                                                                                                  |

Gaps the walkthrough found:

- Defect that contradicts G4/R3: plugins/flows/skills/research-feature/SKILL.md:28 still says "building and measuring is `/design-feature`'s job", but /design-feature now builds nothing (/implement builds). The diff only renamed the word. flow.md already lists it under Deviations as "Status: open (for Decide)". The fix is one phrase; the sync adapter is not involved.
- G1-G4 have no code or check of their own. No plan.md **Delivers:** line names a goal and Gate 2's coverage reads R ids only, so the goal-to-task links above are derived through R5/R6 (G1), R7 (G2), R8-R13 and R17 (G3) and R2-R4 (G4). G1, G2 and G4 are conductor prose with no test seam.
- R1 has no automated guard. Task 24 Step 6's git grep ran once, and rg on HEAD finds only history (ADR 0019:3, plugins/flows/README.md:138 and :143, the gate-page fixtures spec.txt and plan.txt). Nothing in npm test fails if `/build-feature` comes back in a doc. The plan's list of prose-only requirements (R2-R7, R10, R16) leaves R1 out, so its check is neither a test nor declared as prose.
- Prose-only requirements, as the plan says: R2, R4, R5, R6, R7, R16, the chat half of R10, and the inline-or-path half of R8. They are conductor text with no test seam. The only automated guards are the real-repo checkOverrides test (scripts/flows-uses.test.mjs:157), the phases-line test (compose.test.ts:356) and the checkShapes test (scripts/flows-uses.test.mjs:274).
- R17 is only partly covered. gate-page.test.mjs:432 asserts which layout is drawn at a 358 px plot. That nothing but the graph scrolls sideways at 390 px is CSS (gate-page.mjs:673-692), checked only by a look, and `.where span { white-space: nowrap }` at :659 is the likeliest place for an overflow.
- R14 is only partly covered. The built-package half is the build's own checks plus `ls`: checkBuilt's node-path check on plan-check.toml, and I confirmed scripts/glance.mjs exists in both .claude-plugin/flows and .agents/plugins/flows on HEAD. No test loads a built package's JS imports (check.mjs and gate-page.mjs to ../../../scripts/glance.mjs). The skill-scanner rerun that R14 asks for is not in npm test (it needs uvx) and I did not run it.
- The Gate 2 test (gate-page.test.mjs:518) asserts the section names and the miss count only. Nothing asserts at Gate 2 that the summary, the problem and the graph are on the page (R8, Gate 2); only the Gate 1 test (:374) checks them, through the shared client code.
- Code that serves no requirement: the stage player and `stage N` flags (gate-page.mjs:106,165-170,887-953, the .tok token animation at :626-628). It is justified only by D2 and D8 and loosely by G3's "calm page". The Gate 2 "not in the Design's Files" marker (gate-page.mjs:459,1098-1113, Task 13 / plan review F15) also has no R. GLOSSARY.md:165-189 (five terms) is Phase 3 domain-modeling output with no R. docs/vendor-a-pack.md's rewritten plugin.json bullet is filed under Task 22 / R15 but corrects an older stale line that has nothing to do with write-spec.
- Files outside the Design's Files fence, as plan.md:339-349 admits: tests/fixtures/gate-page/spec.txt and plan.txt (Task 8, test data, deliberately keep the old name) and diagrams/references/gate-page.md (Task 14, plan review F15). Gate 1 was not reopened for them; the plan says adding gate-page.md to the fence is a Design edit for the user to confirm. They serve R9-R13 tests and R8 and have no code gap.
- Nit: the Design wiring row, write-spec.test.mjs:5 and plan.md cite upstream knowledge-work-plugins@0f94653, but the vendored pack's UPSTREAM stamp (plugins/flows/packs/write-spec/UPSTREAM) is 7c79abd1e3d6... The sync took a newer main. checkOverrides passes (no quoted sentence is gone), and the gate page skips `upstream ` rows, so nothing fails; only the cited upstream line numbers may be stale. The pack file itself is vendored, so any fix goes through tools/upstream-sync/src/adapters/write-spec.ts or the override markers.
- Checked on HEAD, no gap: every file in the Design's Files fence is in the diff (8 added, 37 changed, matching the page's own count). The tests I ran pass: gate-page, glance, write-spec (58 tests), flows-uses and application (54), compose (41). checkOverrides, checkShapes and checkPackPaths on the real repo return []. I did not run `npm test`, the typecheck, the build or the skill scan, because the checkout is read-only.

## Review

Latest full run (2026-12-06, commit 0ef748ac, `git status --short`: ` M docs/features/design-feature/flow.md`,
`?? .serena/`, `?? docs/audits/2026-12-06-review-design-feature.md`; only those two record files changed since):
`npm run typecheck` 0; `npm test` 0 (repo 6.7 s, node 22.4 s, rust 59.2 s); `harness-compiler lint` 0 ("plugins/ is
agent-neutral."); skill-scanner 2.3.2 via uvx `scan-all plugins` and `scan-all .claude-plugin/flows/skills` 0
(critical 0, high 0). The `tools/installer/assets` scan didn't run: no installer file changed.

Earlier full run (2026-12-05, commit 8db4f256): the same commands, all 0.

Final whole-branch review (SDD, opus): "With fixes"; fixed in 14dffe09 and 8db4f256, both re-reviewed clean.
`/review-code branch` (inline, workflow `wf_cdc7ec77-b03`): 48 candidates, 40 verified (13 fix before merge, 27 worth doing), 2 dropped; audit file [2026-12-06-review-design-feature.md](../../audits/2026-12-06-review-design-feature.md). Gate 3 picked 1-14 and 27 (2026-12-06); all 15 fixed (f4e36af6..0ef748ac) and passed a fresh fix check; the audit file has a `Fixed` line per pick. Execution was subagent-driven with per-task
reviews, so pstack `interrogate` isn't offered. Correctness takes the neutral brief: the tree has uncommitted and
untracked files.

## Learned

/learn (inline, 2026-12-06): one lesson kept, parked; nothing written.

- Parking lot: `/implement` reviewers should get the run's decided deviations (a skill fix; see the line there).
- Dropped as one-offs or already in the record: the wrapper scripts' own bugs (`mkbrief.sh`), the merge conflicts with
  main (in the merge commit), the conductor's installed name lagging its rename until a release (resume hint fixed),
  and one commit that failed once with prek's "Git shim is installed in migration mode" while another session was
  changing the shared hooks folder (the retry passed).

## Run verdict

Worked as a whole: yes. Clean: no (two fix waves after the final review, one Important finding nearly missed through the build workflow's routing, Task 13's accepted size re-raised by its reviewer, and the data-key rename needed a deviation). Decided 2026-12-06.
