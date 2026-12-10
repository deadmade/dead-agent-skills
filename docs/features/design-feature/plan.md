# /design-feature: plan

<!-- glance -->

```
Plan: /design-feature: plan · 24 tasks · ~3093 lines · 83 files
 1  [1 Check every backticked …]  [5 write-spec sync adapter]  [8 Read spec.md and the De…]
     [17 Let a conductor list a …]
 2  [2 Move glance out of the … ←1]  [4 Move plan-review, prior… ←1]  [6 Register write-spec, sy… ←5]
     [9 Parse the Design sectio… ←8]
 3  [3 glance exports its buil… ←2]  [7 Phase 2 uses write-spec… ←4,6]  [10 Lay the flow graph out … ←9]
 4  [11 Check the page against … ←10]
 5  [12 Write the gate page as … ←11]
 6  [13 Show the plan's tasks a… ←3,12]
 7  [14 Send a /design-feature … ←13]
 8  [15 Draw the Design section… ←4,7,14]
 9  [16 Give every task a Deliv… ←13,15]
10  [18 Rename /build-feature t… ←2,4,7,14,16,17]
11  [19 /implement takes over a… ←4,18]  [20 Rename /build-feature i… ←18]
     [22 Pack docs for write-spec ←7,18]
12  [21 Describe /design-featur… ←6,14,18,19]  [23 Record the rename and t… ←1,4,6,12,14,17,18,19]
13  [24 Verify the whole change ←20,21,22,23]

#   does                                                          files  adds                            size
1   Makes the build fail when the built text of flows' skills a…  2      one more check in `checkBuilt…  ~30
2   Moves the plan-graph script glance and its test from /build…  10     `scripts` in flows' `resource…  ~26
3   Lets the gate page reuse glance's build order and read whic…  2      exported `layers(tasks)` in `…  ~63
4   Moves the three reference files every conductor shares out …  13     nothing new; three files move.  ~30
5   Adds the sync script that copies Anthropic's write-spec ski…  2      `tools/upstream-sync/src/adap…  ~85
6   Registers write-spec as a weekly-synced source, runs the sy…  9      a `write-spec` source in `sou…  ~500
7   Makes the conductor's Phase 2 (/design-feature from Task 18…  2      `write-spec:write-spec` in th…  ~33
8   Starts the gate-page script with a function that reads a ru…  6      `plugins/flows/skills/diagram…  ~621
9   Reads the flow graph the agent wrote in plan.md's `flow` fe…  2      `readFlow(part, problems)` in…  ~115
10  Turns the grid spots into drawing coordinates for the `full…  2      `GEOM`, `routeArrows(flow, pr…  ~150
11  Fails the render when the page would leave out a requiremen…  2      `checkPath`, `checkPaths`, `c…  ~195
12  Turns the checked data into the locked gate-v7 page: the fl…  2      `gatePage(spec, plan, { gate,…  ~650
13  At Gate 2 the page also lists the tasks in build order, whi…  2      `readTasks(text, req, entries…  ~200
14  Tells the diagrams skill, which every gate already reads, t…  3      a short `## The gate page` se…  ~80
15  Changes the conductor so that agents write plan.md's Design…  2      nothing new                     ~36
16  Changes the conductor so that each task names the requireme…  1      nothing new                     ~38
17  Lets a conductor name, in its frontmatter, a phase key it w…  2      conductor frontmatter key `ha…  ~24
18  Moves the conductor to `skills/design-feature/`, renames it…  3      nothing new (a moved file; it…  ~84
19  Points /implement's feature-run branch at /design-feature, …  1      nothing new                     ~32
20  Changes the places where /understand, /review-code's harden…  5      nothing new                     ~14
21  Updates the flows README's command table and rename note so…  1      nothing new                     ~11
22  Explains the write-spec pack and its sync caution in the pa…  2      nothing new                     ~16
23  Renames the conductor in AGENTS.md, README.md, THIRD_PARTY.…  6      nothing new                     ~60
24  Builds both harness packages and runs every repo check, the…  1      nothing new                     ~0
```

<!-- /glance -->

## Design

### Wiring map

#### Rename and hand-off (R1-R4)

| kind            | where                                                               | what                                                                                                                                                                                                   | req        |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| entry point     | `plugins/flows/skills/build-feature/SKILL.md:2`                     | `name: build-feature` becomes `name: design-feature`, and the folder becomes `skills/design-feature/`: compose keys the conductor's templates and uses by its folder (compose.ts:188-191).             | R1         |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:3,10,24,150,152,164`   | Description, heading and the run rule "nothing is built before Gate 2" now say the run stops at the approved plan. Phase 6 Execute and Phase 7 Finish go; their steps stay in use by other conductors. | R1, R3     |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:43`                    | `[step: start]`. Own rule added: a run at `execute` or `finish` names `/implement <slug>` and stops; a bare resume skips it. The shared rule at start.toml:15 stays.                                   | R2         |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:144`                   | Gate 2 shows the gate page in plan mode. After it: `phase: execute`, `now: Waiting for you: /implement <slug>`, stop.                                                                                  | R3, R4, R8 |
| module touched  | `tools/harness-compiler/src/flows/compose.ts:238`                   | The phases line is the conductor's own Phase headings plus `done`. With Execute and Finish gone, `execute` and `finish` are listed as hand-off keys (D20).                                             | R3         |
| module touched  | `plugins/flows/skills/implement/SKILL.md:35,36,40-41`               | Feature-run branch: offer `/design-feature <slug>`; resume `finish` itself; `now:` names `/implement <slug>` only (the sentence that runs over :40-41).                                                | R2, R4     |
| call site       | `plugins/flows/skills/implement/SKILL.md:3,5,6,11,27,30,60,71,84`   | `/build-feature` wording becomes `/design-feature`; `template:` (:6) points at the moved flow-template.md.                                                                                             | R1, R4     |
| call site       | `plugins/flows/skills/research-feature/SKILL.md:3,28,130,135`       | Wording only; run C owns the file. The same in evaluate/SKILL.md:111, which run B owns.                                                                                                                | R1         |
| call site       | `plugins/flows/skills/understand/SKILL.md:82`                       | Hand-off names `/build-feature`. Same wording in review-code/references/harden-all.md:39 and the mattpocock.ts:39 comment.                                                                             | R1         |
| module touched  | `plugins/flows/README.md:11,35,144`                                 | Command row, the generated uses tree (loses the execute and finish steps) and the rename note.                                                                                                         | R1, R3     |
| must not change | `plugins/flows/skills/build-feature/SKILL.md:34`                    | `flow: feature` stays, so old runs resume and /implement's feature branch still matches. A flow.md with no `flow:` line is still `feature` (:35).                                                      | R2         |
| must not change | `plugins/flows/skills/implement/SKILL.md:37`                        | /implement resumes straight to Phase 3 with the run's plan.md: no Read, no Confirm, no new gate; the method comes from Gate 2's `execution:`.                                                          | R4         |
| must not change | `plugins/flows/steps/state.toml:7`                                  | `phase:` must be a key from the `phases:` line. /design-feature meets it by listing `execute` and `finish`, not by an exception. At a stop, `now:` starts with `Waiting for you` (:11).                | R3         |
| must not change | `plugins/flows/steps/gate.toml:9`                                   | Gate line `- Gate <n>, <what>: <date>[, execution: ...]` and `Reopened <date>: <why>`. Only a plan gate offers the execution method (:15). /implement reads it.                                        | R4, R6     |
| must not change | `plugins/flows/skills/review-code/SKILL.md:83`                      | Intent lookup: the first flow.md whose `phase:` isn't `done`. A run parked at `execute` still counts.                                                                                                  | R3         |
| must not change | `plugins/flows/skills/tidy/SKILL.md:51`                             | `remove` needs `phase: done` in the checkout and every worktree, so a parked run is never removed.                                                                                                     | R3         |
| must not change | `plugins/flows/skills/build-feature/references/flow-template.md:67` | The build sections stay. compose.ts:289-298 checks /implement's `writes` against both templates it names.                                                                                              | R4         |

#### Shared files (R14)

| kind           | where                                                             | what                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | req     |
| -------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| module touched | `plugins/flows/skills/build-feature/scripts/glance.mjs:1,124,170` | Moves to `plugins/flows/scripts/glance.mjs`; it imports only node:fs and node:url. `layers()` (:170) gets exported for the gate page's build order. `parse()` (:124) gets an optional `delivers` field from a task's `**Delivers:** R1, R3` line (R ids), which Gate 2's coverage reads. The field is optional and the glance block doesn't print it, so `glance --check` (plan-check.toml; /implement, /refactor, /upgrade) accepts a plan with or without it; a bold line already ends a task's Files list (:160).                                                                                                                                                                                                                                                                                                                                                          | R8, R14 |
| module touched | `plugins/flows/skills/build-feature/tests/glance.test.mjs:7`      | Moves with glance and stays a sibling of `scripts/`: its CLI path (:173) and symlink test (:274) use `../scripts`. Gains a test that `**Delivers:**` parses and that a plan without it still passes `--check`. Its scanner suppression (skill-scanner.yaml:42-45, scoped `skills: [build-feature]`) is deleted: at `plugins/flows/tests/` the file is in no skill folder, and skill-scanner 2.3.2 (uvx, in `nix develop`) on a scratch copy of that layout scanned only the folders holding a SKILL.md and never reported the file. Rerun the scan after the move to confirm.                                                                                                                                                                                                                                                                                                 | R14     |
| module touched | `plugins/catalog.json:12`                                         | flows resources are skills, references, packs, agents. Add `scripts`, or the moved glance doesn't ship.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | R14     |
| call site      | `plugins/flows/steps/plan-check.toml:3,10`                        | glance path in write and `--check` mode. Composed by implement:66, refactor:80 and upgrade:90 too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | R14     |
| call site      | `plugins/flows/steps/prior-art.toml:8`                            | Backticked `<flow-root>/skills/build-feature/references/prior-art.md`. No check covers it today. evaluate:69 and research-feature:66 read it through this step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | R14     |
| call site      | `plugins/flows/skills/build-feature/SKILL.md:7,26,34,136`         | `template:` frontmatter and the links to prior-art.md, flow-template.md and plan-review.md. refactor/SKILL.md:82 also links `../build-feature/references/plan-review.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | R14     |
| call site      | `plugins/flows/skills/diagrams/scripts/check.mjs:13`              | Imports `parse` from `../../build-feature/scripts/glance.mjs`. The test's temp layout (check.test.mjs:195-199) has to mirror the new path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | R14     |
| call site      | `scripts/flows-uses.mjs:134`                                      | TEMPLATE_FILES names the flow-template.md path. Same path in flows-uses.test.mjs:254; repo-scripts.test.mjs:78 uses build-feature/SKILL.md as a sample.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | R14     |
| module touched | `tools/harness-compiler/src/flows/compose.ts:305`                 | Only a .md under `skills/<conductor>/` adds its tokens to uses. Moved to references/, prior-art.md's `{{web-search}}` and `{{web-fetch}}` (:20, :59) count for no conductor. Today build-feature gets `web-mcp: search` and WebSearch (README.md:36,44) only from that file; fetch stays, through missing-piece.toml:10. No check catches the drop: expectedDeps (flows-uses.mjs:223-226) is a union over all conductors, and evaluate, fix and research-feature still use search, so web-mcp stays a dependency; check-repo.mjs:134 flags only a stale uses tree, which a regen clears. So prior-art.toml's own text names both tokens, keeping those uses for every conductor that composes the step (build-feature:51, evaluate:69, research-feature:66). The README uses tree is regenerated (`node scripts/flows-uses.mjs`) and still shows search under design-feature. | R14     |
| module touched | `tools/harness-compiler/src/flows/compose.ts:356`                 | checkBuilt resolves `node <flow-root>/…` paths (:356-359) and `references/` links (:361-363) per target (build.ts:112); a missing `template:` file fails the build (:289-291). It gains one check: every backticked `<flow-root>/…` path in the built text resolves through `placed()` (:347-352), so a path in a folder flows doesn't ship fails too. Placeholder paths (`<name>`, `…`, `*`; call-conductor.toml:5) are skipped; folders count (run-rules.toml:53). check-repo runs the build (check-repo.mjs:52), so `npm test` fails on it as well.                                                                                                                                                                                                                                                                                                                        | R14     |

#### Gate page (R5-R13, R17)

| kind            | where                                                    | what                                                                                                                                                                                                                                                                                                                   | req          |
| --------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| entry point     | `plugins/flows/skills/build-feature/SKILL.md:115`        | Gate 1 approves spec.md and the Design section in one answer, shows the gate page, and asks open decisions in chat.                                                                                                                                                                                                    | R6, R8, R10  |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:45`         | Phase 1 writes plan.md's Design section (wiring map, `flow` fence, `files` fence) before brainstorming asks anything.                                                                                                                                                                                                  | R5           |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:108`        | Phase 3: seam lines and settled decisions go to the Design section, not the spec (:108-113).                                                                                                                                                                                                                           | R7, R10      |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:132`        | Phase 5: a change to the Design section reopens Gate 1, as a spec edit does today (:138-139).                                                                                                                                                                                                                          | R6           |
| module touched  | `plugins/flows/skills/build-feature/SKILL.md:128`        | Phase 4 (:120-130), in /design-feature's own text after `[step: plan-shape]`: every task also gets `**Delivers:** R<n>, …` (the requirements it delivers) below its heading. plan-shape.toml is shared with /refactor and /upgrade, so the line isn't added there. Gate 2's page marks a requirement no task delivers. | R8           |
| module touched  | `plugins/flows/skills/diagrams/SKILL.md:70`              | Steps get a branch: a spec.md with `## Requirements` plus a plan.md with `## Design` runs the gate-page script; any other run keeps today's page (D19). The inline-or-path rule (:85) is reused; the description (:3) says so.                                                                                         | R8, R12      |
| new file        | `plugins/flows/skills/diagrams/scripts/gate-page.mjs`    | Beside render.mjs, so it ships under `skills`. Reads spec.md and plan.md, writes one HTML file.                                                                                                                                                                                                                        | R8-R13, R17  |
| new file        | `plugins/flows/skills/diagrams/scripts/files-block.mjs`  | The `files` fence parser (`parseFilesBlock`, from check.mjs:51-89) and the verb-to-marker map (`MARKER`, check.mjs:91), with no imports. check.mjs imports both and re-exports `parseFilesBlock`; the gate page reads them without loading check.mjs's `node:child_process` import (the render.mjs:528 row).           | R12, R13     |
| new file        | `plugins/flows/skills/diagrams/tests/gate-page.test.mjs` | Picked up by the `plugins/**/*.test.mjs` glob (scripts/test.mjs:13).                                                                                                                                                                                                                                                   | R9, R11, R13 |
| must not change | `plugins/flows/steps/gate.toml:18`                       | The shared gate step sends every spec or plan gate to diagrams. It stays as it is; other conductors keep today's page.                                                                                                                                                                                                 | R8           |
| must not change | `plugins/flows/skills/diagrams/scripts/render.mjs:528`   | renderPage calls checkMarkdown, which spawns `npm ci` (check.mjs:222) and node (check.mjs:238); the CDN constants are at :12-13. The gate page imports and calls none of them.                                                                                                                                         | R12          |
| must not change | `plugins/flows/steps/seams.toml:16`                      | Writes each seam line into the spec, and plan-shape.toml:6 copies them. seams.toml is shared with /refactor (refactor:65); plan-shape.toml with /refactor and /upgrade (refactor:78, upgrade:88). So /design-feature redirects them in its own text.                                                                   | R7           |

#### write-spec pack (R15-R16)

| kind            | where                                                                                      | what                                                                                                                                                                                                                                                                    | req     |
| --------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| new file        | `tools/upstream-sync/src/adapters/write-spec.ts`                                           | Sparse clone of `product-management/skills/write-spec`, refuse symlinks, copy `product-management/LICENSE` (the plugin folder's, beside the skill, as flow.md's Grounding names it; not the repo root's), write UPSTREAM (like hallmark.ts:95-105 and paper-lookup.ts). | R15     |
| module touched  | `tools/upstream-sync/src/sources.ts:14,289-308`                                            | Adapter import and a write-spec entry. application.test.mjs:53 counts sources and adapters.                                                                                                                                                                             | R15     |
| module touched  | `plugins/flows/steps/run-rules.toml:52`                                                    | The Packs list adds write-spec; repo-facts.test.mjs:67 fails until it does.                                                                                                                                                                                             | R15     |
| call site       | `plugins/flows/skills/build-feature/SKILL.md:60`                                           | Phase 2: brainstorming asks, write-spec only shapes the text, through override markers next to brainstorming's (:64-98). `uses:` (:6) adds `write-spec:write-spec`.                                                                                                     | R7, R16 |
| call site       | `upstream knowledge-work-plugins@0f94653 product-management/skills/write-spec/SKILL.md:23` | Sentences the markers quote: its interview (:23, :31, :36), connectors (:55), sections (:59, :64, :66, :67, :68), follow-up offers (:75), technical notes (:124). The CONNECTORS.md link (:9) is stripped or overridden.                                                | R16     |
| module touched  | `THIRD_PARTY.md:31-33`                                                                     | A write-spec section: source, Apache-2.0, LICENSE path (copied from upstream's `product-management/LICENSE`), adapter, UPSTREAM. :152 gets the rename.                                                                                                                  | R15     |
| must not change | `scripts/flows-uses.mjs:109`                                                               | checkOverrides fails with file:line when a quoted sentence is gone (run by check-repo.mjs:123). checkPackPaths (:178) needs the pack folder to exist.                                                                                                                   | R15     |

Full sweep (238 rows, verifier fixes inline; pre-rebase line numbers, a record from before the rebase onto af99638e): [wiring-table.md](wiring-table.md).

### Flow

```flow
you     @1,1  You                                 {stage 1}
design  @2,1  /design-feature | renamed           {key, stage 1}
wiring  @3,1  Design section | map, flow, files   {new, stage 2}
spec    @2,2  spec.md | write-spec pack           {new, db, stage 2}
page    @3,2  Gate page | read-only               {new, stage 3}
chat    @3,3  Chat | decisions, verdict           {stage 3}
impl    @4,3  /implement | phase: execute         {stage 4}
old     @5,3  Execute, Finish | in design run     {gone, stage 4}
shared  @4,2  Shared files | scripts, references  {new, stage 5}

you    -> design: starts      {stage 1}
design -> wiring: first       {stage 2}
design -> spec:   then        {stage 2}
wiring -> page:   renders     {stage 3}
spec   -> page:   renders     {stage 3}
page   -> chat:   asks        {stage 3}
chat   -> impl:   approved    {hot, stage 4}
old    -> impl:   moves to    {gone, stage 4}
shared -> impl:   uses        {new, stage 5}

stage 1: You start /design-feature on a request.
stage 2: Agents draw the Design section first; brainstorming and write-spec then give spec.md.
stage 3: Each gate shows one read-only page; every decision is asked in chat.
stage 4: After Gate 2 the run stops at phase: execute, and /implement builds it.
stage 5: glance and the shared references move out of the conductor's folder for every conductor.
```

### Files

```files
> plugins/flows/skills/build-feature/SKILL.md -> plugins/flows/skills/design-feature/SKILL.md  renamed; Design section in Phase 1, write-spec in Phase 2, gate page, stops at Gate 2
> plugins/flows/skills/build-feature/scripts/glance.mjs -> plugins/flows/scripts/glance.mjs  shared; exports layers(); parse() reads an optional **Delivers:** line
> plugins/flows/skills/build-feature/tests/glance.test.mjs -> plugins/flows/tests/glance.test.mjs  stays a sibling of scripts/; Delivers parses, --check passes without it
> plugins/flows/skills/build-feature/references/flow-template.md -> plugins/flows/references/flow-template.md  Gate 1 line covers the Design section
> plugins/flows/skills/build-feature/references/plan-review.md -> plugins/flows/references/plan-review.md  naming.md link becomes a sibling link
> plugins/flows/skills/build-feature/references/prior-art.md -> plugins/flows/references/prior-art.md
+ plugins/flows/skills/diagrams/scripts/gate-page.mjs  reads spec.md and plan.md, writes one HTML file
+ plugins/flows/skills/diagrams/tests/gate-page.test.mjs
+ plugins/flows/skills/diagrams/scripts/files-block.mjs  files fence parser and verb-to-marker map, no imports; shared by check.mjs and the gate page
~ plugins/flows/skills/diagrams/SKILL.md  branch for a spec.md with ## Requirements plus a plan.md with ## Design
~ plugins/flows/skills/diagrams/scripts/check.mjs  glance import path; parseFilesBlock and MARKER move to files-block.mjs, re-exported
~ plugins/flows/skills/diagrams/tests/check.test.mjs  temp layout follows the move
~ plugins/flows/skills/implement/SKILL.md  wording, template path, resumes finish
~ plugins/flows/skills/refactor/SKILL.md  plan-review link
~ plugins/flows/skills/understand/SKILL.md  wording
~ plugins/flows/skills/review-code/references/harden-all.md  wording
~ plugins/flows/skills/research-feature/SKILL.md  wording only (run C)
~ plugins/flows/skills/evaluate/SKILL.md  wording only (run B)
~ plugins/flows/steps/plan-check.toml  glance path
~ plugins/flows/steps/prior-art.toml  prior-art path; names {{web-search}} and {{web-fetch}} so the uses stay
~ plugins/flows/steps/run-rules.toml  Packs list adds write-spec
~ plugins/flows/README.md  conductor row, uses tree regenerated, rename note, Packs, diagrams row
~ plugins/catalog.json  flows resources add scripts
+ plugins/flows/packs/write-spec/skills/write-spec/SKILL.md  written by the sync only
+ plugins/flows/packs/write-spec/LICENSE  Apache-2.0, written by the sync
+ plugins/flows/packs/write-spec/UPSTREAM  written by the sync
+ tools/upstream-sync/src/adapters/write-spec.ts
+ tools/upstream-sync/src/adapters/write-spec.test.mjs  the transform's test
~ tools/upstream-sync/src/sources.ts  write-spec source
~ tools/upstream-sync/src/application.test.mjs  source and adapter counts
~ tools/upstream-sync/src/adapters/mattpocock.ts  comment wording
~ tools/harness-compiler/src/flows/compose.ts  phases line names execute and finish as hand-off keys; checkBuilt checks backticked flow-root paths
~ tools/harness-compiler/test/compose.test.ts  phases line test; flow-root path test
~ scripts/flows-uses.mjs  TEMPLATE_FILES path
~ scripts/flows-uses.test.mjs  template path
~ scripts/repo-scripts.test.mjs  sample path
~ .github/skill-scanner.yaml  glance test suppression deleted by hand (no longer scanned; rescan after the move); a gate-page entry only if its scan finds a benign issue
~ AGENTS.md  conductor list
~ README.md  conductor name, packs list
~ docs/components/flows.md  conductor list, plan-review path, gate page
~ docs/components/packs.md  write-spec note, brainstorming diff wording
~ docs/vendor-a-pack.md  stale plugin.json bullet
~ THIRD_PARTY.md  write-spec section, rename wording
~ GLOSSARY.md  Design section, Wiring map, Gate page, Hand-off phase
~ docs/adr/0019-design-runs-stop-at-the-plan.md  new on this branch, drafted; add write-spec and the moved files
```

### Seams

- run state: resolved in flow.md (`phase:`, `now:`, the Gates list); never seen by gate-page.mjs, which reads only
  spec.md and plan.md and gets the gate number from the conductor.
- gate decisions: resolved in chat by the conductor, which writes each answer to the Design section's Decisions list
  before the page renders; never seen by the page as answers or comments (it reads the list and counts what is open).
- graph layout: resolved in plan.md's `flow` fence (grid spots the agent writes, drawn by gate-page.mjs); never seen by
  spec.md or the conductor text.
- upstream wording: resolved in /design-feature's override markers and the write-spec adapter; never seen by the
  vendored pack, which only the sync writes.
- page choice: resolved in flows:diagrams by the documents' shape; never seen by steps/gate.toml or the other
  conductors.

### Decisions

- **D1** Where does the how live before Gate 1? → plan.md starts in Phase 1 with only its Design section; Gate 1
  approves spec.md and that section; tasks come after.
- **D2** What comes from visual-explainer? → Its ideas only (new, gone and key boxes, a stage player, the figure
  first; flow.md's reopen of "visual-explainer: what gets vendored"). Our own script builds the page from spec.md and
  plan.md; no browser opens and no other node process starts.
- **D3** What does the gate page look like? → gate-v7: read-only, decisions and the verdict asked in chat, no `box:`
  field.
- **D4** Who places boxes and draws arrows? → The agent gives each box a grid spot; our own drawer, from gate-v7's code,
  draws it and fails when an arrow crosses a box. Nothing is vendored (reopened in the grill: flow.mjs can't draw
  gate-v7).
- **D5** Where does a design run stop after Gate 2? → `phase: execute` with `now: Waiting for you: /implement <slug>`;
  no new phase key.
- **D6** How is write-spec adapted? → Trimmed by override markers to Summary, Problem, Goals, Non-goals and
  Requirements (P0-P2, R ids, Given/When/Then); Success Metrics and Timeline dropped; saved to
  `docs/features/<slug>/spec.md`; open questions go to the grill and chat; connector steps skipped.
- **D7** Where do the shared files go? → glance.mjs to `plugins/flows/scripts/`; plan-review.md, prior-art.md and
  flow-template.md to `plugins/flows/references/`; the build (checkBuilt) checks that every backticked `<flow-root>/…`
  path resolves in both built packages.
- **D8** How does plan.md write the Flow? → A `flow` fence, one box, arrow or stage caption per line; any other line
  fails the render and names its plan.md line.
- **D9** What does Gate 2 show? → The gate page in plan mode: tasks in build order, which requirements each task
  delivers, files one line each with task ids, must not change, decided. Plan-review findings and the execution
  method are asked in chat.
- **D10** Which gates get the new page? → Only /design-feature's. gate.toml stays; flows:diagrams branches on a
  spec.md plus a Design-section plan.md.
- **D11** Do the symbol and Mermaid checks stay on these gates? → No. The path checks stay, in-process;
  /flows:diagrams still runs on request.
- **D12** Where does "must not change" come from? → The wiring map rows of kind `must not change`.
- **D13** Who resumes a run at execute or finish? → /implement, finish included. /design-feature names
  `/implement <slug>` and stops; a bare /design-feature skips such runs.
- **D14** Can Gate 1 reopen after approval? → Yes, when a Plan or Evaluate decision changes the Design section; its
  Gate line records `Reopened <date>: <why>`.
- **D15** Where do decisions live? → In this Decisions list in plan.md's Design section; the page reads it.
- **D16** Who interviews the user in Phase 2? → Brainstorming only; write-spec shapes the text and its own interview,
  connector steps and follow-up offers don't run.
- **D17** How do the moved scripts ship? → `scripts` is added to flows' resources in plugins/catalog.json.
- **D18** Which phase does a Gate 1 reopen leave the run in? → Unlike the gate step's phase reset, a Design-section
  reopen keeps `phase: plan` (or `evaluate`) while the Design section is edited and Gate 1 is approved again; this is
  an explicit exception in /design-feature's own text, and gate.toml stays untouched.
- **D19** Which runs get the gate page? → Only a run whose spec.md has `## Requirements` and whose plan.md has
  `## Design`; flows:diagrams gives any other run, an older /design-feature run included, today's diagrams page.
- **D20** Which handoff phases does /design-feature list? → `execute` and `finish` (`handoff: execute, finish`), so its
  phases line ends `… | execute | finish | done` and /implement can write either key into the run's flow.md.
- **D21** How does /implement get this run's mock? → This run's folder (`docs/features/design-feature/`,
  `mocks/gate-v7.html` included), GLOSSARY.md and ADR 0019 are committed at the hand-off after Gate 2, so /implement
  reads them from the branch.

D12-D17 were folded in the grill without a question
([flow.md](flow.md#grill-fixes-folded-into-the-spec-without-a-question)); flow.md has no Picked line for them. D18
was asked in chat at plan review round 2. D19-D21 were answered at Gate 2.

Open: none.

### Approach

/build-feature moves to a `design-feature` folder, ends at Gate 2 with `phase: execute`, and /implement builds it.
Agents draw this Design section first; brainstorming asks and write-spec, a new pack, shapes spec.md. Each gate shows
one read-only page that our own script derives from spec.md and plan.md, with in-process path, drift and crossing
checks. Shared files leave the conductor's folder behind a new path check. Rejected: a new parked phase, vendoring
visual-explainer's renderer or flow.mjs, the new page at every conductor's gate, and keeping the symbol check. See
[flow.md#options](flow.md#options).

<!-- prettier-ignore-start -->

## Global Constraints

- run state: resolved in flow.md (`phase:`, `now:`, the Gates list); never seen by gate-page.mjs, which reads only
  spec.md and plan.md and gets the gate number from the conductor.
- gate decisions: resolved in chat by the conductor, which writes each answer to the Design section's Decisions list
  before the page renders; never seen by the page as answers or comments (it reads the list and counts what is open).
- graph layout: resolved in plan.md's `flow` fence (grid spots the agent writes, drawn by gate-page.mjs); never seen by
  spec.md or the conductor text.
- upstream wording: resolved in /design-feature's override markers and the write-spec adapter; never seen by the
  vendored pack, which only the sync writes.
- page choice: resolved in flows:diagrams by the documents' shape; never seen by steps/gate.toml or the other
  conductors.

One implementation gets no interface; one caller gets no helper; no option nobody sets.

Stack skill: hallmark `hallmark` (Task 12 writes a new web page).

## Test seams

- `checkBuilt(dest, target, composed)` (tools/harness-compiler/src/flows/compose.ts, through compose.test.ts and every
  build, so check-repo too): catches a backticked `<flow-root>/…` path in the built text of flows' skills and
  references, steps composed in, that doesn't resolve in that target's built tree (missing, or in a folder flows
  doesn't ship); misses a path outside backticks, one broken across a line, and text that isn't composed (packs/,
  agents/, the README).
- `parse(text)` and `layers(tasks)` (plugins/flows/scripts/glance.mjs): catch a bad `**Delivers:**` line and the
  build order; miss how the gate page draws them.
- `dropConnectorsLink(text)` (write-spec.ts): catches the one transform; misses the sparse clone in `run()`, which only
  the real `npm run sync -- apply write-spec` exercises.
- `sources(root)` through application.test.mjs, and repo-facts.test.mjs: catch a source that isn't registered, a pack
  that lacks its files, and a Packs list that differs from the pack folders; miss upstream changes until the weekly sync.
- `checkOverrides` and `checkPackPaths` (scripts/flows-uses.mjs) through the real-repo test: catch a quoted upstream
  sentence that is gone and a `<packs>/…` path that doesn't exist; miss whether an agent obeys the markers.
- `compose()` (tools/harness-compiler/test/compose.test.ts): catches the phases line with the handoff key and the key's
  removal from the shipped file; misses what the conductor's prose makes a run do.
- `pageData(spec, plan, { gate, root })` (gate-page.mjs): catches parse, flow-grammar, crossing (R11), label-on-a-box
  (any layout, at its own width), drift (R9: an item left out, an id or must-not-change row given twice, a
  wiring row of an unknown kind), path (R13, a move's new path included) and Gate 2 task problems as one Error, and
  marks a task file the Design's Files fence doesn't list; misses how the page looks and text whose real width beats
  the estimate.
- `gatePage(spec, plan, { gate, root })` with jsdom: catches the page's sections, the embedded data, the script
  escaping, anything loaded from outside (R12), and, at a phone, tablet, laptop and desktop plot width, which layout
  the page draws, that it never draws one narrower than its own width, and that no label lands on a box or title
  shrinks there; misses layout on a real screen, so R17 is a look at 390 px.
- the module graph gate-page.mjs loads (its static and literal dynamic imports, followed through relative paths; the
  test's `moduleGraph`): catches `node:child_process`, an npm package, check.mjs or render.mjs reaching the page (R12);
  misses an import built from a computed string, and what a Node built-in does inside.
- `run(args)` (gate-page.mjs CLI, called in-process): catches exit codes (a document problem apart from a read or
  write error), a missing output folder, and that a failed render writes nothing; misses nothing the two above don't.
- `npm run build:harnesses` (checkBuilt) and `harness-compiler lint`: catch an unresolved built path, link or
  `template:` file and a Claude-only name in flows' text; miss the conductor's behaviour at run time.

The conductor prose (R2-R7, R10, R16) has no test seam: those tasks are checked by reading both built conductors.

## Tasks

Two files are added that the Design section's Files fence doesn't list: the gate page's test fixtures
`plugins/flows/skills/diagrams/tests/fixtures/gate-page/spec.txt` and `plan.txt` (Task 8), snapshots of this run's
Gate 1 documents. They are test data, not a change to the design, so Gate 1 is not reopened for them; they keep
`/build-feature` and the old paths as history (R1's history list names the gate page's test fixtures), and Task 24's
search for the old name leaves that folder out.

A third file the Files fence doesn't list is `plugins/flows/skills/diagrams/references/gate-page.md` (Task 14, plan
review F15): the gate page's document forms and `flow` grammar, which diagrams/SKILL.md points at instead of carrying
them, so the other conductors' gates don't read them. It holds the text the Design's diagrams/SKILL.md:70 row puts in
that skill; adding it to the Files fence is a Design edit for the user to confirm. The Gate 2 page marks all three as
not in the Design (Task 13).

Before any task: the worktree needs `node_modules` (compose, the typecheck and the jsdom tests import from it). Task 1
Step 1 installs it from the npm cache; Tasks 5, 8 and 17, which depend on nothing, run the same check first.

### Task 1: Check every backticked `<flow-root>/…` path in the built text

**Does:** Makes the build fail when the built text of flows' skills and references (steps composed in) names a `<flow-root>/…` path in backticks that doesn't resolve in that target's built tree, because it is missing or sits in a folder the flows package doesn't ship.
**Delivers:** R14
**Depends on:** none
**Adds:** one more check in `checkBuilt` (`tools/harness-compiler/src/flows/compose.ts`), with the regexes `CODE_SPAN` and `FLOW_ROOT_PATH`
**Size:** ~30

**Files:**

- Modify: `tools/harness-compiler/src/flows/compose.ts`
- Modify: `tools/harness-compiler/test/compose.test.ts`

**Interfaces:**

- Produces: a build problem `[<target>] <file>:<line>: <flow-root>/<path> does not resolve in the built tree`, where `<file>` is the composed file's path in the package. `npm run build:harnesses` exits 1 on it, and check-repo reports it as `flows: …` (check-repo.mjs:52). Tasks 2 and 4 rely on it failing on their old paths. Every later task that adds a backticked `<flow-root>/…` path must make that path exist in a shipped folder in the same task.

- [ ] **Step 1: Install the root packages offline if `node_modules/` is missing.** This worktree has none, and compose.ts needs `smol-toml`. From the worktree root, run
      `test -d node_modules/smol-toml || timeout 300 nix shell nixpkgs#nodejs_24 --command npm ci --offline`
      Expected: exit 0, and `node_modules/smol-toml/` exists. On a cache miss it needs network.

- [ ] **Step 2: Write the failing test.** In `tools/harness-compiler/test/compose.test.ts`, after the test "checkBuilt: a node command or references link that doesn't resolve is a problem" (:413-426), add:

```ts
test("checkBuilt: a backticked <flow-root> path that doesn't resolve is a problem; placeholders and prose are not", () => {
  const files = { 'references/r.md': 'R.\n', 'skills/c/run.mjs': '' };
  const fine =
    'Read `<flow-root>/references/r.md`, the folder `<flow-root>/references`, and run\n' +
    '`node "<flow-root>/skills/c/run.mjs" "<doc>"`.\n' +
    '`<flow-root>/skills/<name>/SKILL.md`, `<flow-root>/…`, `<flow-root>/*.md` and `<flow-root>` are not paths; <flow-root>/gone.md is prose.\n';
  assert.deepEqual(checked({ ...files, 'skills/c/SKILL.md': fine }).problems, []);
  const gone = checked({ ...files, 'skills/c/SKILL.md': 'A\nwith the prompt in `<flow-root>/references/gone.md`.\n' });
  assert.deepEqual(gone.problems, [
    '[claude-code] skills/c/SKILL.md:2: <flow-root>/references/gone.md does not resolve in the built tree',
  ]);
  const script = checked({ ...files, 'skills/c/SKILL.md': 'A\nRun `node "<flow-root>/gone.mjs" "<doc>"`.\n' });
  assert.equal(script.problems.length, 1, 'a node command is reported once, by the node check');
});
```

`checked` (:390-395) writes the composed files over a temporary copy of the sources, so a folder there counts as shipped; the real build (Step 6) is where a folder flows doesn't ship fails.

In the same file, the existing test "checkBuilt: a pack path in a conductor's text that isn't in its uses is a problem" (:483-491) backticks `<flow-root>/packs/tob-picks/skills/sharp-edges/SKILL.md` (:486), and its temp plugin has no `packs/` folder, so the new check would add a third problem ahead of the two pack-uses ones and break its `problems.length, 2` and `problems[0]` asserts. Make that path exist there: change its `checked({ 'skills/c/SKILL.md': usesFlow('superpowers:writing-plans', body) })` (:488) to

```ts
const { problems } = checked({
  'skills/c/SKILL.md': usesFlow('superpowers:writing-plans', body),
  'packs/tob-picks/skills/sharp-edges/SKILL.md': '',
});
```

The file is only a resolve target: `composeFlows` reads `skills/` and `references/` only (compose.ts:184), so the test's two pack-uses problems stay as they are. The other `<flow-root>` paths in the harness-compiler tests (compose.test.ts:417, build.test.ts:185) sit outside backticks and are the node check's.

- [ ] **Step 3: Run the test and watch it fail.**
      `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test --test-name-pattern 'backticked' tools/harness-compiler/test/compose.test.ts`
      Expected: FAIL, the second `deepEqual` (`[]` where one problem is expected).

- [ ] **Step 4: Add the check to `checkBuilt` in `tools/harness-compiler/src/flows/compose.ts`.** Next to `NODE` and `LINK` (:335-337), add:

```ts
// A backticked span, and a `<flow-root>/…` path inside one; the path ends at whitespace, a backtick, a quote or a bracket.
const CODE_SPAN = /`[^`\n]+`/g;
const FLOW_ROOT_PATH = /<flow-root>\/[^\s`'"()[\]]+/g;
```

Inside the `lines.forEach` callback, after the `LINK` loop (:361-363), add:

```ts
      // Every backticked <flow-root> path resolves in this target's tree, so a path in a folder flows doesn't ship
      // fails too. A path with a placeholder (`<name>`, `…`, `*`) is skipped, a folder counts, and a node command's
      // script was checked above.
      // shortcut: a path outside backticks or broken across a line isn't seen.
      const scripts = new Set([...line.matchAll(NODE)].map(([, script]) => script));
      for (const [span] of line.matchAll(CODE_SPAN))
        for (const [raw] of span.matchAll(FLOW_ROOT_PATH)) {
          const path = raw.replace(/[.,;:]+$/, '');
          if (/[<>…*]/.test(path.slice('<flow-root>/'.length)) || scripts.has(path)) continue;
          if (!existsSync(placed(path) ?? '')) problem(`${path} does not resolve in the built tree`);
        }
```

- [ ] **Step 5: Run the compose tests and watch them pass.**
      `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test tools/harness-compiler/test/compose.test.ts`
      Expected: PASS, every test, the new 'backticked' test and the adjusted "a pack path in a conductor's text that isn't in its uses is a problem" (still exactly its two pack-uses problems) among them. Then run `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test tools/harness-compiler/test/build.test.ts`; expected: PASS.

- [ ] **Step 6: Build both packages.**
      `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
      Expected: exit 0, no `does not resolve` line. Every backticked `<flow-root>` path flows' steps, skills and references hold today resolves under `skills`, `references`, `packs` or `agents` (`grep -rn -o '`[^`]*<flow-root>/[^`]*`' plugins/flows --include='*.md' --include='*.toml'` lists them, packs/ and agents/ aside); call-conductor.toml:5 and run-rules.toml:66 hold placeholders, and run-rules.toml:53 names a folder.

- [ ] **Step 7: Typecheck, format and commit.**
      `timeout 300 nix shell nixpkgs#nodejs_24 --command npm run typecheck --workspace=@dead-claude-skills/harness-compiler` (expected: exit 0), then
      `nix develop --command treefmt tools/harness-compiler/src/flows/compose.ts tools/harness-compiler/test/compose.test.ts`, then
      `git add tools/harness-compiler/src/flows/compose.ts tools/harness-compiler/test/compose.test.ts`
      `git commit -m "checkBuilt: every backticked <flow-root> path resolves in the built tree"`

### Task 2: Move glance out of the conductor's folder and ship `scripts/`

**Does:** Moves the plan-graph script glance and its test from /build-feature's folder to the flows plugin's own `scripts/` and `tests/` folders, ships `scripts/` in both built packages, points every caller at the new place and drops the scanner exception the old place needed.
**Delivers:** R14
**Depends on:** Task 1
**Adds:** `scripts` in flows' `resources` in `plugins/catalog.json`; the folders `plugins/flows/scripts/` and `plugins/flows/tests/`
**Size:** ~26

**Files:**

- Delete: `plugins/flows/skills/build-feature/scripts/glance.mjs`
- Create: `plugins/flows/scripts/glance.mjs`
- Delete: `plugins/flows/skills/build-feature/tests/glance.test.mjs`
- Create: `plugins/flows/tests/glance.test.mjs`
- Modify: `plugins/catalog.json`
- Modify: `plugins/flows/steps/plan-check.toml`
- Modify: `plugins/flows/skills/diagrams/scripts/check.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/check.test.mjs`
- Modify: `scripts/repo-scripts.test.mjs`
- Modify: `.github/skill-scanner.yaml`

**Interfaces:**

- Produces: glance at `plugins/flows/scripts/glance.mjs`, which steps reach as `<flow-root>/scripts/glance.mjs` and `plugins/flows/skills/diagrams/scripts/` imports as `../../../scripts/glance.mjs`. The gate page (Task 13) imports it from that path.

- [ ] **Step 1: Move both files via git mv, keeping them siblings** (each is a Delete plus a Create in **Files**). The test's CLI path (glance.test.mjs:173) and its symlink (:274) use `../scripts`.
      `mkdir -p plugins/flows/scripts plugins/flows/tests`
      `git mv plugins/flows/skills/build-feature/scripts/glance.mjs plugins/flows/scripts/glance.mjs`
      `git mv plugins/flows/skills/build-feature/tests/glance.test.mjs plugins/flows/tests/glance.test.mjs`
      Then run `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/tests/glance.test.mjs`
      Expected: PASS, all 27 tests, with the --check and symlinked-folder tests included.

- [ ] **Step 2: Watch the callers fail.**
      `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/check.test.mjs`
      Expected: FAIL, check.test.mjs fails to load with `Cannot find module …/build-feature/scripts/glance.mjs`.
      `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
      Expected: exit 1. For each conductor that composes plan-check (build-feature, implement, refactor, upgrade) in both targets, two lines end `node <flow-root>/skills/build-feature/scripts/glance.mjs does not resolve in the built tree` (plan-check.toml's write and `--check` lines).

- [ ] **Step 3: Repoint the step.** In `plugins/flows/steps/plan-check.toml`, :3 and :10 change `<flow-root>/skills/build-feature/scripts/glance.mjs` to `<flow-root>/scripts/glance.mjs`. Rerun the build from Step 2.
      Expected: exit 1. The same lines now end `node <flow-root>/scripts/glance.mjs does not resolve in the built tree`: the file exists in the source, but flows doesn't ship `scripts/` yet.

- [ ] **Step 4: Ship `scripts`.** In `plugins/catalog.json`:12, change the resources to `["skills", "references", "scripts", "packs", "agents"]`. load.ts:37 throws on a listed resource that is missing, and the folder exists since Step 1. Rerun the build.
      Expected: exit 0.

- [ ] **Step 5: Repoint the diagrams checker and its cold-cache test.**
  - `plugins/flows/skills/diagrams/scripts/check.mjs`:13 becomes `import { parse } from '../../../scripts/glance.mjs';`.
  - In `plugins/flows/skills/diagrams/tests/check.test.mjs`, the test 'leaves no node_modules in the skill folder' (:188) copies the skill to `root/skills/diagrams`, so check.mjs's import resolves inside the temp root. Change :192 to `const copy = join(root, 'skills', 'diagrams');`, and replace :195-199 (the `mkdirSync` line and the whole `copyFileSync(…);` statement, through its closing `);`) with:

```js
mkdirSync(join(root, 'scripts'), { recursive: true }); // check.mjs imports glance.mjs from <flow-root>/scripts
copyFileSync(join(SKILL, '..', '..', 'scripts', 'glance.mjs'), join(root, 'scripts', 'glance.mjs'));
```

Run `timeout 300 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/check.test.mjs plugins/flows/skills/diagrams/tests/render.test.mjs`
Expected: PASS. The parser-dependent tests may show `skip` (offline), and 'leaves no node_modules…' passes.

- [ ] **Step 6: Update the release-path sample.** In `scripts/repo-scripts.test.mjs`, the sample `'plugins/flows/skills/build-feature/SKILL.md'` (:78 on af99638e) becomes `'plugins/flows/scripts/glance.mjs'`, so the new shipped folder is proven to release. Add `'plugins/flows/tests/glance.test.mjs'` to `testsOnly` (:114-119).
      Run `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test scripts/repo-scripts.test.mjs`
      Expected: PASS.

- [ ] **Step 7: Delete the scanner suppression.** Remove `.github/skill-scanner.yaml`:42-45 (the `COMMAND_INJECTION_JS_CHILD_PROCESS` entry with `skills: [build-feature]` and `paths: [tests/glance.test.mjs]`). The diagrams entries at :46-53 stay.

- [ ] **Step 8: Build and check both packages.**
      `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
      Expected: exit 0 (Step 4 already showed it). checkBuilt (compose.ts:356-359) resolves `node <flow-root>/scripts/glance.mjs` for both targets.
      Then `ls .claude-plugin/flows/scripts/glance.mjs .agents/plugins/flows/scripts/glance.mjs && test ! -e .claude-plugin/flows/tests && test ! -e .agents/plugins/flows/tests`
      Expected: both files are listed and exit 0. emit/fs.ts:13 SKIPPED_DIRS keeps `tests` out.

- [ ] **Step 9: Rescan with the pinned skill-scanner, offline from uv's cache.** pipx is missing here, and uv's cache holds cisco-ai-skill-scanner 2.3.2. Both runs mirror `package.json`'s `scan-skills`:
      `nix develop --command uvx --offline --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all plugins --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
      `nix develop --command uvx --offline --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all .claude-plugin/flows/skills --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
      Expected: both exit 0, and no finding names `glance.test.mjs`. `plugins/flows/tests/` is in no SKILL.md folder, so it isn't scanned. If uvx reports a cache miss, the scan needs network. Record it under Skipped as not checked, never as passed.

- [ ] **Step 10: Format and commit.**
      `nix develop --command treefmt plugins/catalog.json plugins/flows/steps/plan-check.toml plugins/flows/skills/diagrams/scripts/check.mjs plugins/flows/skills/diagrams/tests/check.test.mjs scripts/repo-scripts.test.mjs .github/skill-scanner.yaml`
      `git add -A plugins/flows/scripts plugins/flows/tests plugins/flows/skills/build-feature plugins/catalog.json plugins/flows/steps/plan-check.toml plugins/flows/skills/diagrams scripts/repo-scripts.test.mjs .github/skill-scanner.yaml`
      `git commit -m "flows: glance moves to the plugin's scripts/, shipped for every conductor"`

### Task 3: glance exports its build order and reads `**Delivers:**`

**Does:** Lets the gate page reuse glance's build order and read which requirements each task delivers, from an optional `**Delivers:** R1, R3` line, without changing the text block glance prints or what `--check` accepts.
**Delivers:** R8
**Depends on:** Task 2
**Adds:** exported `layers(tasks)` in `plugins/flows/scripts/glance.mjs`; an optional `delivers: string[]` field on each task `parse()` returns
**Size:** ~63

**Files:**

- Modify: `plugins/flows/scripts/glance.mjs`
- Modify: `plugins/flows/tests/glance.test.mjs`

**Interfaces:**

- Produces: `layers(tasks): Task[][]`. It returns rows in build order, each task in the row after its deepest dependency, and throws `Task <a> depends on Task <b>, which the plan doesn't have` or `cycle: Task …`. `parse(text).tasks[i].delivers` holds the requirement ids of a `**Delivers:**` line, a range such as `R8-R10` spelled out (`['R8', 'R9', 'R10']`), with no duplicates. It is `undefined` when the task has no such line, and `[]` for `**Delivers:** none` (any case, an optional note after it, as `**Depends on:**` reads `none`). Any other line that names no `R<n>` throws `Task <id>: **Delivers:** names no requirement ("<value>")`. Task 13 reads both.

- [ ] **Step 1: Write the failing tests** in `plugins/flows/tests/glance.test.mjs`. Change the import (:7) to `import { glance, layers, parse, run } from '../scripts/glance.mjs';`, then add:

```js
const delivering = (value, id = 1) =>
  task(id, 'a', 'none').replace('**Depends on:**', `**Delivers:** ${value}\n**Depends on:**`);

test('layers gives the build order: each task one row after its deepest dependency', () => {
  const { tasks } = parse(
    plan(task(1, 'a', 'none'), task(2, 'b', 'Task 1'), task(3, 'c', 'none'), task(4, 'd', 'Task 2, Task 3')),
  );
  assert.deepEqual(
    layers(tasks).map((row) => row.map((t) => t.id)),
    [['1', '3'], ['2'], ['4']],
  );
});

test('parse reads a Delivers line as requirement ids, a range spelled out', () => {
  assert.deepEqual(parse(plan(delivering('R1, R3, R8-R10, R3'))).tasks[0].delivers, ['R1', 'R3', 'R8', 'R9', 'R10']);
});

test('Delivers is optional and leaves the block and --check as they are', () => {
  const without = plan(task(1, 'a', 'none'));
  assert.equal(parse(without).tasks[0].delivers, undefined);
  assert.equal(block(plan(delivering('R2'))), block(without));
  const dir = mkdtempSync(join(tmpdir(), 'glance-delivers-'));
  writeFileSync(join(dir, 'plan.md'), without);
  assert.equal(run(join(dir, 'plan.md'), true).code, 0);
});

test('Delivers none is an empty list, as Depends on none is', () => {
  assert.deepEqual(parse(plan(delivering('None (prep for Task 2)'))).tasks[0].delivers, []);
});

test('a Delivers line that names no requirement throws naming the task', () => {
  assert.throws(() => parse(plan(delivering('the parser'))), {
    message: 'Task 1: **Delivers:** names no requirement ("the parser")',
  });
});
```

- [ ] **Step 2: Run the tests and watch them fail.**
      `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/tests/glance.test.mjs`
      Expected: FAIL with `SyntaxError: The requested module '../scripts/glance.mjs' does not provide an export named 'layers'`.

- [ ] **Step 3: Implement in `plugins/flows/scripts/glance.mjs`.**
  - :170: `function layers(tasks)` becomes `export function layers(tasks)`, with one comment line above it: the plan's tasks in build order, a row per depth, as glance draws them.
  - After `depends()` (ends :67), add:

```js
// `**Delivers:**`: `none` (a prep task), or the requirement ids it names, `R8-R10` spelled out, each once; undefined
// when it names none.
function delivers(value) {
  if (value.split(/[\s,.;()]+/)[0]?.toLowerCase() === 'none') return [];
  const out = [];
  for (const [, a, b] of value.matchAll(/\bR(\d+)(?:\s*[-–]\s*R?(\d+))?\b/g))
    for (let n = Number(a); n <= Number(b ?? a); n++) out.push(`R${n}`);
  return out.length ? [...new Set(out)] : undefined;
}
```

- In `parse()`, after `t.adds = field(t.lines, 'Adds');` (:149), add:

```js
const req = field(t.lines, 'Delivers');
if (req !== undefined) {
  t.delivers = delivers(req);
  if (!t.delivers) throw new Error(`Task ${t.id}: **Delivers:** names no requirement ("${req}")`);
}
```

`render()` (:196-234) stays as it is: the block never prints `delivers`.

- The header comment (:4-5) adds that the optional `**Delivers:**` line is parsed for the gate page and not drawn.

- [ ] **Step 4: Run glance's tests and the diagrams checker that imports `parse`, and watch them pass.**
      `timeout 300 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/tests/glance.test.mjs plugins/flows/skills/diagrams/tests/check.test.mjs`
      Expected: PASS.

- [ ] **Step 5: Format and commit.**
      `nix develop --command treefmt plugins/flows/scripts/glance.mjs plugins/flows/tests/glance.test.mjs`
      `git add plugins/flows/scripts/glance.mjs plugins/flows/tests/glance.test.mjs`
      `git commit -m "glance: export layers() and read an optional Delivers line"`

### Task 4: Move plan-review, prior-art and flow-template to the shared references

**Does:** Moves the three reference files every conductor shares out of /build-feature's folder into flows' `references/`, and repoints every link, `template:` line, step path, doc path and repo check at them. The prior-art step itself now names the web search and fetch tools, so no conductor loses them.
**Delivers:** R14
**Depends on:** Task 1
**Adds:** nothing new; three files move.
**Size:** ~30

**Files:**

- Delete: `plugins/flows/skills/build-feature/references/flow-template.md`
- Create: `plugins/flows/references/flow-template.md`
- Delete: `plugins/flows/skills/build-feature/references/plan-review.md`
- Create: `plugins/flows/references/plan-review.md`
- Delete: `plugins/flows/skills/build-feature/references/prior-art.md`
- Create: `plugins/flows/references/prior-art.md`
- Modify: `plugins/flows/steps/prior-art.toml`
- Modify: `plugins/flows/skills/build-feature/SKILL.md`
- Modify: `plugins/flows/skills/implement/SKILL.md`
- Modify: `plugins/flows/skills/refactor/SKILL.md`
- Modify: `scripts/flows-uses.mjs`
- Modify: `scripts/flows-uses.test.mjs`
- Modify: `docs/components/flows.md`

- [ ] **Step 1: Move the three files via git mv** (each is a Delete plus a Create in **Files**). No name clashes with the files already in `plugins/flows/references/`:
      `git mv plugins/flows/skills/build-feature/references/flow-template.md plugins/flows/references/flow-template.md`
      `git mv plugins/flows/skills/build-feature/references/plan-review.md plugins/flows/references/plan-review.md`
      `git mv plugins/flows/skills/build-feature/references/prior-art.md plugins/flows/references/prior-art.md`

- [ ] **Step 2: Watch the checks fail.**
      `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test scripts/flows-uses.test.mjs`
      Expected: FAIL. composeFlows throws that a step `writes into skills/build-feature/references/flow-template.md, which does not exist`. checkShapes and its `without()` copies fail with ENOENT on `plugins/flows/skills/build-feature/references/flow-template.md`.

- [ ] **Step 3: Repoint the template paths.**
  - `plugins/flows/skills/build-feature/SKILL.md`:7 becomes `template: references/flow-template.md`.
  - `plugins/flows/skills/implement/SKILL.md`:6 becomes `template: references/build-template.md, references/flow-template.md`. compose.ts:289-298 still checks /implement's `writes` against both templates.
  - `scripts/flows-uses.mjs`:134 becomes `` `${FLOWS}/references/flow-template.md`, ``.
  - `scripts/flows-uses.test.mjs`:254 becomes `'plugins/flows/references/flow-template.md',`.

- [ ] **Step 4: Repoint the links.** These are relative to each file, so they survive Task 18's folder rename to `skills/design-feature/`, which keeps the same depth.
  - `plugins/flows/skills/build-feature/SKILL.md`:26 becomes `[prior-art.md](../../references/prior-art.md)).`.
  - :34 becomes `[flow-template.md](../../references/flow-template.md)`.
  - :136 becomes `Follow [plan-review.md](../../references/plan-review.md): four reviewer subagents …`.
  - `plugins/flows/skills/refactor/SKILL.md`:82 becomes `[plan-review.md](../../references/plan-review.md)`.
  - `plugins/flows/references/plan-review.md`:20 becomes `[naming.md](naming.md)` (it is a sibling now). Its bare `prior-art.md` mention (:44) stays correct.
  - `docs/components/flows.md` (:41 on af99638e, in `## /review-code`): `` (`build-feature/references/plan-review.md`) `` becomes `` (`references/plan-review.md`) ``.

  Then run `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`.
  Expected: exit 1. The only problems end `<flow-root>/skills/build-feature/references/prior-art.md does not resolve in the built tree` (Task 1's check), in build-feature's, evaluate's and research-feature's SKILL.md for both targets: the prior-art step they compose still names the old path.

- [ ] **Step 5: Repoint the prior-art step and keep its web uses.** compose.ts:305 counts a file's `{{token}}` uses only for a file under `skills/<conductor>/`. Moved to `references/`, prior-art.md's `{{web-search}}`/`{{web-fetch}}` (:20, :59) would give /build-feature no `web-mcp:search` or WebSearch, and no check would notice. In `plugins/flows/steps/prior-art.toml`, replace :7-10 with:

```
- **Prior art:** one fresh agent in the background, with the prompt in `<flow-root>/references/prior-art.md`, with
  `docs/features/<slug>/prior-art.md` as its `<report path>`; it searches with {{web-search}} and opens pages with
  {{web-fetch}}. Don't wait for it. When it lands, run the source check in that reference on that report file and
  correct the report before presenting options.
```

The step reaches build-feature:51, evaluate:69 and research-feature:66. All three already list `web-mcp: fetch, search` and WebFetch/WebSearch (plugins/flows/README.md:35-55), so no uses change. Runs B and C see only the composed wording; their own SKILL.md files are not touched.

- [ ] **Step 6: Run the checks and watch them pass.**
      `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test scripts/flows-uses.test.mjs`
      Expected: PASS. checkShapes reads the moved template.

- [ ] **Step 7: Build and check both packages.**
      `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
      Expected: exit 0. checkBuilt resolves `<flow-root>/references/prior-art.md` (Task 1's check) and every `../../references/` link (compose.ts:361-363), and check 7 still finds `web-mcp:search` named in /build-feature's text.
      Then `ls .claude-plugin/flows/references/{flow-template,plan-review,prior-art}.md .agents/plugins/flows/references/{flow-template,plan-review,prior-art}.md && test ! -e .claude-plugin/flows/skills/build-feature/references`
      Expected: six files listed, exit 0.

- [ ] **Step 8: Run the repo and node suites.**
      `timeout 1800 nix shell nixpkgs#nodejs_24 --command node scripts/test.mjs repo node`
      Expected: exit 0. The repo check reports neither `uses tree is stale` nor `flows dependencies differ`. If it reports either, the move changed a conductor's uses: stop and report it as a deviation rather than regenerating the tree (`node scripts/flows-uses.mjs` rewrites `plugins/catalog.json` unformatted).
      Also `git grep -n "build-feature/references" -- plugins scripts tools .github docs/components`. Expected: no output. (This checks only this task's moves; the `build-feature/scripts` paths are Task 2's, which may run before or after this task.)

- [ ] **Step 9: Format and commit.**
      `nix develop --command treefmt plugins/flows/steps/prior-art.toml plugins/flows/skills/build-feature/SKILL.md plugins/flows/skills/implement/SKILL.md plugins/flows/skills/refactor/SKILL.md plugins/flows/references/plan-review.md scripts/flows-uses.mjs scripts/flows-uses.test.mjs docs/components/flows.md`
      `git add -A plugins/flows/references plugins/flows/skills/build-feature plugins/flows/steps/prior-art.toml plugins/flows/skills/implement/SKILL.md plugins/flows/skills/refactor/SKILL.md scripts/flows-uses.mjs scripts/flows-uses.test.mjs docs/components/flows.md`
      `git commit -m "flows: plan-review, prior-art and flow-template move to the shared references"`

### Task 5: write-spec sync adapter

**Does:** Adds the sync script that copies Anthropic's write-spec skill and its license into flows' packs folder and removes the one line that links a file we don't copy.
**Delivers:** R15
**Depends on:** none
**Adds:** `tools/upstream-sync/src/adapters/write-spec.ts` exporting `dropConnectorsLink(text: string): string | null` and `run(ctx: SyncContext): AdapterResult`; its test file
**Size:** ~85

**Files:**

- Create: `tools/upstream-sync/src/adapters/write-spec.ts`
- Create: `tools/upstream-sync/src/adapters/write-spec.test.mjs`

- [ ] **Step 1: Write the failing test** in `tools/upstream-sync/src/adapters/write-spec.test.mjs` (first `test -d node_modules/smol-toml || timeout 300 nix shell nixpkgs#nodejs_24 --command npm ci --offline`). It follows paper-lookup.test.mjs:1-54 and uses the real first 11 lines of upstream `product-management/skills/write-spec/SKILL.md` at `0f9465302d18cc503f46846404d270678dc2e971`. The test checks only the pure transform; `run()` needs the network and is covered by Task 6's apply.

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropConnectorsLink } from './write-spec.ts';

// Upstream product-management/skills/write-spec/SKILL.md:1-11 at 0f94653, plus one later sentence.
const HEAD = `---
name: write-spec
description: Write a feature spec or PRD from a problem statement or feature idea.
argument-hint: "<feature or problem statement>"
---

# Write Spec

> If you see unfamiliar placeholders or need to check which tools are connected, see [CONNECTORS.md](../../CONNECTORS.md).

Write a feature specification or product requirements document (PRD).
`;
const BODY = `
If these tools are not connected, work entirely from what the user provides.
`;
const STRIPPED = `---
name: write-spec
description: Write a feature spec or PRD from a problem statement or feature idea.
argument-hint: "<feature or problem statement>"
---

# Write Spec

Write a feature specification or product requirements document (PRD).
`;

test('dropConnectorsLink drops the CONNECTORS.md line and the blank line after it, nothing else', () => {
  assert.equal(dropConnectorsLink(HEAD + BODY), STRIPPED + BODY);
});

test('dropConnectorsLink is idempotent', () => {
  assert.equal(dropConnectorsLink(STRIPPED + BODY), STRIPPED + BODY);
});

test('dropConnectorsLink refuses a CONNECTORS.md mention it cannot remove', () => {
  assert.equal(dropConnectorsLink(STRIPPED + '\nSee CONNECTORS.md for the tool list.\n'), null);
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test tools/upstream-sync/src/adapters/write-spec.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./write-spec.ts`.

- [ ] **Step 3: Write `tools/upstream-sync/src/adapters/write-spec.ts`**, shaped like paper-lookup.ts:1-80 and hallmark.ts:91-130.
  - Header comment: vendors anthropics/knowledge-work-plugins' product-management `write-spec` skill into `plugins/flows/packs/write-spec/`, with that plugin's LICENSE; `/design-feature`'s Phase 2 reads it by path (the conductor takes that name in Task 18; write it now so no later task rewrites the comment) and its override markers do the trimming; the only change here is removing the line that links the plugin's `CONNECTORS.md`, which isn't vendored; idempotent.
  - Constants: `UPSTREAM_URL = 'https://github.com/anthropics/knowledge-work-plugins.git'`, `PLUGIN = 'product-management'`, `` SKILL = `${PLUGIN}/skills/write-spec` ``.
  - The transform. This regex is the algorithm, so here is the code:

```ts
// SKILL.md without the quoted line that links ../../CONNECTORS.md (and the blank line after it). null when a
// mention of CONNECTORS.md is left, so the sync fails instead of shipping a link to a file that isn't vendored.
export function dropConnectorsLink(text: string) {
  const out = text.replace(/^>.*CONNECTORS\.md.*\n\n?/m, '');
  return out.includes('CONNECTORS.md') ? null : out;
}
```

  - `run(ctx)`: `PACK = join(ROOT, 'plugins', 'flows', 'packs', 'write-spec')`, `DEST = join(PACK, 'skills', 'write-spec')`. Call `sparseClone(UPSTREAM_URL, [SKILL])`. Cone mode also checks out the files in each parent folder, so `product-management/LICENSE` comes along (`sparseClone`, tools/upstream-sync/src/system/context.ts:47-67). Fail with `upstream ${SKILL}/SKILL.md not found` and `upstream ${PLUGIN}/LICENSE not found` when either is missing. Refuse symlinks under the skill folder (copy paper-lookup.ts:61-64, message `upstream ${SKILL}/${f} is a symlink`). Then `rmSync(DEST, { recursive: true, force: true })`, `cpSync(SRC, DEST, { recursive: true })` and `cpSync(join(up, PLUGIN, 'LICENSE'), join(PACK, 'LICENSE'))`. LICENSE and UPSTREAM go at the pack root, like security-audit (simple.ts:39-51). Run `dropConnectorsLink` on `DEST/SKILL.md`; on `null`, fail with `write-spec SKILL.md still mentions CONNECTORS.md; update dropConnectorsLink in tools/upstream-sync/src/adapters/write-spec.ts`. Write the result back. Then `finish('write-spec', git('-C', up, 'rev-parse', 'HEAD'), join(PACK, 'UPSTREAM'), PACK)` and `return ctx.result`.

- [ ] **Step 4: Run the test and the workspace typecheck**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test tools/upstream-sync/src/adapters/write-spec.test.mjs`
Expected: 3 tests pass.
Run: `timeout 300 nix shell nixpkgs#nodejs_24 --command npm run typecheck --workspace=@dead-claude-skills/upstream-sync`
Expected: exit 0. tsconfig.json includes `src/**/*.ts`.

- [ ] **Step 5: Format and commit**

Run `timeout 300 nix develop --command treefmt tools/upstream-sync/src/adapters/write-spec.ts tools/upstream-sync/src/adapters/write-spec.test.mjs` (name the files, never a folder), then:

```bash
git add -- tools/upstream-sync/src/adapters/write-spec.ts tools/upstream-sync/src/adapters/write-spec.test.mjs
git commit -m "Add the write-spec sync adapter."
```

### Task 6: Register write-spec, sync it and attribute it (needs network)

**Does:** Registers write-spec as a weekly-synced source, runs the sync once to vendor the pack with its Apache-2.0 license, lists it among flows' packs and credits it in THIRD_PARTY.md and both READMEs.
**Delivers:** R15
**Depends on:** Task 5
**Adds:** a `write-spec` source in `sources(root)`; the pack `plugins/flows/packs/write-spec/` (`skills/write-spec/SKILL.md`, `LICENSE`, `UPSTREAM`, all written by the sync)
**Size:** ~500

**Files:**

- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/upstream-sync/src/application.test.mjs`
- Modify: `plugins/flows/steps/run-rules.toml`
- Modify: `THIRD_PARTY.md`
- Modify: `README.md`
- Modify: `plugins/flows/README.md`
- Create: `plugins/flows/packs/write-spec/skills/write-spec/SKILL.md` (written by `npm run sync -- apply write-spec` only)
- Create: `plugins/flows/packs/write-spec/LICENSE` (written by the sync)
- Create: `plugins/flows/packs/write-spec/UPSTREAM` (written by the sync)

About 450 of the ~500 lines are the sync-written pack (SKILL.md ~248, LICENSE 202, UPSTREAM 1). These must land together. application.test.mjs:56 (on af99638e) requires every source's `paths` to exist and its `check` to pass on the current tree, so the entry fails until the pack exists. repo-facts.test.mjs:67 requires run-rules' Packs list to equal the folders under `plugins/flows/packs`, so it fails as soon as the folder exists until the list names it.

- [ ] **Step 1: Raise the counts first (failing test).** In `tools/upstream-sync/src/application.test.mjs`, in the test `all registered sources validate the current tree and all adapters are represented` (:51-54 on af99638e, where they read 14 and 10), raise the source-name count (`new Set(all.map((s) => s.name)).size`) to its current value plus one, and the distinct-adapter count (`new Set(all.map((s) => s.adapter)).size`) to its current value plus one: write-spec.ts is a new file, not a simple.ts branch.

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test --test-name-pattern "all registered sources" tools/upstream-sync/src/application.test.mjs`
Expected: FAIL, `<old> !== <new>` on the source-name count (`14 !== 15` on af99638e: node:assert/strict prints actual !== expected). If it fails earlier on `.claude-plugin/marketplace.json` missing, run `timeout 300 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses` (one build at a time) and rerun.

- [ ] **Step 2: Add the source.** In `tools/upstream-sync/src/sources.ts`, add `import { run as write_spec } from './adapters/write-spec.ts';` right after `import { run as tob } from './adapters/tob.ts';` (the imports sort by file name). Insert this entry right after the tob-picks entry (the object with `name: 'tob-picks'`, the last one in the array on af99638e), before the `];` that closes the array, so the entries stay sorted by name:

```ts
    {
      name: 'write-spec',
      adapter: write_spec,
      paths: ['plugins/flows/packs/write-spec'],
      check: () => {
        const d = 'plugins/flows/packs/write-spec';
        json();
        exists(`${d}/skills/write-spec/SKILL.md`, { nonEmpty: true });
        exists(`${d}/LICENSE`, { nonEmpty: true });
        assert(
          !read(`${d}/skills/write-spec/SKILL.md`).includes('CONNECTORS.md'),
          'write-spec SKILL.md still links CONNECTORS.md',
        );
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('write-spec', '`product-management/skills/write-spec`', 'anthropics/knowledge-work-plugins'),
    },
```

sync.yml needs no change: it builds its matrix from `cli.ts list --json` (sync.yml:37).

- [ ] **Step 3: Run the sync (network).** The destination must be clean (application.ts:30-33, :74). The command also runs the harness build (application.ts:46-49), so run no other build at the same time.

Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run sync -- apply write-spec`
Expected: a log line `write-spec synced to <sha> (changed)`, then exit 0. Upstream `main` was `0f9465302d18cc503f46846404d270678dc2e971` on 2026-12-01, and `--ref` works only for pstack-picks (cli.ts:39), so the sync takes `main`. If `main` has moved, the sha differs: say so in the task report so Task 7 rechecks its quotes. If the apply fails, fix `write-spec.ts` (Task 5) and rerun. Never hand-edit the pack.

- [ ] **Step 4: Check what the sync wrote**

Run: `git status --short --untracked-files=all plugins/flows/packs/write-spec`
Expected: exactly `?? plugins/flows/packs/write-spec/LICENSE`, `?? plugins/flows/packs/write-spec/UPSTREAM`, `?? plugins/flows/packs/write-spec/skills/write-spec/SKILL.md`.
Run: `sed -n 1,12p plugins/flows/packs/write-spec/skills/write-spec/SKILL.md; grep -m1 'Apache License' plugins/flows/packs/write-spec/LICENSE; grep -m1 'Version 2.0' plugins/flows/packs/write-spec/LICENSE; cat plugins/flows/packs/write-spec/UPSTREAM`
Expected: `# Write Spec`, then a blank line, then `Write a feature specification or product requirements document (PRD).` with no CONNECTORS.md line; then the indented `Apache License` line and the `Version 2.0, January 2004` line (upstream's LICENSE starts with a blank line, so don't read it with `head`); then the 40-character sha.

- [ ] **Step 5: List the pack in run-rules.** In `plugins/flows/steps/run-rules.toml:52-54` rewrap the Packs bullet so the parenthesis names write-spec last:

```
- **Packs** (superpowers, ponytail, mattpocock-picks, pstack-picks, tob-picks, paper-lookup, security-audit,
  write-spec) ship inside flows, in `<flow-root>/packs` (below: `<packs>`). They aren't installed, so the host's skill
  tool doesn't know them:
```

repo-facts.test.mjs:68's `([^)]+)` spans the line break, and the split trims it.

- [ ] **Step 6: Attribute it.** In `THIRD_PARTY.md`, insert after the security-audit section (ends :31), before `## MCP servers` (:33):

```
## write-spec

`plugins/flows/packs/write-spec/skills/write-spec/` is vendored from the write-spec skill of the product-management
plugin in [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) (Apache License
2.0, published by Anthropic, PBC; full text in `plugins/flows/packs/write-spec/LICENSE`, copied from upstream's
`product-management/LICENSE`). It is synced by `tools/upstream-sync/src/adapters/write-spec.ts` (weekly via GitHub
Actions), which removes only the line linking the plugin's `CONNECTORS.md` (not vendored). `/design-feature` reads
it by path to shape a run's spec; its override markers drop the interview, the connector step, the follow-up offers
and the sections the spec doesn't keep. The synced upstream commit is in `plugins/flows/packs/write-spec/UPSTREAM`.
```

In `README.md:66-67` the list becomes `(superpowers, ponytail, paper-lookup, Cloudflare's security-audit, Anthropic's write-spec and the mattpocock, pstack and Trail of Bits picks)`. In `plugins/flows/README.md:151-152` the list becomes `superpowers, ponytail, mattpocock-picks, pstack-picks, tob-picks, paper-lookup, security-audit and write-spec (Anthropic's, which /design-feature trims through override markers)`.

- [ ] **Step 7: Run the tests**

Run: `timeout 300 nix shell nixpkgs#nodejs_24 --command node --test tools/upstream-sync/src/application.test.mjs tools/upstream-sync/src/adapters/write-spec.test.mjs scripts/repo-facts.test.mjs`
Expected: all pass, including `all registered sources validate the current tree…` and `run-rules names exactly the packs that exist`.

- [ ] **Step 8: Scan the new pack (network).** `npm run scan-skills` needs pipx, which isn't here, so call the same pinned scanner through uv.

Run: `timeout 600 nix shell nixpkgs#uv --command uvx --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all plugins/flows/packs/write-spec --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
Expected: no high or critical finding. If it reports one, stop and report it. Don't edit the pack or add a suppression without the user.

- [ ] **Step 9: Format and commit.** Run `timeout 300 nix develop --command treefmt tools/upstream-sync/src/sources.ts tools/upstream-sync/src/application.test.mjs THIRD_PARTY.md README.md plugins/flows/README.md` (the pack is excluded from treefmt, `treefmt.toml:10`), then:

```bash
git add -- tools/upstream-sync/src/sources.ts tools/upstream-sync/src/application.test.mjs plugins/flows/steps/run-rules.toml THIRD_PARTY.md README.md plugins/flows/README.md plugins/flows/packs/write-spec
git commit -m "Vendor Anthropic's write-spec skill as a flows pack."
```

- [ ] **Step 10: Check idempotency (network).** Rerun `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run sync -- apply write-spec`. Expected: `write-spec unchanged at <sha> (no vendored changes)`, and `git status --short plugins/flows/packs/write-spec` prints nothing.

### Task 7: Phase 2 uses write-spec to shape the spec, through override markers

**Does:** Makes the conductor's Phase 2 (/design-feature from Task 18) shape spec.md with write-spec, keeping only Summary, Problem, Goals, Non-goals and Requirements, while brainstorming stays the only one asking the user questions.
**Delivers:** R7, R16
**Depends on:** Task 6, Task 4
**Adds:** `write-spec:write-spec` in the conductor's `uses:`; 15 `overrides write-spec/…` markers
**Size:** ~33

**Files:**

- Modify: `plugins/flows/skills/build-feature/SKILL.md`
- Modify: `plugins/flows/README.md`

Edit the file at its current path. Task 18 moves it later and carries these lines along. Task 4 changed :7, :26, :34 and :136 in place, so the line numbers below still hold.

- [ ] **Step 1: Add the use.** In `plugins/flows/skills/build-feature/SKILL.md:6`, insert `write-spec:write-spec` after `superpowers:brainstorming`: `uses: superpowers:brainstorming, write-spec:write-spec, mattpocock-picks:grilling, …` (rest unchanged). In the Phase 2 row comment at :58, add write-spec: ``<!-- runs: superpowers `brainstorming`, write-spec, the seam question · output: spec -->``.

- [ ] **Step 2: Add the Spec shape bullet and its markers** between the **Spike** bullet (:92-93) and the **Exit** bullet (:94):

```
- **Spec shape.** brainstorming asks every question; write-spec only shapes the text. When the spec draft is written
  (brainstorming's, or your own under **Skip**), read write-spec at `<packs>/write-spec/skills/write-spec/SKILL.md`
  and follow its PRD Structure and Acceptance Criteria guidance for these sections only, in this order: `## Summary`
  (one or two sentences on what the user gets; write-spec has no such section), `## Problem`, `## Goals`
  (`- G<n> <goal>`), `## Non-goals` and `## Requirements`, split into `### P0`, `### P1` and `### P2`, each
  requirement `- **R<n>** <what the user gets>` with indented `- Given …, when …, then …` lines. P0 to P2 rank what
  this run builds, all of it: P0 must work for the feature to be worth having, P1 makes it good, P2 is the polish
  last. Anything not built in this run is a non-goal, never a P2. Nothing else goes in: no user stories, success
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
```

The quotes are upstream SKILL.md at 0f94653, lines :119, :166, :23, :31, :36, :55, :59, :64, :66, :67, :68, :73, :75, :124 and :196, in the markers' order. The first two replace write-spec's P2 ("out of scope for v1", "not building them now") with this run's: P2 is built too, so Gate 2's page doesn't mark future-only items as delivered by no task; write-spec's **Requirements Categorization** section (:154-166) is no longer named. The vendored copy is one line shorter at the top once line 9 and its blank line are stripped, but markers match text, not line numbers. checkOverrides (flows-uses.mjs:109) strips `*` and `_` and collapses whitespace on both sides, so the bold labels upstream match. Each marker must stay on one line (MARKER, flows-uses.mjs:100). If Task 6 synced a newer sha, check each quote is still in the vendored SKILL.md before going on. The bare name `write-spec` in the text satisfies compose's uses check (compose.ts:403-418; it is not in SHORT_NAMES, :39). The `<packs>/write-spec/skills/write-spec` path needs the uses entry from Step 1 (compose.ts:398) and the pack folder from Task 6 (checkPackPaths, flows-uses.mjs:178).

- [ ] **Step 3: Regenerate the uses tree**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node scripts/flows-uses.mjs`
Expected: `plugins/flows/README.md`'s tree gains `└ write-spec: write-spec` as the last row under `build-feature` (rows sort by name, compose.ts:315, and `write-spec` sorts after `web-mcp`, whose row becomes `├ web-mcp: fetch, search`). The script also rewrites `plugins/catalog.json` and `plugins/flows/plugin.json` with `JSON.stringify(…, null, 2)` (writeDeps, flows-uses.mjs:205-219), which expands the arrays catalog.json keeps on one line. Format both back:
Run: `timeout 300 nix develop --command treefmt plugins/catalog.json plugins/flows/plugin.json`, then `git diff --stat plugins/catalog.json plugins/flows/plugin.json`.
Expected: no output (expectedDeps drops pack names, so no dependency changes; only the formatting changed and treefmt undid it). If a diff is left, `git diff` it: a dependency change is a deviation to report, not to commit.

- [ ] **Step 4: Run the marker, pack-path and uses checks**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test scripts/flows-uses.test.mjs scripts/repo-facts.test.mjs`
Expected: all pass. `the real conductors pass…` (flows-uses.test.mjs:157-163) asserts `checkOverrides`, `checkPackPaths` and `checkUseNames` return `[]` on the real tree. The existing `checkOverrides: a changed sentence fails, naming file and line` test (:178) is the proof that a sync dropping a quoted sentence fails and names the marker (R15).

- [ ] **Step 5: Build and lint**

Run: `timeout 300 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
Expected: exit 0, with no `uses write-spec:write-spec, which neither it nor a reference it links names` problem.
Run: `grep -c "overrides write-spec" .claude-plugin/flows/skills/build-feature/SKILL.md .agents/plugins/flows/skills/build-feature/SKILL.md; grep -l "write-spec/skills/write-spec/SKILL.md" .claude-plugin/flows/skills/build-feature/SKILL.md .agents/plugins/flows/skills/build-feature/SKILL.md; ls .claude-plugin/flows/packs/write-spec/skills/write-spec/SKILL.md .agents/plugins/flows/packs/write-spec/skills/write-spec/SKILL.md`
Expected: `0` for both counts (the build strips markers); both files listed; both pack copies exist.
Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node tools/harness-compiler/src/cli.ts lint`
Expected: exit 0.

- [ ] **Step 6: Full check and commit**

Run: `timeout 900 nix shell nixpkgs#nodejs_24 --command npm test`
Expected: exit 0.

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/build-feature/SKILL.md plugins/flows/README.md
git add -- plugins/flows/skills/build-feature/SKILL.md plugins/flows/README.md
git commit -m "Shape the feature spec with write-spec while brainstorming asks the questions."
```

### Task 8: Read spec.md and the Design section into the gate page's data

**Does:** Starts the gate-page script with a function that reads a run's spec.md and plan.md's Design section into the facts a gate page shows, and pins it to this run's own Gate 1 documents.
**Delivers:** R8, R10
**Depends on:** none
**Adds:** `plugins/flows/skills/diagrams/scripts/gate-page.mjs` exporting `pageData(spec, plan, { gate })`; `plugins/flows/skills/diagrams/scripts/files-block.mjs`, the second unit, holding `parseFilesBlock` and `MARKER` (moved out of check.mjs, which imports both and re-exports the parser) so the gate page never loads check.mjs and its `node:child_process` import (R12); test file `gate-page.test.mjs`; fixtures `tests/fixtures/gate-page/spec.txt` and `plan.txt`
**Size:** ~621

**Files:**

- Create: `plugins/flows/skills/diagrams/scripts/files-block.mjs`
- Modify: `plugins/flows/skills/diagrams/scripts/check.mjs`
- Create: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Create: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
- Create: `plugins/flows/skills/diagrams/tests/fixtures/gate-page/spec.txt`
- Create: `plugins/flows/skills/diagrams/tests/fixtures/gate-page/plan.txt`

```files
~ plugins/flows/skills/diagrams/scripts/check.mjs  imports parseFilesBlock (re-exported) and MARKER instead of defining them
    > parseFilesBlock -> plugins/flows/skills/diagrams/scripts/files-block.mjs
    > MARKER -> plugins/flows/skills/diagrams/scripts/files-block.mjs
+ plugins/flows/skills/diagrams/scripts/files-block.mjs  the files fence parser and the verb-to-marker map, with no imports, shared by check.mjs and the gate page
+ plugins/flows/skills/diagrams/scripts/gate-page.mjs  reads spec.md and the Design section into the page's data
    + pageData  the data one gate page shows, or one Error naming every problem
+ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  pins the data to this run's Gate 1 documents
+ plugins/flows/skills/diagrams/tests/fixtures/gate-page/spec.txt  this run's spec.md
+ plugins/flows/skills/diagrams/tests/fixtures/gate-page/plan.txt  this run's plan.md: title and Design section
```

**Interfaces:**

- Consumes: `parseFilesBlock(text)` from `plugins/flows/skills/diagrams/scripts/files-block.mjs` (moved from check.mjs:51-89 in Step 4; entries `{ marker, path, from?, why?, symbols, uses }`, marker `+ ~ - >`; throws on a bad line). gate-page.mjs never imports check.mjs, whose top level imports `execFile` from `node:child_process` (check.mjs:7) and outline.mjs.
- Produces: `pageData(spec: string, plan: string, { gate: 1 | 2 })` returning `{ gate, title, summary, problem, goals: {id, t}[], nongoals: string[], req: {id, p, t, ac}[], mustNotChange: {where, what}[], dec: {id, q, a: string | null}[], files: {add, change, remove} }`. On any problem it throws one `Error` whose message holds one line per problem, each starting `spec.md:` or `plan.md:` (with the line number when there is one). Internal `readDesign` also returns `rows` (every wiring row `{kind, where, what, line}`) and `entries` (files-fence entries with `line`) for Task 11.

The fixtures are `.txt` on purpose: they are snapshots of this run's documents. As `.md` files under `plugins/flows/skills/`, harness-compiler lint (FLOWS_TEXT, `tools/harness-compiler/src/lint.ts:30`) would reject the plan's `WebSearch` (the fixture's line 41). prettier also leaves `.txt` alone, so the line numbers stay as they were.

- [ ] **Step 1: Copy this run's Gate 1 documents as fixtures**

First `test -d node_modules/jsdom || timeout 300 nix shell nixpkgs#nodejs_24 --command npm ci --offline` (Task 12's tests import jsdom). Then, from the repository root:

```bash
mkdir -p plugins/flows/skills/diagrams/tests/fixtures/gate-page
cp docs/features/design-feature/spec.md plugins/flows/skills/diagrams/tests/fixtures/gate-page/spec.txt
awk 'NR==1{print; print ""; next} /^## /{d=($0=="## Design")} d' docs/features/design-feature/plan.md > plugins/flows/skills/diagrams/tests/fixtures/gate-page/plan.txt
sed -n '1p;3p;77p' plugins/flows/skills/diagrams/tests/fixtures/gate-page/plan.txt
```

The awk keeps the title, a blank line and the `## Design` section, and drops the glance block, Global Constraints, Test seams and the tasks. The line numbers therefore match plan.md as Gate 1 saw it.
Expected output: `# /design-feature: plan`, `## Design`, ` ```flow` (231 lines in all: the title, a blank line, the Design section and its trailing blank line).

- [ ] **Step 2: Write the failing test**

Create `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`. The values come from gate-1.html's DATA block (the hand-filled Gate 1 page). Keep the string `/build-feature` out of this file (R1); the fixtures carry it as history.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pageData } from '../scripts/gate-page.mjs';

const FIXTURES = join(import.meta.dirname, 'fixtures', 'gate-page');
// This run's Gate 1 documents: spec.md, and plan.md's title and Design section.
const SPEC = readFileSync(join(FIXTURES, 'spec.txt'), 'utf8');
const PLAN = readFileSync(join(FIXTURES, 'plan.txt'), 'utf8');
const data = (spec, plan) => pageData(spec, plan, { gate: 1 });

test("Gate 1 reads this run's spec and Design section", () => {
  const d = data(SPEC, PLAN);
  assert.equal(d.title, '/design-feature');
  assert.ok(d.summary.endsWith('read-only page, and stops at the approved plan; /implement builds it.'), d.summary);
  assert.ok(d.problem.endsWith('they load from a CDN and start node processes, and the decisions sit in the text.'));
  assert.deepEqual(
    d.goals.map((g) => g.id),
    ['G1', 'G2', 'G3', 'G4'],
  );
  assert.equal(d.nongoals.length, 6);
  assert.ok(d.nongoals[5].endsWith('proved unable to draw the locked design.'));
  assert.deepEqual(
    d.req.map((r) => r.id + r.p),
    Array.from({ length: 17 }, (_, i) => `R${i + 1}${i < 10 ? 'P0' : i < 16 ? 'P1' : 'P2'}`),
  );
  assert.equal(d.req[1].ac.split('Given ').length - 1, 3, 'R2 keeps its three Given lines, joined');
  assert.ok(d.req[4].ac.includes('(entry points, call sites, modules touched, behaviour that must not change, each'));
  assert.deepEqual(
    d.mustNotChange.map((m) => m.where.split('/').pop()),
    [
      'SKILL.md:34', 'SKILL.md:37', 'state.toml:7', 'gate.toml:9', 'SKILL.md:83', 'SKILL.md:51',
      'flow-template.md:67', 'gate.toml:18', 'render.mjs:528', 'seams.toml:16', 'flows-uses.mjs:109',
    ],
  );
  assert.deepEqual(
    d.dec.map((x) => x.id),
    Array.from({ length: 21 }, (_, i) => `D${i + 1}`),
  );
  assert.ok(d.dec.every((x) => x.a));
  assert.equal(d.dec[0].q, 'Where does the how live before Gate 1?');
  assert.deepEqual(d.files, { add: 8, change: 37, remove: 0 });
});
```

- [ ] **Step 3: Run it to see it fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: FAIL, `Cannot find module '.../scripts/gate-page.mjs'`.

- [ ] **Step 4: Move `parseFilesBlock` and `MARKER` into their own module, with no imports**

check.mjs imports `execFile` from `node:child_process` at its top (:7) and outline.mjs (:14), so a module that imports anything from it loads them too. The gate page must not (R12), so the parser and the verb-to-marker map (`MARKER`, which Task 13 reads for Gate 2's Files list) move out and check.mjs re-exports the parser; render.mjs:9, check.test.mjs:18 and render.test.mjs:8 keep importing it from `./check.mjs` unchanged. check.test.mjs's `parseFilesBlock …` tests (:296, :324, :371), its planMap tests and render.test.mjs's map tests are the safety net for the move.

- Create `plugins/flows/skills/diagrams/scripts/files-block.mjs` with this header, then check.mjs:51-89 moved verbatim (the `` // `<+|~|-> <name>` `` comment, `ITEM`, `USES`, the two-line comment and `export function parseFilesBlock(text) { … }`), then a blank line and the map from check.mjs:91, exported:

```js
// The `files` fence of a spec or plan: one file per line (`+ ~ -` and a path, or `> <from> -> <to>`), symbol lines
// indented under it and `<a> uses <b>` lines. No imports: the gate page reads it without loading check.mjs, which
// spawns processes.
```

```js
// A plan task's Files verb -> its marker in a files fence.
export const MARKER = { Create: '+', Modify: '~', Delete: '-' };
```

- In `plugins/flows/skills/diagrams/scripts/check.mjs`, delete :51-91 (the moved lines, the blank line after them and `const MARKER = …`), and after `import { LANGS } from './outline.mjs';` (:14) add:

```js
import { MARKER, parseFilesBlock } from './files-block.mjs';
export { parseFilesBlock };
```

Every check.mjs line after :91 moves up 39 (planMap :116 becomes :77, checkMarkdown :275 becomes :236).

Run: `timeout 300 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/check.test.mjs plugins/flows/skills/diagrams/tests/render.test.mjs`
Expected: PASS, the same tests as before the move (the parser-dependent ones may `skip` offline).
Run: `grep -n "^import" plugins/flows/skills/diagrams/scripts/files-block.mjs`
Expected: no output.

- [ ] **Step 5: Write `pageData` in `plugins/flows/skills/diagrams/scripts/gate-page.mjs`**

The parsers decide what the page shows, so here is their code. A wiring row is a table row in `### Wiring map`. A must-not-change row is one whose kind is `must not change` (D12). A decision is `- **D<n>** <question> → <answer>`, and one with no `→` is open (D15, R10). The files fence counts `>` as changed, as gate-1.html did.

```js
#!/usr/bin/env node
// Builds a /design-feature gate page, one self-contained HTML file, from spec.md and plan.md's Design section.
// Gate 1 shows the spec and the Design section; Gate 2 adds the plan's tasks. Every check runs in this process:
// nothing is installed, no browser opens and no other program starts.
import { parseFilesBlock } from './files-block.mjs';

const SPEC = 'spec.md';
const PLAN = 'plan.md';

const doc = (text) => ({ lines: text.replace(/\r\n?/g, '\n').split('\n'), at: 1 });
// Link text only: the page links nowhere.
const plain = (text) => text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

// A part's sections at one heading level, by name. A part is some lines and the line number of the first one.
function sections({ lines, at }, level) {
  const out = new Map();
  const stop = new RegExp(`^#{1,${level}} `);
  let current;
  let fence = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence || !stop.test(line)) return current?.lines.push(line);
    current = line.startsWith(`${'#'.repeat(level)} `) ? { lines: [], at: at + i + 1 } : undefined;
    if (current) out.set(line.slice(level + 1).trim(), current);
  });
  return out;
}

// A part's paragraphs, each joined onto one line.
const paragraphs = ({ lines }) =>
  lines
    .join('\n')
    .split(/\n\s*\n/)
    .map((p) => plain(p.replace(/\s*\n\s*/g, ' ').trim()))
    .filter(Boolean);

// A part's top-level `- ` items, each with its wrapped lines joined, its `  - ` sub-items and its line number.
function bullets({ lines, at }) {
  const out = [];
  let item;
  lines.forEach((line, i) => {
    const m = line.match(/^( *)[-*] (.*)$/);
    if (m && m[1].length < 2) out.push((item = { text: m[2].trim(), subs: [], line: at + i }));
    else if (m && item) item.subs.push(m[2].trim());
    else if (item && /^\s+\S/.test(line)) {
      if (item.subs.length) item.subs[item.subs.length - 1] += ` ${line.trim()}`;
      else item.text += ` ${line.trim()}`;
    } else item = undefined;
  });
  return out;
}

// A part's first ```<kind> fence, as a part.
function fence({ lines, at }, kind) {
  const open = lines.findIndex((l) => l.trim() === `\`\`\`${kind}`);
  if (open < 0) return undefined;
  const close = lines.findIndex((l, i) => i > open && /^\s*```\s*$/.test(l));
  return { lines: lines.slice(open + 1, close < 0 ? undefined : close), at: at + open + 1 };
}

// spec.md: the title, the summary (its first paragraph), the problem, goals, non-goals and requirements (P0 to P2).
function readSpec(text, problems) {
  const top = sections(doc(text), 2);
  const part = (name) => top.get(name) ?? (problems.push(`${SPEC}: no ## ${name} section`), { lines: [], at: 1 });
  const req = [];
  for (const [p, body] of sections(part('Requirements'), 3)) {
    if (!/^P[0-2]$/.test(p)) continue;
    for (const b of bullets(body)) {
      const m = b.text.match(/^\*\*(R\d+)\*\*\s+(.*)$/);
      if (m) req.push({ id: m[1], p, t: plain(m[2]), ac: plain(b.subs.join(' ')) });
    }
  }
  return {
    title: (doc(text).lines.find((l) => l.startsWith('# ')) ?? '# Spec').slice(2).replace(/:\s*spec$/i, '').trim(),
    summary: paragraphs(part('Summary'))[0] ?? '',
    problem: paragraphs(part('Problem')).join(' '),
    goals: bullets(part('Goals')).flatMap((b) => {
      const m = b.text.match(/^(G\d+)\s+(.*)$/);
      return m ? [{ id: m[1], t: plain(m[2]) }] : [];
    }),
    nongoals: bullets(part('Non-goals')).map((b) => plain(b.text)),
    req,
  };
}

// plan.md's Design section: the wiring map's rows, the decisions and the files fence.
function readDesign(text, problems) {
  const design = sections(doc(text), 2).get('Design');
  if (!design) problems.push(`${PLAN}: no ## Design section`);
  const parts = sections(design ?? { lines: [], at: 1 }, 3);
  const part = (name) => {
    if (design && !parts.has(name)) problems.push(`${PLAN}: the Design section has no ### ${name}`);
    return parts.get(name) ?? { lines: [], at: 1 };
  };
  const map = part('Wiring map');
  const rows = map.lines.flatMap((line, i) => {
    if (!line.startsWith('|')) return [];
    const [kind, where = '', what = ''] = line
      .trim()
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim().replace(/\\\|/g, '|'));
    if (kind === 'kind' || /^:?-+:?$/.test(kind)) return [];
    return [{ kind, where: where.replace(/^`|`$/g, ''), what: plain(what), line: map.at + i }];
  });
  const dec = bullets(part('Decisions')).flatMap((b) => {
    const m = b.text.match(/^\*\*(D\d+)\*\*\s+(.*?)(?:\s+→\s+(.*))?$/);
    return m ? [{ id: m[1], q: plain(m[2]), a: m[3] === undefined ? null : plain(m[3]) }] : [];
  });
  const block = fence(part('Files'), 'files');
  let entries = [];
  if (!block) {
    if (design) problems.push(`${PLAN}: ### Files has no \`files\` fence`);
  } else
    try {
      entries = parseFilesBlock(block.lines.join('\n')).map((e) => ({
        ...e,
        line: block.at + block.lines.findIndex((l) => l.trim().split(/\s+/).includes(e.from ?? e.path)),
      }));
    } catch (e) {
      problems.push(`${PLAN}:${block.at - 1}: ${e.message}`);
    }
  const count = (...marks) => entries.filter((e) => marks.includes(e.marker)).length;
  return {
    rows,
    entries,
    dec,
    mustNotChange: rows.filter((r) => r.kind === 'must not change').map(({ where, what }) => ({ where, what })),
    files: { add: count('+'), change: count('~', '>'), remove: count('-') },
  };
}

// What one gate page shows, read from the two documents; throws one Error naming every problem found.
export function pageData(spec, plan, { gate }) {
  if (gate !== 1 && gate !== 2) throw new Error(`the gate is 1 or 2, not ${gate}`);
  const problems = [];
  const s = readSpec(spec, problems);
  const design = readDesign(plan, problems);
  if (problems.length) throw new Error(problems.join('\n'));
  return { gate, ...s, mustNotChange: design.mustNotChange, dec: design.dec, files: design.files };
}
```

- [ ] **Step 6: Run the test to see it pass**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: PASS, 1 test. If spec.md or the Design section changed after Gate 1 (a reopening), update the counts in the test to the new documents, never the other way round.

- [ ] **Step 7: Commit**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/scripts/files-block.mjs plugins/flows/skills/diagrams/scripts/check.mjs plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git add plugins/flows/skills/diagrams/scripts/files-block.mjs plugins/flows/skills/diagrams/scripts/check.mjs plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs plugins/flows/skills/diagrams/tests/fixtures/gate-page/spec.txt plugins/flows/skills/diagrams/tests/fixtures/gate-page/plan.txt
git commit -m "Add the gate page's reader for spec.md and the Design section"
```

### Task 9: Parse the Design section's flow fence

**Does:** Reads the flow graph the agent wrote in plan.md's `flow` fence (boxes on a grid, arrows, stage captions) and fails on any line that isn't one of those, naming its plan.md line.
**Delivers:** R8
**Depends on:** Task 8
**Adds:** `readFlow(part, problems)` in gate-page.mjs; `graph: { boxes, edges, stages, aria }` in `pageData`'s result; test helper `withLine`
**Size:** ~115

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  the flow fence (D8) becomes data.graph
    + readFlow  boxes, arrows and stage captions, or a problem per bad line
    ~ readDesign  returns the flow
    ~ pageData  adds graph
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  flow fence cases
```

**Interfaces:**

- Consumes: `pageData`, `readDesign`, `fence`, `PLAN` from Task 8.
- Produces: `data.flowGraph = { boxes: {id, col, row, t, sub?, stage, key?, new?, gone?, db?, line}[], edges: {from, to, label?, stage, new?, gone?, hot?, line}[], stages: string[], aria: string }`. `stage` is 0 when the item has no `stage N` flag, and the page always shows such an item. `readDesign` also returns `flow` (`{ boxes, edges, stages: {n, caption, line}[] }`), which Task 10 routes and lays out.

- [ ] **Step 1: Write the failing tests**

Append to `gate-page.test.mjs`:

```js
// `text` with `extra` inserted after the first line that starts with `after`; returns it and the new line's number.
function withLine(text, after, extra) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => l.startsWith(after)) + 1;
  lines.splice(at, 0, extra);
  return [lines.join('\n'), at + 1];
}

test('the flow fence gives the boxes on their grid spots, the arrows and the stage captions', () => {
  const { graph } = data(SPEC, PLAN);
  assert.deepEqual(
    graph.boxes.map((b) => `${b.id}@${b.col},${b.row}`),
    ['you@1,1', 'design@2,1', 'wiring@3,1', 'spec@2,2', 'page@3,2', 'chat@3,3', 'impl@4,3', 'old@5,3', 'shared@4,2'],
  );
  const box = Object.fromEntries(graph.boxes.map((b) => [b.id, b]));
  assert.deepEqual([box.design.t, box.design.sub, box.design.key, box.design.stage], ['/design-feature', 'renamed', true, 1]);
  assert.deepEqual([box.spec.new, box.spec.db, box.old.gone, box.old.t], [true, true, true, 'Execute, Finish']);
  assert.deepEqual(
    graph.edges.map((e) => `${e.from}>${e.to}:${e.label}`),
    [
      'you>design:starts', 'design>wiring:first', 'design>spec:then', 'wiring>page:renders', 'spec>page:renders',
      'page>chat:asks', 'chat>impl:approved', 'old>impl:moves to', 'shared>impl:uses',
    ],
  );
  assert.deepEqual(
    graph.edges.filter((e) => e.hot || e.gone).map((e) => e.from),
    ['chat', 'old'],
  );
  assert.equal(graph.stages.length, 5);
  assert.equal(graph.stages[3], 'After Gate 2 the run stops at phase: execute, and /implement builds it.');
});

test('a flow line that is no box, arrow or stage fails the render with its plan.md line', () => {
  const [plan, line] = withLine(PLAN, 'page   -> chat', 'page => chat');
  assert.throws(() => data(SPEC, plan), { message: new RegExp(`^plan\\.md:${line}: not a box, arrow or stage line: page => chat$`, 'm') });
});

test('an unknown flag, an arrow to no box and a stage with no caption each fail with their line', () => {
  const [a, l1] = withLine(PLAN, 'chat    @3,3', 'extra   @1,3  Extra  {shiny}');
  assert.throws(() => data(SPEC, a), { message: new RegExp(`^plan\\.md:${l1}: "shiny" is not a box flag`, 'm') });
  const [b, l2] = withLine(PLAN, 'shared -> impl', 'ghost -> impl');
  assert.throws(() => data(SPEC, b), { message: new RegExp(`^plan\\.md:${l2}: arrow ghost -> impl: no box ghost$`, 'm') });
  const [c, l3] = withLine(PLAN, 'shared -> impl', 'you -> design {stage 6}');
  assert.throws(() => data(SPEC, c), { message: new RegExp(`^plan\\.md:${l3}: stage 6 has no \`stage 6:\` line$`, 'm') });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: the three new tests FAIL (`graph` is undefined, and the bad lines throw nothing).

- [ ] **Step 3: Add `readFlow` and call it from `readDesign` (`flow: readFlow(part('Flow'), problems)` in its result)**

This is the D8 grammar: `<id> @<col>,<row> <Title>[ | <sub>][ {flags}]`, `<from> -> <to>[: <label>][ {flags}]`, `stage <N>: <caption>`. Box flags are key, new, gone, db and stage N; arrow flags are new, gone, hot and stage N.

```js
const BOX = /^([a-z][\w-]*)\s+@(\d+),(\d+)\s+([^|{]*[^|{\s])(?:\s*\|\s*([^{]*[^{\s]))?(?:\s*\{([^}]*)\})?$/;
const ARROW = /^([a-z][\w-]*)\s*->\s*([a-z][\w-]*)(?:\s*:\s*([^{]*[^{\s]))?(?:\s*\{([^}]*)\})?$/;
const STAGE = /^stage\s+(\d+):\s*(\S.*)$/;
const FLAGS = { box: ['key', 'new', 'gone', 'db'], arrow: ['new', 'gone', 'hot'] };

// D8: the Design section's `flow` fence, one box, arrow or stage caption per line; any other line is a problem that
// names its plan.md line.
function readFlow(part, problems) {
  const flow = { boxes: [], edges: [], stages: [] };
  const block = fence(part, 'flow');
  if (!block) {
    problems.push(`${PLAN}: ### Flow has no \`flow\` fence`);
    return flow;
  }
  const flags = (text, kind, line) => {
    const out = { stage: 0 };
    for (const flag of (text ?? '').split(',').map((f) => f.trim()).filter(Boolean)) {
      const n = flag.match(/^stage (\d+)$/);
      if (n) out.stage = Number(n[1]);
      else if (FLAGS[kind].includes(flag)) out[flag] = true;
      else problems.push(`${PLAN}:${line}: "${flag}" is not a ${kind} flag (${[...FLAGS[kind], 'stage N'].join(', ')})`);
    }
    return out;
  };
  block.lines.forEach((raw, i) => {
    const line = block.at + i;
    const text = raw.trim();
    let m;
    if (!text) return;
    if ((m = text.match(STAGE))) flow.stages.push({ n: Number(m[1]), caption: m[2], line });
    else if ((m = text.match(BOX)))
      flow.boxes.push({ id: m[1], col: Number(m[2]), row: Number(m[3]), t: m[4], sub: m[5], ...flags(m[6], 'box', line), line });
    else if ((m = text.match(ARROW)))
      flow.edges.push({ from: m[1], to: m[2], label: m[3], ...flags(m[4], 'arrow', line), line });
    else problems.push(`${PLAN}:${line}: not a box, arrow or stage line: ${text}`);
  });
  const byId = new Map();
  const bySpot = new Map();
  for (const b of flow.boxes) {
    const spot = `${b.col},${b.row}`;
    if (byId.has(b.id)) problems.push(`${PLAN}:${b.line}: box ${b.id} is already on line ${byId.get(b.id).line}`);
    else if (!b.col || !b.row) problems.push(`${PLAN}:${b.line}: box ${b.id}: columns and rows count from 1`);
    else if (bySpot.has(spot)) problems.push(`${PLAN}:${b.line}: box ${b.id} is on @${spot}, where ${bySpot.get(spot).id} is`);
    byId.set(b.id, b);
    bySpot.set(spot, b);
  }
  for (const e of flow.edges)
    for (const id of [e.from, e.to])
      if (!byId.has(id)) problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to}: no box ${id}`);
  flow.stages
    .sort((a, b) => a.n - b.n)
    .forEach((s, i) => s.n !== i + 1 && problems.push(`${PLAN}:${s.line}: stage ${s.n} should be stage ${i + 1}`));
  for (const item of [...flow.boxes, ...flow.edges])
    if (item.stage > flow.stages.length) problems.push(`${PLAN}:${item.line}: stage ${item.stage} has no \`stage ${item.stage}:\` line`);
  if (!flow.boxes.length) problems.push(`${PLAN}:${block.at - 1}: the \`flow\` fence has no box`);
  return flow;
}
```

- [ ] **Step 4: Add `graph` to `pageData`'s result**

Replace the `return` in `pageData` with:

```js
  const { boxes, edges, stages } = design.flow;
  const name = (id) => {
    const b = boxes.find((x) => x.id === id);
    return b?.gone ? `${b.t} (gone)` : b?.t;
  };
  const aria = `Flow. ${edges.map((e) => `${name(e.from)} ${e.label ?? 'to'} ${name(e.to)}`).join('. ')}.`;
  return {
    gate, ...s, mustNotChange: design.mustNotChange, dec: design.dec, files: design.files,
    graph: { boxes, edges, stages: stages.map((x) => x.caption), aria },
  };
```

- [ ] **Step 5: Run the tests to see them pass**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: PASS, 4 tests.

- [ ] **Step 6: Commit**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git add plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git commit -m "Parse the Design section's flow fence for the gate page"
```

### Task 10: Lay the flow graph out on its grid and fail an arrow that crosses a box

**Does:** Turns the grid spots into drawing coordinates for the `full`, `wide` and `col` (phone) layouts, with each box as wide as its title and each column gap as wide as the labels across it, and stops the render when an arrow would have to pass over a box or a label would sit on one.
**Delivers:** R11, R17
**Depends on:** Task 9
**Adds:** `GEOM`, `routeArrows(flow, problems)`, `place(flow, name, problems)`, `arrowShape(a, b, route)` and `labelBox(text, at, px)` in gate-page.mjs; `data.flowGraph.layouts`; each edge's `route`; test helper `mini(flow)`
**Size:** ~150

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  grid routing, crossing check (R11), the three layouts and the label check
    + routeArrows  picks each arrow's route, or a problem naming the arrow and its line
    + place  one layout: box rectangles sized to their titles, gaps sized to the labels, arrow paths; a label on a box is a problem
    + arrowShape  an arrow's SVG path, label spot and middle
    + labelBox  the box an arrow label's text covers, estimated without a browser
    ~ pageData  routes, lays out once every arrow has a route, then throws
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  crossing, bend, phone-layout and label cases
```

**Interfaces:**

- Consumes: `readFlow`'s `flow` and `pageData` from Task 9.
- Produces: each edge gets `route` (`line` along a shared row or column; `hv`, which goes along the start's row then the end's column; or `vh`, the other way round). `data.flowGraph.layouts = { full, wide, stack }`, each `{ W, H, n: { [boxId]: [x, y, w, h] }, e: { d, label: [x, y, anchor], mid: [x, y] }[] }`, where `e[i]` is `flowGraph.edges[i]`. These replace gate-v7.html's hand-laid `layouts` (mock :256-282). `stack` is the phone layout: the grid turned on its side, so that a run with few rows and many columns fits a narrow screen. A label on a box adds the problem `plan.md:<line>: arrow <from> -> <to>: its label overlaps box <id> in the <layout> layout`.

The crossing check runs on the grid, not on pixels. A box fills its cell, and arrows run on the row and column centre lines, so an arrow crosses a box exactly when its route passes over an occupied cell. The same answer then holds for all three layouts, and for the turned `col` grid too (turning swaps `hv` and `vh`).

The label check runs on each layout's coordinates. The page sizes label and title text in screen pixels and never draws a layout narrower than its own width `W` (Task 12): it picks `full` when the plot is at least `full.W` wide, else `wide` when it is at least `wide.W`, else `col`, which keeps its own width and scrolls sideways when the screen is narrower still (R17 allows that on a phone). gate-v7's fixed 1100 and 600 px breakpoints would draw a `wide` laid out 1206 units wide on a 600 px plot, two units to a pixel, with its labels on the boxes. So in every layout, at every window width, a layout unit is at most one screen pixel, and text sized for one pixel per unit only gets more room. `place` estimates text widths without a browser: an arrow label's monospace glyphs are 0.61 em wide with their letter spacing, and a box title's bold glyphs at most 0.64 em on average. It makes each box at least as wide as its title, and in `full` and `wide` its second line, plus the page's 20 px of room, so no title shrinks, and each column gap at least as wide as the widest label on an arrow that starts across it, plus its background stroke, padding and the arrowhead gap. It then fails the render when a label's box overlaps a node box in any layout. The least box widths and gaps are small, so that this run's graph draws `wide` (1206 units) on a 1440 px window and `full` (1390) on a wider one.

- [ ] **Step 1: Write the failing tests**

Append to `gate-page.test.mjs`:

```js
// A smallest spec and plan whose Design section's flow fence holds `flow`.
function mini(flow) {
  const spec = [
    '# Mini: spec', '', '## Summary', '', 'S.', '', '## Problem', '', 'P.', '', '## Goals', '', '- G1 Goal.', '',
    '## Non-goals', '', '- None.', '', '## Requirements', '', '### P0', '', '- **R1** Req.', '  - Given a, when b, then c.', '',
  ].join('\n');
  const plan = [
    '# Mini: plan', '', '## Design', '', '### Wiring map', '', '| kind | where | what | req |', '| --- | --- | --- | --- |',
    '| entry point | `a.txt:1` | x | R1 |', '', '### Flow', '', '```flow', ...flow, '```', '', '### Files', '', '```files',
    '~ a.txt  x', '```', '', '### Decisions', '', '- **D1** Q? → A.', '',
  ].join('\n');
  return [spec, plan];
}

test('an arrow that would cross a box fails the render, naming the arrow and its plan.md line', () => {
  const [plan, line] = withLine(PLAN, 'shared -> impl', 'you -> wiring: skips');
  assert.throws(() => data(SPEC, plan), { message: new RegExp(`^plan\\.md:${line}: arrow you -> wiring crosses box design$`, 'm') });
});

test('an arrow bends once on the side with no box in the way, and the phone layout turns the grid', () => {
  const [spec, plan] = mini(['a @1,1 A', 'x @2,1 X', 'b @2,2 B', 'a -> b: goes']);
  const { layouts } = data(spec, plan).graph;
  assert.equal(layouts.full.e[0].d, 'M90 124V254H277');
  assert.equal(layouts.col.e[0].d, 'M112 53H219V109');
  // this run's graph: full fits the widest plot the page gives (1424 px), wide a 1440 px window's plot (1296 px)
  const fixture = data(SPEC, PLAN).graph.layouts;
  assert.deepEqual(
    [fixture.full.W, fixture.full.H, fixture.wide.W, fixture.col.W, fixture.col.H],
    [1390, 492, 1206, 590, 442],
  );
});

test('on the phone a box fits its title and a column gap fits the widest label across it', () => {
  // turned on its side, a above b becomes a left of b, one gap apart
  const [spec, plan] = mini(['a @1,1 A box with a long title', 'b @1,2 B', 'a -> b: a long label']);
  const { n } = data(spec, plan).graph.layouts.col;
  assert.deepEqual([n.a[2], n.b[0] - n.a[0] - n.a[2]], [219, 102]);
  // this run's graph: wiring renders page across the gap, and the widest title is /design-feature
  const fixture = data(SPEC, PLAN).graph.layouts.col;
  assert.deepEqual([fixture.n.design[2], fixture.n.page[0] - fixture.n.wiring[0] - fixture.n.wiring[2]], [150, 70]);
});

test('a label that would sit on a box fails the render, naming the arrow, its plan.md line and the layout', () => {
  const label = 'a label long enough to reach the box in the next column';
  const [spec, plan] = mini(['a @1,1 A', 'b @1,3 B', 'c @2,2 C', `a -> b: ${label}`]);
  const line = plan.split('\n').indexOf(`a -> b: ${label}`) + 1;
  assert.throws(() => data(spec, plan), {
    message: new RegExp(`^plan\\.md:${line}: arrow a -> b: its label overlaps box c in the full layout$`, 'm'),
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: the four new tests FAIL (nothing throws; `layouts` is undefined).

- [ ] **Step 3: Add the routing and layouts to gate-page.mjs**

Box heights and the least column gaps follow gate-v7's hand layouts (mock :258, :266, :274): 100 px boxes 100 apart in `full`, 104 px boxes 80 apart in `wide`, and narrow boxes in `col`, the phone layout. The least box widths (180 and 160) are below the mock's 220 and 212, because a layout is drawn only on a plot at least its own width: a box grows to its title and second line, and a column gap to its labels. `title` and `label` are the font sizes the page's styles give a box title and an arrow label in that layout (Task 12's CSS: `.node .t`, `.elab` and their `svg.is-wide` and `svg.is-col` rules). `you` is drawn as the dashed pill (mock :358-360), centred in its cell.

```js
// Box size and gaps per layout, the least each gets, and the page's font sizes for a box title and an arrow label (and
// a box's second line), in units of one screen pixel: the page never draws a layout narrower than its width, so a unit
// is at most one pixel. `col`, the phone layout, turns the grid so its rows become columns.
const GEOM = {
  full: { bw: 180, bh: 100, gx: 100, gy: 80, title: 18.5, label: 12 },
  wide: { bw: 160, bh: 104, gx: 80, gy: 72, title: 16, label: 12 },
  col: { bw: 112, bh: 58, gx: 28, gy: 30, title: 13.5, label: 10.5, flip: true },
};
const TOP = 24; // room above the first row for a NEW or GONE tag
const GAP = 3; // between an arrowhead and the box it points at
const PAD = 8; // the least room between an arrow label and a box beside it
const HALO = 3; // half the background stroke the page paints behind a label

// Text widths, estimated without a browser: an arrow label's monospace glyphs are 0.61 em wide with their letter
// spacing, and a box title's bold glyphs at most 0.64 em on average.
const labelWidth = (text, px) => text.length * 0.61 * px;
const titleWidth = (text, px) => text.length * 0.64 * px;

// The box an arrow label covers, its background stroke included: 0.8 em above its baseline and 0.25 em below.
function labelBox(text, [x, y, anchor], px) {
  const w = labelWidth(text, px);
  return [(anchor === 'middle' ? x - w / 2 : x) - HALO, y - 0.8 * px - HALO, w + 2 * HALO, 1.05 * px + 2 * HALO];
}

// Grid cells strictly between two spots on one row or column.
const between = (p, q) => Array.from({ length: Math.max(0, Math.abs(q - p) - 1) }, (_, i) => Math.min(p, q) + i + 1);

// The cells an arrow's route passes over, its two ends excluded.
function cells(a, b, route) {
  if (route === 'hv')
    return [...between(a.col, b.col).map((c) => [c, a.row]), [b.col, a.row], ...between(a.row, b.row).map((r) => [b.col, r])];
  if (route === 'vh')
    return [...between(a.row, b.row).map((r) => [a.col, r]), [a.col, b.row], ...between(a.col, b.col).map((c) => [c, b.row])];
  return a.row === b.row ? between(a.col, b.col).map((c) => [c, a.row]) : between(a.row, b.row).map((r) => [a.col, r]);
}

// R11: each arrow takes the first route that passes over no box; an arrow with none is a problem naming it and its line.
function routeArrows(flow, problems) {
  const byId = new Map(flow.boxes.map((b) => [b.id, b]));
  const at = new Map(flow.boxes.map((b) => [`${b.col},${b.row}`, b]));
  for (const e of flow.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue; // readFlow named it
    if (a === b) {
      problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to} points at its own box`);
      continue;
    }
    const routes = a.row === b.row || a.col === b.col ? ['line'] : ['hv', 'vh'];
    const hit = (route) => cells(a, b, route).map(([c, r]) => at.get(`${c},${r}`)).find(Boolean);
    e.route = routes.find((k) => !hit(k));
    if (!e.route) problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to} crosses box ${hit(routes[0]).id}`);
  }
}

// An arrow's SVG path from box `a` to box `b`, where its label sits and its middle (a removed call's cross).
function arrowShape([ax, ay, aw, ah], [bx, by, bw, bh], route) {
  const [acx, acy, bcx, bcy] = [ax + aw / 2, ay + ah / 2, bx + bw / 2, by + bh / 2];
  const outX = (tx) => (tx > acx ? ax + aw : ax);
  const inX = (sx) => (sx < bcx ? bx - GAP : bx + bw + GAP);
  const outY = (ty) => (ty > acy ? ay + ah : ay);
  const inY = (sy) => (sy < bcy ? by - GAP : by + bh + GAP);
  const across = (x0, x1, d) => ({ d, mid: [(x0 + x1) / 2, acy], label: [(x0 + x1) / 2, acy - 9, 'middle'] });
  const down = (y0, y1, d) => ({ d, mid: [acx, (y0 + y1) / 2], label: [acx + 12, (y0 + y1) / 2, 'start'] });
  if (route === 'line' && acy === bcy) return across(outX(bcx), inX(acx), `M${outX(bcx)} ${acy}H${inX(acx)}`);
  if (route === 'line') return down(outY(bcy), inY(acy), `M${acx} ${outY(bcy)}V${inY(acy)}`);
  if (route === 'hv') return across(outX(bcx), bcx, `M${outX(bcx)} ${acy}H${bcx}V${inY(acy)}`);
  return down(outY(bcy), bcy, `M${acx} ${outY(bcy)}V${bcy}H${inX(acx)}`);
}

// One layout of the routed flow: each box's rectangle and each arrow's path. Every box is at least as wide as the
// widest title (or second line, which only `full` and `wide` show) plus the page's 20 px of room, and every column gap
// as wide as the widest label on an arrow that starts across one, so no title shrinks and no label hides behind a box
// at any width the page draws the layout. A label that still lands on a box is a problem naming the arrow, its line and
// the layout.
function place(flow, name, problems) {
  const { bh, gy, title, label, flip } = GEOM[name];
  const spot = (b) => (flip ? { col: b.row, row: b.col } : b);
  const turn = (route) => (flip ? ({ hv: 'vh', vh: 'hv' }[route] ?? route) : route);
  const byId = new Map(flow.boxes.map((b) => [b.id, b]));
  const across = flow.edges.filter((e) => {
    const route = turn(e.route);
    return e.label && (route === 'hv' || (route === 'line' && spot(byId.get(e.from)).row === spot(byId.get(e.to)).row));
  });
  const text = (b) => Math.max(titleWidth(b.t, title), b.sub && !flip ? labelWidth(b.sub, label) : 0);
  const bw = Math.ceil(Math.max(GEOM[name].bw, ...flow.boxes.map((b) => text(b) + 20)));
  const gx = Math.ceil(Math.max(GEOM[name].gx, ...across.map((e) => labelWidth(e.label, label) + 2 * (HALO + PAD) + GAP)));
  const n = {};
  for (const b of flow.boxes) {
    const { col, row } = spot(b);
    const [w, h] = b.id === 'you' ? [Math.min(140, bw), Math.round(bh * 0.56)] : [bw, bh];
    n[b.id] = [(col - 1) * (bw + gx) + (bw - w) / 2, TOP + (row - 1) * (bh + gy) + (bh - h) / 2, w, h];
  }
  const e = flow.edges.map((edge) => arrowShape(n[edge.from], n[edge.to], turn(edge.route)));
  flow.edges.forEach((edge, i) => {
    if (!edge.label) return;
    const [x, y, w, h] = labelBox(edge.label, e[i].label, label);
    const hit = flow.boxes.find(({ id }) => {
      const [bx, by, bw2, bh2] = n[id];
      return x < bx + bw2 && bx < x + w && y < by + bh2 && by < y + h;
    });
    if (hit) problems.push(`${PLAN}:${edge.line}: arrow ${edge.from} -> ${edge.to}: its label overlaps box ${hit.id} in the ${name} layout`);
  });
  const cols = Math.max(...flow.boxes.map((b) => spot(b).col));
  const rows = Math.max(...flow.boxes.map((b) => spot(b).row));
  return { W: cols * bw + (cols - 1) * gx, H: TOP + rows * bh + (rows - 1) * gy + 8, n, e };
}
```

Then `pageData` routes the arrows, lays the three layouts out once every arrow has a route (the label check needs them), and throws after that, so a failed render returns nothing:

```js
export function pageData(spec, plan, { gate }) {
  if (gate !== 1 && gate !== 2) throw new Error(`the gate is 1 or 2, not ${gate}`);
  const problems = [];
  const s = readSpec(spec, problems);
  const design = readDesign(plan, problems);
  routeArrows(design.flow, problems);
  const { boxes, edges, stages } = design.flow;
  const name = (id) => {
    const b = boxes.find((x) => x.id === id);
    return b?.gone ? `${b.t} (gone)` : b?.t;
  };
  const aria = `Flow. ${edges.map((e) => `${name(e.from)} ${e.label ?? 'to'} ${name(e.to)}`).join('. ')}.`;
  const data = {
    gate, ...s, mustNotChange: design.mustNotChange, dec: design.dec, files: design.files,
    graph: { boxes, edges, stages: stages.map((x) => x.caption), aria },
  };
  // the label check needs every arrow routed; until then the routing problems stand alone
  if (boxes.length && edges.every((e) => e.route))
    data.graph.layouts = Object.fromEntries(Object.keys(GEOM).map((n) => [n, place(design.flow, n, problems)]));
  if (problems.length) throw new Error(problems.join('\n'));
  return data;
}
```

- [ ] **Step 4: Run the tests to see them pass**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git add plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git commit -m "Lay the gate page's graph out on its grid and fail an arrow through a box"
```

### Task 11: Check the page against the documents and the repository

**Does:** Fails the render when the page would leave out a requirement, goal, decision or must-not-change row, or when the Design section names a file that doesn't exist (or a new one, or a moved file's new path, that already does).
**Delivers:** R9, R13
**Depends on:** Task 10
**Adds:** `checkPath`, `checkPaths`, `checkDrift` and the wiring kinds `KINDS` in gate-page.mjs; a required `root` option on `pageData`; test helpers `rootFor` and `lineOf`
**Size:** ~195

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  drift check (R9) and in-process path checks (R13)
    + checkPath  one path against the repository
    + checkPaths  every wiring row and files-fence path, and a move's new path
    + checkDrift  every id and must-not-change row (where plus what) the documents give has its line in the page's data, once; every wiring row has a known kind
    ~ pageData  takes root; runs both checks before it throws
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  drift and missing-path cases; fixture root
```

**Interfaces:**

- Consumes: `readDesign`'s `rows` and `entries`, `readSpec`'s result, `sections` and `doc` from Task 8.
- Produces: `pageData(spec, plan, { gate, root })`, where `root` is the folder that paths resolve against (the CLI passes the working directory). `checkPath(problems, root, at, path, isNew, lines = [])` is reused by Task 13 for task files. Its messages are `<at>: <path> does not exist`, `<at>: <path> already exists`, `<at>: <path> has no line <n> (it has <count>)` and `<at>: <path> is not a path in the repository`. A `>` line's new path is checked as new, so a move whose destination already exists fails with `<at>: <path> already exists`. The drift messages are `<file>:<line>: <id> has no line on the page`, `<file>:<line>: <id> is already on line <n>` (for a must-not-change row, `<id>` is its `where`) and `plan.md:<line>: "<kind>" is not a wiring kind (entry point, call site, module touched, must not change, new file)`.

The drift check finds each id a second time, line by line, without the section parser and with patterns looser than the parsers': an R, G or D id at the start of a bullet, bold or not and with or without punctuation after it, and a table row whose first cell is `must not change` in any case or with hyphens. It then requires that id in the page's data, so an item the parser skips (a requirement under `### P3`, `- **G1** …`, `- R3 …`, `- **R3.** …`, `| Must not change |`) fails the render instead of vanishing from the page. A repeated R, G or D id fails too, and so does a wiring row whose kind is not one of the five, which would otherwise hide a must-not-change row behind a typo. A must-not-change row is keyed on its `where` and its `what` together: two rows citing one line are two rows and both pass, and only the same row given twice fails.

- [ ] **Step 1: Point the tests at a fixture repository, and write the failing tests**

In `gate-page.test.mjs`, extend the imports to `import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';`, `import { tmpdir } from 'node:os';` and `import { dirname, join } from 'node:path';`. Then put `rootFor`, the new `const data` and `lineOf` below in place of Task 8's `const data = …` line, at the top of the file right after `const PLAN = …`, so every test below reads `data` after it is declared; append the three tests at the end of the file:

```js
// A temporary repository holding, 2000 lines each, every file the plan's Design section names as existing: wiring rows
// other than `new file` and `upstream` ones, and the files fence's `~`, `-` and `>` sources. The path checks then pass on
// the fixture whatever the real tree holds by now.
function rootFor(plan) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-page-'));
  const paths = [...plan.matchAll(/^\| ([a-z ]+?) +\| `([^`]+)`/gm)]
    .filter(([, kind, where]) => kind !== 'new file' && !where.startsWith('upstream '))
    .map(([, , where]) => where.split(':')[0]);
  const block = plan.match(/^```files\n([\s\S]*?)^```$/m)?.[1] ?? '';
  paths.push(...[...block.matchAll(/^[~>-] (\S+)/gm)].map((m) => m[1]));
  for (const path of paths) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), 'x\n'.repeat(2000));
  }
  return dir;
}
const data = (spec, plan) => pageData(spec, plan, { gate: 1, root: rootFor(plan) });
const lineOf = (text, needle) => text.split('\n').findIndex((l) => l.includes(needle)) + 1;

test('a requirement or goal the page would leave out fails the render and names it', () => {
  const spec = `${SPEC.trimEnd()}\n\n### P3\n\n- **R18** A wish for later.\n  - Given a, when b, then c.\n`.replace(
    '## Non-goals\n\n',
    '## Non-goals\n\n- G5 A goal filed under the non-goals.\n',
  );
  assert.throws(
    () => data(spec, PLAN),
    (e) => {
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '**R18**')}: R18 has no line on the page$`, 'm'));
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '- G5')}: G5 has no line on the page$`, 'm'));
      return true;
    },
  );
});

test('a missing path, a line past its file end or a new path that exists fails with its plan.md line', () => {
  const root = rootFor(PLAN);
  const plan = PLAN.replace('`plugins/flows/steps/state.toml:7`', '`plugins/flows/steps/no-such.toml:7`');
  mkdirSync(join(root, 'plugins/flows/skills/diagrams/scripts'), { recursive: true });
  writeFileSync(join(root, 'plugins/flows/skills/diagrams/scripts/gate-page.mjs'), '');
  writeFileSync(join(root, 'plugins/flows/steps/gate.toml'), 'one\ntwo\n');
  assert.throws(
    () => pageData(SPEC, plan, { gate: 1, root }),
    (e) => {
      const at = (needle) => `^plan\\.md:${lineOf(plan, needle)}: `;
      assert.match(e.message, new RegExp(`${at('no-such.toml')}plugins/flows/steps/no-such\\.toml does not exist$`, 'm'));
      assert.match(e.message, new RegExp(`${at('| new file')}\\S+/gate-page\\.mjs already exists$`, 'm'));
      assert.match(e.message, new RegExp(`${at('+ plugins/flows/skills/diagrams/scripts/gate-page.mjs')}\\S+ already exists$`, 'm'));
      assert.match(e.message, /^plan\.md:\d+: plugins\/flows\/steps\/gate\.toml has no line 18 \(it has 2\)$/m);
      return true;
    },
  );
});

test('an id written in another shape, a repeated id and an unknown wiring kind each fail the render', () => {
  const spec = SPEC.replace('- G2 ', '- **G2** ').replace('- **R3** ', '- R3 ');
  const row = '| must not change | `plugins/flows/steps/state.toml:7`';
  let [plan] = withLine(PLAN, row, '| Must not change | `a.txt:1` | x | R4 |');
  [plan] = withLine(plan, row, '| entry pont | `a.txt:1` | x | R1 |');
  [plan] = withLine(plan, '- **D17**', '- **D3** Asked twice? → Yes.');
  assert.throws(
    () => data(spec, plan),
    (e) => {
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '- **G2**')}: G2 has no line on the page$`, 'm'));
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '- R3 ')}: R3 has no line on the page$`, 'm'));
      assert.match(e.message, new RegExp(`^plan\\.md:${lineOf(plan, '| Must not change')}: a\\.txt:1 has no line on the page$`, 'm'));
      assert.match(e.message, new RegExp(`^plan\\.md:${lineOf(plan, '| entry pont')}: "entry pont" is not a wiring kind`, 'm'));
      assert.match(e.message, new RegExp(`^plan\\.md:${lineOf(plan, 'Asked twice')}: D3 is already on line ${lineOf(plan, '- **D3** ')}$`, 'm'));
      return true;
    },
  );
});

test('two must-not-change rows citing one line both pass, and the same row given twice fails', () => {
  const row = '| must not change | `plugins/flows/steps/state.toml:7`';
  const [plan] = withLine(PLAN, row, `${row} | Another rule on that line. | R3 |`);
  assert.deepEqual(
    data(SPEC, plan).mustNotChange.filter((m) => m.where.endsWith('state.toml:7')).map((m) => m.what.split(' ')[0]),
    ['`phase:`', 'Another'],
  );
  const [twice] = withLine(PLAN, row, PLAN.split('\n').find((l) => l.startsWith(row)));
  const at = lineOf(PLAN, row);
  assert.throws(() => data(SPEC, twice), {
    message: new RegExp(`^plan\\.md:${at + 1}: plugins/flows/steps/state\\.toml:7 is already on line ${at}$`, 'm'),
  });
});

test("a move whose new path already exists fails with its plan.md line", () => {
  const root = rootFor(PLAN);
  mkdirSync(join(root, 'plugins/flows/scripts'), { recursive: true });
  writeFileSync(join(root, 'plugins/flows/scripts/glance.mjs'), '');
  const at = lineOf(PLAN, '> plugins/flows/skills/build-feature/scripts/glance.mjs');
  assert.throws(() => pageData(SPEC, PLAN, { gate: 1, root }), {
    message: new RegExp(`^plan\\.md:${at}: plugins/flows/scripts/glance\\.mjs already exists$`, 'm'),
  });
});
```

The upstream row (the fixture's line 69, `upstream knowledge-work-plugins@0f94653 …`) is skipped by design. The fixture passing the earlier tests shows this.

- [ ] **Step 2: Run them to see them fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: the five new tests FAIL (nothing throws, and the doubled state.toml:7 row is not on the page twice).

- [ ] **Step 3: Add the checks to gate-page.mjs**

Add `import { existsSync, readFileSync, statSync } from 'node:fs';` and `import { isAbsolute, join } from 'node:path';`.

```js
// One path against the repository at `root`: a new one must not exist yet; any other must, with every line cited.
function checkPath(problems, root, at, path, isNew, lines = []) {
  if (isAbsolute(path) || path.split('/').includes('..')) {
    problems.push(`${at}: ${path} is not a path in the repository`);
    return;
  }
  const file = join(root, path);
  if (isNew) {
    if (existsSync(file)) problems.push(`${at}: ${path} already exists`);
    return;
  }
  if (!existsSync(file)) {
    problems.push(`${at}: ${path} does not exist`);
    return;
  }
  const last = Math.max(0, ...lines);
  if (!last || !statSync(file).isFile()) return;
  const text = readFileSync(file, 'utf8');
  const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  if (last > count) problems.push(`${at}: ${path} has no line ${last} (it has ${count})`);
}

// R13: each wiring row's path, with the lines it cites, and each files-fence path exist; a `new file` row, a `+` line
// and a `>` line's new path name one that doesn't yet. A row about another repository (`upstream <repo>@<sha> <path>`)
// is not checked.
function checkPaths({ rows, entries }, root, problems) {
  for (const row of rows) {
    if (row.where.startsWith('upstream ')) continue;
    const m = row.where.match(/^([^\s:]+)(?::(\d[\d,-]*))?$/);
    if (!m) problems.push(`${PLAN}:${row.line}: "${row.where}" is not a path or path:line`);
    else {
      const lines = (m[2] ?? '').split(/[,-]/).filter(Boolean).map(Number);
      checkPath(problems, root, `${PLAN}:${row.line}`, m[1], row.kind === 'new file', lines);
    }
  }
  for (const e of entries) {
    checkPath(problems, root, `${PLAN}:${e.line}`, e.from ?? e.path, e.marker === '+');
    if (e.marker === '>') checkPath(problems, root, `${PLAN}:${e.line}`, e.path, true);
  }
}

// The wiring map's kinds; a row of any other kind fails the render (a misspelt `must not change` would vanish).
const KINDS = ['entry point', 'call site', 'module touched', 'must not change', 'new file'];

// R9: each requirement, goal, decision and must-not-change row, found again line by line with patterns looser than
// the parsers' (bold or not, any case), must have its line in the page's data, so an item the parser skipped fails the
// render instead of vanishing. A repeated id and a wiring row of an unknown kind fail too. A must-not-change row is
// keyed on its where and what, so two rows citing one line are two rows; its message names the where.
function checkDrift(spec, plan, data, rows, problems) {
  const design = sections(doc(plan), 2).get('Design') ?? { lines: [], at: 1 };
  // each match as [key, name, line]
  const find = ({ lines, at }, re, key = (m) => [m[1], m[1]]) =>
    lines.flatMap((l, i) => {
      const m = l.match(re);
      return m ? [[...key(m), at + i]] : [];
    });
  const must = /^\|\s*must[\s-]*not[\s-]*change\s*\|\s*`?([^`|]*?)`?\s*\|((?:[^|\\]|\\.)*)\|/i;
  const whereWhat = (m) => [`${m[1]} ${plain(m[2].trim().replace(/\\\|/g, '|'))}`, m[1]];
  const id = (letter) => new RegExp(`^\\s*[-*]\\s+(?:\\*\\*)?(${letter}\\d+)\\b`);
  const checks = [
    [SPEC, find(doc(spec), id('R')), data.req.map((r) => r.id)],
    [PLAN, find(design, id('D')), data.dec.map((d) => d.id)],
    [PLAN, find(design, must, whereWhat), data.mustNotChange.map((m) => `${m.where} ${m.what}`)],
  ];
  if (data.gate === 1) checks.push([SPEC, find(doc(spec), id('G')), data.goals.map((g) => g.id)]);
  for (const [file, found, shown] of checks) {
    const first = new Map();
    for (const [key, name, line] of found) {
      if (!shown.includes(key)) problems.push(`${file}:${line}: ${name} has no line on the page`);
      else if (first.has(key)) problems.push(`${file}:${line}: ${name} is already on line ${first.get(key)}`);
      if (!first.has(key)) first.set(key, line);
    }
  }
  for (const row of rows)
    if (!KINDS.includes(row.kind))
      problems.push(`${PLAN}:${row.line}: "${row.kind}" is not a wiring kind (${KINDS.join(', ')})`);
}
```

Then give `pageData` its final shape, so that both checks run before the throw:

```js
export function pageData(spec, plan, { gate, root }) {
  if (gate !== 1 && gate !== 2) throw new Error(`the gate is 1 or 2, not ${gate}`);
  const problems = [];
  const s = readSpec(spec, problems);
  const design = readDesign(plan, problems);
  routeArrows(design.flow, problems);
  checkPaths(design, root, problems);
  const { boxes, edges, stages } = design.flow;
  const name = (id) => {
    const b = boxes.find((x) => x.id === id);
    return b?.gone ? `${b.t} (gone)` : b?.t;
  };
  const aria = `Flow. ${edges.map((e) => `${name(e.from)} ${e.label ?? 'to'} ${name(e.to)}`).join('. ')}.`;
  const data = {
    gate, ...s, mustNotChange: design.mustNotChange, dec: design.dec, files: design.files,
    graph: { boxes, edges, stages: stages.map((x) => x.caption), aria },
  };
  checkDrift(spec, plan, data, design.rows, problems);
  // the label check needs every arrow routed; until then the routing problems stand alone
  if (boxes.length && edges.every((e) => e.route))
    data.graph.layouts = Object.fromEntries(Object.keys(GEOM).map((n) => [n, place(design.flow, n, problems)]));
  if (problems.length) throw new Error(problems.join('\n'));
  return data;
}
```

- [ ] **Step 4: Run the tests to see them pass**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: PASS, 13 tests.

- [ ] **Step 5: Commit**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git add plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git commit -m "Fail the gate page on drift from the documents and on missing paths"
```

### Task 12: Write the gate page as one self-contained HTML file

**Does:** Turns the checked data into the locked gate-v7 page: the flow graph with its stage player, then what you get, what must not change and what is decided, readable on a phone. A command writes it to a file, and nothing is loaded from outside the file.
**Delivers:** R8, R12, R17
**Depends on:** Task 11
**Adds:** `gatePage(spec, plan, { gate, root })` and `run(args)` exported from gate-page.mjs; the CLI `node gate-page.mjs <1|2> <spec.md> <plan.md> <out.html>`; constants `CSS` and `BODY`, and the browser-side `client(DATA)` function; test helpers `dom(html, plot)` and `moduleGraph(file)`; a skill scan of the finished script (a scoped scanner entry only if it reports a benign finding)
**Size:** ~650

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  the page (styles, markup, browser script) and the CLI that writes it
    + gatePage  the page's HTML, data as JSON beside it
    + run  the CLI: writes the page, or nothing with one line per problem
    + client  the page's drawing and reading script, run in the browser only
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  page, open-decision, R12 (module graph) and CLI cases; jsdom render
```

**Interfaces:**

- Consumes: `pageData` from Task 11.
- Produces: `gatePage(spec: string, plan: string, { gate: 1 | 2, root: string }): string` (throws `pageData`'s Error). `run(args: string[]): { code: 0 | 1 | 2 | 3, out: string }`: 0 means `wrote <out>`, 1 means one line per document problem, 2 means usage, and 3 means a document could not be read or the page could not be written. On 1, 2 and 3 the output path is left as it was: the page goes to a temporary file beside it and is renamed over it only once written. It creates the output's folder when missing, and resolves the documents and `root` against `process.cwd()`. The page holds its data in `<script type="application/json" id="data">` with every `<` written as `\u003c`.

The page is built from `docs/features/design-feature/mocks/gate-v7.html`. `client` is a real function in gate-page.mjs, written into the page as `(${client})(JSON.parse(document.getElementById('data').textContent))`. It must not use anything from the module's scope, because it runs only in the browser. The mock lives in this run's folder, which goes once the run is done, so no comment or commit message in the shipped file names it: comments describe the page itself.

- [ ] **Step 1: Write the failing tests**

Add `import { JSDOM } from 'jsdom';` (root devDependency, as `render.test.mjs:7` uses it) and `existsSync` and `readdirSync` to the `node:fs` import. Change the gate-page import to `import { gatePage, pageData, run } from '../scripts/gate-page.mjs';`, add `const SKILL = join(import.meta.dirname, '..');`, and append:

```js
// The page as a browser builds it: jsdom runs its script, with the resize observer stubbed and every text 10 wide.
// Given a plot width, the graph's area is that wide (the svg as wide as its inline width, else the plot), and a box's
// text measures its estimate at the drawn scale: a title 0.64 em of its layout's size, a second line 0.61 em of 12 px.
function dom(html, plot) {
  const errors = [];
  const { document } = new JSDOM(html, {
    runScripts: 'dangerously',
    beforeParse(window) {
      window.addEventListener('error', (e) => errors.push(e.message));
      window.ResizeObserver = class {
        observe() {}
      };
      window.SVGElement.prototype.getComputedTextLength = () => 10;
      if (!plot) return;
      window.Element.prototype.getBoundingClientRect = function () {
        const width = this.id === 'g' ? parseFloat(this.style.width) || plot : this.id === 'plot' ? plot : 0;
        return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, width, height: 0 };
      };
      window.SVGElement.prototype.getComputedTextLength = function () {
        const svg = this.ownerSVGElement;
        const px = { 'is-full': 18.5, 'is-wide': 16, 'is-col': 13.5 }[svg.getAttribute('class')];
        const em = this.classList.contains('s') ? 0.61 * 12 : 0.64 * px;
        return this.textContent.length * em * Number(svg.style.getPropertyValue('--k'));
      };
    },
  }).window;
  assert.deepEqual(errors, []);
  return document;
}
const page = (spec, plan, gate = 1) => gatePage(spec, plan, { gate, root: rootFor(plan) });

test('the Gate 1 page draws every box and arrow and gives each section its lines', () => {
  const document = dom(page(SPEC, PLAN));
  assert.equal(document.querySelectorAll('#g .node').length, 9);
  assert.equal(document.querySelectorAll('#g .edge').length, 9);
  assert.deepEqual(
    [...document.querySelectorAll('#doc h2')].map((h) => h.textContent),
    ['Goals and non-goals', 'What you get', 'Must not change', 'Decided', 'Files'],
  );
  assert.equal(document.querySelectorAll('#doc .req').length, 17);
  assert.equal(document.querySelectorAll('#doc .pr.dec').length, 21);
  assert.equal(document.querySelector('#inchat'), null, 'nothing is open, so nothing is asked in chat');
});

test('an open decision is counted as asked in chat and left out of Decided', () => {
  const plan = PLAN.replace(/^(- \*\*D12\*\* [^\n]*?) → [^\n]*$/m, '$1');
  assert.equal(pageData(SPEC, plan, { gate: 1, root: rootFor(plan) }).dec.find((d) => d.id === 'D12').a, null);
  const document = dom(page(SPEC, plan));
  assert.equal(document.querySelector('#inchat').textContent, '1 decision is asked in chat');
  assert.equal(document.querySelectorAll('#doc .pr.dec').length, 20);
  assert.ok(![...document.querySelectorAll('#doc .pr.dec')].some((d) => d.textContent.includes('D12')));
});

test('the page carries exactly the checked data, and no text in the documents can close its script', () => {
  const html = page(SPEC, PLAN);
  const embedded = JSON.parse(html.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]);
  assert.deepEqual(embedded, JSON.parse(JSON.stringify(pageData(SPEC, PLAN, { gate: 1, root: rootFor(PLAN) }))));
  const hostile = SPEC.replace('## Summary\n\n', '## Summary\n\n</script><b>x</b> ');
  assert.equal(page(hostile, PLAN).split('</script>').length, 3);
});

// Every module the gate page loads, followed through its relative imports, with the specifiers each one imports.
// R12 is about what runs when the script is loaded, so the check covers the whole graph, not gate-page.mjs alone.
function moduleGraph(file, seen = new Map()) {
  if (seen.has(file)) return seen;
  const source = readFileSync(file, 'utf8');
  const from = /^\s*(?:import|export)\b[^;'"]*?\bfrom\s*'([^']+)'|^\s*import\s*'([^']+)'|\bimport\(\s*'([^']+)'/gm;
  const specs = [...source.matchAll(from)].map((m) => m[1] ?? m[2] ?? m[3]);
  seen.set(file, specs);
  for (const spec of specs) if (spec.startsWith('.')) moduleGraph(join(dirname(file), spec), seen);
  return seen;
}

test('the page loads nothing from outside, and nothing the script loads can start a process or needs npm', () => {
  const html = page(SPEC, PLAN);
  assert.doesNotMatch(html, /<link|<script[^>]*\ssrc=|<img|<iframe|@import|@font-face|url\(\s*['"]?(?!#)/i);
  assert.deepEqual(html.match(/https?:\/\/[^\s'"`)]+/g), ['http://www.w3.org/2000/svg']);
  const graph = moduleGraph(join(SKILL, 'scripts', 'gate-page.mjs'));
  const specs = [...graph.values()].flat();
  assert.deepEqual(specs.filter((s) => !s.startsWith('.') && !s.startsWith('node:')), [], 'no npm package');
  assert.ok(!specs.includes('node:child_process'), 'no module the page loads imports node:child_process');
  for (const file of graph.keys()) assert.doesNotMatch(file, /[/\\](check|render|parse|outline)\.mjs$/);
  assert.ok(graph.size > 1, 'the walk followed gate-page.mjs into files-block.mjs');
});

test('at any window width the graph is drawn at most one layout unit to a pixel: no label on a box, no title shrunk', () => {
  const html = page(SPEC, PLAN);
  const { layouts } = JSON.parse(html.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]).graph;
  const seen = [];
  // a phone, a tablet, a laptop, and the widest plot the page gives (1600 px less its padding)
  for (const plot of [358, 900, 1300, 1424]) {
    const svg = dom(html, plot).querySelector('#g');
    const name = svg.getAttribute('class').slice(3);
    const k = Number(svg.style.getPropertyValue('--k'));
    seen.push(name);
    assert.ok(k <= 1, `${plot} px: ${name} is drawn at ${k} units a pixel`);
    const px = (name === 'col' ? 10.5 : 12) * k;
    const halo = 3 * k;
    const boxes = [...svg.querySelectorAll('.node')].map((g) => {
      const [x, y] = g.getAttribute('transform').match(/[\d.]+/g).map(Number);
      return [x, y, ...layouts[name].n[g.dataset.id].slice(2), g.dataset.id];
    });
    for (const t of svg.querySelectorAll('.elab')) {
      const w = t.textContent.length * 0.61 * px;
      const x = Number(t.getAttribute('x')) - (t.getAttribute('text-anchor') === 'middle' ? w / 2 : 0) - halo;
      const y = Number(t.getAttribute('y')) - 0.8 * px - halo;
      const [W, H] = [w + 2 * halo, 1.05 * px + 2 * halo];
      const on = boxes.find(([bx, by, bw, bh]) => x < bx + bw && bx < x + W && y < by + bh && by < y + H);
      assert.equal(on, undefined, `${plot} px: the label ${t.textContent} sits on box ${on?.[4]}`);
    }
    const shrunk = [...svg.querySelectorAll('.node .t, .node .s')].filter((t) => t.style.fontSize);
    assert.deepEqual(shrunk.map((t) => t.textContent), [], `${plot} px`);
  }
  assert.deepEqual(seen, ['col', 'col', 'wide', 'full']);
});

test('the CLI writes the page from the working directory; on a problem it writes nothing and exits 1, 2 or 3', () => {
  const dir = rootFor(PLAN);
  writeFileSync(join(dir, 'spec.md'), SPEC);
  writeFileSync(join(dir, 'plan.md'), PLAN);
  writeFileSync(join(dir, 'bad.md'), withLine(PLAN, 'shared -> impl', 'you -> wiring')[0]);
  const cwd = process.cwd();
  process.chdir(dir);
  try {
    assert.deepEqual(run(['1', 'spec.md', 'plan.md', 'gate-1.html']), { code: 0, out: 'wrote gate-1.html' });
    assert.match(readFileSync('gate-1.html', 'utf8'), /^<!doctype html>/);
    const bad = run(['1', 'spec.md', 'bad.md', 'bad.html']);
    assert.equal(bad.code, 1);
    assert.match(bad.out, /arrow you -> wiring crosses box design/);
    assert.equal(existsSync('bad.html'), false);
    assert.equal(run(['3', 'spec.md', 'plan.md', 'x.html']).code, 2);
    const missing = run(['1', 'spec.md', 'no-such.md', 'x.html']);
    assert.equal(missing.code, 3, 'a file that cannot be read is not a document problem');
    assert.match(missing.out, /no-such\.md/);
    assert.deepEqual(run(['1', 'spec.md', 'plan.md', 'out/sub/gate-1.html']), { code: 0, out: 'wrote out/sub/gate-1.html' });
    assert.deepEqual(readdirSync('out/sub'), ['gate-1.html'], 'the folder is made and no temporary file is left');
  } finally {
    process.chdir(cwd);
  }
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: the six new tests FAIL (`gatePage` and `run` are not exported).

- [ ] **Step 3: Add `CSS` and `BODY` from the mock**

- `const CSS`: mock :12-188 (`:root` through the reduced-motion rule) as a template string; it has no backtick or `${`. Change two things. After `.edge.is-moves` (:91), add `.edge.is-hot { stroke: var(--strong); marker-end: url(#ahs); }` and `.edge.is-new { stroke: var(--ok); marker-end: url(#ahn); }`. Inside `@media (max-width: 899px)` (:169-187), add `.plot { overflow-x: auto; }`, so that on a phone only the graph may scroll sideways (R17).
- `const BODY`: mock :192-212 (`<main class="wrap">` through `</main>`), unchanged.

- [ ] **Step 4: Add `client(DATA)` from the mock's script**

Its body is mock :296-486 without the DATA block (:217-293) and without the wrapping `{ }`, with these changes:

- Helpers :296-317 unchanged (`$`, `esc`, `fmt`, `gwt`, `nOf`, `h`, `NS`, `s`).
- Top :320-328: use `const G = DATA.graph;` and a gate line of `` `<b>Gate ${esc(DATA.gate)}</b><span class="sl">/</span>${esc(DATA.title)}` ``. Set `const openD = DATA.dec.filter((d) => d.a == null).length;`. When it is non-zero, set ``inchat.textContent = `${nOf(openD, 'decision')} ${openD === 1 ? 'is' : 'are'} asked in chat` ``; otherwise call `inchat.remove()` (there is no `askQ`). Use `$('#h1').innerHTML = fmt(DATA.summary);`, never raw HTML.
- `draw(name)` :336-396 reads the computed layout instead of the hand-laid one:

```js
  const gone = new Set(G.boxes.filter((b) => b.gone).map((b) => b.id));
  function draw(name) {
    layout = name;
    const L = G.layouts[name], col = name === 'col';
    // the phone layout keeps its own width and scrolls sideways where the screen is narrower; full and wide are picked
    // only on a plot at least their width (pick), so in every layout a unit is at most one screen pixel
    svg.style.width = col ? `${L.W}px` : '';
    const cw = svg.getBoundingClientRect().width || plot.clientWidth || L.W;
    const k = L.W / cw;
    svg.style.setProperty('--k', k.toFixed(4));
    svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
    svg.setAttribute('class', `is-${name}`);
    // mock :344-346 (ms, mk) unchanged
    svg.replaceChildren(s('defs', {}, mk('ah', '--line'), mk('ahf', '--faint'), mk('ahs', '--strong'), mk('ahn', '--ok')));
    G.edges.forEach((edge, i) => {
      const { d, label: [lx, ly, anchor], mid: [mx, my] } = L.e[i];
      // a gone arrow from a gone box is work that moves; from any other box, a call that goes away
      const cls = edge.gone ? (gone.has(edge.from) ? 'is-moves' : 'is-gone') : edge.hot ? 'is-hot' : edge.new ? 'is-new' : '';
      svg.append(s('path', { class: `edge ${cls}`, d, pathLength: edge.gone ? null : 1, 'data-s': edge.stage }));
      if (cls === 'is-gone') {
        const r = 4.5 * k;
        svg.append(s('path', { class: 'xm', d: `M${mx - r} ${my - r}l${2 * r} ${2 * r}M${mx + r} ${my - r}l${-2 * r} ${2 * r}`, 'data-s': edge.stage }));
      }
      if (edge.label) svg.append(s('text', { class: 'elab', x: lx, y: ly, 'text-anchor': anchor, 'data-s': edge.stage }, edge.label));
      if (!edge.gone) svg.append(s('circle', { class: 'tok', r: 3 * k, 'data-s': edge.stage, style: `offset-path: path('${d}')` }));
    });
    const ty = -8 * k, rx = 5 * k;
    for (const B of G.boxes) {
      const [x, y, w, hh] = L.n[B.id];
      const g = s('g', { class: 'node', transform: `translate(${x} ${y})`, 'data-s': B.stage, 'data-id': B.id });
      if (B.id === 'you') {
        g.classList.add('is-you');
        g.append(s('rect', { class: 'sh', width: w, height: hh, rx: hh / 2 }), s('text', { class: 't', x: w / 2, y: hh / 2 }, B.t));
      } else {
        // mock :370-383 with B from G.boxes: the cylinder for B.db, else the rect; the title, and B.sub when !col
        const tag = B.gone ? 'gone' : B.new ? 'new' : null;
        if (tag) g.append(s('text', { class: `tag ${tag}`, x: 0, y: ty }, tag.toUpperCase()));
        if (B.key) g.classList.add('is-key');
        if (B.gone) {
          g.classList.add('is-gone');
          g.append(s('title', {}, `Gone: ${B.t}${B.sub ? `, ${B.sub}` : ''}`));
        }
      }
      svg.append(g);
    }
    // mock :389-394, looping over G.boxes with w = L.n[B.id][2]
    showStage(stage, true);
  }
```

- `pick` (:397): `(wd) => (wd >= G.layouts.full.W ? 'full' : wd >= G.layouts.wide.W ? 'wide' : 'col')`, in place of the mock's 1100 and 600 px breakpoints, so a layout is never drawn narrower than its own width.
- Player :399-431, with the mock's steps read as stages (`step` becomes `stage`, `showStep` becomes `showStage`): `const STAGES = G.stages, NSTAGE = STAGES.length;` (no `REQT`). After the ticks line (:403), add `if (!NSTAGE) $('#player').hidden = true;`. The caption (:416-417) becomes `` cap.innerHTML = `<span class="n">${k}/${NSTAGE}</span>${fmt(STAGES[k - 1])}`; `` (stages carry no requirement id).
- Reading part :433-478, with field names changed:
  - Goals (:440-442): `DATA.goals.map((g) => li(g.id, fmt(g.t)))`.
  - Requirements (:445-458): `(groups[r.p] ||= []).push(r)` and `({ id, t, ac }, i)`.
  - Must (:465-467): `DATA.mustNotChange` and `({ where: w, what })`.
  - Decided (:468-472): `DATA.dec.filter((d) => d.a != null)` and `({ id, q, a })`.
  - Footer (:474-477): `const F = DATA.files;`, without the `.foot` paragraph.
- Start :481-486 unchanged.

- [ ] **Step 5: Add `gatePage`, `run` and the CLI entry**

Change the fs import to `import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';`, the path import to `import { dirname, isAbsolute, join } from 'node:path';`, and add `import { fileURLToPath } from 'node:url';`.

```js
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The page: its styles and markup, its data as JSON (each `<` escaped, so no text closes the script) and the browser script.
export function gatePage(spec, plan, options) {
  const data = pageData(spec, plan, options);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gate ${data.gate} · ${esc(data.title)}</title>
<style>${CSS}</style>
</head>
<body>
${BODY}
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script>(${client})(JSON.parse(document.getElementById('data').textContent));</script>
</body>
</html>
`;
}

const USAGE = 'usage: node gate-page.mjs <1|2> <spec.md> <plan.md> <out.html>';

// The CLI, run from the repository root: writes the page, or nothing with one line per document problem (1) or the
// read or write error (3). The page is renamed into place only once written, so a failed run leaves no half page.
export function run([gate, spec, plan, out, ...rest]) {
  if (!['1', '2'].includes(gate) || !out || rest.length) return { code: 2, out: USAGE };
  let texts;
  try {
    texts = [readFileSync(spec, 'utf8'), readFileSync(plan, 'utf8')];
  } catch (e) {
    return { code: 3, out: e.message };
  }
  let html;
  try {
    html = gatePage(...texts, { gate: Number(gate), root: process.cwd() });
  } catch (e) {
    return { code: 1, out: e.message };
  }
  const tmp = `${out}.${process.pid}.tmp`;
  try {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(tmp, html);
    renameSync(tmp, out);
    return { code: 0, out: `wrote ${out}` };
  } catch (e) {
    rmSync(tmp, { force: true });
    return { code: 3, out: e.message };
  }
}

// realpath: run through a symlinked folder, argv[1] keeps the link while import.meta.url resolves it.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { code, out } = run(process.argv.slice(2));
  (code ? console.error : console.log)(out);
  process.exit(code);
}
```

Also update the file's header comment so it names the CLI line.

- [ ] **Step 6: Run the tests to see them pass**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: PASS, 19 tests.

- [ ] **Step 7: Scan the finished script with the pinned skill-scanner (offline)**

gate-page.mjs is complete now, so scan its skill before anything else builds on it. pipx is missing here, and uv's cache holds cisco-ai-skill-scanner 2.3.2 (Task 2 Step 9 used it).

Run: `timeout 600 nix develop --command uvx --offline --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all plugins/flows/skills/diagrams --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
Expected: exit 0, and no finding on `scripts/gate-page.mjs`, `scripts/files-block.mjs` or `tests/gate-page.test.mjs`. On an assembly of this plan's Tasks 2-13 code (2026-12-02, `scan --format json`) it reported none on them, so the escaping test's `</script>` input needs no suppression; it reported a medium `FILE_MAGIC_MISMATCH` on each `.txt` fixture and a low `UNDECLARED_NETWORK_DESTINATION` on spec.txt, below the fail level. If uvx reports a cache miss, the scan needs network: record it in flow.md as not checked, never as passed (Task 24 Step 7 runs it again).

If it reports a finding on one of those three files, read it. A real problem is fixed in the code and the scan rerun. A finding judged benign gets a scoped entry in `.github/skill-scanner.yaml`, beside the other diagrams entries: its `rule_id`, `skills: [diagrams]`, `paths:` naming only that file, and a `reason` saying why it is safe; then rerun the scan. A high or critical finding is never suppressed without the user. Only then does Step 9 commit `.github/skill-scanner.yaml` too.

- [ ] **Step 8: Look at the page (R17, and against the reference)**

The fixture's paths name files that earlier tasks have since moved, so build the page from a scratch worktree of the base commit. ADR 0019 is not committed there, so copy it in:

```bash
BASE="<scratchpad>/gate-base-$(date +%s)-$$"
git worktree add --detach "$BASE" af99638e
cp docs/adr/0019-design-runs-stop-at-the-plan.md "$BASE/docs/adr/"
(cd "$BASE" && timeout 120 nix shell nixpkgs#nodejs_24 --command node "$OLDPWD/plugins/flows/skills/diagrams/scripts/gate-page.mjs" 1 "$OLDPWD/docs/features/design-feature/spec.md" "$OLDPWD/docs/features/design-feature/plan.md" "<scratchpad>/gate-1.html")
git worktree remove --force "$BASE"
```

`BASE` is a new folder name each time, so a `base` folder an earlier run left in the scratchpad never blocks `git worktree add`.

Expected: `wrote <scratchpad>/gate-1.html`. Open it next to `docs/features/design-feature/gate-1.html` at 1440 px (light and dark) and at 390 px. Look at the top, scroll through, and check the end. Expected:

- The same sections and text as the reference.
- A graph on the grid with no arrow through a box and no arrow label behind a box (its spacing may differ from the hand-laid one).
- At 1440 px the graph is the `wide` layout (1206 units on a 1296 px plot), its titles at full size.
- At 390 px nothing scrolls sideways except the graph, which keeps its text at full size and scrolls sideways (this run's graph is 590 units wide there).
- The stage player walks stages 1-5.

Record what you saw in flow.md under **Deviations** only when it differs from this. Known differences from gate-1.html: spacing comes from the grid; the layout changes where the graph stops fitting, not at fixed widths, so a window narrower than the `wide` layout (this run: below about 1340 px) shows the phone layout at its own size; the phone layout is the grid turned on its side; an arrow flagged `new` is green (the mock's colour key); stage captions carry no requirement id.

- [ ] **Step 9: Commit**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git add plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git commit -m "Write the gate page as one self-contained HTML file"
```

Add `.github/skill-scanner.yaml` to both lines only when Step 7 added an entry to it.

### Task 13: Show the plan's tasks at Gate 2

**Does:** At Gate 2 the page also lists the tasks in build order, which requirements each one delivers (marking any requirement no task delivers), and every file once with the tasks that touch it (marking any file the Design section's Files fence doesn't list); a moved file is the Delete of its old path and the Create of its new one, as the plan lists it. It fails on a modified or deleted task file that is missing, or a created file that already exists.
**Delivers:** R8, R13
**Depends on:** Task 12, Task 3
**Adds:** `readTasks(text, req, entries, root, problems)` in gate-page.mjs; `data.tasks = { list, cover, files }` when `gate` is 2; the glance import; `MARKER` added to the files-block.mjs import; CSS `.miss` and `.mk`
**Size:** ~200

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  the plan's tasks on the Gate 2 page
    + readTasks  tasks in build order, requirement coverage, files with task ids and whether the Design lists them
    ~ pageData  adds data.tasks at gate 2
    ~ client  Tasks, Coverage and Files rows in place of goals and requirements
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  Gate 2 page cases
```

**Interfaces:**

- Consumes: from `plugins/flows/scripts/glance.mjs`, `parse(text).tasks[i]` with `{ id, title, depends: string[], entries: {verb: 'Create' | 'Modify' | 'Delete', path}[], delivers?: string[] }` (Task 3) and `layers(tasks): Task[][]` (build-order rows; throws on an unknown dependency or a cycle). Also `checkPath` from Task 11, and `MARKER` from `files-block.mjs` (Task 8).
- Produces: `data.plan = { tasks: {id, title, layer, depends, delivers}[], coverage: {id, t, tasks: string[]}[], files: {path, marker: '+' | '~' | '-', tasks: string[], listed: boolean}[] }`. `coverage` lists every spec requirement in order; one with `tasks: []` is shown marked, not failed. `listed` is false for a file that no line of the Design section's Files fence names (as its path, or as a move's old or new path); such a file is shown marked, not failed. `files` is sorted by path; a file's marker and path check come from the first task (in build order) that names it: Create must not exist; Modify and Delete must exist. A move is listed as a Delete and a Create, so each of its two paths is checked as such. Messages start `plan.md: Task <id>`.

- [ ] **Step 1: Write the failing tests**

Append (the `node:fs` import already has `writeFileSync`):

```js
// The fixture plan with tasks below its Design section.
const withTasks = (...items) => `${PLAN.trimEnd()}\n\n## Tasks\n\n${items.join('\n')}`;
const task = (id, { delivers, depends = 'none', files }) =>
  [
    `### Task ${id}: Task ${id}`, '', '**Does:** x', ...(delivers ? [`**Delivers:** ${delivers}`] : []),
    `**Depends on:** ${depends}`, '**Adds:** nothing new', '**Size:** ~1', '', '**Files:**', '', ...files, '', '- [ ] step', '',
  ].join('\n');

test('the Gate 2 page lists tasks in build order, what each delivers and each file once with its task ids', () => {
  const plan = withTasks(
    task('2', { delivers: 'R2', depends: 'Task 1', files: ['- Modify: `a.txt`'] }),
    task('1', { delivers: 'R1, R3', files: ['- Create: `b.txt`', '- Modify: `a.txt`'] }),
  );
  const root = rootFor(PLAN);
  writeFileSync(join(root, 'a.txt'), 'a\n');
  const { tasks: p } = pageData(SPEC, plan, { gate: 2, root });
  assert.deepEqual(
    p.list.map((t) => [t.id, t.layer, t.delivers]),
    [['1', 1, ['R1', 'R3']], ['2', 2, ['R2']]],
  );
  assert.deepEqual(
    p.cover.slice(0, 4).map((c) => [c.id, c.tasks]),
    [['R1', ['1']], ['R2', ['2']], ['R3', ['1']], ['R4', []]],
  );
  assert.deepEqual(p.files, [
    { path: 'a.txt', marker: '~', tasks: ['1', '2'], listed: false },
    { path: 'b.txt', marker: '+', tasks: ['1'], listed: false },
  ]);
  const document = dom(gatePage(SPEC, plan, { gate: 2, root }));
  assert.deepEqual(
    [...document.querySelectorAll('#doc h2')].map((h) => h.textContent),
    ['Tasks', 'Coverage', 'Files', 'Must not change', 'Decided'],
  );
  assert.equal(document.querySelectorAll('#doc .miss').length, 16, 'R4-R17 undelivered, a.txt and b.txt not in the Design');
  // each row spans the section's whole subgrid, so a task's title is not squeezed into one twelfth of it
  const taskRows = document.querySelectorAll('#doc .grp ul.pairs > li');
  assert.equal(taskRows.length, 2);
  for (const el of [...document.querySelectorAll('#doc .grp ul.pairs'), ...document.querySelectorAll('#doc li.pr')])
    assert.equal(el.getAttribute('style'), 'grid-column: 1 / -1', el.textContent);
});

test("the Gate 2 page marks a task file that the Design section's Files fence doesn't list", () => {
  const plan = withTasks(task('1', { delivers: 'R1', files: ['- Modify: `plugins/flows/README.md`', '- Create: `b.txt`'] }));
  const root = rootFor(PLAN);
  assert.deepEqual(
    pageData(SPEC, plan, { gate: 2, root }).tasks.files.map((f) => [f.path, f.listed]),
    [['b.txt', false], ['plugins/flows/README.md', true]],
  );
  const document = dom(gatePage(SPEC, plan, { gate: 2, root }));
  const files = [...document.querySelectorAll('#doc section')].find((s) => s.querySelector('h2').textContent === 'Files');
  assert.equal(files.querySelector('.cnt').textContent, '2 · 1 not in the Design');
  assert.deepEqual([...files.querySelectorAll('li.miss .where.x')].map((x) => x.textContent), ["1 · not in the Design's Files"]);
});

test('the Gate 2 page lists a moved file as the Delete and the Create the plan gives, and checks both paths', () => {
  const plan = withTasks(
    task('1', { delivers: 'R1', files: ['- Delete: `a.txt`', '- Create: `d/a.txt`'] }),
    task('2', { delivers: 'R2', depends: 'Task 1', files: ['- Modify: `d/a.txt`'] }),
  );
  const root = rootFor(PLAN);
  writeFileSync(join(root, 'a.txt'), 'a\n');
  assert.deepEqual(pageData(SPEC, plan, { gate: 2, root }).tasks.files, [
    { path: 'a.txt', marker: '-', tasks: ['1'], listed: false },
    { path: 'd/a.txt', marker: '+', tasks: ['1', '2'], listed: false },
  ]);
  assert.throws(() => pageData(SPEC, plan, { gate: 2, root: rootFor(PLAN) }), {
    message: /^plan\.md: Task 1: a\.txt does not exist$/m,
  });
});

test('the Gate 2 page fails on a requirement spec.md lacks, a created file that exists and a changed one that does not', () => {
  const plan = withTasks(task('1', { delivers: 'R99', files: ['- Create: `a.txt`', '- Modify: `c.txt`'] }));
  const root = rootFor(PLAN);
  writeFileSync(join(root, 'a.txt'), 'a\n');
  assert.throws(
    () => pageData(SPEC, plan, { gate: 2, root }),
    (e) => {
      assert.match(e.message, /^plan\.md: Task 1 delivers R99, which spec\.md doesn't have$/m);
      assert.match(e.message, /^plan\.md: Task 1: a\.txt already exists$/m);
      assert.match(e.message, /^plan\.md: Task 1: c\.txt does not exist$/m);
      return true;
    },
  );
});
```

The R12 test from Task 12 needs no change: it follows the new glance import into `plugins/flows/scripts/glance.mjs`, which imports only `node:fs` and `node:url`, and still passes.

- [ ] **Step 2: Run them to see them fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: the four new tests FAIL (`p` is undefined, and nothing throws).

- [ ] **Step 3: Add `readTasks` and call it from `pageData`**

Add `import { layers, parse } from '../../../scripts/glance.mjs';`, and change Task 8's import to `import { MARKER, parseFilesBlock } from './files-block.mjs';`. In `pageData`, right before `checkDrift(...)`, add `if (gate === 2) data.tasks = readTasks(plan, s.req, design.entries, root, problems);`.

```js
// Gate 2's tasks: the tasks in glance's build order with the requirements each delivers, every requirement with
// the tasks that deliver it (one with none is marked on the page, not failed), and each task file once with its tasks.
// A file's first task (in build order) says what the tree must hold before the plan runs. A move is the plan's
// Delete of the old path and Create of the new one, so each path is checked as that. A file no line of the Design
// section's Files fence names is marked on the page, not failed.
function readTasks(text, req, entries, root, problems) {
  let rows;
  try {
    rows = layers(parse(text.replace(/\r\n?/g, '\n')).tasks);
  } catch (e) {
    problems.push(`${PLAN}: ${e.message}`);
    return undefined;
  }
  const known = new Set(req.map((r) => r.id));
  const listed = new Set(entries.flatMap((e) => [e.path, e.from ?? e.path]));
  const files = new Map();
  const tasks = rows.flatMap((row, i) =>
    row.map((t) => {
      for (const id of t.delivers ?? [])
        if (!known.has(id)) problems.push(`${PLAN}: Task ${t.id} delivers ${id}, which ${SPEC} doesn't have`);
      for (const { verb, path } of t.entries) {
        const at = `${PLAN}: Task ${t.id}`;
        if (!path) {
          problems.push(`${at}: a ${verb} item has no backticked path`);
          continue;
        }
        if (!files.has(path)) {
          files.set(path, { path, marker: MARKER[verb], tasks: [], listed: listed.has(path) });
          checkPath(problems, root, at, path, verb === 'Create');
        }
        const f = files.get(path);
        if (!f.tasks.includes(t.id)) f.tasks.push(t.id);
      }
      return { id: t.id, title: t.title, layer: i + 1, depends: t.depends, delivers: t.delivers ?? [] };
    }),
  );
  return {
    list: tasks,
    cover: req.map((r) => ({ id: r.id, t: r.t, tasks: tasks.filter((t) => t.delivers.includes(r.id)).map((t) => t.id) })),
    files: [...files.values()].sort((a, b) => a.path.localeCompare(b.path)),
  };
}
```

- [ ] **Step 4: Draw the tasks in `client`**

- Move the `where` helper (mock :461-464) up, above the Goals rows (mock :439), so that it is declared before the Goals/Tasks branch below calls it: a `const` used before its line throws `Cannot access 'where' before initialization` in every Gate 2 page. The rows keep their order. `where` takes the column class as a second argument: `where(p, col)` builds ``class: `where ${col}` ``, and the Must row passes `'x'`.
- Wrap the Goals and What-you-get rows (mock :439-458) in `if (!DATA.tasks) { … } else { … }`, and skip the Files footer (:474-477) when `DATA.tasks` is set (`if (!DATA.tasks) parts.push(…)`). The `else` branch adds three rows, built with the mock's own `row`, `li`, `h` and classes: **Tasks** (one `.grp sub` per layer, its `h3` as :450-451, one `li` per task: id, title, what it delivers or `prep`, and its dependencies), **Coverage** (one `li` per requirement; an undelivered one gets the class `miss` and `no task delivers it`) and **Files** (one `li` per file: marker, path and task ids; a file the Design doesn't list gets `miss` and `not in the Design's Files`). Every `ul` and `li` inside a row takes `style: 'grid-column: 1 / -1'`, as the Must and Decided rows do: a row is a subgrid of the page's twelve columns, and without it each row sits in one column and a title wraps one word per line. The `else` branch, in full:

```js
} else {
  const P = DATA.tasks;
  const nl = Math.max(...P.list.map((t) => t.layer));
  parts.push(row('', 'Tasks', `${nOf(P.list.length, 'task')} · ${nOf(nl, 'layer')}`,
    h('div', { class: 'c-full sub' }, Array.from({ length: nl }, (_, i) => {
      const ts = P.list.filter((t) => t.layer === i + 1);
      return h('div', { class: 'grp sub', style: 'grid-column: 1 / -1' },
        h('h3', {}, h('b', {}, `Layer ${i + 1}`), h('span', {}, String(ts.length))),
        h('ul', { class: 'pairs sub', style: 'grid-column: 1 / -1' }, ts.map((t) => h('li', { class: 'pr dec sub', style: 'grid-column: 1 / -1' },
          h('span', { class: 'm li' }, h('span', { class: 'k' }, t.id), h('span', { class: 'q', html: fmt(t.title) })),
          h('span', { class: 'where x' }, (t.delivers.length ? t.delivers.join(', ') : 'prep') + (t.depends.length ? ` · after ${t.depends.join(', ')}` : ''))))));
    }))));
  const delivered = P.cover.filter((c) => c.tasks.length).length;
  parts.push(row('', 'Coverage', `${delivered} of ${P.cover.length} delivered`,
    h('ul', { class: 'pairs c-full sub' }, P.cover.map((c) => h('li', { class: `pr dec sub${c.tasks.length ? '' : ' miss'}`, style: 'grid-column: 1 / -1' },
      h('span', { class: 'm li' }, h('span', { class: 'k' }, c.id), h('span', { class: 'q', html: fmt(c.t) })),
      h('span', { class: 'where x' }, c.tasks.length ? `Task ${c.tasks.join(', ')}` : 'no task delivers it'))))));
  const unlisted = P.files.filter((f) => !f.listed).length;
  parts.push(row('', 'Files', unlisted ? `${P.files.length} · ${unlisted} not in the Design` : String(P.files.length),
    h('ul', { class: 'pairs c-full sub' }, P.files.map((f) => h('li', { class: `pr sub${f.listed ? '' : ' miss'}`, style: 'grid-column: 1 / -1' },
      h('span', { class: 'm' }, h('span', { class: 'mk' }, f.marker), where(f.path, '')),
      h('span', { class: 'where x' }, f.tasks.join(', ') + (f.listed ? '' : " · not in the Design's Files")))))));
}
```

- Add to `CSS`: `.miss .k, .miss .q, .miss .x { color: var(--risk); }` and `.mk { display: inline-block; width: 1.5em; font: 500 12.5px var(--mono); color: var(--dim); }`.

- [ ] **Step 5: Run the tests to see them pass**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
Expected: PASS, 23 tests.

- [ ] **Step 6: Look at this run's real Gate 2 page**

Repeat Task 12 Step 8 with `2` in place of `1` and `gate-2.html` as the output (the base worktree has every file this plan modifies or deletes, and none it creates).
Expected: `wrote …/gate-2.html`, every task of this plan listed once, layer by layer (24 tasks in 13 layers), and each of the six moved files as its old path (`-`, or `~` where an earlier task modifies it first) and its new path (`+`). Each requirement no task delivers is in red (none: all 17 are delivered). The Files row counts `54 · 3 not in the Design` and marks the three files the Tasks preamble names (the two fixtures and `references/gate-page.md`). If it fails, its lines name the task. Look at it at 1440 px and 390 px: each task, coverage and file row runs across the section, its title on one line where it fits.

- [ ] **Step 7: Commit**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git add plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs
git commit -m "Show the plan's tasks on the Gate 2 page"
```

### Task 14: Send a /design-feature gate to the gate page in flows:diagrams

**Does:** Tells the diagrams skill, which every gate already reads, that a /design-feature run's documents get the new gate page instead of today's Mermaid page when its spec.md has `## Requirements` and its plan.md has `## Design` (an older run keeps today's page), in a short section that points to a reference holding how those documents must be written for it. The other conductors' gates read only the short section.
**Delivers:** R8, R12
**Depends on:** Task 13
**Adds:** a short `## The gate page` section in diagrams/SKILL.md; `plugins/flows/skills/diagrams/references/gate-page.md` (how to build the page, the document shape and the `flow` grammar)
**Size:** ~80

**Files:**

- Create: `plugins/flows/skills/diagrams/references/gate-page.md`
- Modify: `plugins/flows/skills/diagrams/SKILL.md`
- Modify: `plugins/flows/README.md`

- [ ] **Step 1: Update the description (`plugins/flows/skills/diagrams/SKILL.md:3`)**

```yaml
description: 'Draws a spec or plan as a few small pictures (Mermaid diagrams and a file map) and shows it as one rendered page; a /design-feature run whose spec.md has Requirements and whose plan.md has a Design section gets the gate page instead, built in-process with nothing installed or started. Use when a spec or plan is about to go to a gate, or for /flows:diagrams <file.md>: the checker rejects a broken picture first, so the user never sees one.'
```

- [ ] **Step 2: Write the reference `plugins/flows/skills/diagrams/references/gate-page.md`**

````markdown
# The gate page

A /design-feature gate shows a `docs/features/<slug>/spec.md` that has a `## Requirements` section and whose plan.md
beside it has a `## Design` section. It gets the gate page instead of the pictures in
`<flow-root>/skills/diagrams/SKILL.md`: one read-only page built from the two documents, the flow graph first.
Nothing is downloaded or installed, and no other program starts. Any other run, an older /design-feature run
included, keeps the pictures.

1. Build it from the repository root into the session's scratchpad (a temporary folder outside the repository when
   there is none), with the gate's number. Gate `1` shows the spec and the Design section. Gate `2` also shows the
   plan's tasks in build order, which requirements each one delivers (a requirement no task delivers is marked), and
   the files with their task ids (a file the Design section's `files` fence doesn't list is marked).

   `node "<flow-root>/skills/diagrams/scripts/gate-page.mjs" <1|2> "<spec.md>" "<plan.md>" "<scratchpad>/gate-<n>.html"`

2. When it exits 1, it has written nothing and printed one line per problem, each with its `spec.md:` or `plan.md:`
   line. A problem is any of these:
   - a flow graph line that is not a box, arrow or stage;
   - an arrow that would cross a box, or an arrow label that would sit on one;
   - a requirement, goal, decision or must-not-change row the page would leave out, an id given twice, or a wiring
     row of an unknown kind;
   - a path that doesn't exist, or a cited line past the end of its file;
   - a new file, or a moved file's new path, that already exists.

   Fix the document and build again. A document you may not edit is never changed: show the failing lines beside
   the summary instead of a page. When it exits 3, a document could not be read or the page could not be written:
   the line names the file, and the fix is the path, not the document. Show a page only after exit 0.
3. Show the page as step 4 of **Steps** in `<flow-root>/skills/diagrams/SKILL.md` says.

The page reads these parts, so write them in these forms:

- spec.md: `## Summary` (its first paragraph heads the page), `## Problem`, `## Goals` (`- G1 …`), `## Non-goals`,
  and `## Requirements` with `### P0` to `### P2`. Each requirement is `- **R1** …`, with its Given/When/Then lines
  indented under it.
- plan.md's `## Design`:
  - `### Wiring map`: tables of `kind | where | what | req`, the kind one of `entry point`, `call site`,
    `module touched`, `must not change` and `new file`. `where` is a backticked `path:line`, or just a path for a
    `new file` row. Every `must not change` row is listed on the page. A row about another repository starts
    `upstream <repo>@<sha>` and is not checked.
  - `### Flow`: the flow graph, as the `flow` fence below.
  - `### Files`: a `files` fence, as in **The two kinds of picture** in `<flow-root>/skills/diagrams/SKILL.md`.
  - `### Decisions`: `- **D1** <question> → <answer>`. A decision with no `→` is still open: it is asked in chat, and
    the page only counts it.
- At Gate 2, each task also has `**Delivers:** R1, …`.

The `flow` fence holds the flow graph, one item per line:

- A box: `<id> @<col>,<row> <Title>[ | <sub>][ {flags}]`, with flags `key`, `new`, `gone`, `db` (a store) and
  `stage N`. The box with the id `you` is drawn as the person who starts the flow.
- An arrow: `<from> -> <to>[: <label>][ {flags}]`, with flags `new`, `gone`, `hot` (the main path) and `stage N`. A
  `gone` arrow from a `gone` box reads as "moves to"; from any other box, it reads as a call that goes away.
- A stage caption: `stage <N>: <caption>`, numbered from 1. The page's player shows each stage's boxes and arrows in
  turn; an item without `stage` is always shown.
````

Below the last list item, add this example as its own `flow` fence:

```
you     @1,1  You                          {stage 1}
run     @2,1  /design-feature | renamed    {key, stage 1}
page    @3,1  Gate page | read-only        {new, stage 2}
you -> run: starts       {stage 1}
run -> page: renders     {hot, stage 2}
stage 1: You start the run.
stage 2: Each gate shows one page.
```

Then close the file with: `An arrow runs along its row or column, or bends once. When both ways round would pass over a box, the build fails, so give the boxes spots that leave every arrow a free path. The page draws the widest layout that fits the window at full text size; when none does, it draws the grid turned on its side, which scrolls sideways on a phone. Many columns or long arrow labels widen every layout.`

The backticked `node "<flow-root>/skills/diagrams/scripts/gate-page.mjs" …` path exists since Task 8, so Task 1's check passes.

- [ ] **Step 3: Add the pointer between the intro (ends :13) and `## Which pictures` (:15) of `plugins/flows/skills/diagrams/SKILL.md`**

```markdown
## The gate page

A /design-feature gate (a `docs/features/<slug>/spec.md` with a `## Requirements` section, whose plan.md has a
`## Design` section) gets the gate page instead of the pictures below: follow
`<flow-root>/skills/diagrams/references/gate-page.md` and skip the rest of this file. Every other gate, an older
/design-feature run's included, reads on.
```

Task 1's check resolves the new backticked path in both built packages: `skills/` ships the skill's `references/` folder.

- [ ] **Step 4: Point Steps at it (`:70`)**

Under `## Steps`, before item 1, add: ``A /design-feature gate whose spec.md has a `## Requirements` section and whose plan.md has a `## Design` section follows **The gate page** above instead of these steps.``

- [ ] **Step 5: Keep the README true (`plugins/flows/README.md:20`)**

In the `/flows:diagrams` row, replace `every gate that shows a spec or plan runs both` with ``every gate that shows a spec or plan runs both, except a /design-feature gate whose spec.md has Requirements and whose plan.md has a Design section: `gate-page.mjs` builds its read-only gate page in-process from the two (no npm, no child process, no CDN)``. Task 21 leaves this row alone.

- [ ] **Step 6: Build, lint and run the suite**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/diagrams/SKILL.md plugins/flows/skills/diagrams/references/gate-page.md plugins/flows/README.md
timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses
timeout 300 nix shell nixpkgs#nodejs_24 --command node tools/harness-compiler/src/cli.ts lint
grep -n 'gate-page.mjs' .claude-plugin/flows/skills/diagrams/references/gate-page.md .agents/plugins/flows/skills/diagrams/references/gate-page.md
ls .claude-plugin/flows/skills/diagrams/scripts/gate-page.mjs .agents/plugins/flows/skills/diagrams/scripts/gate-page.mjs
```

Expected:

- The build exits 0. `checkBuilt` resolves the new `node "<flow-root>/…/gate-page.mjs"` path and the reference's path in both packages.
- lint reports nothing.
- Both built references name the script, and the script is in both packages.
- `tests/` is not shipped (`shippable`, `tools/harness-compiler/src/emit/fs.ts:25-31`).

Then run `timeout 1800 nix shell nixpkgs#nodejs_24 --command npm test` in the background and wait until it exits. Start no other build, test or commit in the meantime: builds and tests run one process at a time. Expected: exit 0.

- [ ] **Step 7: Commit, once `npm test` has exited 0**

```bash
git add plugins/flows/skills/diagrams/SKILL.md plugins/flows/skills/diagrams/references/gate-page.md plugins/flows/README.md
git commit -m "Send a /design-feature gate to the gate page in flows:diagrams"
```

### Task 15: Draw the Design section first, keep how out of the spec, and approve both at Gate 1

**Does:** Changes the conductor so that agents write plan.md's Design section before brainstorming asks anything, seam lines and decisions go into that section instead of the spec, and Gate 1 asks open decisions in chat and then approves the spec and the Design section together from the gate page.
**Delivers:** R5, R6, R7, R10
**Depends on:** Task 14, Task 7, Task 4
**Adds:** nothing new
**Size:** ~36

**Files:**

- Modify: `plugins/flows/skills/build-feature/SKILL.md`
- Modify: `plugins/flows/references/flow-template.md`

The conductor is still at its old path; Task 18 moves it with these edits. Task 7 inserted the **Spec shape** bullet, so lines after :93 have shifted: match on the quoted text. The line numbers below are those of the base commit.

- [ ] **Step 1: The run rule and Phase 1 (base :24, :47 and :53-54)**

- :24: `- Nothing is planned before Gate 1 and nothing is built before Gate 2.` becomes `- No task is written before Gate 1 (the Design section is, in Phase 1) and nothing is built before Gate 2.` Task 18 rewrites the second clause.
- In the Phase 1 comment, change `output: grounding notes, prior-art report -->` to `output: grounding notes, prior-art report, plan.md's Design section -->`. After the paragraph ending `including the source check's counts.`, add:

```markdown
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
```

- [ ] **Step 2: Phase 2 sends seam lines to the Design section (base :62)**

Directly after `[step: seams]` and its blank line, add a first bullet before `- The approaches message (**Options**, below)`:

```markdown
- Instead of the spec, as the step above says, seam lines go into plan.md's Design section under `### Seams`: the
  spec says what users get.
```

seams.toml stays as it is (/refactor shares it); this bullet's opening makes the override plain where the two meet in the composed text.

Then reword three lines outside the override quotes, so that Phase 2 calls brainstorming's output the spec draft and Gate 1 covers the Design section too (grilling's "design tree" in Phase 3 stays), and end Phase 2 with one sentence that brings the Design section in line with the picked approach:

- In **First message** (base :66-68): `never with the short design` → `never with the spec draft`, and `which is the user's review\n  of the written spec.` → `which is the user's review\n  of the written spec and the Design section.`
- In **Size** (base :86): `its short design doc is the spec` → `its short spec draft is the spec`.
- In **Exit** (base :94-96): `Gate 1 is the user's\n  review of it, after the grill.` → `Gate 1 is the user's\n  review of it and the Design section, after the grill.`, and `Link the\n  spec in flow.md and go to Phase 3.` → `Revise plan.md's Design\n  section (wiring map, Flow, files block, Decisions) to the chosen approach before Gate 1. Link the spec in flow.md\n  and go to Phase 3.`

- [ ] **Step 3: Phase 3 writes answers to the Design section (base :102, :108-113)**

- Comment: `output: sharper spec, glossary, ADRs -->` → `output: sharper spec and Design section, glossary, ADRs -->`.
- `Each answer is that concern's\n  seam line in the spec.` → `Each answer is that concern's\n  seam line, in the Design section's **Seams**.`
- Replace `- Fold every settled decision back into the spec. The spec is the single source the plan is written from.` with:

```markdown
- Write every settled decision into the Design section's **Decisions** as `- **D<n>** <question> → <answer>`, and
  fold what it changes for users into the spec. The spec holds no seam lines, decisions or file paths. A decision
  still open stays in the list without an answer. The spec and the Design section are what the plan is written from.
- Revise plan.md's Design section (wiring map, Flow, files block, Decisions) to the grill's answers before Gate 1.
```

- [ ] **Step 4: Gate 1 approves the spec and the Design section (base :115-116), and the template says so**

Replace the two lines starting `**Gate 1, spec approved:**` with:

```markdown
**Gate 1, spec and Design section approved:** when the frontier is empty, ask each decision or question still open
with {{ask-user}}, giving its options and your recommendation. Write each answer into the Design section's
**Decisions** before the page is built. Then show the gate page (gate 1) beside a five-line summary of what changed,
and ask the user to approve spec.md and plan.md's Design section in one answer. The page is read-only: it holds no
answers or controls and only counts what is still open, which at Gate 1 is nothing by design: every open
decision was asked first. Tasks are written only after this gate.
```

In `plugins/flows/references/flow-template.md:39`, `- Gate 1, spec approved:` becomes `- Gate 1, spec and Design section approved:`. /implement reads only the Gate 2 line's `execution:`, so nothing else depends on the wording.

- [ ] **Step 5: Build, lint and check the composed text**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/build-feature/SKILL.md plugins/flows/references/flow-template.md
timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses
timeout 300 nix shell nixpkgs#nodejs_24 --command node tools/harness-compiler/src/cli.ts lint
grep -n 'Design section' .claude-plugin/flows/skills/build-feature/SKILL.md .agents/plugins/flows/skills/build-feature/SKILL.md
timeout 120 nix shell nixpkgs#nodejs_24 --command node --test scripts/flows-uses.test.mjs
```

Expected:

- The build and lint exit 0; flows-uses passes (checkShapes reads the template). The build's checkBuilt (Task 1) resolves `<flow-root>/skills/diagrams/references/gate-page.md` in both packages.
- Both composed conductors carry the edits.
- `{{ask-user}}` is resolved: "the AskUserQuestion tool" in the Claude package, "the host user-question tool, or ask in chat" in Codex.
- The phases table shows the new Phase 1 and 3 outputs.

- [ ] **Step 6: Commit**

```bash
git add plugins/flows/skills/build-feature/SKILL.md plugins/flows/references/flow-template.md
git commit -m "Draw the Design section first and approve it with the spec at Gate 1"
```

### Task 16: Give every task a Delivers line and show the gate page at Gate 2

**Does:** Changes the conductor so that each task names the requirements it delivers, a Plan or Evaluate decision that changes the Design section reopens Gate 1, and Gate 2 shows the Gate 2 page with open findings (written to the Decisions list) and the execution method asked in chat.
**Delivers:** R6, R8, R10
**Depends on:** Task 15, Task 13
**Adds:** nothing new
**Size:** ~38

**Files:**

- Modify: `plugins/flows/skills/build-feature/SKILL.md`

Match on the quoted text; the line numbers are those of the base commit. This task owns the Gate 2 paragraph; Task 18 only adds what happens after it.

- [ ] **Step 1: Phase 4 writes tasks below the Design section, each with Delivers (base :122, :124, :128)**

- Comment: `output: plan -->` → `output: plan tasks -->`.
- ``Write `plan.md` from the approved spec.`` → the paragraph below. It gives Phase 4 the same reopen path Step 2 gives Phase 5 (R6: a Plan or Evaluate decision that changes the Design section reopens Gate 1):

```markdown
Write the tasks into `plan.md`, below its Design section, from the approved spec and Design section. When writing a
task shows the Design section is wrong (the code doesn't fit the wiring map, the Flow or the Files), stop, edit the
Design section, and say so: that edit reopens Gate 1 for that item, recorded on its Gate line as
`Reopened <date>: <why>`, and the gate page (gate 1) is built again and approved before the tasks go on. Unlike the
gate step's phase reset, a Design-section reopen keeps `phase: plan` while the Design section is edited and Gate 1 is
approved again.

plan.md already exists: edit it, never recreate it. Its Design section stands in for writing-plans' header (Goal,
Architecture, Tech Stack and Spec), so write no header; the tasks go below `## Design`.
<!-- overrides superpowers/skills/writing-plans/SKILL.md: "Every plan MUST start with this header:" -->
```
- After `[step: plan-shape]` and its blank line, add:

```markdown
Every task also gets `**Delivers:** R<n>, …` right below its **Does:** line: the spec requirements it delivers. A
pure-prep task leaves it out and says why in **Does:**. Gate 2's page marks a requirement no task delivers. The seam
lines plan-shape copies are the Design section's **Seams**.
```

- [ ] **Step 2: Phase 5 reopens Gate 1 on a Design change (base :138-139)**

Replace `The user decides each one; you edit the plan, and the\nspec too if a decision changes it (say so: that edit reopens Gate 1 for that item, recorded on its Gate line).` with:

```markdown
The user decides each one; you edit the plan, and the
spec or the Design section too if a decision changes them (say so: that edit reopens Gate 1 for that item, recorded on
its Gate line as `Reopened <date>: <why>`, and the gate page is built again for it). Write each finding into the
Design section's **Decisions** as `- **D<n>** <question>` while it is open and add `→ <answer>` once decided, so the
page counts what is open and lists what is decided. A new decision line that changes only tasks does not reopen
Gate 1; one whose answer changes the wiring map, the Flow, the Files, the Seams or an earlier decision does. Unlike
the gate step's phase reset, a Design-section reopen keeps `phase: evaluate` while the Design section is edited and
Gate 1 is approved again.
```

The two "Unlike the gate step's phase reset" sentences are D18: gate.toml's shared rule (:10-12) would set `phase:` back to the phase that produced the reopened artifact (ground, which reruns grounding and prior art on resume); /design-feature's own text makes the exception, and gate.toml stays untouched.

- [ ] **Step 3: Gate 2 shows the Gate 2 page (base :144-146)**

Replace the three lines starting `**Gate 2, plan approved:**` with:

```markdown
**Gate 2, plan approved:** the plan and the execution method, in one answer. Before it, re-run glance on the edited plan
(Phase 4) and show the Gate 2 page (the gate page, gate 2). It shows the tasks in build order, which requirements each
one delivers, the files one line each with their task ids, what must not change and what is decided. The message
beside it shows glance's block and the **Test seams** list, with plan.md linked rather than pasted. Each plan-review
finding still open and the execution method are asked in chat, with options and a recommendation. A finding's answer
goes into the Design section's **Decisions** (Phase 5) before the page is built again; the execution method is not a
design decision and goes only on the Gate 2 line as `execution:`, where /implement reads it. Approving the plan
approves the seams.
```

Where Gate 2 answers go (R10) is a call this plan makes: findings are decisions in the Design section's list, the
execution method stays on the Gate line (gate.toml), and adding a task-only decision doesn't count as changing the
Design section under R6. The user accepted it at plan review round 1 (flow.md, **Deviations**).

- [ ] **Step 4: Build, lint and run the suite**

```bash
timeout 300 nix develop --command treefmt plugins/flows/skills/build-feature/SKILL.md
timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses
timeout 300 nix shell nixpkgs#nodejs_24 --command node tools/harness-compiler/src/cli.ts lint
grep -n 'show the Gate 2 page' .claude-plugin/flows/skills/build-feature/SKILL.md .agents/plugins/flows/skills/build-feature/SKILL.md
timeout 1800 nix shell nixpkgs#nodejs_24 --command npm test
```

Expected: build and lint exit 0; both composed conductors say `show the Gate 2 page`; `npm test` exits 0.

- [ ] **Step 5: Commit**

```bash
git add plugins/flows/skills/build-feature/SKILL.md
git commit -m "Give every task a Delivers line and show the gate page at Gate 2"
```

### Task 17: Let a conductor list a handoff phase on its phases line

**Does:** Lets a conductor name, in its frontmatter, a phase key it writes but never runs (another conductor runs it), so the build adds that key to the conductor's `phases:` line and removes the frontmatter line from the shipped skill.
**Delivers:** R3
**Depends on:** none
**Adds:** conductor frontmatter key `handoff:` (comma list of phase keys), read by `composeFlows`
**Size:** ~24

**Files:**

- Modify: `tools/harness-compiler/src/flows/compose.ts`
- Modify: `tools/harness-compiler/test/compose.test.ts`

```files
~ tools/harness-compiler/src/flows/compose.ts  phases line lists the handoff keys before done; the key is stripped like uses and template
  ~ composeFlows  reads keys.get('handoff')
~ tools/harness-compiler/test/compose.test.ts  handoff test
```

- [ ] **Step 1: Make sure the compiler's dependencies are installed**

Run (from the worktree root): `test -d node_modules/smol-toml || timeout 600 nix shell nixpkgs#nodejs_24 --command npm ci --prefer-offline`
Expected: exit 0, and `node_modules/smol-toml` exists (compose.ts:4 imports it).

- [ ] **Step 2: Write the failing test**

In `tools/harness-compiler/test/compose.test.ts`, after the `'strips uses and template from frontmatter'` test (:345-355), add a test that reuses the `FLOW` fixture (:29-62), whose phases are Read, Grill and Plan:

```ts
test('lists a handoff phase on the phases line and strips its key', () => {
  const conductor = FLOW['skills/f/SKILL.md'].replace(
    'uses: superpowers:writing-plans\n',
    'uses: superpowers:writing-plans\nhandoff: execute, finish\n',
  );
  const built = compose({ ...FLOW, 'skills/f/SKILL.md': conductor }).files.get('skills/f/SKILL.md') ?? '';
  assert.match(built, /^phases: read \| grill \| plan \| execute \| finish \| done$/m);
  assert.doesNotMatch(built, /handoff/);
  assert.doesNotMatch(built, /^\| \d+ (Execute|Finish) /m);
});
```

The last assertion pins that a handoff key gets no row in the phase table: the conductor writes it but doesn't run it. Two keys pin the comma list's order.

- [ ] **Step 3: Run the test to see it fail**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test --test-name-pattern 'handoff' tools/harness-compiler/test/compose.test.ts`
Expected: FAIL. The input does not match `/^phases: read \| grill \| plan \| execute \| finish \| done$/m`, because the line is still `phases: read | grill | plan | done`.

- [ ] **Step 4: Implement it in `composeFlows`**

In `tools/harness-compiler/src/flows/compose.ts`:

- :201: add `keys.get('handoff')?.line` to the `dropped` set next to `uses` and `template`, so the frontmatter line is not shipped.
- :238: put the handoff keys between the conductor's own phases and `done`:

```ts
          // A handoff phase (`handoff:` in the frontmatter) is a key this conductor writes and another one runs.
          `phases: ${[...phases.map((p) => p.name.toLowerCase()), ...list(keys.get('handoff')?.value), 'done'].join(' | ')}`,
```

`list` (:51-55) already splits a comma list. Read the key only from `keys` (the file's own frontmatter), not from `flowKeys`, because only the file holding `[step: phases]` prints the line.

- [ ] **Step 5: Run the compose tests**

Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node --test tools/harness-compiler/test/compose.test.ts`
Expected: PASS, every test (the `'draws the phase table'` test at :137-160 still gets `phases: read | grill | plan | done` with no key set).

- [ ] **Step 6: Typecheck and format**

Run: `timeout 300 nix shell nixpkgs#nodejs_24 --command npm run typecheck --workspace=@dead-claude-skills/harness-compiler`
Expected: exit 0.
Run (from the worktree root): `timeout 300 nix develop --command treefmt tools/harness-compiler/src/flows/compose.ts tools/harness-compiler/test/compose.test.ts`
Expected: exit 0 (re-stage anything it rewrote).

- [ ] **Step 7: Commit**

```bash
git add tools/harness-compiler/src/flows/compose.ts tools/harness-compiler/test/compose.test.ts
git commit -m "Let a conductor list a handoff phase on its phases line"
```

### Task 18: Rename /build-feature to /design-feature and end the run at the approved plan

**Does:** Moves the conductor to `skills/design-feature/`, renames it, removes its Execute and Finish phases so the run stops after Gate 2 at `phase: execute` waiting for /implement, and sends any run already at execute or finish to /implement.
**Delivers:** R1, R2, R3
**Depends on:** Task 17, Task 2, Task 4, Task 7, Task 14, Task 16
**Adds:** nothing new (a moved file; it sets Task 17's `handoff: execute, finish`)
**Size:** ~84

**Files:**

- Delete: `plugins/flows/skills/build-feature/SKILL.md`
- Create: `plugins/flows/skills/design-feature/SKILL.md`
- Modify: `plugins/flows/README.md`

```files
> plugins/flows/skills/build-feature/SKILL.md -> plugins/flows/skills/design-feature/SKILL.md  renamed; own rule for execute/finish runs; stops after Gate 2; Phase 6 and 7 removed
~ plugins/flows/README.md  generated uses tree only (root renamed, execute and finish steps' uses gone)
```

Line numbers below are from the file as it is on `af99638e`. Tasks 4, 7, 15 and 16 change the file before this task runs, so find each edit by the quoted text. The Gate 2 paragraph is Task 16's; this task doesn't rewrite it.

- [ ] **Step 1: Check the folder holds only SKILL.md**

Run: `git ls-files plugins/flows/skills/build-feature`
Expected: exactly `plugins/flows/skills/build-feature/SKILL.md`. If `scripts/`, `tests/` or `references/` still show up, Task 2 or Task 4 hasn't run: stop.

- [ ] **Step 2: Move the folder via git mv** (a Delete plus a Create in **Files**)

Run: `git mv plugins/flows/skills/build-feature plugins/flows/skills/design-feature`
Expected: `git status --short` shows `R  plugins/flows/skills/build-feature/SKILL.md -> plugins/flows/skills/design-feature/SKILL.md`. Compose takes the skill id from the folder (compose.ts:188-191), so the move is the rename and no alias exists. Its `../../references/` links keep working (same depth).

- [ ] **Step 3: Rename it in the frontmatter, heading, intro and run rule**

In `plugins/flows/skills/design-feature/SKILL.md`:

- :2 → `name: design-feature`
- :3 → replace the whole description line with:
  `description: "Design a feature through the skill chain: ground in the code and in how other projects solve it, draw the wiring, brainstorm with options, write the spec, grill it with domain docs and ADRs, write the plan and evaluate it adversarially. Two approval gates, no lock; it stops at the approved plan, which /implement builds. Use for /design-feature [what to design]; no argument resumes the active feature, a run's slug resumes that run, and an approved research.md from /research-feature starts a run from that report."`
- :5 → `argument-hint: "What do you want to design (or a run's slug, or a research.md)?"`
- Add a frontmatter line after `template:` (:7): `handoff: execute, finish` (D20: /implement writes both keys into the run's flow.md, and `phase:` must be a key from its phases line)
- Keep `uses:` (:6) as Task 7 left it (write-spec added) and `template:` as Task 4 set it.
- :10 → `# design-feature`
- :12 → `One entry point that runs the skills this marketplace already ships, in order, stops at two gates for the user and ends at the approved plan, which /implement builds.`
- :24 (as Task 15 left it): replace `and nothing is built before Gate 2.` with `and nothing is built in this run: it ends at the approved plan, and /implement builds it.`

- [ ] **Step 4: Add the conductor's own resume rule**

Right after the `[step: start]` line (:43, at the end of `## Start or resume`), add:

```markdown
A run whose `phase:` is `execute` or `finish` is /implement's now: given its slug, name `/implement <slug>` and stop.
Without an argument, skip such runs when you look for one to resume, as you skip `done` ones.
```

Keep :34-35 (`flow: feature`, and a flow.md with no `flow:` line is treated as `feature`). Old runs and /implement's feature branch rely on it.

In the same place, add one sentence for older runs, modelled on state.toml's rule for sections added later (:13-14):

```markdown
A run resumed after `ground` that has no plan.md, or one without a `## Design` section, writes that section (Phase 1's
form) from its **Grounding** before its next gate; if it is already past Gate 1, it also records
`Reopened <date>: Design section added` on the Gate 1 line. Its gates show the gate page only if its spec.md also has
`## Requirements`; an older spec keeps today's diagrams page.
```

- [ ] **Step 5: End the run at Gate 2**

Keep Task 16's Gate 2 paragraph and the `[step: gate]` line after it (base :148). Below that line, add:

```markdown
**After Gate 2** the run stops: set `phase: execute`, the handoff phase /implement runs, and
`now: Waiting for you: /implement <slug>`, then end. This run writes no code; /implement builds the plan with the
method on the Gate 2 line and finishes the run.
```

- [ ] **Step 6: Remove Phase 6 and Phase 7**

Delete everything from `## Phase 6: Execute` (base :150) to the end of the file (`[step: close]`, base :176): both headings, both `<!-- runs: … -->` comments, the two sentences and the eight step lines (`worktree`, `builder-brief`, `deviations`, `execute`, `call-conductor`, `finish`, `decide`, `close`). /implement, /fix, /refactor and /upgrade still use those steps. The last step left is `plan-shape`, which requires `plan-check` and `before-you-write`, and both stay.

- [ ] **Step 7: Format**

Run (from the worktree root): `timeout 300 nix develop --command treefmt plugins/flows/skills/design-feature/SKILL.md`
Expected: exit 0.

- [ ] **Step 8: Regenerate the uses tree and build**

Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command node scripts/flows-uses.mjs`
Expected: exit 0. It rewrites the README tree and runs the build, which prints `claude-code/design-feature: ~N tokens of rules plus Start` with N at or below 4500 (compose.ts:334) and no `build-feature` line.
Run: `git diff --stat plugins/flows/plugin.json plugins/catalog.json`
Expected: no dependency change. Other conductors still use every plugin the removed steps used (expectedDeps, flows-uses.mjs:223-226). If `plugins/catalog.json` shows only a formatting diff, run `timeout 300 nix develop --command treefmt plugins/catalog.json` and check it is gone.
Run: `git diff plugins/flows/README.md`
Expected: inside `<!-- uses:start -->`, the `build-feature` block becomes `design-feature`. It loses what only the execute and finish steps brought (superpowers `executing-plans`, `subagent-driven-development`, `finishing-a-development-branch`, `using-git-worktrees` among them) and keeps `web-mcp: fetch, search` and `write-spec: write-spec`.

- [ ] **Step 9: Check the built conductor**

Run: `grep -n '^phases:' .claude-plugin/flows/skills/design-feature/SKILL.md .agents/plugins/flows/skills/design-feature/SKILL.md`
Expected: both print `phases: ground | brainstorm | grill | plan | evaluate | execute | finish | done`.
Run: `grep -c -e '^## Phase 6' -e '^## Phase 7' -e '^handoff:' -e '\[step:' .claude-plugin/flows/skills/design-feature/SKILL.md`
Expected: `0`.
Run: `ls .claude-plugin/flows/skills .agents/plugins/flows/skills`
Expected: `design-feature` in both; no `build-feature`.

- [ ] **Step 10: Commit**

```bash
git add -A plugins/flows/skills plugins/flows/README.md
git commit -m "Rename /build-feature to /design-feature and stop the run at the approved plan"
```

### Task 19: /implement takes over a design run at execute and finish

**Does:** Points /implement's feature-run branch at /design-feature, makes /implement resume a run at `finish` itself instead of sending the user back, and makes its `now:` name only `/implement <slug>`.
**Delivers:** R1, R2, R4
**Depends on:** Task 18, Task 4
**Adds:** nothing new
**Size:** ~32

**Files:**

- Modify: `plugins/flows/skills/implement/SKILL.md`

- [ ] **Step 1: Check the template path**

Run: `sed -n 6p plugins/flows/skills/implement/SKILL.md`
Expected: `template: references/build-template.md, references/flow-template.md` (Task 4). A missing template file fails the build (compose.ts:289-291). If it still names `skills/build-feature/…`, stop: Task 4 is incomplete.

- [ ] **Step 2: Rename the wording**

In `plugins/flows/skills/implement/SKILL.md`:

- :3: change both `/build-feature` to `/design-feature` (`…goes to /design-feature. Use for /implement [ticket, plan, or a /design-feature run's slug past Gate 2]; no argument resumes.`).
- :5 → `argument-hint: "Path to a ticket or an approved plan, or a /design-feature run's slug"`
- :11 → `Build what you are given, as given. Planning is /design-feature's.`
- :27 → `… A /design-feature run keeps its` (rest of :27-28 unchanged).
- :60, :71, :84: ``offer `/build-feature` `` → ``offer `/design-feature` ``.

- [ ] **Step 3: Rewrite the feature-run branch**

Replace :30-41 (from `**A /build-feature run's slug**` through ``/implement <slug>` resumes it; a bare /implement doesn't.``) with:

```markdown
**A /design-feature run's slug** (its flow.md says `flow: feature`; a plan path inside such a run's folder counts as
its slug): find its flow.md as the rules below say (the same places, the newest copy) and continue inside that run,
writing to that flow.md. `flow:` stays `feature`, so the run stays one record; the `flow:` rules below (a conductor
only resumes its own flow, another `flow:` stops) don't apply to it.

- Gate 2 is open, or `phase:` is still before `execute`: stop and offer `/design-feature <slug>`.
- `phase:` is `done`: say so and stop.
- `phase:` is `finish`: resume it as **Resume** below says, then go straight to Phase 4 with the run's plan.md: no
  Read, no Confirm, no Execute, no new gate.
- Otherwise resume it as **Resume** below says, then go straight to Phase 3 with the run's plan.md: no Read, no
  Confirm, no new gate. The method is Gate 2's `execution:`; ask only when it is missing, and record it on that line.
  That plan.md is the run's own, so Decide's added task and the split of a BLOCKED task go into it. Write
  `phase: execute`, then `finish`. Its `now:` says that `/implement <slug>` resumes it; a bare /implement doesn't.
```

The third bullet is new: /implement now resumes `finish` itself (R2). The fourth bullet keeps the wording that must not change (old :37-38), and its `now:` sentence names /implement only.

- [ ] **Step 4: Format and build**

Run (from the worktree root): `timeout 300 nix develop --command treefmt plugins/flows/skills/implement/SKILL.md`
Expected: exit 0.
Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
Expected: exit 0.
Run: `grep -n -e 'build-feature' -e 'go straight to Phase 4' .claude-plugin/flows/skills/implement/SKILL.md .agents/plugins/flows/skills/implement/SKILL.md`
Expected: only the two `go straight to Phase 4` lines, one per harness; no `build-feature`.

- [ ] **Step 5: Commit**

```bash
git add plugins/flows/skills/implement/SKILL.md
git commit -m "Let /implement resume a design run at execute and finish"
```

### Task 20: Rename /build-feature in the other conductors' handoffs

**Does:** Changes the places where /understand, /review-code's harden-all, /research-feature and /evaluate offer /build-feature, and the mattpocock sync's comment, to say /design-feature.
**Delivers:** R1
**Depends on:** Task 18
**Adds:** nothing new
**Size:** ~14

**Files:**

- Modify: `plugins/flows/skills/understand/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/harden-all.md`
- Modify: `plugins/flows/skills/research-feature/SKILL.md`
- Modify: `plugins/flows/skills/evaluate/SKILL.md`
- Modify: `tools/upstream-sync/src/adapters/mattpocock.ts`

Run C owns research-feature/SKILL.md and run B owns evaluate/SKILL.md. In those two files change only the words below, nothing else.

- [ ] **Step 1: Edit the wording**

- `plugins/flows/skills/understand/SKILL.md:82`: `` `/build-feature <the change>; map and why: <scratch file>` `` → `` `/design-feature <the change>; map and why: <scratch file>` ``.
- `plugins/flows/skills/review-code/references/harden-all.md:39`: `` a `/build-feature` or `/implement` `` → `` a `/design-feature` or `/implement` ``. Leave the override marker at :41 alone.
- `plugins/flows/skills/research-feature/SKILL.md:3`: `then offers /build-feature with the report as its input` → `then offers /design-feature with the report as its input`.
- `plugins/flows/skills/research-feature/SKILL.md:28`: `` building and measuring is `/build-feature`'s job. `` → `` building and measuring is `/design-feature`'s job. `` (the name only: run C owns the sentence; if its meaning should change now that /implement builds, that is run C's call, raised with them rather than made here).
- `plugins/flows/skills/research-feature/SKILL.md:130`: `` the `/build-feature` request `` → `` the `/design-feature` request ``.
- `plugins/flows/skills/research-feature/SKILL.md:135`: `` Offer `/build-feature docs/features/<slug>/research.md` `` → `` Offer `/design-feature docs/features/<slug>/research.md` ``.
- `plugins/flows/skills/evaluate/SKILL.md:111`: `` `/build-feature add <tool>; evaluation: <path>` `` → `` `/design-feature add <tool>; evaluation: <path>` ``.
- `tools/upstream-sync/src/adapters/mattpocock.ts:39`: comment `// ideas in /build-feature's Test seams` → `// ideas in /design-feature's Test seams`. The adapter is hand-written, not vendored.

- [ ] **Step 2: Check nothing is left in these files**

Run: `git grep -n build-feature -- plugins/flows/skills/understand plugins/flows/skills/review-code plugins/flows/skills/research-feature plugins/flows/skills/evaluate tools/upstream-sync/src/adapters/mattpocock.ts`
Expected: no output, exit 1.

- [ ] **Step 3: Format and build**

Run (from the worktree root): `timeout 300 nix develop --command treefmt plugins/flows/skills/understand/SKILL.md plugins/flows/skills/review-code/references/harden-all.md plugins/flows/skills/research-feature/SKILL.md plugins/flows/skills/evaluate/SKILL.md tools/upstream-sync/src/adapters/mattpocock.ts`
Expected: exit 0, with no change outside the edited lines. If it reflows run B's or run C's paragraphs beyond those lines, revert that part.
Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
Expected: exit 0 (the build's checkOverrides still finds harden-all's quoted sentence).

- [ ] **Step 4: Commit**

```bash
git add plugins/flows/skills/understand/SKILL.md plugins/flows/skills/review-code/references/harden-all.md plugins/flows/skills/research-feature/SKILL.md plugins/flows/skills/evaluate/SKILL.md tools/upstream-sync/src/adapters/mattpocock.ts
git commit -m "Name /design-feature in the other conductors' handoffs"
```

### Task 21: Describe /design-feature in the flows README

**Does:** Updates the flows README's command table and rename note so they match what the plugin now does.
**Delivers:** R1, R3
**Depends on:** Task 18, Task 19, Task 6, Task 14
**Adds:** nothing new
**Size:** ~11

**Files:**

- Modify: `plugins/flows/README.md`

Leave the generated block between `<!-- uses:start -->` and `<!-- uses:end -->` alone (Task 18 regenerated it), the `/flows:diagrams` row (Task 14) and the Packs paragraph (Task 6).

- [ ] **Step 1: Edit the command table**

In `plugins/flows/README.md` (columns: Command | Job | Runs | Ends in, :8):

- :11 row → `` | `/design-feature <what>` | design a new feature up to an approved plan | prior art, the wiring map first, `brainstorming`, write-spec, `grilling` + `domain-modeling`, `writing-plans`, plan review (naming included); each gate a read-only gate page; builds nothing | an approved plan, then `/implement <slug>` | ``
- :12 (research-feature) Ends in: `` a decision report, then `/build-feature` `` → `` a decision report, then `/design-feature` ``
- :14 (implement) Job: `build a ticket or a given plan` → `build a ticket, a given plan or a /design-feature run`

- [ ] **Step 2: Add to the rename note**

After the `Renamed in 2026-11: …` paragraph (:144-147), add:

```markdown
Renamed in 2026-12: `/build-feature` is `/design-feature`, which now stops at the approved plan; `/implement <slug>`
builds it. Its runs keep `flow: feature` and resume under the new name; one already at `execute` or `finish` goes to
`/implement <slug>`.
```

This note and the 2026-11 one above it (:144, `/feature-flow` is `/build-feature`) are the only lines in this README that keep the old name; both stay as history. R1's history list (ADRs, CHANGELOG, audit reports, old run folders, rename notes, the gate page's test fixtures) names these rename notes, and Task 24's search allows exactly that list.

- [ ] **Step 3: Format and check the tree is still current**

Run (from the worktree root): `timeout 300 nix develop --command treefmt plugins/flows/README.md`
Expected: exit 0. Prettier re-pads the table.
Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command node scripts/check-repo.mjs`
Expected: no `plugins/flows/README.md: uses tree is stale` line (check-repo.mjs:132-135).

- [ ] **Step 4: Commit**

```bash
git add plugins/flows/README.md
git commit -m "Describe /design-feature in the flows README"
```

### Task 22: Pack docs for write-spec

**Does:** Explains the write-spec pack and its sync caution in the packs component page, and fixes the vendoring checklist's outdated claim that packs carry a plugin manifest.
**Delivers:** R15
**Depends on:** Task 7, Task 18
**Adds:** nothing new
**Size:** ~16

**Files:**

- Modify: `docs/components/packs.md`
- Modify: `docs/vendor-a-pack.md`

- [ ] **Step 1: Describe the pack.** In `docs/components/packs.md`, after the tob paragraph (:21-22), add:

```
write-spec vendors one skill from the product-management plugin of anthropics/knowledge-work-plugins, with that
plugin's `LICENSE` and the `UPSTREAM` stamp at the pack root; its adapter removes only the line linking the plugin's
`CONNECTORS.md`, which isn't vendored. `/design-feature`'s Phase 2 reads it to shape spec.md: its markers drop the
interview (brainstorming asks), the connector step, the follow-up offers and every section but Problem, Goals,
Non-goals and Requirements, and the conductor adds the Summary and the G and R ids.
```

- [ ] **Step 2: Extend the quote check caution.** In `docs/components/packs.md`'s quote check (:40-46), change ``against `build-feature` `` (:42) to ``against `design-feature` ``. After `no quote covered it.` (:42-43), add: `Read a write-spec sync's diff the same way: a new question, connector step or follow-up offer in its workflow runs inside Phase 2 unless a marker overrides it.`

- [ ] **Step 3: Fix the stale checklist bullet.** Verify the claim first: `find plugins/flows/packs -name plugin.json` prints nothing. Then replace `docs/vendor-a-pack.md:18-19` (``A pack under `packs/` still carries its `.claude-plugin/plugin.json`…``) with:

```
- [ ] A pack under `packs/` carries no `plugin.json`: it is a plain resource folder the compiler never loads as a
      plugin (ADR 0015). Its upstream `LICENSE` and `UPSTREAM` stamp sit where its adapter writes them (the pack
      root, or the skill folder for paper-lookup).
```

- [ ] **Step 4: Check and commit.** Run `timeout 300 nix develop --command treefmt docs/components/packs.md docs/vendor-a-pack.md`, then `git grep -n "build-feature" -- docs/components/packs.md docs/vendor-a-pack.md` (expected: no output), then:

```bash
git add -- docs/components/packs.md docs/vendor-a-pack.md
git commit -m "Document the write-spec pack and fix the pack checklist."
```

### Task 23: Record the rename and the handoff in the repo docs, glossary and ADR 0019

**Does:** Renames the conductor in AGENTS.md, README.md, THIRD_PARTY.md and the flows component page, explains the handoff phase and the gate page there, checks the glossary terms drafted on this branch (adding the flow graph), and completes ADR 0019 with write-spec and the moved shared files.
**Delivers:** R1, R3
**Depends on:** Task 1, Task 4, Task 6, Task 12, Task 14, Task 17, Task 18, Task 19
**Adds:** nothing new
**Size:** ~60

**Files:**

- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `THIRD_PARTY.md`
- Modify: `docs/components/flows.md`
- Modify: `GLOSSARY.md`
- Modify: `docs/adr/0019-design-runs-stop-at-the-plan.md`

Line numbers are those of `af99638e`.

- [ ] **Step 1: AGENTS.md, README.md and THIRD_PARTY.md**

- `AGENTS.md:24`: `` (`/build-feature`, `/research-feature`, `` → `` (`/design-feature`, `/research-feature`, ``.
- `README.md:62`: `` conductor skills (`/build-feature`, `` → `` conductor skills (`/design-feature`, ``. Task 6 already added write-spec to its packs list.
- `THIRD_PARTY.md:152`: `review-code and build-feature` → `review-code and design-feature`. The write-spec section Task 6 added already names `/design-feature`.

- [ ] **Step 2: docs/components/flows.md**

- :5: `` (`/build-feature`, `` → `` (`/design-feature`, ``.
- Add a section before `## /review-code` (:35):

```markdown
## /design-feature

`/design-feature` ends at Gate 2: it sets `phase: execute` and `now: Waiting for you: /implement <slug>`, writes no
code, and `/implement` builds the plan with the method on the Gate 2 line and finishes the run, `finish` included
(`docs/adr/0019-design-runs-stop-at-the-plan.md`). `execute` and `finish` are handoff phases: the conductor's
`handoff: execute, finish` frontmatter puts them on the composed `phases:` line before `done` (compose.ts), so the
shared rule that `phase:` is a key from that line holds without an Execute or Finish phase. Runs keep `flow: feature`; a /design-feature run at `execute` or
`finish` names `/implement <slug>` and stops. glance, plan-review.md, prior-art.md and flow-template.md, which other
conductors use too, live in `scripts/` and `references/` at flows' root, and the build (checkBuilt in compose.ts)
fails on a backticked `<flow-root>/…` path that doesn't resolve in a built package.
```

- In `## Diagrams`, change ``steps/gate.toml` has every gate that shows a spec or plan run both`` (:57-58, across the line break) to ``steps/gate.toml` has every gate that shows a spec or plan run both, except /design-feature's``. Then add after that paragraph:

```markdown
/design-feature's gates show the gate page instead: `gate-page.mjs` reads spec.md and plan.md's Design section and
writes one self-contained HTML file, with no CDN, web font, npm install or child process. It shares the `files` fence
parser and the verb-to-marker map with `check.mjs` through `files-block.mjs`, which imports nothing, and loads neither
`check.mjs` nor `render.mjs`; a test follows every module it loads and fails on `node:child_process` or an npm
package. It fails, naming the line, on a flow graph line it can't parse, an arrow through a box, an arrow label on a
box, a requirement, goal, decision or must-not-change row the page would leave out, an id given twice, a wiring row
of an unknown kind, and a wiring, files or task path that doesn't exist (or a new file or a move's new path that
does). It is used only when spec.md has `## Requirements` and plan.md has `## Design`; an older run keeps the
diagrams page. It has no symbol or Mermaid check;
`/flows:diagrams` still runs both on request. Its input forms live once, in `skills/diagrams/references/gate-page.md`.
```

Check each claim against `plugins/flows/skills/diagrams/scripts/gate-page.mjs` as Tasks 8-13 wrote it, and drop or correct any that doesn't hold.

- [ ] **Step 3: GLOSSARY.md (already edited on this branch)**

Run: `git diff GLOSSARY.md`
Expected: four new Flows entries (Design section, Wiring map, Gate page, Hand-off phase), at :149-167.

- **Hand-off phase** (:164-167): rename the term to **Handoff phase**, and replace its definition with ``A phase key a conductor puts on its `phases:` line (its `handoff:` frontmatter) but never runs, because another conductor owns it: /design-feature ends at `execute`, and /implement runs `execute` and `finish`.`` Keep its `_Avoid_` line.
- **Flow graph**: add after **Wiring map**: ``The Design section's picture of the run: boxes on a grid, arrows and numbered stage captions, written as the `flow` fence under `### Flow`. The gate page draws it first and its player walks the stages.`` with ``_Avoid_: Flow block, flow fence (that is its notation), graph (alone), flow (alone; a flow is the run record), step (a Flow step is a piece of conductor text)``.
- **Design section**: change `the Flow block` to `the flow graph`. Then compare `the wiring map, the flow graph, the files block, the seam lines and the decision list` with the Design section Task 15's Phase 1 text tells the run to write, and with plan.md's own Design headings (Wiring map, Flow, Files, Seams, Decisions, Approach). Add `and the approach` if Phase 1 or Phase 3 writes one.
- Run: `grep -n -e build-feature -e 'Hand-off' GLOSSARY.md`. Expected: no output.

- [ ] **Step 4: ADR 0019**

In `docs/adr/0019-design-runs-stop-at-the-plan.md`:

- :10: `a hand-off phase that /implement owns` → `a handoff phase that /implement owns`.
- After the paragraph ending `so every older run still resumes.` (:11), add:

```markdown
The spec is shaped by Anthropic's write-spec, vendored as a pack in `plugins/flows/packs/write-spec/` (Apache-2.0)
and trimmed by override markers to Summary, Problem, Goals, Non-goals and Requirements; brainstorming stays the one
interview. glance.mjs, plan-review.md, prior-art.md and flow-template.md, which /implement, /refactor, /upgrade,
/evaluate and /research-feature use too, moved out of the conductor's folder to `plugins/flows/scripts/` and
`plugins/flows/references/`; the build now fails on a backticked `<flow-root>/…` path that doesn't resolve in a built
package.
```

- In **Considered options**, add:
  - `- **write-spec as it ships** (eight sections, its own interview, connector steps). Rejected: two interviews, and Success Metrics and Timeline belong to neither gate.`
  - `- **Keep the shared files in the conductor's folder and rename their paths by hand.** Rejected: prior-art.toml's backticked path had no check, so a move could break /evaluate and /research-feature unnoticed.`
- In **Considered options** (:19): `A new parked phase key` → `A new phase key that waits for /implement` (the glossary lists "parked phase" under _Avoid_).
- In **Consequences**, replace :30-31 (`the state rule has to allow a hand-off phase.`, the text as it stands) with ``- /design-feature lists `execute` and `finish` on its phases line through its `handoff: execute, finish` frontmatter, without an Execute or Finish phase; the shared state rule stays as it is.`` and add ``- /implement resumes a feature run at `execute` and at `finish`; /design-feature sends such a run there.``
- Run: `git ls-tree --name-only origin/main docs/adr/ | grep 0019` against the local `origin/main` ref, without fetching (this task needs no network). Expected: no output (0019 was still free when `origin/main` was last fetched). The number is checked again against the remote when the branch is pushed; if 0019 is taken by then, renumber the ADR and its links.

- [ ] **Step 5: Format**

Run (from the worktree root): `timeout 300 nix develop --command treefmt AGENTS.md README.md THIRD_PARTY.md docs/components/flows.md GLOSSARY.md docs/adr/0019-design-runs-stop-at-the-plan.md`
Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add AGENTS.md README.md THIRD_PARTY.md docs/components/flows.md GLOSSARY.md docs/adr/0019-design-runs-stop-at-the-plan.md
git commit -m "Record /design-feature, its handoff phase and the moved shared files in the docs"
```

### Task 24: Verify the whole change

**Does:** Builds both harness packages and runs every repo check, the lint, a repo-wide search for the old name and the skill scan, then fixes anything an earlier task missed.
**Delivers:** R1, R2, R3, R4, R14
**Depends on:** Task 20, Task 21, Task 22, Task 23
**Adds:** nothing new
**Size:** ~0

**Files:**

- Modify: `plugins/flows/README.md` (only if a check below finds a leftover)

Run every command from the worktree root, one at a time: two builds at once fail.

- [ ] **Step 1: Dependencies**

Run: `test -d node_modules/smol-toml || timeout 600 nix shell nixpkgs#nodejs_24 --command npm ci --prefer-offline`
Expected: exit 0.

- [ ] **Step 2: Build both packages (R1, R14)**

Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run build:harnesses`
Expected: exit 0, a `claude-code/design-feature: ~N tokens` and a `codex/design-feature: ~N tokens` line with N at or below 4500, no `problem:` line, no `build-feature`.
Run: `ls .claude-plugin/flows/skills .agents/plugins/flows/skills; ls .claude-plugin/flows/scripts .agents/plugins/flows/scripts`
Expected: `design-feature` in both skill lists, no `build-feature`; `glance.mjs` in both `scripts/`.

- [ ] **Step 3: Read the built handoff (R2, R3, R4)**

Run: `grep -n -e '^phases:' -e 'is /implement' -e 'After Gate 2' .claude-plugin/flows/skills/design-feature/SKILL.md`
Expected: `phases: … | evaluate | execute | finish | done`, the own resume rule, and the After Gate 2 paragraph.
Run: `grep -n -e 'design-feature <slug>' -e 'go straight to Phase 4' -e '/implement <slug>. resumes' .agents/plugins/flows/skills/implement/SKILL.md`
Expected: the offer, the finish bullet and the `now:` sentence.

- [ ] **Step 4: Full test suite**

Run: `timeout 1800 nix shell nixpkgs#nodejs_24 --command npm test`
Expected: exit 0. A failure that also happens on the base commit `af99638e` (check it in a scratch worktree with a new, unique folder name, as Task 12 Step 8 makes one) is the machine, not this change: record it in flow.md as not passing on base.

- [ ] **Step 5: Typecheck and lint**

Run: `timeout 600 nix shell nixpkgs#nodejs_24 --command npm run typecheck`
Expected: exit 0.
Run: `timeout 120 nix shell nixpkgs#nodejs_24 --command node tools/harness-compiler/src/cli.ts lint`
Expected: `plugins/ is agent-neutral.` (no Claude-only names in the new conductor text).

- [ ] **Step 6: No /build-feature outside history (R1)**

Run: `git grep -n -I -e build-feature -e build:feature -- . ':!docs/features' ':!docs/adr' ':!docs/audits' ':!CHANGELOG.md' ':!plugins/flows/skills/diagrams/tests/fixtures/gate-page'`
Expected: only the two rename notes in `plugins/flows/README.md`: the 2026-11 one (:144, `` `/feature-flow` is `/build-feature` ``) and the `Renamed in 2026-12` lines Task 21 added. Both are history and stay. The pathspecs leave out exactly the rest of R1's history list (ADRs, CHANGELOG, audit reports, old run folders, rename notes, the gate page's test fixtures): `docs/adr`, `CHANGELOG.md`, `docs/audits`, `docs/features` and the gate-page fixtures folder; the rename notes are these README hits. Any other hit was missed by an earlier task. Change it to `/design-feature` (or to the moved path), in run B's and run C's files wording only, and rerun Steps 2-6. Places the earlier tasks changed, to look at first (lines on `af99638e`): `THIRD_PARTY.md:152` (Task 23), `docs/components/packs.md:42` (Task 22), `.github/skill-scanner.yaml:43`, `scripts/repo-scripts.test.mjs:78`, `plugins/flows/steps/plan-check.toml:3,10`, `plugins/flows/skills/diagrams/scripts/check.mjs:13`, `plugins/flows/skills/diagrams/tests/check.test.mjs:195-199` (Task 2), `scripts/flows-uses.mjs:134`, `scripts/flows-uses.test.mjs:254`, `plugins/flows/steps/prior-art.toml:8`, `plugins/flows/skills/refactor/SKILL.md:82`, `docs/components/flows.md:41` (Task 4).
Run: `git status --short .claude-plugin .agents/plugins`
Expected: no output (build output stays untracked).

- [ ] **Step 7: Skill scan**

Run: `timeout 600 nix develop --command uvx --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all plugins --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
then: `timeout 600 nix develop --command uvx --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all .claude-plugin/flows/skills --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
Expected: both exit 0, with no finding on `plugins/flows/tests/glance.test.mjs`, `gate-page.mjs` or `files-block.mjs` (no module the page loads imports child_process, and its test spawns nothing). `tests/gate-page.test.mjs` fires no rule (Task 12 Step 7 measured it), so it has no scanner entry unless that step added one; a scanner entry is changed only by hand, and the scan is the check. These use the uv cache (Task 2's rescan filled it), because `npm run scan-skills` needs pipx, which this machine lacks. If uvx would need the network and the cache is empty, record `scan-skills: not run (offline)` in flow.md, never as passed.

- [ ] **Step 8: Commit any fix**

If Steps 2-7 changed a file:

```bash
git add <the files changed, by name>
git commit -m "Fix leftovers of the /design-feature rename"
```

Otherwise nothing to commit.

<!-- prettier-ignore-end -->
