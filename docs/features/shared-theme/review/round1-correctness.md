# Round 1 review: correctness

Checks I ran: a WCAG 2 ratio script over the plan's values (Task 1 Step 1 table, departments, the test-case values, and
Mermaid's derived borders through a re-implementation of `mkBorder`/khroma `adjust`), Node 26.14 `util.styleText`
with `FORCE_COLOR` and `NO_COLOR`, and the theme check's arithmetic on malformed values. I fetched Mermaid 12.4.1
`theme-base.js`, `theme-helpers.js`, `styles.ts`, `diagrams/flowchart/styles.ts` and `config.schema.yaml`, and bpmn-js
v18.33.1 `BpmnRenderUtil.js` and `BpmnRenderer.js` from their tags. `node_modules` is missing, so I did not run the
repo's tests or render a page in a browser. All 48 declared pairs in Step 1 pass at the plan's values, with
light `edge`/`surface` lowest at 3.04.

## C1: Renamed CSS variables can be left undefined, and nothing in the tests notices (should-fix)

**What.** Tasks 3, 4 and 6 rename each page's variables, but only part of the old names is guarded by a test:

- Gate page: the arrowheads are made in the browser-side `client()` with `style: fill:var(--line|--faint|--strong|--ok)`
  (`gate-page.mjs:794-811`, `mk('ah', '--line'), mk('ahf', '--faint'), mk('ahs', '--strong'), mk('ahn', '--ok')`).
  Task 4 Step 3's rename list doesn't mention them, and Step 1's test forbids only `--faint` and `--dim`. If `--ok` or
  `--strong` stays in the marker code, `var()` names a property that no longer exists. By the CSS rules the
  declaration is then invalid at computed-value time and `fill` falls back to inherit, so the arrowhead is not
  theme-coloured. I took this from the CSS spec and did not run it in a browser. If `mk('ah', '--line')` is left alone,
  which is easy because `--line` still exists as the hairline, every plain arrowhead is `#e2ded6` on `#faf9f6`,
  1.27:1, while its shaft is `--edge`.
- Gate page box outlines: `.node .sh { fill: var(--node); stroke: var(--line) }` (`gate-page.mjs:609`). The plan says
  "graph lines `--line` → `--edge` (hairline dividers stay `--line`)", which doesn't say whether box outlines count. If
  they stay on `--line`, the boxes nearly disappear: `surface` on `bg` is 1.08:1 light and 1.10:1 dark, and `line` on
  `surface` is 1.17:1 and 1.24:1. That fails R3 ("every graph line … 3:1").
- render.mjs: `--panel` and `--link` are used in about ten rules (`render.mjs:282-361`). The test checks only that
  `ROOT_CSS` is present and `#fbfaf7` is absent.
- login_page.rs: thirteen `--color-*`/`--font-*` names (`login_page.rs:524-549`, including `scrollbar-color`,
  `caret-color` and `::selection`). The test checks only for `--bg: #faf9f6;` and no `oklch(`.

**Check.** I read the CSS and the marker code at the lines above and computed the ratios with the script.

**Fix options.**

1. Add one assertion to each of the three page tests: every `var(--name)` in the served HTML is declared in `ROOT_CSS`
   or in the part's own layout variables (`--ease --pad --cg --sec --gut --k` for the gate page, `--radius --dur` for
   the login page).
2. In Task 4 Step 3, name the marker definitions (`gate-page.mjs:811`: `ah` → `--edge`, `ahf` → `--muted`,
   `ahs` → the hot-arrow colour, `ahn` → `--add`), and say that `.node .sh` strokes become `--edge`.

## C2: The theme file's values are never checked as colours, so a typo passes the contrast check and is written into every copy (should-fix)

**What.** `readTheme` checks only role names (Task 1, Interfaces and Step 2). The ratio of a malformed value is `NaN`,
or a wrong number, and `NaN < min` is false, so `contrastProblems` reports nothing. The script then writes the value
into the CSS (`--bg: #fff;` is a valid colour that is not the one checked, `oklch(…)` is not hex) and into Mermaid's
`themeVariables`, which take hex only (prior-art.md §2). `departments` and `terminal` keys are not checked either. A
theme without `red` writes a BPMN copy without it, and every process file that names `red` then fails with
`unknown colour` (`convert.mjs:189-190`). That breaks R7's third criterion and files users already keep (ADR 0020).

**Check.** I ran WCAG ratio code of the plan's shape (`parseInt` per channel): `oklch(50% 0.1 250)` gives NaN and is
not flagged; `#fff` gives NaN and is not flagged; `#26242` gives 14.93 and is not flagged.

**Fix options.**

1. In `readTheme`, require every role, department `fill`/`stroke` and font to be present. Colours must match
   `/^#[0-9a-f]{6}$/`. `departments` must have exactly `blue orange green purple red` and `terminal` exactly
   `accent add mod del`. Add one test case per kind.
2. At least, treat a non-finite ratio as a problem in `contrastProblems`.

## C3: Mermaid's cluster and note borders keep derived greys at 1.3–1.6:1, and the plan's variable map drops `fontFamily` (should-fix)

**What.** Task 3 Step 3 sets `primaryBorderColor`, `lineColor`, `secondaryColor`, `tertiaryColor` and
`noteBkgColor`, but not the borders Mermaid derives from them:

- `clusterBorder` = `tertiaryBorderColor` = `mkBorder(tertiaryColor)` (`theme-base.js` `updateColors`;
  `mkBorder = adjust(col, { s: -40, l: ±10 })`, `theme-helpers.js`). With `tertiaryColor: bg`, that gives about
  `#dfdfdf` on `#faf9f6` (1.26:1) and `#343434` on `#1c1b19` (1.38:1). It is drawn as the subgraph outline
  (`flowchart/styles.ts`, `.cluster rect { stroke: clusterBorder }`).
- `noteBorderColor` = `mkBorder(noteBkgColor)`: about `#d5d5d5`, 1.39:1 on `bg` light, and `#3d3d3d`, 1.58:1 dark.
- These are neutral greys, not the theme's warm values. R2 says "boxes, lines and text use the theme's colours". R3 sets
  3:1 for graph lines. Review Focus 3 asks for notes specifically, but only their fill and text are covered.
- Today's `vars()` passes `fontFamily: THEME.fonts.sans` (`render.mjs:374`). The plan's mapping list, which looks
  complete, leaves it out and keeps only `fontSize`. Without it, Mermaid falls back to
  `"trebuchet ms", verdana, arial` (`theme-base.js` constructor), which breaks R1's "one system font".
- Smaller: Gantt keeps `altSectionBkgColor: 'white'`, `gridColor: 'lightgrey'` and `excludeBkgColor: '#eeeeee'` in
  dark mode.

**Check.** I read the 12.4.1 sources named above. The derived hex values come from my re-implementation of khroma's
HSL `adjust`, not from rendering Mermaid. Arrowheads are fine: `.marker` uses `lineColor` (`styles.ts`).

**Fix options.**

1. Add `clusterBkg: surface, clusterBorder: edge, secondaryBorderColor: edge, tertiaryBorderColor: edge,
noteBorderColor: edge, fontFamily: THEME.fonts.sans` to the per-mode map, and assert `clusterBorder` and
   `noteBorderColor` in the "one variable set per mode" test.
2. Optionally set the Gantt greys from `surface`/`line`, or leave them out of scope in the spec explicitly.

## C4: The planned `NO_COLOR` test can't pass while `view.test.ts` forces colour (should-fix)

**What.** Task 7 Step 1 adds "with `NO_COLOR=1` the rendered lines contain no `\x1b[`". `view.test.ts:2` sets
`process.env.FORCE_COLOR = '1'` for the whole file, and in Node 26 `FORCE_COLOR` wins over `NO_COLOR`. The test then
fails on correct code. An implementer chasing it might change `paint`, the line the plan marks as must-not-change
(`view.ts:41`).

**Check.** I ran Node 26.14 with stdout not a TTY. `FORCE_COLOR=1` alone gives `\u001b[34mx\u001b[39m`. Adding
`NO_COLOR=1` gives `\u001b[34mx\u001b[39m` and the warning "The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env
being set". Deleting `FORCE_COLOR` while keeping `NO_COLOR` gives `x`.

**Fix options.**

1. In that test, save and `delete process.env.FORCE_COLOR`, set `NO_COLOR`, render, then restore both in a `finally`.
2. Or run the case in a child `node` process with `env: { NO_COLOR: '1' }` and no `FORCE_COLOR`.

## C5: The graph's main arrow is never made Cobalt (should-fix)

**What.** D8 and R6 name "the key box and main arrow of a graph" as Cobalt, and the chosen mock draws `.arrow.hot`
in the accent (`mock/accents-build.mjs:88`). Task 4 Step 3 gives the key box an `--accent` stroke but renames
`--strong` → `--text`, so `.edge.is-hot { stroke: var(--strong) }` (`gate-page.mjs:602`) and its `ahs` arrowhead
(`:811`) end up in the text colour. No step or test covers the hot arrow.

**Check.** I read `gate-page.mjs:599-611,811`, the mock and plan D8.

**Fix options.**

1. In Task 4 Step 3, make `.edge.is-hot` and the `ahs` marker `--accent`, and assert it in Step 1's test.
2. If the main arrow should stay text-coloured, take it out of D8 and R6.

## C6: Two Task 1 test expectations don't match the plan's own data (consider)

**What.**

- `light.muted = '#9a958d'` is said to give "one problem … (and its surface twin)". It also fails the declared
  `muted`/`accentSoft` pair: 2.82 on `bg`, 2.61 on `surface`, 2.44 on `accentSoft`. That is three problems, so an
  exact-count assertion fails.
- The department case sets `light.departments.red.stroke`. Step 1 puts `departments` at the top level, and `light` may
  hold only the 14 roles (an extra role makes `readTheme` throw). The `#e0b0a8` value itself gives the intended
  failures: 1.54 on the fill and 1.82 on `bg`.

**Check.** I computed the ratios with the script.

**Fix options.**

1. Expect three `light: muted …` problems (bg, surface, accentSoft), or match with `some`.
2. Write the path as `departments.red.stroke`.

## C7: D5 and ADR 0024 disagree with the code and the plan (consider)

**What.**

- D5 says "the `.bpmn` keeps writing only department fills". `draw.mjs:192-193` writes both `bioc:fill` and
  `bioc:stroke`, `draw.test.mjs:115-119` pins both, and R7 needs each department's outline. An implementer who follows
  D5 and drops the stroke loses R7's outlines; the tests catch this only where `NEEDS_PACKAGES` is met.
- ADR 0024's Consequences says "Five generated files are committed". The plan generates four.

**Check.** I read `draw.mjs:186-194`, `draw.test.mjs:100-120` and ADR 0024.

**Fix options.**

1. Reword D5 to "fills and outlines, now the theme's".
2. Change the ADR to "Four".

## C8: Some installer status colours stay hard-coded names (consider)

**What.** Task 7 Step 3 routes `view.ts:193-220,275`, `ui.ts:180,186` and `context.ts:27-28` through `TERMINAL`. It
leaves the Apply button `['bold', 'green', 'inverse']` (`view.ts:252`), the confirm screen's `Install`/`Remove`/
`Update`/`Turn on`/`Turn off` colours (`view.ts:303-307`) and `view.ts:321`. A change to `terminal.add`/`mod`/`del`
in the theme file then doesn't reach them, so the installer can drift (G3). R4's criterion lists only pages, pictures
and the login page.

**Check.** `rg` over `tools/installer/**/*.ts` for colour names.

**Fix options.**

1. Add `view.ts:252,303-308,321` to Step 3's list.
2. Or say in the plan that only the item-status colours follow the theme.
