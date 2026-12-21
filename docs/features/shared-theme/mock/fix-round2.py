import pathlib
import re
def sub(path, pairs):
    p = pathlib.Path(path); t = p.read_text()
    bad = []
    for a, b in pairs:
        rx = re.compile(r'\s+'.join(re.escape(w) for w in a.split()))
        n = len(rx.findall(t))
        if n != 1: bad.append((n, a[:70])); continue
        t = rx.sub(lambda m: b, t)
    if bad:
        for x in bad: print('MISS', x)
        raise SystemExit(1)
    p.write_text(t)
R = 'docs/features/shared-theme/'
sub(R + 'plan.md', [
 # design intro citation
 ("Plugins can't read each other's\nfiles at run time (ADR 0015), which is why each part gets its own copy.",
  "Each plugin is built and installed as its\nown package (`tools/harness-compiler/src/emit/build.ts`), which is why each part gets its own copy."),
 # files block
 ("~ docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md  why there are copies\n~ GLOSSARY.md  the term Theme\n",
  "+ docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md  why there are copies\n~ GLOSSARY.md  the term Theme\n~ docs/components/flows.md  the diagrams' colours come from their theme copy\n~ docs/components/http-runner.md  the login page's colours come from its theme copy\n"),
 ("~ plugins/flows/skills/diagrams/scripts/render.mjs  reads its copy\n    - THEME  replaced by the copy\n",
  "~ plugins/flows/skills/diagrams/scripts/render.mjs  reads its copy\n    - THEME  replaced by the copy\n    - tokens  only the deleted :root lines used it\n"),
 # D4
 ("D4** What does the contrast check cover? → Every role by class, in both modes: text roles",
  "D4** What does the contrast check cover? → Every role by class, in both modes: backgrounds (`bg surface accentSoft`)\n  are what the others are measured on; text roles"),
 ("each BPMN colour's\n  text at 4.5:1 and outline at 3:1 on its fill and on `bg`.",
  "each BPMN colour's\n  text and outline at 4.5:1 on its fill and outline at 3:1 on `bg` (other BPMN tools draw a step's label in its\n  outline colour)."),
 ("by class in plan review round 1, 2026-12-20).", "by class in plan review round 1; BPMN outline at 4.5:1 in round 2, 2026-12-20)."),
 # D8
 ("selected tab or row, links, count chips (the gate page's\n  \"asked in chat\" dot too), the key box and main arrow of a graph, focus rings, the main button, selected text",
  "selected tab or row (soft tint and an accent edge), links, count chips (the gate\n  page's \"asked in chat\" dot too), the key box and main arrow of a graph, also while the stage player shows them,\n  focus rings, the main button, selected text (soft tint)"),
 # constraints: newline
 ("so prettier (`--single-quote --print-width 120`) leaves them byte for byte.",
  "so prettier (`--single-quote --print-width 120`) leaves them byte for byte. Every copy ends in exactly one `\\n`\n  (the hook's end-of-file fixer)."),
 ("- No version, dependency or `package.json` change; Node standard library only.",
  "- No version, dependency or `package.json` change; Node standard library only.\n- Tests take expected colours from the theme (its copy, `readTheme` or `include_str!`), never a hex literal, so a\n  theme change edits no test (R4)."),
 # review focus 2
 ("the script names it and writes\n   nothing. Test in Task 1.", "the script names it. Test in Task 1;\n   that the CLI writes only after both checks pass is read in review."),
 # theme table BPMN strokes
 ("orange `#f5e9d8`/`#8a6630`, green `#e2eedf`/`#4f7a4a`,", "orange `#f5e9d8`/`#7d5a26`, green `#e2eedf`/`#44703f`,"),
 # Task 1 files
 ("- Create: `plugins/flows/skills/diagrams/scripts/theme.mjs`", "- Create: `plugins/flows/skills/diagrams/scripts/theme.mjs`"),
 ("- Modify: `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md`\n- Modify: `GLOSSARY.md`\n",
  "- Create: `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md`\n- Modify: `GLOSSARY.md`\n- Modify: `docs/components/flows.md`\n- Modify: `docs/components/http-runner.md`\n"),
 # tests
 ("  - `a text colour below 4.5:1 is named with its ratio`: `light.muted = '#9a958d'` gives problems including\n    `light: muted on bg is 2.83:1, needs 4.5:1` (assert with `some`, not a count).",
  "  - `a text colour below 4.5:1 is named with its ratio`: `light.muted = '#9a958d'` gives a problem matching\n    `/^light: muted on bg is 2\\.82:1, needs 4\\.5:1$/` (rounded down; assert with `some`, not a count)."),
 ("gives a problem matching\n    `/^light: bpmnColours\\.red stroke on fill is 1\\.\\d\\d:1, needs 3:1$/`.",
  "gives a problem matching\n    `/^light: bpmnColours\\.red stroke on fill is 1\\.\\d\\d:1, needs 4\\.5:1$/`."),
 ("and a missing `bpmnColours.red` (`/bpmnColours: missing red/`); each case writes no file.",
  "a missing `bpmnColours.red` (`/bpmnColours: missing red/`) and a missing `fonts.mono` (`/fonts: missing mono/`)."),
 ("each text starts with the\n    generated-file line; the flows copy contains `--accent-soft: #e1e9fa;` and `@media (prefers-color-scheme: dark)`;\n    the BPMN copy contains `fill: '#E3EBF5'`; `theme.css` contains `color-scheme: light dark;`.",
  "each text starts with the\n    generated-file line and ends in exactly one `\\n`; the flows copy contains `` `--accent-soft: ${theme.light.accentSoft};` ``\n    and `@media (prefers-color-scheme: dark)`; the BPMN copy contains `` `fill: '${theme.bpmnColours.blue.fill.toUpperCase()}'` ``;\n    `theme.css` contains `color-scheme: light dark;`."),
 # step 4
 ("The D4 classes are constants in the script; `readTheme` refuses a role in no class.",
  "The D4 classes are constants in the script; `readTheme` refuses a role in no class and a missing font."),
 ("  - `theme.css`: the same `:root` and dark block, one declaration per line.\n",
  "  - `theme.css`: the same `:root` and dark block, one declaration per line.\n  - each copy ends in one `\\n`.\n"),
 # step 7
 ("- [ ] **Step 7: Records.** ADR 0024 and the `GLOSSARY.md` entry **Theme** are written, uncommitted, in the main\n      checkout; in a worktree, copy both in. Check they still match what Steps 1-6 built (three copies, the installer\n      takes none, the script's name).",
  "- [ ] **Step 7: Records.** Copy `docs/features/shared-theme/adr-0024-draft.md` to\n      `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md` (check 0024 is still free) and apply\n      `docs/features/shared-theme/glossary-theme.patch` (`git apply`, not a file copy). Check both still match what\n      Steps 1-6 built. `docs/components/flows.md`, Diagrams section, and `docs/components/http-runner.md`: one line\n      each, the part's colours come from its generated theme copy, changed only through `tools/theme/theme.json`."),
 # step 8 scan
 ("if a copy fails, change the\n      generator's output, not the copy.",
  "if a copy fails, change the\n      generator's output, not the copy. Run `npm run scan-skills` (without pipx, run the scanner through uvx):\n      no new finding for the two `theme.mjs` copies."),
 ("tools/http-runner/src/theme.css docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md GLOSSARY.md\n      scripts/check-repo.mjs AGENTS.md`",
  "tools/http-runner/src/theme.css docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md GLOSSARY.md\n      docs/components/flows.md docs/components/http-runner.md scripts/check-repo.mjs AGENTS.md`"),
 # task 2 files block + step 3
 ("    - THEME  replaced by the copy\n    ~ css  starts with ROOT_CSS and uses the theme's role names\n    ~ mermaidConfig  per-mode variables from the roles",
  "    - THEME  replaced by the copy\n    - tokens  only the deleted :root lines used it\n    ~ css  starts with ROOT_CSS and uses the theme's role names\n    ~ mermaidConfig  per-mode variables from the roles"),
 ("Delete `THEME` (`render.mjs:15-47`) and import `THEME`, `ROOT_CSS`;",
  "Delete `THEME` (`render.mjs:15-47`) and `tokens` (`:276-279`) and import `THEME`, `ROOT_CSS`; reword the comment\n      at `:282` (\"a token from the theme copy\");"),
 ("The selected\n      tab gets an `--accent` underline (D8). Replace `.outline .same > * { opacity: 0.7 }` and `.overview .node.other {\n      opacity: 0.7 }` with `color: var(--muted)` (for the overview node, its label text).",
  "The selected\n      tab and file (`.cmap .tab.on` `:323`, `.cmap .tree .file.on` `:331`) get `background: var(--accent-soft)`; the\n      tab also an `--accent` underline, the file keeps its inset bar (`:332`, now `--accent`). Add `::selection {\n      background: var(--accent-soft) }`. Replace `.outline .same > * { opacity: 0.7 }` with `color: var(--muted)`, and\n      `.overview .node.other { opacity: 0.7 }` (`:314`) with `.overview .node.other :is(span, p) { color: var(--muted)\n      !important; }`: Mermaid colours each label span itself, the way the stroke rules at `:310-313` need\n      `!important`."),
 ("clusterBkg: surface, clusterBorder: edge,", "clusterBkg: bg, clusterBorder: edge,"),
 ("  - `dimmed text is a colour, not transparency`: the CSS has no `opacity: 0.7`.\n",
  "  - `dimmed text is a colour, not transparency`: the CSS has no `opacity: 0.7`, and has\n    `.overview .node.other :is(span, p) { color: var(--muted) !important; }`.\n  - `the selected tab and file are tinted`: the CSS has `.cmap .tab.on` and `.cmap .tree .file.on` with\n    `background: var(--accent-soft)`.\n"),
 ("Expected: the four new tests\n      FAIL.", "Expected: the five new tests\n      FAIL."),
 ("wide and 390 px: Cobalt only on links, the selected tab and file, focus; diagrams readable in\n      dark.",
  "wide and 390 px: Cobalt only on links, the selected tab and file, focus; diagrams readable in\n      dark; the grey node of a `>` move outside the map still looks dimmed. Run `npm run scan-skills` (uvx without\n      pipx)."),
 # task 3
 ("  - `the main arrow is Cobalt`: the CSS rule for `.edge.is-hot` uses `var(--accent)` and the script contains\n    `mk('ahs', '--accent')`.",
  "  - `the main arrow is Cobalt`: the CSS rules for `.edge.is-hot` and `.flow.is-staged .edge.is-hot.now` use\n    `var(--accent)`, `.flow.is-staged .node.is-key.now .sh` too, and the script contains `mk('ahs', '--accent')`."),
 ("graph lines and box outlines (`.edge` `:599`, `.node .sh` `:609`) → `--edge`.",
  "graph lines, box outlines and the stage ticks (`.edge` `:599`, `.node .sh` `:607`, `.ticks i` `:594`) → `--edge`."),
 ("`.edge.is-hot` (`:602`) and `.node.is-key .sh` (`:612`) → `--accent`.",
  "`.edge.is-hot` (`:602`) and `.node.is-key .sh` (`:612`) → `--accent`; the stage player's `now` rules (`:629-630`)\n      would turn them back to `--text`, so add `.flow.is-staged .edge.is-hot.now` and\n      `.flow.is-staged .node.is-key.now .sh` with `stroke: var(--accent)`. `::selection { background: var(--accent-soft) }`."),
 ("- [ ] **Step 5: Look.** Build this run's Gate 1 page with `gate-page.mjs 1` into the scratchpad and screenshot it light\n      and dark, wide and 390 px.",
  "- [ ] **Step 5: Look.** Build a gate page from the test fixtures (`tests/fixtures/gate-page/spec.txt`, `plan.txt`, the\n      way `rootFor` in `gate-page.test.mjs:20` does); this run's own plan no longer builds once Task 1's `+` files\n      exist. Screenshot it light and dark, wide and 390 px, and once with the stage player on stage 2."),
 # task 4
 ("      `draw.test.mjs:131`: `fill('fix')` equals `COLOURS.red.fill`.",
  "      `convert.test.mjs:180`: `s_toString`'s fill is `COLOURS.red.fill`. `draw.test.mjs:131`: `fill('fix')` equals\n      `COLOURS.red.fill`."),
 ("In `picture.mjs:133` the page background becomes\n      `LIGHT.bg`, and `new BpmnJS({ container: '#c', bpmnRenderer: { defaultFillColor: LIGHT.bg, defaultStrokeColor:\n      LIGHT.muted, defaultLabelColor: LIGHT.text } })`.",
  "`picture.mjs:131-135` is one template literal\n      run in the browser, so interpolate: `background:${LIGHT.bg}` at `:133`, and `:135` becomes\n      ``const viewer = new BpmnJS(${JSON.stringify({ container: '#c', bpmnRenderer: { defaultFillColor: LIGHT.bg,\n      defaultStrokeColor: LIGHT.muted, defaultLabelColor: LIGHT.text } })});``."),
 ("same boxes, labels and arrows; calmer colours.", "same boxes, labels and arrows; calmer colours. Run\n      `npm run scan-skills` (uvx without pipx)."),
 # task 5
 ("the served page contains `--bg: #faf9f6;` and `prefers-color-scheme: dark`, no\n      `oklch(`,",
  "the served page contains `include_str!(\"../src/theme.css\")` verbatim, no\n      `oklch(`,"),
 ("`--color-rule` → `--edge`,", "`--color-rule` → `--edge` for inputs (`:542`) and `--divider` for the group frame (`fieldset`, `:537`),"),
 ("`--font-mono` → `--mono`.\n", "`--font-mono` → `--mono`. `::selection` (`:531`) → `var(--accent-soft)`. Delete `:disabled { opacity: 0.5 }`\n      (`:544`): nothing on the page is disabled.\n"),
 # task 6
 ("Delete `COLORS` (`view.ts:175-182`);", "Delete `COLORS` (`view.ts:175-182`) and `type Color` (`:7`), which only `COLORS` used;"),
])
