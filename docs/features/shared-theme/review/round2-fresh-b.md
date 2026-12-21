# Shared theme plan: round 2, fresh review B (fit and size)

What I did: read spec.md and plan.md, then the code each task touches (`render.mjs`, `gate-page.mjs` and their tests,
`convert.mjs`, `draw.mjs`, `picture.mjs` and the BPMN tests, `login_page.rs` and its test, `view.ts`, `install.ts`,
`check-repo.mjs`, `flows-uses.mjs`, `test.mjs`, `treefmt.toml`, `flake.nix`'s hooks, `.github/skill-scanner.yaml`).
I also computed every D4 pair with a small Node script, and fetched Mermaid 12.4.1's `theme-base.js` and flowchart
`styles.ts` and bpmn-js 18.33.1's `BpmnRenderUtil.js` to check how they use the variables the plan sets. I ran no
build and no `npm test`.

## The colour table: all D4 pairs pass

All the ratios below are WCAG 2 values, rounded down. Every pair D4 names meets its floor in both modes. The tightest
ones:

| pair                                | light | dark | floor |
| ----------------------------------- | ----- | ---- | ----- |
| edge on surface                     | 3.04  | 3.39 | 3     |
| edge on bg                          | 3.29  | 3.76 | 3     |
| mod on surface                      | 5.20  | 7.91 | 4.5   |
| accent on accentSoft                | 5.33  | 5.91 | 4.5   |
| muted on surface                    | 5.99  | 6.34 | 4.5   |
| onAccent on accent                  | 6.49  | 7.00 | 4.5   |
| BPMN stroke on fill (lowest: green) | 4.15  | –    | 3     |
| BPMN stroke on bg (lowest: green)   | 4.73  | –    | 3     |
| BPMN text on fill (lowest: red)     | 12.42 | –    | 4.5   |

Pairs the plan doesn't check, but which also pass: the login button's hover mix (`color-mix(accent 85%, text)`) with
onAccent is 7.49 light and 7.82 dark. The change marks on accentSoft are at least 4.86 (mod, light).

---

## S1 (should-fix): Task 1's contrast test expects 2.83:1, but rounding down gives 2.82:1

**What:** Step 4 says ratios in messages are rounded down to two decimals. Step 2's test expects
`light: muted on bg is 2.83:1, needs 4.5:1` for `#9a958d`.

**Evidence:** `#9a958d` on `#faf9f6` is 2.82615 (computed with the WCAG 2 formula). Rounded down that is `2.82`; only
rounding to nearest gives `2.83`. A test written as the plan says fails against code written as the plan says.

**Fix:** expect `2.82:1`, or pick a test colour whose ratio is the same either way.

## S2 (should-fix): Task 4 misses a third pinned red fill, so its Step 4 fails

**What:** Task 4 Step 1 updates `convert.test.mjs:310-340` and `draw.test.mjs:131`. It misses
`convert.test.mjs:180`, `assert.equal(colours.get('s_toString').fill, '#FFCDD2');` (the `constructor`/`toString` ids
test).

**Evidence:** `rg -n '#[0-9A-F]{6}' plugins/default/skills/bpmn/tests` lists `convert.test.mjs:180`, besides `:329-339`
and `draw.test.mjs:131`. Once `convert.mjs` takes the theme's red (`#F6E2DF`), that assert fails, and Step 4's
"Expected: PASS" is wrong.

**Fix:** add `convert.test.mjs:180` to Step 1: `COLOURS.red.fill`.

## S3 (should-fix): `clusterBkg: surface` changes how Mermaid subgraphs look, which nothing asks for

**What:** Task 2 sets `clusterBkg: surface` and `primaryColor: surface`. A subgraph then has the same fill as the boxes
inside it, and edge labels (`edgeLabelBackground: bg`) show as page-coloured patches on it.

**Evidence:** Mermaid 12.4.1's `theme-base.js:62` reads `this.clusterBkg = this.clusterBkg || this.tertiaryColor;`.
Today `tertiaryColor` is `bg` (`render.mjs:373`), so subgraphs are page-coloured and their boxes are panel-coloured.
The spec's non-goal "Changing what any page shows or how it is laid out" and R2 ask only that the colours follow the
theme.

**Fix:** use `clusterBkg: bg`, or leave it unset so it still follows `tertiaryColor: bg`.

## S4 (should-fix): The render page's "other" nodes lose their dimming

**What:** Task 2 replaces `.overview .node.other { opacity: 0.7 }` with `color: var(--muted)` on its label text.
Mermaid's own rule wins over that, so the grey path outside the map then looks like a file of the map with a dashed
border.

**Evidence:** Mermaid's flowchart `styles.ts:157-160` is `.label text,span { fill: nodeTextColor; color:
nodeTextColor }`. The diagram's id scopes it to `#diagram-N .label text, #diagram-N span`, specificity (1,0,1). That
sets the colour on the `span.nodeLabel` itself, so an inherited colour from `.overview .node.other` (0,3,0) never
reaches the text. Today the opacity dims the label and the outline alike (`render.mjs:314`). `.overview .node small`
works only because it styles `<small>`, which is not a span.

**Fix:** `.overview .node.other :is(span, p) { color: var(--muted) !important; }`, the way the file already forces its
marker strokes (`render.mjs:310-313`). Then check it in Step 5's screenshot.

## S5 (should-fix): The gate page's stage ticks become invisible, because the plan never says where their `--line` goes

**What:** The rename rule is "hairlines `--line` → `--divider`; graph lines and box outlines → `--edge`". It doesn't name
`.ticks i` (`gate-page.mjs:594`, `color-mix(in srgb, var(--line) 45%, transparent)`), the stage player's progress
marks. Under the hairline rule they get `--divider`.

**Evidence:** the off ticks today are 1.39:1 (light) and 1.51:1 (dark) against bg. Mixed from divider they would be
1.11 and 1.14, effectively gone. Mixed from edge they would be 1.60 and 1.77.

**Fix:** name the tick rule in Task 3 Step 3: `.ticks i` mixes `--edge`, not `--divider`.

## S6 (should-fix): While the stage player runs, the main arrow loses Cobalt and gets a mismatched head

**What:** `--strong` → `--text` also rewrites the staged rules. `.flow.is-staged .edge.now { stroke: var(--strong) }`
(`:630`, specificity 0,3,0) beats `.edge.is-hot` (`:602`, 0,2,0). While its stage plays, the main arrow is drawn in
text colour but keeps its Cobalt `ahs` head. `.flow.is-staged .node.now .sh` (`:629`) does the same to the key box.
Today both rules use `--strong`, the same colour as the arrow and the box, so nothing clashes. R6 and D8 name "the key
box and main arrow of a graph" as Cobalt.

**Fix:** in Task 3 Step 3 add `.flow.is-staged .edge.is-hot.now { stroke: var(--accent) }` and
`.flow.is-staged .node.is-key.now .sh { stroke: var(--accent) }`, or say on purpose that "now" outranks Cobalt.

## S7 (should-fix): `accentSoft` is a role nothing uses, yet it carries three contrast rules

**What:** D3 adds `accentSoft` and D4 checks `text`, `muted` and `accent` on it. No task uses `--accent-soft`:
the render page's selected file and tab stay `--surface` (Task 2), the gate page has no tinted fill, and the login
page's `::selection` keeps `color-mix(... accent 25% ...)` (`login_page.rs:531`). That clashes with the plan's own
rule "no option nobody sets". D8 and R6 list "selected tab or row" and "selected text" as Cobalt places, but no page
gets a `::selection` rule.

**Evidence:** `rg -n 'accent-soft|accentSoft' docs/features/shared-theme/plan.md` matches only D3, D4 and the Task 1
test.

**Fix:** pick one of these.

- Wire it up: `.cmap .tree .file.on` and `.cmap .tab.on` get `background: var(--accent-soft)` (Task 2), and
  `::selection { background: var(--accent-soft) }` goes on all three pages. The marks on it pass: lowest is mod,
  4.86 light.
- Drop the role and its D4 pairs.

## S8 (should-fix): The tests pin colour values, so changing the theme still means editing files by hand (R4)

**What:** R4 says a colour change needs "no other file edited by hand". These Task 1 and Task 5 tests assert literal
values:

- Task 5 asserts `--bg: #faf9f6;` in the served page.
- Task 1 asserts `--accent-soft: #e1e9fa;` and `fill: '#E3EBF5'`.

After `node scripts/theme-copies.mjs`, `npm test` fails until someone edits those tests. The BPMN tests do this right:
they import `COLOURS`.

**Fix:**

- Task 5: `assert!(page.contains(include_str!("../src/theme.css")))`.
- Task 1: build the expected substrings from `readTheme(root)`, for example `` `--accent-soft: ${theme.light.accentSoft};` ``.

## S9 (consider): Every copy must end in exactly one newline, or the commit hook rewrites it and the drift check fails

**What:** `flake.nix`'s hooks run `end-of-file-fixer` on every non-vendored file and `treefmt` (prettier) on `.mjs`.
`theme.css` gets no prettier, so Step 8's prettier check never covers it. A copy written without a final `\n` (or with
two) is changed by the hook, and `staleCopies` then calls it stale.

**Fix:** in Task 1 Step 4 say "each copy ends in one `\n`", and have `every part gets its copy` assert
`text.endsWith('\n') && !text.endsWith('\n\n')`.

## S10 (consider): Tasks 2-4 change skills, but no step runs the skill scanner

**What:** AGENTS.md says "After changing a skill: `npm run scan-skills`". The `skills` job runs it in CI, and it is a
required check (`ci.md`). Tasks 2, 3 and 4 change `flows:diagrams` and `bpmn`, and Task 1 adds two `theme.mjs` files to
them, but no step runs the scan. The suppressions in `.github/skill-scanner.yaml` are per file, so they don't cover the
new files. Plain data is unlikely to trip it, but the plan should run it.

**Fix:** run the scan (through uvx here, since this machine has no pipx) in Task 1 after the copies exist and once
after Task 4.

## S11 (consider): The login page's group frames get about twice as dark

**What:** Task 5 maps `--color-rule` → `--edge`. It colours both the input border, which R3 needs at 3:1, and the
fieldset frame around each host (`login_page.rs:537`), which is a group outline.

**Evidence:** edge on bg is 3.29:1. Today's rule (`oklch(86% 0.012 252)` on paper) is about 1.5:1. The non-goal "how it
is laid out" doesn't strictly cover a heavier frame, but the user never asked for one.

**Fix:** `fieldset` border → `--divider`, input border and `input:hover` → `--edge` / `--muted`.

## S12 (consider): In other BPMN tools the step labels drop below 4.5:1

**What:** in the picture, labels take `defaultLabelColor` (`LIGHT.text`), and that pair checks out. The `.bpmn` file
itself carries only `bioc:stroke`/`bioc:fill`. Camunda Modeler and the bpmn.io viewer draw a step's label in its stroke
colour.

**Evidence:** bpmn-js 18.33.1, `getLabelColor = override || label color:color || defaultColor ||
getStrokeColor(...)`. So the picture is fine, and the label falls back to `bioc:stroke` only when no default is set.
The new strokes on their fills are 4.15 (green) and 4.35 (orange), against 6.99-7.28 today.

**Fix:** either raise green and orange strokes to 4.5:1 (for example green `#44703f` gives 4.82, orange `#7d5a26` gives
5.21) and make D4's BPMN stroke floor 4.5, or note that the picture is the only place R7 holds.

## S13 (consider): "each case writes no file" can't be tested through `readTheme`

**What:** Task 1's `bad theme files are refused` checks that "each case writes no file". `readTheme` is pure and never
writes. Only the CLI writes, and the CLI's root is fixed (`import.meta.dirname/..`), so a test can't point it at a temp
root without an option only the test would set.

**Fix:** drop "writes no file" from that test. The CLI's order (validate, check, then write) is simple enough to read.
Or export `main(root)` the way `layoutProblems` takes a root, and test that.

## S14 (consider): No `docs/components` page will mention the theme or its check

**What:** AGENTS.md sends every change to `docs/components/` first, and those pages say "what a change can break". The
plan updates AGENTS.md, the ADR and the glossary. It touches none of `flows.md` (Diagrams), `http-runner.md`, `ci.md`
or `installer.md`. Someone reading `flows.md` before editing `render.mjs` won't learn that its colours come from a
generated `theme.mjs`.

**Fix:** in Task 1 Step 7, add one line each to `flows.md`'s Diagrams section and `http-runner.md` naming the copy and
`node scripts/theme-copies.mjs`.

## S15 (consider): Small fit items

- Task 3 cites `.node .sh` at `:609`. It is at `gate-page.mjs:607`; `:609` is `.node .s`.
- `type Color` (`view.ts:7`) has no users once `COLORS` is deleted. It still type-checks, since `noUnusedLocals` is
  off, but delete it with `COLORS`.
- The BPMN copy exports all of `LIGHT`, though BPMN reads only `bg`, `muted` and `text`. The flows copy's
  `THEME.fonts.mono` is unused in JS. This is harmless and cheaper than a second shape, so keep it, but don't count it
  against "no option nobody sets".
- The ADR says "about thirty values". The theme holds 28 role values, 10 BPMN values and 2 font stacks.
