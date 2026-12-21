# Shared theme: plan

<!-- glance -->

```
Plan: Shared theme: plan · 7 tasks · ~665 lines · 27 files
 1  [1 The theme file, its cop…]  [6 The installer's accent …]
 2  [2 The diagrams page uses … ←1]  [3 The gate page uses the … ←1]  [4 BPMN pictures use the t… ←1]
     [5 The http-runner login p… ←1]  [7 The change marks are co… ←1]

#  does                                                          files  adds                            size
1  Adds the one theme file, a script that checks its contrast …  12     `tools/theme/theme.json`; `sc…  ~330
2  Gives the diagrams page (`render.mjs`) and its Mermaid diag…  2      nothing new                     ~100
3  Gives /design-feature's gate page the theme in both modes, …  2      nothing new                     ~100
4  Draws BPMN pictures in the theme's light colours, with calm…  4      nothing new                     ~50
5  Gives the login page the theme in both modes, still all inl…  2      nothing new                     ~45
6  Makes the installer's frame, pointer and title blue and lea…  3      `ACCENT` in `tools/installer/…  ~25
7  Makes the contrast check measure `error add mod del move` a…  2      nothing new                     ~15
```

<!-- /glance -->

## Design

One theme file, `tools/theme/theme.json`, holds the Paper base and the Cobalt accent for light and dark, the change
marks, the BPMN step colours and two system font stacks. `scripts/theme-copies.mjs` checks its contrast and writes a
copy beside each part that shows it: a JS module for flows' diagrams page and gate page, a JS module for BPMN, a CSS
file the login page embeds. The repo check fails when a copy is stale or a colour is below its ratio. Each plugin is
built and installed as its
own package (`tools/harness-compiler/src/emit/build.ts`), which is why each part gets its own copy. The installer takes
no copy: a
terminal has no exact colours, so it only switches its accent to the terminal's blue.

### Wiring map

| kind            | where                                                        | what                                                                                              | req    |
| --------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------ |
| module touched  | `plugins/flows/skills/diagrams/scripts/render.mjs:17`        | `THEME`, the diagrams page's own palette; replaced by the generated copy                          | R1, R6 |
| module touched  | `plugins/flows/skills/diagrams/scripts/render.mjs:365`       | `mermaidConfig()` maps roles to Mermaid `themeVariables`, hex, one set per mode                   | R2     |
| call site       | `plugins/flows/skills/diagrams/scripts/render.mjs:386`       | the page reads the colour scheme once and hands Mermaid the matching set                          | R2     |
| module touched  | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:522`    | the gate page's own tokens; its CSS head comes from the generated copy                            | R1, R6 |
| call site       | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:811`    | the graph's arrowheads name CSS variables from browser-side JS                                    | R1, R6 |
| module touched  | `plugins/default/skills/bpmn/scripts/convert.mjs:24`         | `COLOURS`, the step colours a process file may name; from the generated copy                      | R7     |
| call site       | `plugins/default/skills/bpmn/scripts/draw.mjs:192`           | writes each step's fill and outline into the `.bpmn`; a written fill wins over bpmn-js's defaults | R7     |
| module touched  | `plugins/default/skills/bpmn/scripts/picture.mjs:133`        | the picture page's white background and bpmn-js's default text and line colours                   | R7     |
| module touched  | `tools/http-runner/src/login_page.rs:515`                    | `STYLE`'s oklch palette; its tokens come from the generated CSS                                   | R5     |
| call site       | `tools/http-runner/src/login_page.rs:478`                    | `shell()` inlines the style; the page's CSP allows only inline `<style>`                          | R5     |
| module touched  | `tools/installer/ui/view.ts:175`                             | `COLORS`, terminal colour names per page; deleted, and magenta becomes blue                       | R8     |
| call site       | `scripts/check-repo.mjs:103`                                 | the drift check for flows' generated files; the theme check sits beside it                        | R3, R4 |
| module touched  | `plugins/default/skills/bpmn/tests/convert.test.mjs:310`     | pins the step colours' hex values; follows the theme                                              | R7     |
| must not change | `plugins/flows/skills/diagrams/tests/gate-page.test.mjs:441` | the gate page loads nothing from outside and starts no process                                    | R1     |
| must not change | `tools/installer/ui/view.ts:41`                              | `styleText` drops colour for `NO_COLOR` and a pipe                                                | R8     |
| must not change | `plugins/default/skills/bpmn/scripts/convert.mjs:97`         | the process-file format users keep in their projects                                              | R7     |

### Flow

```flow
you    @1,1  You                                {stage 1}
src    @2,1  theme.json | the one theme         {key, new, stage 1}
gen    @2,2  theme-copies.mjs | writes copies   {new, stage 1}
pages  @1,3  flows pages | diagrams, gate       {stage 2}
bpmn   @2,3  BPMN pictures                      {stage 2}
login  @3,3  Login page                         {stage 2}
you -> src: edits        {hot, stage 1}
src -> gen: read by      {hot, new, stage 1}
gen -> pages: JS         {hot, new, stage 2}
gen -> bpmn: JS          {new, stage 2}
gen -> login: CSS        {new, stage 2}
stage 1: The theme is written once; the script checks its contrast and writes every copy.
stage 2: Pages and pictures take their colours from their own copy.
```

### Files

```files
+ tools/theme/theme.json  the one theme: roles, light and dark values, BPMN step colours, fonts
+ scripts/theme-copies.mjs  checks contrast, writes every copy, reports stale ones
+ scripts/theme-copies.test.mjs  contrast, validation and drift cases
+ plugins/flows/skills/diagrams/scripts/theme.mjs  generated copy for the diagrams page and the gate page
+ plugins/default/skills/bpmn/scripts/theme.mjs  generated copy for BPMN
+ tools/http-runner/src/theme.css  generated copy for the login page
+ docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md  why there are copies
~ GLOSSARY.md  the term Theme
~ docs/components/flows.md  the diagrams' colours come from their theme copy
~ docs/components/http-runner.md  the login page's colours come from its theme copy

~ scripts/check-repo.mjs  fails on a stale copy or a low ratio
~ AGENTS.md  where the theme lives; generated copies are not edited
~ plugins/flows/skills/diagrams/scripts/render.mjs  reads its copy
    - THEME  replaced by the copy
    - tokens  only the deleted :root lines used it

    ~ css  starts with ROOT_CSS and uses the theme's role names
    ~ mermaidConfig  maps roles to Mermaid variables per mode
~ plugins/flows/skills/diagrams/tests/render.test.mjs  tokens, Mermaid's per-mode variables, every variable defined
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  CSS tokens and arrowheads from its copy
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  tokens, main arrow, every variable defined
~ plugins/default/skills/bpmn/scripts/convert.mjs  step colours from its copy
~ plugins/default/skills/bpmn/scripts/picture.mjs  page background and default colours from its copy
~ plugins/default/skills/bpmn/tests/convert.test.mjs  expected colours follow the theme
~ plugins/default/skills/bpmn/tests/draw.test.mjs  the red step's fill follows the theme
~ tools/http-runner/src/login_page.rs  tokens from the generated CSS
~ tools/http-runner/tests/login_page.rs  the served page carries the theme inline
~ tools/installer/ui/view.ts  blue accent, no page colours
~ tools/installer/install.ts  title in the accent
~ tools/installer/ui/view.test.ts  frame, pointer and title escape codes
scripts/check-repo.mjs uses scripts/theme-copies.mjs
plugins/flows/skills/diagrams/scripts/render.mjs uses plugins/flows/skills/diagrams/scripts/theme.mjs
plugins/flows/skills/diagrams/scripts/gate-page.mjs uses plugins/flows/skills/diagrams/scripts/theme.mjs
plugins/default/skills/bpmn/scripts/convert.mjs uses plugins/default/skills/bpmn/scripts/theme.mjs
plugins/default/skills/bpmn/scripts/picture.mjs uses plugins/default/skills/bpmn/scripts/theme.mjs
tools/http-runner/src/login_page.rs uses tools/http-runner/src/theme.css
```

### Seams

- Theme values: resolved in `tools/theme/theme.json` and `scripts/theme-copies.mjs`; never seen by the diagrams page,
  the gate page, BPMN or the login page, which read only their own generated copy; the installer takes none.
- Light vs dark: resolved in each page's CSS from the system setting (`prefers-color-scheme`), and once at load for
  Mermaid; never seen by the theme copies' readers in Node or Rust, which hold both modes as data.

### Decisions

- **D1** Which code does this change, today's folders or the merged diagrams plugin? → Today's folders
  (`plugins/flows/skills/diagrams/`, `plugins/default/skills/bpmn/`); the diagrams merge follows and takes the theme
  as one more copy in place of its planned `lib/theme.mjs`; its R6 and R7 are rewritten there (user, 2026-12-20).
- **D2** Which values? → Paper from `mock/palettes.mjs` (`paper`, status colours as they are) with Cobalt's fill and
  soft tint from `mock/accents.mjs` (`cobalt`) (user picked the look; carrying the files' values over is the agent's
  call).
- **D3** How do the parts' own token names meet the theme? → One role set: `bg surface divider edge text muted accent
onAccent accentSoft error add mod del move`, plus `bpmnColours`; each part renames its variables to these roles, and
  the gate page's `--faint` and `--dim` become `muted` (agent's call; user yes in grill round 1, keys corrected in plan
  review round 1, 2026-12-20).
- **D4** What does the contrast check cover? → Every role by class, in both modes: backgrounds (`bg surface accentSoft`)
  are what the others are measured on; text roles (`text muted accent error
add mod del move`) at 4.5:1 on `bg` and `surface`; `text`, `muted` and `accent` at 4.5:1 on `accentSoft`, the
  change marks and `error` too since Task 7 (user, 2026-12-21); `onAccent`
  at 4.5:1 on `accent`; graphic roles (`edge accent`) at 3:1 on `bg` and `surface`; `divider` exempt; each BPMN colour's
  text and outline at 4.5:1 on its fill and outline at 3:1 on `bg` (other BPMN tools draw a step's label in its
  outline colour). A role in no class is refused. Dimming by opacity goes
  (agent's call; user yes in grill round 1; by class in plan review round 1; BPMN outline at 4.5:1 in round 2,
  2026-12-20).
- **D5** Where do BPMN's theme colours go? → The picture: bpmn-js's default line and label colours and the page
  background come from the theme; the `.bpmn` keeps writing each step's fill and outline, now the theme's (agent's
  call; user yes in grill round 1, 2026-12-20).
- **D6** Fonts → one sans stack and one mono stack for every page and the login page, the gate page's stacks, so the
  gate page's text widths don't change (agent's call; user yes in grill round 1, 2026-12-20).
- **D7** Installer colours → frame, pointer and title blue through one `ACCENT` constant in `view.ts`; green, yellow
  and red stay as they are; page headings and their dots uncoloured; no generated copy (user, grill round 1 and plan
  review round 1, 2026-12-20).
- **D8** Where Cobalt shows → only what should catch the eye: selected tab or row (soft tint and an accent edge), links,
  count chips (the gate
  page's "asked in chat" dot too), the key box and main arrow of a graph, also while the stage player shows them,
  focus rings, the main button, selected text (soft tint) (user,
  grill round 1 and plan review round 1, 2026-12-20).
- **D9** How copies stay fresh → the repo check, and so the commit hook, fails on a stale copy and names
  `node scripts/theme-copies.mjs`; the build regenerates nothing (user, grill round 1, 2026-12-20).
- **D10** Record → ADR 0024 (one theme file, a generated copy per part) and the glossary term **Theme**, committed with
  the theme file (user, grill round 1, 2026-12-20).
- **D11** Links one shade darker than the accent? → No: links, focus and buttons share one Cobalt; `accentText` is
  dropped (user, plan review round 1, 2026-12-20).
- **D12** Name of the hairline role → `divider`, so a leftover `--line` is undefined and the variable test catches it
  (user, plan review round 1, 2026-12-20).

## Global Constraints

- Theme values: resolved in `tools/theme/theme.json` and `scripts/theme-copies.mjs`; never seen by the diagrams page,
  the gate page, BPMN or the login page, which read only their own generated copy; the installer takes none.
- Light vs dark: resolved in each page's CSS from the system setting (`prefers-color-scheme`), and once at load for
  Mermaid; never seen by the theme copies' readers in Node or Rust, which hold both modes as data.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack skill for Task 5 (Rust): rust-skills `rust-best-practices`.
- Contrast floors (spec R3, D4): text roles 4.5:1, graphic roles 3:1, `divider` exempt, in light and in dark.
- Pages load nothing from outside: no font, stylesheet or script URL is added (spec R1, `gate-page.test.mjs:441`).
- Generated copies start with the line `Generated by scripts/theme-copies.mjs from tools/theme/theme.json. Do not
edit.` in their comment syntax. The JS copies write every object one property per line and the CSS as a template
  literal, so prettier (`--single-quote --print-width 120`) leaves them byte for byte. Every copy ends in exactly one
  `\n`
  (the hook's end-of-file fixer).
- No version, dependency or `package.json` change; Node standard library only.
- Tests take expected colours from the theme (its copy, `readTheme` or `include_str!`), never a hex literal, so a
  theme change edits no test (R4).

## Review Focus

1. A CRLF checkout (Windows, `core.autocrlf=true`): a copy that differs only in line endings must not count as stale.
   Test in Task 1.
2. A theme file with a missing or extra role, a non-hex value, or a missing BPMN colour: the script names it. Test in
   Task 1;
   that the CLI writes only after both checks pass is read in review.
3. Dark mode on a page with Mermaid diagrams: notes and subgraphs must not keep Mermaid's light defaults (`#fff5ad`
   notes, derived grey borders). Test in Task 2.
4. A renamed CSS variable left behind: every `var(--x)` a page uses must be defined. Test in Tasks 2, 3 and 5.
5. A process file that names `red` for a step: it still draws, with the theme's red. Test in Task 4.

## Test seams

- `scripts/theme-copies.mjs` exports `readTheme`, `contrastProblems`, `expectedCopies`, `staleCopies`: catches
  validation, contrast math, every copy's exact text and drift; misses how a page looks.
- `node scripts/check-repo.mjs`: catches that a stale copy or a low ratio fails the hook with the fix named; misses
  which copy a part actually imports.
- `renderPage(markdown, root)` in `render.mjs`: catches the page's tokens, that every variable is defined, Mermaid's
  per-mode variables and the absence of opacity dimming; misses rendered pixels and Mermaid's own derived colours.
- `gatePage(spec, plan, options)` in `gate-page.mjs`: catches the page's tokens, that every variable is defined, the
  main arrow's colour and that it still loads nothing from outside; misses rendered pixels.
- `convert(text)` in `bpmn/scripts/convert.mjs`: catches step fills and outlines by name; misses the picture.
  `draw.test.mjs` runs only where the packages and a browser are present (`NEEDS_PACKAGES`).
- `tools/http-runner/tests/login_page.rs` over HTTP: catches the served page carrying the theme inline, every variable
  defined, and the CSP unchanged; misses rendered pixels.
- `render(s, data, size)` in `tools/installer/ui/view.ts`: catches the escape codes for frame, pointer, title and
  headings; misses a real terminal's palette.

## Tasks

### Task 1: The theme file, its copies and the check that holds them

**Does:** Adds the one theme file, a script that checks its contrast and writes each part's copy, and makes the repo
check fail on a stale copy or a low ratio.
**Delivers:** R3, R4, R9
**Depends on:** none
**Adds:** `tools/theme/theme.json`; `scripts/theme-copies.mjs` with `readTheme`, `contrastProblems`, `expectedCopies`,
`staleCopies`; the three generated copies
**Size:** ~330

**Files:**

- Create: `tools/theme/theme.json`
- Create: `scripts/theme-copies.mjs`
- Create: `scripts/theme-copies.test.mjs`
- Create: `plugins/flows/skills/diagrams/scripts/theme.mjs`
- Create: `plugins/default/skills/bpmn/scripts/theme.mjs`
- Create: `tools/http-runner/src/theme.css`
- Create: `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md`
- Modify: `GLOSSARY.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/components/http-runner.md`

- Modify: `scripts/check-repo.mjs`
- Modify: `AGENTS.md`

**Interfaces:**

- Produces: `readTheme(root: string) → Theme` (throws naming every problem); `contrastProblems(theme) → string[]`;
  `expectedCopies(theme) → Record<repoPath, text>`; `staleCopies(root, theme) → string[]` (repo paths). The copies:
  `plugins/flows/skills/diagrams/scripts/theme.mjs` exports `THEME` (`{ fonts: { sans, mono }, light, dark }`, roles
  camelCase) and `ROOT_CSS`; `plugins/default/skills/bpmn/scripts/theme.mjs` exports `COLOURS` (`{ blue: { fill,
stroke }, … }`) and `LIGHT` (the light roles), hex uppercase; `tools/http-runner/src/theme.css`.

- [ ] **Step 1: Write `tools/theme/theme.json`.** Keys: `fonts` (`sans`, `mono`: the gate page's stacks,
      `gate-page.mjs:527-528`, verbatim); `light` and `dark`, each with exactly the D3 roles; `bpmnColours` with
      exactly `blue orange green purple red`, each `{ fill, stroke }`. Values, lowercase hex, measured to pass D4:

      | role | light | dark |
      | --- | --- | --- |
      | bg | `#faf9f6` | `#1c1b19` |
      | surface | `#f2f0eb` | `#252421` |
      | divider | `#e2ded6` | `#363430` |
      | edge | `#8f897f` | `#7a756c` |
      | text | `#262421` | `#e9e6e0` |
      | muted | `#5f5a53` | `#aba59b` |
      | accent | `#2456c7` | `#7aa5f7` |
      | onAccent | `#ffffff` | `#1c1b19` |
      | accentSoft | `#e1e9fa` | `#22293a` |
      | error, del | `#a8342a` | `#ee9187` |
      | add | `#2f6b3a` | `#8cc79a` |
      | mod | `#8a5a00` | `#e0b25f` |
      | move | `#1f6577` | `#7fc3d3` |

      `bpmnColours` fill/stroke: blue `#e3ebf5`/`#4a6a96`, orange `#f5e9d8`/`#7d5a26`, green `#e2eedf`/`#44703f`,
      purple `#ece4f1`/`#6f5a85`, red `#f6e2df`/`#9a4038`.

- [ ] **Step 2: Write the failing tests in `scripts/theme-copies.test.mjs`.**
  - `the repository theme passes`: `contrastProblems(readTheme(root))` deep-equals `[]`.
    - `a text colour below 4.5:1 is named with its ratio`: `light.muted = '#9a958d'` gives a problem matching
      `/^light: muted on bg is 2\.82:1, needs 4\.5:1$/` (rounded down; assert with `some`, not a count).
  - `a BPMN outline below 3:1 is named`: `bpmnColours.red.stroke = '#e0b0a8'` gives a problem matching
    `/^light: bpmnColours\.red stroke on fill is 1\.\d\d:1, needs 4\.5:1$/`.
  - `bad theme files are refused`: `readTheme` throws for a missing `dark.move` (`/dark: missing role move/`), an extra
    `light.accentText` (`/light: unknown role accentText/`), `light.bg = '#fff'` (`/light\.bg: not a 6-digit hex/`)
    a missing `bpmnColours.red` (`/bpmnColours: missing red/`) and a missing `fonts.mono` (`/fonts: missing mono/`).
  - `every part gets its copy`: the keys of `expectedCopies(theme)` are the three copy paths; each text starts with the
    generated-file line and ends in exactly one `\n`; the flows copy contains `` `--accent-soft:
${theme.light.accentSoft};` ``
    and `@media (prefers-color-scheme: dark)`; the BPMN copy contains `` `fill:
'${theme.bpmnColours.blue.fill.toUpperCase()}'` ``;
    `theme.css` contains `color-scheme: light dark;`.
  - `a stale copy is reported, CRLF is not`: in a temp root with the theme file and the copies written, one copy
    rewritten with `\r\n` gives `[]`; one value changed in it gives that one path.
- [ ] **Step 3: Run** `node --test scripts/theme-copies.test.mjs`. Expected: FAIL, `scripts/theme-copies.mjs` not
      found.
- [ ] **Step 4: Implement `scripts/theme-copies.mjs`.** WCAG 2 relative-luminance ratio, rounded down to two decimals
      in messages. The D4 classes are constants in the script; `readTheme` refuses a role in no class and a missing
      font. Messages read
      `<mode>: <fg> on <bg> is <r>:1, needs <min>:1` and `light: bpmnColours.<name> <text|stroke> on <fill|bg> is <r>:1, needs <min>:1`. `expectedCopies(theme)`:
  - flows copy: `THEME` and `ROOT_CSS`, a template literal: `:root { color-scheme: light dark; --sans: …; --mono: …;
--bg: …; … }` then `@media (prefers-color-scheme: dark) { :root { … } }`, names kebab-case (`onAccent` →
    `--on-accent`).
  - BPMN copy: `COLOURS` and `LIGHT`, hex uppercase (the BPMN tests pin `/^#[0-9A-F]{6}$/`).
    - `theme.css`: the same `:root` and dark block, one declaration per line.
  - each copy ends in one `\n`.

    Every object one property per line. `staleCopies` compares each file, CRLF turned to LF. Run directly
    (`import.meta.main`), it prints the problems and exits 1 writing nothing when `readTheme` throws or
    `contrastProblems` is not empty; otherwise it writes every copy and prints each path. Follow
    `scripts/flows-uses.mjs`'s shape: pure exported functions, the CLI at the end.
- [ ] **Step 5: Run** `node scripts/theme-copies.mjs`, then `node --test scripts/theme-copies.test.mjs`. Expected: three
      paths printed; all tests PASS.
- [ ] **Step 6: The repo check.** Beside the flows-uses block (`check-repo.mjs:103-111`) push a `readTheme` error as one
      problem, each `contrastProblems` line as `tools/theme/theme.json: <problem>` and each stale path as `<path>: stale theme copy: run node scripts/theme-copies.mjs`. Change one value in `tools/http-runner/src/theme.css` and run
      `node scripts/check-repo.mjs`. Expected: exit 1 with that line. Undo; it passes.
- [ ] **Step 7: Records.** Copy `docs/features/shared-theme/adr-0024-draft.md` to
      `docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md` (check 0024 is still free) and apply
      `docs/features/shared-theme/glossary-theme.patch` (`git apply`, not a file copy). Check both still match what
      Steps 1-6 built. `docs/components/flows.md`, Diagrams section, and `docs/components/http-runner.md`: one line
      each, the part's colours come from its generated theme copy, changed only through `tools/theme/theme.json`.
      AGENTS.md **Layout**: `tools/theme/theme.json`: the **Theme** every page and
      picture uses; `node scripts/theme-copies.mjs` writes its copies (ADR 0024). AGENTS.md **Traps**: never edit
      `plugins/flows/skills/diagrams/scripts/theme.mjs`, `plugins/default/skills/bpmn/scripts/theme.mjs` or
      `tools/http-runner/src/theme.css`; change `tools/theme/theme.json` and run the script.
- [ ] **Step 8: Format check.** Run `npx -y prettier@3 --check --no-config --print-width 120 --single-quote tools/theme/theme.json plugins/flows/skills/diagrams/scripts/theme.mjs plugins/default/skills/bpmn/scripts/theme.mjs scripts/theme-copies.mjs scripts/theme-copies.test.mjs`. Expected: all pass; if a copy fails, change the
      generator's output, not the copy. Run `npm run scan-skills` (without pipx, run the scanner through uvx):
      no new finding for the two `theme.mjs` copies.
- [ ] **Step 9: Commit** `git add -- tools/theme scripts/theme-copies.mjs scripts/theme-copies.test.mjs plugins/flows/skills/diagrams/scripts/theme.mjs plugins/default/skills/bpmn/scripts/theme.mjs tools/http-runner/src/theme.css docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md GLOSSARY.md docs/components/flows.md docs/components/http-runner.md scripts/check-repo.mjs AGENTS.md`, message "Add the theme
      file, the script that checks it and writes each part's
      copy, and the repo check that holds them."

### Task 2: The diagrams page uses the theme

**Does:** Gives the diagrams page (`render.mjs`) and its Mermaid diagrams the theme in both modes, with readable
dimmed text.
**Delivers:** R1, R2, R6
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~100

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/render.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/render.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/render.mjs  takes its colours and fonts from the theme copy
        - THEME  replaced by the copy
    - tokens  only the deleted :root lines used it
    ~ css  starts with ROOT_CSS and uses the theme's role names
    ~ mermaidConfig  per-mode variables from the roles
```

**Interfaces:**

- Consumes: `THEME`, `ROOT_CSS` from `./theme.mjs` (Task 1).

- [ ] **Step 1: Write the failing tests** in `render.test.mjs`, on `renderPage` output:
  - `the page takes its tokens from the theme`: the HTML contains `ROOT_CSS` verbatim and no `#fbfaf7`.
  - `every variable the page uses is defined`: every `var(--x)` in the HTML names a property defined in `ROOT_CSS`.
  - `Mermaid gets one variable set per mode`: the inline script's `themes` JSON has, per mode, `background` = `bg`,
    `noteBkgColor` = `surface`, `noteTextColor` = `text`, `noteBorderColor`, `clusterBorder`, `primaryBorderColor` and
    `lineColor` = `edge`, `fontFamily` = `THEME.fonts.sans`, and `darkMode` false in light, true in dark.
    - `dimmed text is a colour, not transparency`: the CSS has no `opacity: 0.7`, and has
      `.overview .node.other :is(span, p) { color: var(--muted) !important; }`.
  - `the selected tab and file are tinted`: the CSS has `.cmap .tab.on` and `.cmap .tree .file.on` with
    `background: var(--accent-soft)`.

- [ ] **Step 2: Run** `node --test plugins/flows/skills/diagrams/tests/render.test.mjs`. Expected: the five new tests
      FAIL.
- [ ] **Step 3: Implement.** Delete `THEME` (`render.mjs:15-47`) and `tokens` (`:276-279`) and import `THEME`,
      `ROOT_CSS`; reword the comment
      at `:282` ("a token from the theme copy"); keep Mermaid's
      `fontSize: '16px'` as a constant in `render.mjs`. `css()` starts with `ROOT_CSS` in place of the `:root` and dark
      lines (`:283-284`). Renames: `--panel` → `--surface`, `--line` → `--divider`, `--link` → `--accent`. The selected
      tab and file (`.cmap .tab.on` `:323`, `.cmap .tree .file.on` `:331`) get `background: var(--accent-soft)`; the
      tab also an `--accent` underline, the file keeps its inset bar (`:332`, now `--accent`). Add `::selection { background: var(--accent-soft) }`. Replace `.outline .same > * { opacity: 0.7 }` with `color: var(--muted)`, and
      `.overview .node.other { opacity: 0.7 }` (`:314`) with `.overview .node.other :is(span, p) { color: var(--muted) !important; }`: Mermaid colours each label span itself, the way the stroke rules at `:310-313` need
      `!important`. `mermaidConfig` per mode:
      `background: bg, primaryColor: surface, primaryTextColor: text, primaryBorderColor: edge, lineColor: edge, secondaryColor: surface, secondaryBorderColor: edge, tertiaryColor: bg, tertiaryBorderColor: edge, edgeLabelBackground: bg, clusterBkg: bg, clusterBorder: edge, noteBkgColor: surface, noteTextColor: text, noteBorderColor: edge, fontFamily: sans, fontSize, darkMode`.
- [ ] **Step 4: Run** the render tests. Expected: PASS, the old ones included.
- [ ] **Step 5: Look.** Render `docs/features/shared-theme/plan.md` with `render.mjs` into the scratchpad and screenshot
      it light and dark, wide and 390 px: Cobalt only on links, the selected tab and file, focus; diagrams readable in
      dark; the grey node of a `>` move outside the map still looks dimmed. Run `npm run scan-skills` (uvx without
      pipx).
- [ ] **Step 6: Commit** `git add -- plugins/flows/skills/diagrams/scripts/render.mjs plugins/flows/skills/diagrams/tests/render.test.mjs`, message "Give the diagrams page and its Mermaid diagrams
      the theme."

### Task 3: The gate page uses the theme

**Does:** Gives /design-feature's gate page the theme in both modes, with readable faint text, visible graph lines and
a Cobalt main arrow.
**Delivers:** R1, R6
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~100

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`

**Interfaces:**

- Consumes: `ROOT_CSS` from `./theme.mjs` (Task 1).

- [ ] **Step 1: Write the failing tests** in `gate-page.test.mjs`:
  - `the gate page takes its tokens from the theme`: the page HTML contains `ROOT_CSS` verbatim and none of `#f6f6f4`,
    `#9a5800`.
  - `every variable the gate page uses is defined`: every `var(--x)` in the HTML, and every `'--x'` passed to `mk(` in
    its script, is defined in `ROOT_CSS` or is one of the layout variables `--ease --pad --cg --sec --gut --k`.
    - `the main arrow is Cobalt`: the CSS rules for `.edge.is-hot` and `.flow.is-staged .edge.is-hot.now` use
      `var(--accent)`, `.flow.is-staged .node.is-key.now .sh` too, and the script contains `mk('ahs', '--accent')`.
      The existing "loads nothing from outside" test (`:441`) must keep passing with `./theme.mjs` in the module graph.
- [ ] **Step 2: Run** `node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs`. Expected: the three new
      tests FAIL.
- [ ] **Step 3: Implement.** The `CSS` head (`gate-page.mjs:521-541`) keeps its layout variables and takes colours and
      fonts from `ROOT_CSS`. Renames: `--node` → `--surface`; `--strong` and `--body` → `--text`; `--dim` and `--faint`
      → `--muted`; `--ok` → `--add`; `--risk` → `--del` for gone marks and `--error` for `.miss` (`:672`); hairlines
      `--line` → `--divider`, graph lines, box outlines and the stage ticks (`.edge` `:599`, `.node .sh` `:607`, `.ticks i` `:594`) → `--edge`.
      `.edge.is-hot` (`:602`) and `.node.is-key .sh` (`:612`) → `--accent`; the stage player's `now` rules (`:629-630`)
      would turn them back to `--text`, so add `.flow.is-staged .edge.is-hot.now` and
      `.flow.is-staged .node.is-key.now .sh` with `stroke: var(--accent)`. `::selection { background: var(--accent-soft) }`. Arrowheads (`:811`): `ah` → `--edge`,
      `ahf` → `--muted`, `ahs` → `--accent`, `ahn` → `--add`. `.inchat::before` (`:570`) stays `--accent` (D8); fix
      the comment at `:520`. `:focus-visible` → `--accent`. Remove the `opacity: .8` on `.node.is-gone .s`; keep the
      stage player's `.off` opacity, which hides, not dims.
- [ ] **Step 4: Run** the gate-page tests. Expected: PASS, including the layout tests (fonts unchanged, D6).
- [ ] **Step 5: Look.** Build a gate page from the test fixtures (`tests/fixtures/gate-page/spec.txt`, `plan.txt`, the
      way `rootFor` in `gate-page.test.mjs:20` does); this run's own plan no longer builds once Task 1's `+` files
      exist. Screenshot it light and dark, wide and 390 px, and once with the stage player on stage 2.
- [ ] **Step 6: Commit** `git add -- plugins/flows/skills/diagrams/scripts/gate-page.mjs plugins/flows/skills/diagrams/tests/gate-page.test.mjs`, message "Give the gate page the theme."

### Task 4: BPMN pictures use the theme

**Does:** Draws BPMN pictures in the theme's light colours, with calmer step colours that keep their names.
**Delivers:** R7
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~50

**Files:**

- Modify: `plugins/default/skills/bpmn/scripts/convert.mjs`
- Modify: `plugins/default/skills/bpmn/scripts/picture.mjs`
- Modify: `plugins/default/skills/bpmn/tests/convert.test.mjs`
- Modify: `plugins/default/skills/bpmn/tests/draw.test.mjs`

**Interfaces:**

- Consumes: `COLOURS`, `LIGHT` from `./theme.mjs` (Task 1).

- [ ] **Step 1: Change the expectations.** `convert.test.mjs`'s `departments get colours in order` (`:310-340`): fills
      in order are `COLOURS.blue.fill, COLOURS.orange.fill, COLOURS.green.fill, COLOURS.purple.fill, COLOURS.blue.fill, COLOURS.blue.fill`; `s_b` is `COLOURS.orange`; a step whose `colours` entry is `red` gets `COLOURS.red`.
      `convert.test.mjs:180`: `s_toString`'s fill is `COLOURS.red.fill`. `draw.test.mjs:131`: `fill('fix')` equals
      `COLOURS.red.fill`. Both import `COLOURS` from `../scripts/theme.mjs`.
- [ ] **Step 2: Run** `node --test plugins/default/skills/bpmn/tests/convert.test.mjs`. Expected: FAIL on the fills.
- [ ] **Step 3: Implement.** `convert.mjs` drops its own `COLOURS` map (`:24-30`) and imports `COLOURS`; its Map uses
      become object access: `DEPARTMENT_COLOURS` (`:31`) reads `COLOURS[c]`, the check at `:189-190` uses
      `Object.hasOwn(COLOURS, colour)` and `Object.keys(COLOURS)`, `:221` reads `COLOURS[own[step.id]]`. The names a
      process file may use stay `blue, orange, green, purple, red`. `picture.mjs:131-135` is one template literal
      run in the browser, so interpolate: `background:${LIGHT.bg}` at `:133`, and `:135` becomes
      `const viewer = new BpmnJS(${JSON.stringify({ container: '#c', bpmnRenderer: { defaultFillColor: LIGHT.bg, defaultStrokeColor: LIGHT.muted, defaultLabelColor: LIGHT.text } })});`.
- [ ] **Step 4: Run** the BPMN tests: `export PATH="$PATH:$(dirname $WEB_MCP_CHROME)"` first, then `node --test plugins/default/skills/bpmn/tests/`. Expected: PASS.
- [ ] **Step 5: Look.** Write `draw.test.mjs`'s `ORDER` process (`:22`) to a scratch `.process.json`, draw it with
      `draw.mjs` on this branch and on `main`, and compare the PNGs: same boxes, labels and arrows; calmer colours. Run
      `npm run scan-skills` (uvx without pipx).
- [ ] **Step 6: Commit** `git add -- plugins/default/skills/bpmn/scripts/convert.mjs plugins/default/skills/bpmn/scripts/picture.mjs plugins/default/skills/bpmn/tests/convert.test.mjs plugins/default/skills/bpmn/tests/draw.test.mjs`, message "Draw BPMN pictures in the theme's colours."

### Task 5: The http-runner login page uses the theme

**Does:** Gives the login page the theme in both modes, still all inline.
**Delivers:** R5, R6
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~45

**Files:**

- Modify: `tools/http-runner/src/login_page.rs`
- Modify: `tools/http-runner/tests/login_page.rs`

**Interfaces:**

- Consumes: `tools/http-runner/src/theme.css` (Task 1).

- [ ] **Step 1: Write the failing test** `page_carries_the_theme_inline` in `tests/login_page.rs`, beside
      `shows_host_and_each_field`: the served page contains `include_str!("../src/theme.css")` verbatim, no
      `oklch(`, no `<link` or `url(`; every `var(--x)` in it is defined in the page's own style; the CSP header is
      unchanged.
- [ ] **Step 2: Run** `cargo test -p http-runner --test login_page`. Expected: the new test FAILS.
- [ ] **Step 3: Implement.** `const THEME_CSS: &str = include_str!("theme.css");` and `shell()` writes
      `<style>{THEME_CSS}{STYLE}</style>`. In `STYLE` (`:515-551`) delete the two `:root` palette blocks and the
      Hallmark comments that describe them; keep `--radius` and `--dur`. Renames: `--color-paper` → `--bg`,
      `--color-panel` → `--surface`, `--color-ink` → `--text`, `--color-muted` → `--muted`, `--color-rule` → `--edge`
      for inputs (`:542`) and `--divider` for the group frame (`fieldset`, `:537`),
      `--color-error` → `--error`, `--color-accent` → `--accent`, `--color-accent-ink` → `--on-accent`,
      `--color-accent-deep` → `color-mix(in srgb, var(--accent) 85%, var(--text))`, `--font-body` → `--sans`,
      `--font-mono` → `--mono`. `::selection` (`:531`) → `var(--accent-soft)`. Delete `:disabled { opacity: 0.5 }`
      (`:544`): nothing on the page is disabled.

- [ ] **Step 4: Run** `cargo test -p http-runner`, `cargo clippy -p http-runner --all-targets --locked -- -D warnings`,
      `cargo fmt --all -- --check`. Expected: all pass.
- [ ] **Step 5: Commit** `git add -- tools/http-runner/src/login_page.rs tools/http-runner/tests/login_page.rs`,
      message "Give http-runner's login page the theme."

### Task 6: The installer's accent turns blue

**Does:** Makes the installer's frame, pointer and title blue and leaves its page headings uncoloured; its green,
yellow and red stay as they are.
**Delivers:** R8
**Depends on:** none
**Adds:** `ACCENT` in `tools/installer/ui/view.ts`
**Size:** ~25

**Files:**

- Modify: `tools/installer/ui/view.ts`
- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/ui/view.test.ts`

**Interfaces:**

- Produces: `export const ACCENT = 'blue'` in `view.ts`, read by `install.ts` through its existing import (`:42`).

- [ ] **Step 1: Write the failing tests** in `view.test.ts` (the file forces colour at `:2`): the start screen's frame
      starts with `\x1b[34m╭─` and contains no `\x1b[35m`; a page title is bold (`\x1b[1m`) with no colour code before
      its text; the existing `\x1b[32m+ mcp-azure` check stays.
- [ ] **Step 2: Run** `node --test tools/installer/ui/view.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** `frame`'s default colour (`view.ts:49`), `pointer` (`:184`) and the two
      `dead-agent-skills` titles (`view.ts:257`, `install.ts:74`) use `ACCENT`. Delete `COLORS` (`view.ts:175-182`) and
      `type Color` (`:7`), which only `COLORS` used;
      the page dot and title (`:248-249`) and the page heading (`:290`) are uncoloured, the title bold. `paint`
      (`:41`) is untouched.
- [ ] **Step 4: Run** `node --test tools/installer/ui/view.test.ts tools/installer/ui/ui.test.ts` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `git add -- tools/installer/ui/view.ts tools/installer/install.ts tools/installer/ui/view.test.ts`, message "Turn the installer's accent blue to match the theme."

### Task 7: The change marks are contrast-checked on the soft tint

**Does:** Makes the contrast check measure `error add mod del move` at 4.5:1 on `accentSoft`, where the diagrams page's
selected file row shows the change marks.
**Delivers:** R3
**Depends on:** Task 1
**Added:** 2026-12-21, by the user's decision "The contrast check leaves out the change marks on the selected row's tint".
**Adds:** nothing new
**Size:** ~15

**Files:**

- Modify: `scripts/theme-copies.mjs`
- Modify: `scripts/theme-copies.test.mjs`

- [ ] **Step 1: Write the failing test** in `scripts/theme-copies.test.mjs`: `a change mark below 4.5:1 on the soft tint is named`: a `light.mod` that passes on `bg` and `surface` but not on `accentSoft` (for example `#9a5a00`)
      gives a problem matching `/^light: mod on accentSoft is \d\.\d\d:1, needs 4\.5:1$/`; assert with `some`.
- [ ] **Step 2: Run** `node --test scripts/theme-copies.test.mjs`. Expected: the new test FAILS.
- [ ] **Step 3: Implement.** In `FLOORS`, the `accentSoft` class becomes
      `[['text', 'muted', 'accent', 'error', 'add', 'mod', 'del', 'move'], ['accentSoft'], 4.5]`.
- [ ] **Step 4: Run** the test file and `node scripts/check-repo.mjs`. Expected: PASS; no colour changes.
- [ ] **Step 5: Commit** `git add -- scripts/theme-copies.mjs scripts/theme-copies.test.mjs`, message "Check the change
      marks' contrast on the soft tint too."
