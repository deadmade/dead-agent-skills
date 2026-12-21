# Plan review, round 1: Naming

Rubric: `naming.md` (flows 0.6.96), kinds Domain, Pattern, Meaning, Plan text. Glossary: `GLOSSARY.md`. Naming is never
blocking. Checks run: read the spec, the plan, flow.md's Grounding and Prior art, prior-art.md, ADRs 0015, 0018, 0020,
0023, 0024 and `GLOSSARY.md`; read the code each name lands in (`gate-page.mjs`, `render.mjs`, `convert.mjs`,
`picture.mjs`, `draw.mjs`, `view.ts`, `ui.ts`, `context.ts`, `install.ts`, `login_page.rs`, `flows-uses.mjs`); searched the
tracked files for `theme`, `THEME`, `PICTURE`, `DEPARTMENTS`, `TERMINAL`, `ROOT_CSS`; computed two contrast ratios with
Node 26.14 (`node` from the nix store; no `node_modules` needed). Nothing was built or run beyond that.

## N1. Role `line` keeps its name but changes what it means (should-fix)

- **Name:** `line` (CSS `--line`), plan.md Task 1 Step 1 (role list) and Task 4 Step 3. **Kind:** Pattern, a name that
  already means something else.
- **Evidence:** In `gate-page.mjs` today `--line` is the graph line: `.edge { stroke: var(--line) }` (:599),
  `.node .sh { stroke: var(--line) }` (:607), arrowhead marker `mk('ah', '--line')` (:811). Task 4 Step 3 (plan.md:386-387)
  moves those to `--edge` and keeps `--line` for the hairline dividers that spec R3 exempts. The spec calls the strong
  strokes "graph line" (spec.md:47-49: "every graph line, BPMN outline, input border and focus ring 3:1 ... Hairline
  dividers between rows may be lighter"), so the role named `line` is the one that is not a line in the spec's sense.
  Task 4 Step 1's test (plan.md:380-382) forbids `--faint` and `--dim` but not `--line`, and Step 3 does not list :811.
  I computed `#e2ded6` (light `line`) on `#faf9f6` (light `bg`): 1.27:1; dark `#363430` on `#1c1b19`: 1.39:1.
- **What a reader gets wrong:** A missed `var(--line)` or `'--line'` string in the gate page still resolves, so it
  silently draws a graph stroke at 1.27:1 (below the 3:1 R3 floor), and no check or test fails. The arrowheads at :811
  and the `.ticks` at :594 are exactly such cases. The reader of the role list also takes `line` for the graph line.
- **Options:**
  1. Rename the hairline role to `hairline` (`--hairline`) or `divider`; `edge` keeps the strokes. An old `--line`
     then resolves to nothing, and Task 4's test can forbid it.
  2. Keep `line`, but add `--line` to Task 4 Step 1's forbidden list and name :811 and :594 in Step 3.

## N2. Gate page `--accent` is renamed to `--accent`, and its one use changes meaning (should-fix)

- **Name:** `--accent`, plan.md Task 4 Step 3 ("`--accent` → `--accent`"). **Kind:** Pattern.
- **Evidence:** `gate-page.mjs:525,538` define `--accent` as amber, and the page's own comment (:520) says "amber asked
  in chat". Its only use is `.inchat::before { background: var(--accent) }` (:570), the dot beside what is asked in chat.
  The new `--accent` is Cobalt, and D8 (plan.md:133-134) lists where Cobalt shows: tab or row, links, count chips, key
  box and main arrow, focus rings, main button, selected text. The "asked in chat" dot is not on it.
- **What a reader gets wrong:** The identity rename reads as "no change", yet the dot turns from amber to Cobalt, a
  decision no gate has made, and amber now also belongs to the `mod` mark (spec R6). Nobody is told the dot moved.
- **Options:**
  1. Write the line as "`--accent` (amber, `.inchat` dot, :570) → decide: `--accent`, `--muted` or `--text`", and put the
     answer in D8.
  2. Give the dot its own role name only if D8 wants it to stay distinct; otherwise use `--muted`.

## N3. `TERMINAL.add`, `.mod`, `.del` are used for done, warn, failed and on/off (should-fix)

- **Name:** the `terminal` keys `add`, `mod`, `del` in theme.json and `TERMINAL` in `tools/installer/ui/theme.ts`
  (plan.md Task 1 Step 1 and Task 7 Step 3). **Kind:** Meaning.
- **Evidence:** Task 7 Step 3 (plan.md:492-493) has these read at `view.ts:193-220,275`, `ui.ts:180,186` and
  `context.ts:27-28`. Those lines paint `done` green and `failed` red (`ui.ts:180`), `warn` yellow and `error` red
  (`ui.ts:186`), `✓ done` green and `✗ failure` red (`install.ts:217-218` through `context.ts:27-28`), and toggles
  "will turn on" green and "will turn off" red (`view.ts:211`). None is a file being added, modified or deleted.
  The installer's own words are install, remove, outdated, done, failed. Spec R8 says new, outdated, removed (spec.md:76-79).
  `add mod del` are the files-block marks (`render.mjs:52` `MARKS`).
- **What a reader gets wrong:** `paint(TERMINAL.del, 'failed')` and `paint(TERMINAL.mod, text)` for a warning read as
  "deleted" and "modified". The names also tie the terminal's status colours to the change marks, so a change to the
  marks' meaning looks like it should move the terminal.
- **Options:**
  1. `terminal: { accent: 'blue', ok: 'green', warn: 'yellow', bad: 'red' }`, so `TERMINAL.ok` and `TERMINAL.bad`.
  2. Keep `add/mod/del` only for the three states R8 names (new, outdated, removed) and add `ok`/`bad` for done/failed
     and on/off. Note D7 (plan.md:131-132) limits the colours to installed, outdated and removed, while Task 7 recolours
     done, failed, warn and error as well; one of the two needs to change.

## N4. `departments` / `DEPARTMENTS` holds colour names, red included, and clashes with `departments` in the same file (should-fix)

- **Name:** theme.json `departments`, export `DEPARTMENTS` (plan.md Task 1 Steps 1 and 4; Task 5). **Kind:** Meaning,
  with a clash.
- **Evidence:** In `convert.mjs` a department is a lane: `const departments = []` (:113) and `department.colour` (:119).
  `DEPARTMENT_COLOURS` (:31) is the rotation of four, and it leaves `red` out. SKILL.md:54 says departments get four
  colours in turn and `colours` is for single steps (blue, orange, green, purple, red). The process file calls them
  `colours` (`convert.mjs:78,85`; the error at :190 reads "unknown colour ... known are ..."). Task 5 Step 3 (plan.md:419-420)
  imports `DEPARTMENTS` into this file and wraps it back into `COLOURS = new Map(Object.entries(DEPARTMENTS))`. That makes
  four names in one file for related things: `departments`, `DEPARTMENT_COLOURS`, `COLOURS`, `DEPARTMENTS`.
- **What a reader gets wrong:** `DEPARTMENTS` reads as the list of lanes (as the local `departments` is), and `.red`
  reads as a department fill, but red is only for a step the author colours by hand. Plan text has the same slip: Task 5
  Step 1 (plan.md:416) says "a step named `red` gets `DEPARTMENTS.red`"; the test colours step `x` red
  (`convert.test.mjs:337`).
- **Options:**
  1. Name the theme key and the export for what the process file calls them: `colours` in the BPMN copy as
     `export const COLOURS = ...`, so Task 5 drops the wrapper line, and `DEPARTMENT_COLOURS` stays the rotation.
  2. `bpmnColours` / `BPMN_COLOURS` if a bare `colours` reads too broad in theme.json. In Task 5 Step 1, say "a step
     whose `colours` entry is `red`".

## N5. The department fills are addressed as `departments` and as `light.departments` (should-fix)

- **Name:** `departments` (plan.md:213-214 vs :244-245 and :256). **Kind:** Plan text.
- **Evidence:** Step 1 lists `departments` (light only, BPMN) as a key of its own, beside `fonts`, `light`, `dark`,
  `terminal`, `contrast`, and says `light` and `dark` each hold "exactly the roles" `bg ... move`. The Step 2 test sets
  `light.departments.red.stroke`, and Step 4's problem text reads `light: departments.<name> ...`. Both put it under
  `light`. `readTheme` "throws naming a missing or extra role" (plan.md:207-208).
- **What a reader gets wrong:** An implementer who follows Step 1 writes a top-level key, and the Step 2 test and the
  message regex then fail. One who follows the test puts it under `light`, and `readTheme`'s exact-roles rule rejects
  it as an extra role. Either way a TDD cycle is spent on the plan's own disagreement.
- **Options:**
  1. Top-level `departments` (or the name from N4): rewrite the test as `departments.red.stroke` and the message prefix
     as `light: departments.red stroke on fill ...` (the mode stays, the path drops `light.`).
  2. Under `light`: say so in Step 1 and exempt it from the exact-roles check.

## N6. `--risk` → `--del` also colours the gate page's `.miss` rows (consider)

- **Name:** `del` as the target of `--risk`, plan.md Task 4 Step 3 (:386-387). **Kind:** Meaning.
- **Evidence:** `--risk` is used for gone marks (`.edge.is-gone` :600, `.tag.gone` :611, `.node.is-gone` :616-618) and
  for `.miss` (:672). `.miss` is set when a change has no task (`gate-page.mjs:1100`) or a file is "not in the Design's
  Files" (:1125-1127): a gap, not a removal. The theme has `error`, which has the same value as `del`
  (plan.md:230) and today only the login page and `.diagram-error` use it.
- **What a reader gets wrong:** `.miss { color: var(--del) }` reads as "this was deleted" for something that was left out.
- **Options:** map `.miss` to `--error`; or say in Task 4 that `--risk` splits into `--del` (gone) and `--error` (gaps).

## N7. `PICTURE` is too broad for four default colours (consider)

- **Name:** `PICTURE` in `plugins/default/skills/bpmn/scripts/theme.mjs` (plan.md Task 1 Step 4, Task 5 Step 3).
  **Kind:** Meaning.
- **Evidence:** It holds `{ background, fill, stroke, label }`, which Task 5 Step 3 (plan.md:421-422) passes to
  bpmn-js as `defaultFillColor`, `defaultStrokeColor`, `defaultLabelColor`, plus the page background. `picture.mjs`
  already has a local `picture` that is a screenshot path (:152), and a module named for pictures (`takePictures`).
- **What a reader gets wrong:** `PICTURE.fill` reads as the fill of a picture (or the file), not "the viewer's colour
  for shapes that carry none of their own".
- **Options:** `PICTURE_DEFAULTS`, or `VIEWER_COLOURS`.

## N8. Three files named `theme.mjs`, one of them hand-written (consider)

- **Name:** `scripts/theme.mjs` (generator) against `plugins/flows/skills/diagrams/scripts/theme.mjs` and
  `plugins/default/skills/bpmn/scripts/theme.mjs` (generated), plan.md:74-77. **Kind:** Pattern.
- **Evidence:** Task 2 Step 4 (plan.md:306-309) adds to AGENTS.md "never edit a theme copy (`theme.mjs`, `theme.css`,
  `theme.ts` beside a part's code)". The same plan edits `scripts/theme.mjs` in Task 1, and Step 7 stages all three by
  path. The repo's one precedent, `scripts/flows-uses.mjs`, names the generator for what it derives and writes into
  files with other names. No tracked file has a `generated` marker in its name (`git ls-files | rg generated` is empty).
- **What a reader gets wrong:** A search for `theme.mjs` returns the editable generator and two files that must never
  be edited. The AGENTS line only tells them apart by the words "beside a part's code".
- **Options:** name the generator `scripts/theme-copies.mjs` (matches `staleCopies`); or name the copies
  `theme.generated.mjs`, `theme.generated.css`, `theme.generated.ts`.

## N9. "The spec and plan pages" is the diagrams page, and a /design-feature gate does not show it (consider)

- **Name:** the Task 3 heading, Task 3 Does, the wiring map's `render.mjs:17` row (plan.md:33), and the flow graph's
  box "flows pages". **Kind:** Plan text / Domain.
- **Evidence:** `GLOSSARY.md:169` names /flows:diagrams' page "diagrams page" (under the Gate page's `_Avoid_`).
  `diagrams/SKILL.md:15-21` says a /design-feature gate shows the gate page instead of what `render.mjs` writes; the
  `render.mjs` page is for every other conductor's spec or plan and for `/flows:diagrams <file.md>`. The spec's R1 uses
  "spec, plan and gate pages", so the plan inherited it.
- **What a reader gets wrong:** "The spec and plan pages" next to "The gate page" (Task 4) reads as two different
  pages of this run's gate, when the gate shows one page, built from the spec and plan. Task 3's page is the one that
  gate does not show.
- **Options:** "The diagrams page uses the theme" for Task 3, and "diagrams page" in the wiring map and the flow graph;
  keep "gate page" for Task 4.

## N10. Glossary **Theme** says "sizes", the theme file holds none (consider)

- **Name:** the **Theme** entry, `GLOSSARY.md:76-79` (added by this run, D10). **Kind:** Domain.
- **Evidence:** The entry says "The one set of colours, fonts and sizes, in a light and a dark form". Task 1 Step 1's
  keys are `fonts`, `light`, `dark`, `departments`, `terminal`, `contrast`; no size. Task 3 Step 3 (plan.md:346-347)
  keeps Mermaid's `fontSize: '16px'` in `render.mjs`. The spec asks for colours and fonts only (spec.md:5, 29).
- **What a reader gets wrong:** Someone changing a size looks for it in `tools/theme/theme.json`, then finds it in
  `render.mjs` and the gate page's `--pad` and `--sec`, which stay local (plan.md:384-385).
- **Options:** drop "and sizes"; or add `fontSize` to the theme and say so in Task 3. Also "in a light and a dark
  form" does not hold for `departments`, `terminal` and `fonts`, so "colours in a light and a dark form, and fonts" is closer.

## N11. D3 names two roles differently from the keys (consider)

- **Name:** "base" and "accent tint" in D3 (plan.md:122-124) against `bg` and `accentSoft` (plan.md:218-229).
  D2 says "soft tint" (plan.md:119-120). **Kind:** Plan text.
- **Evidence:** D3 lists the role set as "base, surface, line, edge, text, muted, accent, accent text, on-accent,
  accent tint, ...". The spec uses "base" for the neutral set as a whole ("Paper base", spec.md:5; "the base's greys",
  spec.md:64-66), not for one role.
- **What a reader gets wrong:** A reader of D3 looks for a `base` key and an `accentTint` key, and reads "base" as the
  whole neutral set, which in the spec it is.
- **Options:** write D3 with the keys (`bg`, `accentSoft`); or rename `accentSoft` to `accentTint` and `bg` stays.

## N12. `copies(theme)` does not say that it returns expected text (consider)

- **Name:** `copies` (plan.md:191, :208-209, :258). **Kind:** Pattern.
- **Evidence:** It returns `Record<repoPath, text>`, the text each copy should hold; `staleCopies` compares the files
  with it. The precedent in `scripts/flows-uses.mjs` pairs `currentDeps` (:191) with `expectedDeps` (:228), and
  `check-repo.mjs` compares the two. Elsewhere in the plan "copy" is the file on disk.
- **What a reader gets wrong:** `copies(theme)` reads as the files already on disk (the copies), not what they should hold.
- **Options:** `expectedCopies(theme)`; or `renderCopies(theme)`.

## N13. The run's slug and the commit wording say "shared theme" (consider)

- **Name:** `shared-theme` (slug and spec title), and "the shared theme" in commit messages (plan.md:278-279, 360-361, 394,
  428-429, 462, 496-497). **Kind:** Plan text / Domain.
- **Evidence:** The glossary term is **Theme** (GLOSSARY.md:76), and ADR 0024's title says "One theme file". "Shared"
  is a glossary word with another meaning: **Shared plugin** (GLOSSARY.md:50-53) and the `plugins/shared/` folder
  (AGENTS.md Layout). The theme lives in `tools/theme/`, not in a shared plugin.
- **What a reader gets wrong:** A reader who sees `shared-theme` in `docs/history.md` or `git log` can look for a
  plugin under `plugins/shared/`.
- **Options:** slug `one-theme`, or keep the slug (the run folder is untracked, so a rename is free now and costs links
  later) and write "the Theme" in commit messages.
