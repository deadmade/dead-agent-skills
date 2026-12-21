# Shared theme: plan review, round 2, fresh eyes A

Question: if a capable engineer follows `plan.md` task by task, test-first, do they end up with a correct change that
meets `spec.md`, without guessing? Method: read the spec, plan, AGENTS.md, `scripts/check-repo.mjs`,
`scripts/flows-uses.mjs` and the code each task changes; checked every cited line; computed the contrast numbers;
ran the gate-page checker; ran prettier 3.9.10 on a prototype of the generated copies. Nothing in the repository was
edited and no build or `npm test` was run.

**Verdict:** all nine requirements have a task, every cited line is right but one, and the proposed theme values pass
D4 (computed, below). Three places say something false and would stop a literal follower; five more need a sentence.

Contrast check of the plan's Step 1 values (WCAG 2, node): every D4 pair passes in light and dark. Lowest text on
`bg`/`surface`: light 5.62, dark 7.00. `edge` on `bg`/`surface`: light 3.29/3.04, dark 3.76/3.39. BPMN outline on fill:
blue 4.60, orange 4.36, green 4.16, purple 4.87, red 5.32. `onAccent` on `accent`: light 6.49, dark 7.00.

---

## Blocking

### B1. Task 1 Step 2 expects `2.83:1`; Step 4's "rounded down" rule prints `2.82:1`

- **What:** the test `a text colour below 4.5:1 is named with its ratio` asserts the message
  `light: muted on bg is 2.83:1, needs 4.5:1` for `light.muted = '#9a958d'`. Step 4 says ratios are "rounded down to two
  decimals in messages". The real ratio is 2.8261.
- **Evidence:** `contrast('#9a958d', '#faf9f6')` = `2.826149567406224` (node). Floor gives `2.82`, rounding gives `2.83`.
  Step 5 "all tests PASS" cannot hold as written; the engineer must guess which of the two to change.
- **Fix:** keep the floor rule (it is the safe one: 4.499 must not print `4.50`) and write `2.82:1` in the test. For a
  case that does not sit near a rounding edge, use a value like `#aaa59d` and compute it.

### B2. Task 4 misses a second pinned red hex; Step 4's "Expected: PASS" is wrong, and the commit hook would reject it

- **What:** the plan edits `convert.test.mjs:310-340` and `draw.test.mjs:131`. `convert.test.mjs:180` also pins the old
  red and is not named.
- **Evidence:** `plugins/default/skills/bpmn/tests/convert.test.mjs:180`:
  `assert.equal(colours.get('s_toString').fill, '#FFCDD2');` (test `ids named constructor and toString work like any
other`, `colours: { toString: 'red' }` at `:170`). The new red fill is `#F6E2DF`. Only those three files hold the old
  hexes besides `convert.mjs` (`rg -i "FFCDD2|BBDEFB|..."`). The hook runs `node scripts/test.mjs repo node`
  (`flake.nix:58`), so Step 6's commit would fail too.
- **Fix:** add to Task 4 Step 1: `:180` compares to `COLOURS.red.fill`.

### B3. Task 3 Step 5 cannot build "this run's Gate 1 page": the checker refuses every `+` path that now exists

- **What:** Step 5 runs `gate-page.mjs 1` on this run's `spec.md` and `plan.md`. The Design's `files` fence lists
  `+ tools/theme/theme.json`, `+ scripts/theme-copies.mjs`, and four more. After Task 1 they exist.
- **Evidence:** `gate-page.mjs:365` (`checkPath`: `if (existsSync(file)) problems.push('... already exists')`); the CLI
  uses `root: process.cwd()` (`gate-page.mjs:1247`). I reproduced it on a temp root that holds what Task 1 creates:
  `plan.md:71: tools/theme/theme.json already exists` and `plan.md:72: scripts/theme-copies.mjs already exists`. On the
  current tree the same command succeeds (exit 0). Task 2 Step 5 is fine: `check.mjs:274,302` only warns on a `+` that
  exists.
- **Fix:** say how to build the page: run it from a clean checkout of `main` with `plan.md` and `spec.md` passed by
  path, or use the fixture pair `tests/fixtures/gate-page/spec.txt` and `plan.txt` (the tests' `rootFor` trick), or
  screenshot a page built before Task 1's commit.

---

## Should-fix

### S1. "Each case writes no file" in the bad-theme test is vacuous; nothing tests that the CLI writes nothing on a bad theme

- **What:** Step 2's `bad theme files are refused` ends "each case writes no file", but `readTheme` only reads. The
  writing lives in the `import.meta.main` block, which Task 1 does not export, with a root fixed to the repository
  (`flows-uses.mjs:253` shape). Review Focus 2 ("names it and writes nothing. Test in Task 1") therefore has no test.
- **Fix:** export a `writeCopies(root, theme)` (or `main(root)`) that the CLI calls, and test it on a temp root: bad
  theme gives a thrown error and an empty root; good theme writes exactly the three paths. Or let the CLI take an
  optional root argument and spawn it in the test.

### S2. In stage playback the Cobalt main arrow and key box are overridden, and the arrowhead and line disagree

- **What:** Task 3 turns `.edge.is-hot` and `.node.is-key .sh` Cobalt and `ahs` Cobalt, and renames `--strong` to
  `--text` everywhere else. Two staged rules beat them whenever the element's stage is the current one.
- **Evidence:** `gate-page.mjs:629` `.flow.is-staged .node.now .sh { stroke: var(--strong) }` and `:630`
  `.flow.is-staged .edge.now { stroke: var(--strong) }`, specificity (0,4,0)/(0,5,0) against `.edge.is-hot` (0,2,0).
  `showStage` (`:909-915`) sets `now` on the current stage's elements, and the page opens at `k = 0`, so the "Look"
  screenshots never see it. Before: line and head were both `--strong`. After the plan: line `--text`, head `--accent`
  (the `marker-end` still comes from `.edge.is-hot`), a two-tone arrow, and the key box is not Cobalt while played.
- **Fix:** add to Step 3: `.flow.is-staged .edge.is-hot.now { stroke: var(--accent) }` and
  `.flow.is-staged .node.is-key.now .sh { stroke: var(--accent) }`; add a static-CSS test line for them (the test for
  `.edge.is-hot` exists already); screenshot once with the stage player at stage 2.

### S3. Task 4 Step 3 writes `LIGHT.bg` as code, but the line sits inside a template literal for the browser

- **What:** `picture.mjs:133-135` builds the page as one template literal. `new BpmnJS({ container: '#c', bpmnRenderer:
{ defaultFillColor: LIGHT.bg, ... } })` copied literally runs in the browser, where `LIGHT` is undefined. `background:#fff` at `:133` needs
  `${LIGHT.bg}`, the config line needs `${JSON.stringify({...})}`.
- **Evidence:** `picture.mjs:135` `const viewer = new BpmnJS({ container: '#c' });` and the surrounding `${...}` uses at
  `:133`, `:137`, `:140`. A mistake shows only as the page title `nothing` (and only where a browser exists).
- **Fix:** write the replacement line out: `const viewer = new BpmnJS(${JSON.stringify({ container: '#c', bpmnRenderer: { defaultFillColor: LIGHT.bg, defaultStrokeColor: LIGHT.muted, defaultLabelColor: LIGHT.text } })});`.

### S4. Task 2: `color: var(--muted)` on `.overview .node.other` will not reach Mermaid's label text

- **What:** the plan replaces `.overview .node.other { opacity: 0.7 }` with `color: var(--muted)` "for the overview
  node, its label text". Mermaid writes `#<id> span { color: ... }` and `#<id> .label text { fill: ... }` into the SVG's
  own style, which outranks a class selector on the `<g>`. The page already knows this: the neighbouring rules use
  `!important` (`render.mjs:310-313`, `.overview .node.add :is(rect, path, polygon) { stroke: ... !important }`).
- **Evidence:** `render.mjs:310-313` (the four `!important` stroke rules), `:314` `.overview .node.other { opacity: 0.7 }`;
  the new test (`no opacity: 0.7`) passes whether or not the node still looks dimmed.
- **Fix:** specify `.overview .node.other :is(span, text, small) { color: var(--muted) !important; fill: var(--muted) !important; }`
  (keep the dashed stroke), and keep Step 5's look at a plan with a grey node (a `>` move to a path outside the map).

### S5. Cited line `gate-page.mjs:609` is `.node .s`, not `.node .sh`

- **Evidence:** `sed -n 607p` is `.node .sh { fill: var(--node); stroke: var(--line); ... }`, `:609` is
  `.node .s { fill: var(--dim); ... }`. Task 3 Step 3 says "`.node .sh` `:609`".
- **Fix:** `:607`. Every other cited line checked out (`render.mjs:17,365,386,283-284`; `gate-page.mjs:520-541,522,570,
599,602,612,618,672,811`; `convert.mjs:24-31,97,189-190,221`; `view.ts:41,49,175-182,184,248-249,257,290`;
  `install.ts:74`; `login_page.rs:478,515-551`; `check-repo.mjs:103-111`).

### S6. Leftovers the renames leave behind

- `render.mjs:276-279` `tokens()` is used only by the `:root` lines Task 2 deletes; it becomes dead code. Comment at
  `render.mjs:282` ("a token from THEME in render.mjs") becomes false.
- `view.ts:7` `type Color = Exclude<Style, readonly unknown[]>` is used only by `COLORS` (`:175`); deleting `COLORS`
  leaves it unused. `tsconfig.json` has no `noUnusedLocals`, so `npm run typecheck` still passes; it is only dead.
- **Fix:** add both to the tasks ("delete `tokens`", "delete `Color`; reword the comment at `:282`").

---

## Consider

### C1. `accentSoft` has no consumer

D2/D3 define it, D4 contrast-checks it three ways, Task 1's test asserts `--accent-soft: #e1e9fa;`, but no page rule in
Tasks 2, 3 or 5 uses it (the selected tab and row get an underline and an inset bar). It conflicts with "no option
nobody sets". Either use it for the selected row or tab background (D8's "selected tab or row"), or drop it from the
theme, the check and the test.

### C2. The login page keeps `:disabled { opacity: 0.5 }`

`login_page.rs:544` (`:disabled { opacity: 0.5; cursor: not-allowed; }`). D4 says "Dimming by opacity goes", and R3
says "dimmed text included". Nothing on that page is ever disabled, so it is dead CSS: delete it in Task 5 Step 3 or
say it stays.

### C3. Task 1 Step 7 says to copy `GLOSSARY.md` into a worktree

Copying the whole file overwrites anything `origin/main` changed since (local `main` often lags; today it does not).
`git diff GLOSSARY.md` is one 5-line hunk. Say "apply the Theme entry" (patch, not file copy). Same for the ADR only
if the worktree already has a file of that number.

### C4. D4 names no class for `bg`, `surface` and `accentSoft`

"A role in no class is refused" would refuse the backgrounds as D4 is written (text roles, `onAccent`, graphic roles,
`divider`). The engineer must add a "background" class. One line in Step 4 saves a guess.

### C5. Docs the change makes thin

- `docs/components/flows.md:138-147` describes what `gate-page.mjs` loads ("`files-block.mjs`, which imports nothing")
  and says nothing about `theme.mjs`; the diagrams section never says where the page colours come from.
  `http-runner.md` and `installer.md` are silent on colours too. AGENTS.md's Traps line is the only pointer, and
  AGENTS.md says to read the component page before changing a part. A two-line note in each is cheap.
- ADR 0024 and the Design cite ADR 0015 for "plugins can't read each other's files at run time". ADR 0015 (packs inside
  flows) does not say that; it says the installer copy was dropped and that Claude Code loads only a plugin's own root
  folders. Cite what it says, or the plugin docs.

### C6. Drift is caught for the copies, not for a part that hard-codes a colour later

G3 says "no part can quietly drift". The tests catch only the old hex values named in Tasks 2 and 3 and undefined
variables. A new `#abc123` in a page rule passes. One test per page, "no hex or `oklch(` outside `ROOT_CSS`", would hold
it; it is not required by R3 or R4 as written.

---

## Checked and fine

- **Spec coverage:** R1, R2 (Task 2); R1, R6 (Task 3); R3, R4, R9 (Task 1); R5, R6 (Task 5); R7 (Task 4); R8 (Task 6).
  R8's green/yellow/red already exist (`view.ts:199-200,211-219`) and `paint` is untouched.
- **Order and inputs:** Tasks 2-5 need only Task 1's three copies; Task 6 stands alone. Interfaces match across tasks
  (`THEME`, `ROOT_CSS`, `COLOURS`, `LIGHT`, `theme.css`).
- **Gate-page "loads nothing" test** (`gate-page.test.mjs:441`): `theme.mjs` has no import and no URL, so the module walk
  and the `https?://` assertion hold. `moduleGraph`'s regex does not trip on the generated file.
- **Prettier:** a prototype of both JS copies in the planned shape (one property per line, trailing commas, single
  quotes, template-literal CSS) passes `prettier 3.9.10 --check --no-config --print-width 120 --single-quote`. A
  generator that writes `JSON.stringify` strings would fail (the font stacks hold `"`), and Step 8 catches that.
  `*.css` is not in `treefmt.toml`'s includes, so `theme.css` is never reformatted. ADR 0024, `GLOSSARY.md` and
  `AGENTS.md` (current state) pass prettier; Step 8 does not list them but the hook will.
- **CRLF:** template literals normalise CRLF to LF, so `ROOT_CSS` imported from a CRLF checkout still equals the page
  text; `staleCopies` normalises; `include_str!` of a CRLF `theme.css` only puts `\r` into the served style.
- **Old names:** `--panel`, `--line`, `--link` (render, 19 uses) and all 11 gate-page names, all 11 login names, `COLORS`
  and `COLOURS.get/has` are covered by the renames; nothing else in the repository outside `docs/features/` uses them.
- **Layout guard / suites:** `scripts/theme-copies.test.mjs` is picked up by the `{scripts,tools}/**/*.test.{ts,mjs}`
  glob, so `layoutProblems` will not flag it. The build copies `scripts/theme.mjs` with the skill folder.
