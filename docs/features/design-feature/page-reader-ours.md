Nothing was run. This session has no `node` or `npm` on PATH, so every claim below comes from reading source. I read all our files you listed, in full. Upstream I read `references/plans.md` (all), `templates/plan.html` (all), `plan/render.mjs` (all, with a few long lines cut at 300–420 characters), `kit/files.mjs` (all), `kit/ask.mjs:1-51`, `plan/plan.css:1-70`, and `plan/plan.js:1-60` plus a grep of its selectors. I did not read upstream `SKILL.md`, `style-guide.md`, `kit/flow.mjs`, `kit.css` or the rest of `reply.js`.

Abbreviations. `D` is `plugins/flows/skills/diagrams`, `B` is `plugins/flows/skills/build-feature`, and `U` is upstream `plugins/visual-explainer` at pin 916b212. The worktree is `/home/deadmade/.t3/worktrees/dead-claude-skills/design-feature-30c35d7e1fec6407`.

## (a) The pipeline today

**Files and sizes**

- `D/scripts/render.mjs`: 620 lines, 30,103 B.
- `D/scripts/check.mjs`: 399 lines, 18,054 B.
- `D/scripts/outline.mjs`: 115 lines, 4,932 B.
- `D/scripts/parse.mjs`: 42 lines, 1,749 B.
- `D/SKILL.md`: 99 lines.
- `B/scripts/glance.mjs`: 286 lines, 10,200 B.
- Tests: `D/tests/check.test.mjs` has 43 tests, `D/tests/render.test.mjs` has 30, and `B/tests/glance.test.mjs` has 27.

**Input.** One Markdown file; the repo root is the cwd.

- CLI: `render.mjs <doc.md> <out.html>` (`render.mjs:601-620`).
- CLI: `check.mjs <doc.md> [--root dir]` (`check.mjs:385-399`).

**Steps**

1. `renderPage` (`render.mjs:527`) calls `checkMarkdown` (`check.mjs:275`).
2. `extractBlocks` (`check.mjs:28-49`) returns only `mermaid` and `files` fences.
   - It is fence-aware: the char and length must match (`:38-39`).
   - It strips the opening fence's indent (`:34,43`).
   - An unclosed fence runs to the end of the file (`:46-47`).
   - `OPEN` (`:24`) captures only the first word of the info string.
3. `planMap` (`check.mjs:116-148`) reads the plan with `glance.parse` (`glance.mjs:124-168`). Each `Create|Modify|Delete` item becomes a `+ ~ -` entry. The first `files` fence in a task, before its first `- [ ]` step, adds why, symbols and `uses` (`taskFences`, `check.mjs:96-111`).
   - A parse error becomes the warning `no plan map: …` (`check.mjs:290`). Only a doc with no `### Task` headings stays silent.

**Checks**

| Check                                                                                                | Level                     | Where                   |
| ---------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------- |
| Hand-written `files` block: `~`/`-`/`>`-source missing, `+` exists, `>` target exists                | warning                   | `check.mjs:307-318`     |
| Block syntax, a backslash path, a `uses` source outside the block, a `uses` target outside the block | error                     | `:76, :84-85, :310-311` |
| Plan map: a `~`/`-` path missing unless an earlier task creates it                                   | error                     | `:337-344`              |
| Plan map: a `+` path already exists                                                                  | warning                   | `:340-342`              |
| Task fence names a path outside its Files list; `uses` outside the plan map                          | error                     | `:141, :143-144`        |
| Symbols via tree-sitter (`outlineFiles`, `:259-266`): `+` that exists, `~`/`-`/`>` not found         | warning only              | `:364-380`              |
| `~` code file with no symbols                                                                        | warning                   | `:312, :339`            |
| Mermaid parse error, more than 8 flowchart nodes, an orphan node, more than 6 participants           | error                     | `:19-20, :325-330`      |
| Mermaid parser cannot run: `not parser-checked`                                                      | warning                   | `:333`                  |
| Outliner cannot run: `not outlined`                                                                  | warning, `outlines: null` | `:359-360`              |

- Symbol names match by full name or last segment (`check.mjs:273`).
- Only these file types have a grammar: `.js .mjs .cjs .jsx .ts .mts .cts .tsx .rs .cs .py` (`outline.mjs:9-21`). Symbol kinds come from `outline.mjs:24-68`, and each outline row carries `line: startPosition.row + 1` (`:87`).
- The sanitiser is not in the checker. It is browser-side only, in `render.mjs:395-449` (see Outputs).

**Child processes.** The checker spawns children.

- `run` uses `execFile` (`check.mjs:170-186`).
- It runs `npm ci --ignore-scripts` (`:222`) and `node parse.mjs` / `node outline.mjs` (`:238`).
- The cache is `~/.cache/dead-agent-skills/diagrams-node` (`:190-195`), keyed by a sha256 stamp of 4 files (`:203-231`).
- Timeouts are 300 s for the install and 60 s per parse (`:21-22`).
- `.github/skill-scanner.yaml:46-49` already carries a suppression for exactly these `execFile` calls.
- `parse.mjs:7-9` runs Mermaid in node on a jsdom window. It only parses and never renders.

**Outputs**

- `writeFileSync(out, html)` (`render.mjs:616`) writes one self-contained HTML file.
- On a checker `error:`, it prints the lines to stdout, exits 1 and writes nothing (`:529, :617-619`).
- Warnings go to stderr (`:530`).
- A generated overview that fails to parse also blocks the write (`:564-565`).
- The page shell is `render.mjs:576-597`:
  - `<title>`, a `<style>` with `css()`.
  - `<main><article id="doc"><noscript><pre>escaped md</pre></noscript></article></main>`.
  - One `<template data-files data-key=…>` per `files` fence (`:566-571, :590`).
  - `<template id="plan-map">` for a plan (`:572, :591`).
  - The whole Markdown as a JSON `<script id="md">` (`:575, :592`).
  - A `<script type="module">` (`:593-594`).
- **Prose is rendered in the browser.** `doc.innerHTML = clean(marked.parse(JSON…))` (`:452`). The server has no Markdown parser, and the plugin has no runtime npm dependency (`D/package.json:6-15` are cache-only).

**From the CDN**

- `mermaid@12.3.0` and `marked@18.2.0`, both `cdn.jsdelivr.net`, as static `import`s in the module script (`render.mjs:12-13, 382-383`).
- The two versions are bumped by hand.
- Mermaid is pinned equal to `D/package.json` (test `render.test.mjs:521-526`). marked is checked only by a regex.
- No fonts or stylesheets load: the system font stacks in `THEME` (`render.mjs:18-21`).
- A static import that fails offline stops the whole script, so nothing is drawn. `<noscript>` is not shown when JS is on. That is [inferred] from the HTML spec; I did not run it.

**Sanitiser (`render.mjs:395-449`)**

- Raw HTML in the document is escaped to text (`:414-417`).
- `safe()` rejects `javascript:`, `data:`, entity-hidden schemes and `//host` (`:402-407`).
- The `image` renderer writes its own tag (`:422-425`).
- `walkTokens` sets `escaped = false` (`:409-412`).
- `clean()` drops script-like elements. `KEEP` (`:438`) lists the only attributes that survive: `href src alt title class type checked disabled open start align`. There is no `id`, `style`, `data-*`, `aria-*` or `hidden`.
- Mermaid runs with `securityLevel: 'strict'` and `layout: 'elk'` (`:387-393`).

**What tests cover**

- `check.test.mjs`: block parsing, path checks, symbols, outlines per language, the install and no-npm fallbacks, and `parseDiagrams` on generated overviews (`:586-599`).
  - 17 of its 43 tests skip when the parser cannot install (`NEEDS_PARSER`, `:34-36`).
- `render.test.mjs` gives the renderer an empty PATH (`:18-19`), so it never runs Mermaid or tree-sitter. It covers:
  - `overviewMermaid` output.
  - `mapHtml` markup: tree, bar, panes, uses.
  - The map script, run in jsdom (`:361-392`).
  - `cardFor`, `safe` and `clean`, run through `new Function` on source cut out of the page by regex (`:352-359, :412-494`).
  - That the page links no web font (`:534-539`).
- Not run by any test:
  - `marked` and `mermaid.render` in a browser.
  - The Mermaid error panel (`render.mjs:516-519`).
  - Every CSS rule.
  - The look of the page. `SKILL.md:98-99` says as much.

## (b) Where a restyle hooks in

| Job               | Where                                                                   | Note                                                                                                                                                                                                                                                                                                          |
| ----------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Colours and fonts | `THEME` `render.mjs:17-47`, `tokens()` `:276-279`, `css()` `:281-363`   | Light is the default and dark sits under a media query (`:283-284`). Upstream is the reverse (`U/plan/plan.css:3-24`). Our tokens are `bg panel text muted line link add mod del move sans mono`. Upstream's are `bg surface border border-bright text text-dim accent ok warn risk info font-* t-* s-* r-*`. |
| Mermaid theme     | `mermaidConfig` `:365-379`, `.overview .node.*` `:309-315`              |                                                                                                                                                                                                                                                                                                               |
| Page shell        | `renderPage` `:576-597`, `<main>` at `:587-589`                         | The new blocks are assembled here.                                                                                                                                                                                                                                                                            |
| File map          | `mapHtml` `:198-274`                                                    | Exported. Calls `merge` (`:61-79`) for one entry per path with its net marker.                                                                                                                                                                                                                                |
| Diff stat         | `bar` `:208-214`                                                        | Already counts new, changed, removed and moved files from `tally` (`:84-87`).                                                                                                                                                                                                                                 |
| Overview graph    | `overviewMermaid` `:134-187`                                            | Up to 12 files it draws only related files. Above 12, one node per folder.                                                                                                                                                                                                                                    |
| Diagrams          | `figure.diagram > pre.source` (`:428`), drawn by the loop at `:510-520` |                                                                                                                                                                                                                                                                                                               |
| Task/plan data    | `planMap` `check.mjs:116-148`                                           | It keeps only `{task, marker, path}` plus the fence data. It discards `does`, `depends`, `adds`, `size` and `files`, which `parse` already returns (`glance.mjs:146-165`).                                                                                                                                    |

**Two insertion paths exist today**

- Markdown-origin HTML goes through `clean()`.
  - Server maps ride inside marked's `code` renderer (`render.mjs:429`) and are cleaned too.
  - The tests pin that a map survives `clean` unchanged (`render.test.mjs:427-429`).
- The plan map is inserted after `clean()`: `h1.after(map.content)` (`render.mjs:453-455`). It is the precedent for trusted, server-built blocks.

**Vendored JS needs attributes `clean()` would strip**

- `U/plan/plan.js` queries `[data-ref]` (`:12`), `main.dataset.v` (`:77`) and `details.claim` with `data-no` (`:98`).
- It also queries `data-ask`, `data-removes` and `data-if` (`:84, :141, :139`).
- `U/plan/render.mjs:359-361` writes those attributes plus `id="claim-…"`.
- Test `render.test.mjs:441-473` pins that `id`, `style`, `data-*`, `aria-*` and `hidden` are dropped.
- So derived blocks must go in after `clean()` like the plan map, or `KEEP` must widen. Widening is the riskier choice, because the test guards against an alt-text injection that sets `id="plan-map"`.

**Escaping the claim text**

- Upstream serialises the author's raw HTML (`U/plan/render.mjs:353, 361`).
- Our page treats the document as text. If our renderer builds claim HTML server-side, it must escape every string.
- Inline code and links need a tiny escaper, because the server has no `marked`. The alternative is to pass the sentence as Markdown in a template for the client to run through `marked.parseInline` and `clean`.

**The upstream shell and class names we must emit**

- `<main class="plan-page" data-v>` containing `header`, then `.plan-grid > .plan-col (.plan-meta, section.plan, section.done)` beside `aside.plan-hero` (`U/plan/render.mjs:467-478`).
- `details.claim > summary(.c-no .c-text .c-meta) + .c-body` (`:361`).
- `fieldset.ask` with `.ask-n .ask-q .ask-opts label.opt` (`U/kit/ask.mjs:47-50`).
- `.files .stat` with `data-k` counters (`U/plan/render.mjs:313-314`).
- Upstream's diff stat is a file count by marker, not line counts (`:312-314`). Ours already matches.

**Fonts.** Upstream links Google Fonts (`U/plan/render.mjs:457-459`, IBM Plex via `plan.css:9-10`). Our test forbids any `<link>`, `@import`, `@font-face` or `fonts.googleapis` (`render.test.mjs:534-539`). Per your memory, a Google Fonts link also reloads headless Helium. A restyle has to drop that link and fall back to system fonts, or change the test.

**Test couplings in `script()` a restyle must keep or update**

- The comment anchors `// A map's selected file` (`render.mjs:457`) and `// Mermaid lays` (`:509`) bound the slice that `render.test.mjs:364` extracts.
- `function cardFor … \n}` (`:483-486`) is extracted at `:354`.
- `const safe = …\n};` and `const KEEP = …\n}\n` are extracted at `:414, :443, :477`.
- Literal markup is asserted: `<section class="pane c-b1f0 on">` and `<figure class="diagram overview"><pre class="source">flowchart LR` (`:166-168`).
- `cardFor` depends on Mermaid 12.3.0's internal element id format `diagram-N-flowchart-<id>-N` (`render.mjs:481-486`, a `shortcut:`).
- The page script is a template literal, so each regex backslash is written twice (`docs/components/flows.md`, Diagrams section).

**How Markdown structure is parsed today**

- Headings:
  - There is no general parse.
  - The title is `markdown.match(/^# (.+)$/m)` (`render.mjs:573`). It is not fence-aware, which is [inferred] from the regex.
  - Task heads are `^### Task (\d+[a-z]?)[:.–—-]?\s*(.*)$` (`glance.mjs:137`).
  - Any `^#{2,3} ` ends the current task (`:139`).
- Fences are scanned in three places with different rules.
  - `extractBlocks` (`check.mjs:28-49`) tracks char and length.
  - `taskFences` toggles on any line starting with three backticks or three tildes (`check.mjs:99-100`).
  - `glance.isFence` does the same (`glance.mjs:69`).
  - A 4-backtick fence holding a 3-backtick line can desync the latter two from the first.
- Task fields:
  - `**Key:** value`, with wrapped lines (`glance.mjs:26-45`).
  - `Depends on`: `none`, or ids after `Task`/`Tasks` (`:55-67`).
  - `Size` must be `~N` (`:151-152`).
  - `ID = /^(\d+)([a-z]?)$/` (`:47`).
- Files list:
  - After `**Files:**`, bullets `- Create|Modify|Delete: …` (`glance.mjs:154-165`).
  - Items are split at `, ` outside parentheses and code (`:96-114`).
  - Each item must be one backticked path with an optional `(note)`, otherwise the path is `''` (`:118-122`).
  - `planMap` then throws (`check.mjs:119-120`).
- `files` block: `ITEM` and `USES` regexes (`check.mjs:52-53`), parsed by `parseFilesBlock` (`:57-89`).
- Hook for the Markdown side: `glance.parse` is reusable and already exported. `layers()` is not exported (`glance.mjs:170`), so the build-order layering needs an export change in `build-feature`'s folder.

## (c) What spec.md and plan.md need so the renderer can derive the blocks

**Today there is nothing stable to key on.**

- Requirements are positional list items. Examples are `docs/features/ado-mcp-next/spec.md:29` `## Goals` with `1.` and `1a.` (`:52`), and `plan-naming-check/spec.md:10`.
- A grep for ID-style markers (`R1`, `G1`, `REQ`, `FR`, `AC`) across `docs/features/*/spec.md` found none.
- The lead sits under different headings: `## Goal` (change-map), `## Why` (plan-naming-check), `## Intent` (ado-mcp-next).
- The goal-to-task-to-`file:line`-to-test table is filled by hand at Finish (`plugins/flows/steps/finish.toml:9-11`, `B/references/flow-template.md:85-90`). That is today's second copy.

**Proposed grammar.** It reuses conventions the repo already has: letter-suffixed ids as in `glance.mjs:47`, `### <decision>` plus `Picked:` as in `flow-template.md:58-61`, and `**Field:**` lines as in `glance.mjs:26`. The IDs and fields here are my proposal, not existing code.

| Upstream block                                                                 | Source in the document                                                                                                                                                           | Rule the checker enforces                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header lead (`U/plans/plans.md:18`, h1 3–7 words, `U/plan/render.mjs:163-164`) | `# Title` and one fixed `## Summary` sentence                                                                                                                                    | Missing is an error. Today the lead cannot be found reliably.                                                                                                                                                                                                                                                                                                                                       |
| Why quotes (`<ve-why>`)                                                        | The sibling `flow.md` `## Request` (`flow-template.md:21-23`)                                                                                                                    | No new structure. The renderer reads it by path.                                                                                                                                                                                                                                                                                                                                                    |
| Claim tree (`<ve-claim>`)                                                      | `## Requirements` list: `- **R1** <one falsifiable sentence>`, children `- **R1.1** …`, at most 3 levels. `## Shared` and `## Not changing` map to `aux=shared` and `aux=scope`. | IDs match `^R\d+(\.\d+)*[a-z]?$`, are unique and are never renumbered. 2–5 top-level claims and a sentence of about 12 words (upstream warns above 16 words, `:128, :141`).                                                                                                                                                                                                                         |
| Per-claim extras                                                               | Indented sub-bullets: `check:`, `evidence: read\|inferred\|guess`, `at: path:line`                                                                                               | `at` is validated the way `U/kit/files.mjs:33-39` does: path exists and line is at most the file's line count.                                                                                                                                                                                                                                                                                      |
| Decisions (`<ve-ask>`)                                                         | `## Decisions` with `### D1: <question, at most 15 words>`, 2 or more option bullets, exactly one marked recommended                                                             | The same rules as `U/kit/ask.mjs:21-26`. An `affects: R3` field on an option is checked against real IDs (`:34`).                                                                                                                                                                                                                                                                                   |
| Hero                                                                           | The first mermaid fence, or one tagged `mermaid hero`. The info string's extra words are ignored today (`check.mjs:24`, `render.mjs:427`), so the tag is cheap to add.           | A Mermaid `class nodeA,nodeB R1` line links nodes to claims. That is native syntax the checker already parses. The page can light `svg .R1` on hover and avoid cardFor's internal id format. [inferred: I did not confirm Mermaid 12.3.0 keeps the class on the node `<g>`. Our overview CSS at `render.mjs:309-315` relies on the same behaviour.]                                                 |
| File map with diff stat                                                        | Existing `files` fences and the plan's Files lists                                                                                                                               | No change. Line counts per file are not derivable before the build. `Size: ~N` is per task and `planMap` drops it (`check.mjs:117-121`).                                                                                                                                                                                                                                                            |
| Design wiring map                                                              | A `files` block under `## Design`, with symbols                                                                                                                                  | `file:line` comes from the tree-sitter outline (`outline.mjs:87`), so authors never type line numbers. Entry points and "must not change" call sites are untouched symbols, which today are only greyed (`render.mjs:232-233`). They need a new marker, or a `same`-style one. Prose citations like `render.mjs:55-99` are unchecked today. A backticked `path:line` convention could be validated. |
| Tasks                                                                          | `### Task N:` plus the existing fields (`Does`, `Depends on`, `Adds`, `Size`, `Files`)                                                                                           | New `**Covers:** R1, R3`, parsed like `glance.mjs:55-67`. New `**Tests:**` so the Walkthrough row is derived rather than hand-written.                                                                                                                                                                                                                                                              |

## (d) Drift that is left even if the page is derived

1. **Silent omission.** Today the whole Markdown is rendered (`render.mjs:451-452`), so a section cannot vanish. Once blocks are derived, anything not matched disappears.
   - Keep an "everything else" region that renders the unclaimed sections.
   - Have the checker print a census, e.g. `requirements N, covered M, on hero K, decisions D`.
   - Make a missing `## Requirements` or `## Summary` an error.
2. **A requirement with no covering task, a task with no requirement, or a `Covers:` naming an unknown ID.** The checker can fail all three. The Walkthrough in `finish.toml:9-11` is where this currently depends on the agent noticing.
3. **A malformed plan loses its map silently.** A parse error (for example a missing `Depends on`) produces only `no plan map` as a warning with exit 0 (`check.mjs:290`; test `check.test.mjs:267-271`). The derived claims and tasks would vanish the same way. Make a plan's parse failure an error.
4. **Sentence versus task meaning.** IDs link by name, not by content. If R1's text changes after the plan was written, `Covers: R1` still matches. Only showing the current sentence beside its tasks on one page helps.
5. **Hero truthfulness.** Nothing ties a Mermaid node to a file or a task. The checker covers syntax, 8 nodes and orphans only (`check.mjs:325-330`). A `class … Rn` check covers hero-to-claim links, not hero-to-code links.
6. **Symbol and path checks are warnings.** Missing symbols warn (`check.mjs:370-371`) and a hand-written map only warns on bad paths (`:307-318`). Offline, `not parser-checked` and `not outlined` leave the page unchecked, and SKILL.md relies on the agent to relay the warning (`SKILL.md:88-93`). Decide which become errors for the Design map.
7. **Line numbers go stale.** `file:line` is a snapshot at render time. Upstream checks only that a line exists (`U/kit/files.mjs:38`), not what it holds. Resolving symbol to line from the outline avoids this for symbols.
8. **Tests.** A named test file can be checked to exist. Whether it asserts the requirement cannot be.
9. **Client runtime is untested.** The vendored `plan.js` (21,633 B) and `reply.js` (16,281 B) use IntersectionObserver, `localStorage` (`U/plan/plan.js:112,126`) and clipboard (`U/kit/reply.js:53`). None of that is under test. Our harness runs only JSDOM slices of the page script.
10. **Stale page.** The HTML embeds the Markdown as JSON (`render.mjs:575`) but no hash. A page shown from an older render looks current. A content hash in the footer would let the gate compare.
11. **Latent seams a restyle will hit [inferred, not run]:**
    - Maps are keyed by the fence text (`render.mjs:397, 429`). Two identical fences share one template, so ids collide.
    - Comment-only `<!-- glance -->` lines become escaped visible text (`render.mjs:414-417`).
    - marked 18 adds no heading ids, and `clean` would drop them anyway, so `#R1` anchors need custom ids.

## Conflicts with your stated constraints

- **"No spawned child processes" versus the checker.** If that rule covers our own scripts, `check.mjs` already breaks it (`:172, :222, :238`). "As today" does not hold for the checker. If it covers only vendored code, we are fine: upstream's only spawn is `xdg-open` (`U/plan/render.mjs:522-525`). Moving parse and outline in-process would still need `npm ci`, which is itself a spawn. This needs your ruling.
- **No web fonts, but upstream links Google Fonts.** The link and the test cannot both stay.
- **`clean()` versus `data-*`.** The vendored JS needs attributes the sanitiser strips (see (b)).
- **No `marked` on the server.** The structure and checks are derivable there, but inline Markdown in claims needs either a small escaper or a client-side pass.
