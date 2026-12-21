# Visual surfaces of dead-claude-skills: what each looks like and where its look lives

Snapshot of `main` at c36c7282 (2026-12-20). Read-only survey; the only file written is this one.

Legend: **[V]** verified by reading the cited `file:line` (or by running a command, said where); **[I]** inferred.
Nothing was rendered or screenshotted: how a page "looks" below comes from its CSS and computed numbers, not from eyes.
No tests were run (`node_modules` is not installed in this checkout).

## 1. Answer in one screen

The repo ships **five surfaces of its own that draw colour**, plus one terminal UI, plus vendored ones it cannot edit.
They share no code and no token names. Three of them (`render.mjs`, `gate-page.mjs`, `login_page.rs`) each have a
hand-made light and dark palette switched by `prefers-color-scheme`; the BPMN picture has no dark form at all; the
installer uses the terminal's own 16 ANSI colours.

| #   | Surface                                                           | Who sees it                                  | Look lives in                                                                                              | Light/dark                                               |
| --- | ----------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1   | Diagrams page (`flows:diagrams`)                                  | user at a conductor gate                     | `plugins/flows/skills/diagrams/scripts/render.mjs:17-47` (`THEME`)                                         | `prefers-color-scheme`, CSS plus one JS read for Mermaid |
| 2   | Gate page (`/design-feature` gates 1 and 2)                       | user at the gate                             | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:521-704` (`CSS`)                                      | `prefers-color-scheme`, CSS only                         |
| 3   | BPMN `.bpmn` + `.png`                                             | user (and the agent, which looks at the PNG) | `plugins/default/skills/bpmn/scripts/convert.mjs:24-31` (`COLOURS`), `picture.mjs:133`, bpmn-js defaults   | none: fixed pastels on white                             |
| 4   | Login page (http-runner)                                          | user typing a login                          | `tools/http-runner/src/login_page.rs:515-551` (`STYLE`)                                                    | `prefers-color-scheme`, CSS only                         |
| 5   | Installer TUI                                                     | user at install                              | `tools/installer/ui/view.ts:40-42,175-185` + `ui.ts`, `context.ts:27-28`, `install.ts:74,217-218`          | none: terminal decides                                   |
| 6   | Vendored: brainstorming frame, waiting page, HTML-report scaffold | user in a browser                            | `plugins/flows/packs/**` (excluded from treefmt, changes only through `tools/upstream-sync/src/adapters/`) | frame: `prefers-color-scheme`; others: light only        |

Nothing else draws. Verified absences: no tracked `.css`, `.svg`, image or font file in the repo (only
`frame-template.html`) **[V** `git ls-files`**]**; no Mermaid or image in README/docs **[V]**; no Rust crate serves or
opens HTML for a human except `login_page.rs` **[V**, see section 9**]**; no plugin ships a Claude Code theme any more
(the Night City theme, mascot PNGs and hooks went in #209, `bcab96e0`, `docs/history.md:41`; the manifest schema now
rejects `themes`, `tools/harness-compiler/test/schema.test.ts:28`) **[V]**.

Headline findings:

- Same roles, four vocabularies: `--bg/--panel/--text/--muted/--line` (render), `--bg/--node/--text/--body/--dim/--faint/--line/--strong` (gate),
  `--color-paper/-panel/-ink/-muted/-rule/-accent*` (login), `--bg-primary/...` (vendored frame). Four bases (warm
  paper, neutral green-grey, cool blue, Apple grey) and four accents (blue link, amber, cobalt, azure).
- **No test pins any colour value of surfaces 1, 2 or 4.** Only BPMN (hex values, uppercase format) and the installer
  (`\x1b[32m`) have colour-pinning tests. See section 8.
- The gate page's layout arithmetic assumes font metrics (0.61 em mono, 0.64 em bold sans), and its test stubs text
  width, so a font change passes tests and can still misplace arrow labels (box titles at least shrink to fit at run time).
- The login page's CSP allows only inline `<style>`; the gate page's test forbids any external resource. A shared
  theme must be inlined into each file.

## 2. Diagrams page: `render.mjs`

**What**: `node render.mjs <doc.md> <out.html>` turns a spec/plan Markdown into one HTML page: text via `marked`, each
`mermaid` block via Mermaid, each `files` block and the plan's file map as a tree/pane/outline widget with a Mermaid
overview tab **[V** `render.mjs:1-6`**]**. Shown at every gate except `/design-feature`'s
(`docs/components/flows.md:123-126`) **[V]**, inline if the host can render HTML, otherwise as a path to open in a
browser (`skills/diagrams/SKILL.md`, step 4) **[V]**.

**Where the look lives**

| Thing                                                                                 | file:line                                                                                                    |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `THEME` object, "the only place that holds a colour or a font"                        | `render.mjs:15-47` **[V]**                                                                                   |
| fonts `sans`, `mono` (system stacks, no web fonts)                                    | `:18-21` **[V]**                                                                                             |
| light palette (10 tokens: bg panel text muted line link add mod del move)             | `:22-33` **[V]**                                                                                             |
| dark palette (same 10)                                                                | `:34-45` **[V]**                                                                                             |
| `mermaid.fontSize` 16px                                                               | `:46` **[V]**                                                                                                |
| tokens written to `:root`, `color-scheme: light dark`                                 | `:283` (via `tokens()` `:276-279`) **[V]**                                                                   |
| dark override                                                                         | `:284` `@media (prefers-color-scheme: dark)` **[V]**                                                         |
| the whole stylesheet                                                                  | `css()` `:281-363` **[V]**                                                                                   |
| Mermaid `themeVariables` built from the palettes (8 vars + font)                      | `mermaidConfig()` `:365-379` **[V]**                                                                         |
| scheme read once at load, then `mermaid.initialize({ theme:'base', themeVariables })` | `:385-393`; limitation noted `:381` **[V]**                                                                  |
| change-marker colours for the overview                                                | CSS `:310-313` (`stroke: var(--add) !important`), `classDef` names only in Mermaid source `:177-183` **[V]** |
| CDNs                                                                                  | `:11-13`: jsDelivr `mermaid@12.4.1` and `marked@18.2.0` (JS only, no CSS or fonts) **[V]**                   |

**Hard-coded colours outside `THEME`: 0.** 20 hex values in `THEME` (`:23-32`, `:35-44`); the only other `#hex` hit is
`#106` in a comment about `&#106;avascript` (`:399`) **[V** `rg '#[0-9a-fA-F]{3,8}'`**]**. No `rgb()`/`oklch()`. Two
`opacity: 0.7` rules do their own dimming: `.overview .node.other` (`:314`) and `.outline .same > *` (`:358`) **[V]**.

**Light vs dark**: CSS follows the OS live. Diagrams do not: `matchMedia` is read once (`:386`) and Mermaid bakes the
colours into each SVG, so an OS switch after load recolours the page but not drawn diagrams. The `--add/--mod/...`
node strokes (CSS variables) do follow live, so the overview is half live, half baked **[V** code; behaviour **I]**.
Unset Mermaid variables fall back to base-theme defaults, and `darkMode` is never set. In Mermaid 12.3.0's
`theme-base` (the version in the local checker cache, the page loads 12.4.1) that means `noteBkgColor` `#fff5ad`,
`noteTextColor` `#333`, and light-mode border maths (`mkBorder`) for derived colours, even in dark **[V** for 12.3.0:
`.../mermaid/dist/chunks/mermaid.core/chunk-BG4553SI.mjs:215-237`; 12.4.1 **I]**.

**Delivery**: one self-contained `.html` file (inline `<style>`, inline module `<script>`); needs network for the two
CDN scripts **[V** `:583-596`**]**. Written to the session scratchpad (SKILL.md step 3) **[V]**.

**External fonts/CDN**: no fonts; two jsDelivr scripts **[V]**.

**Spacing/radius/type**: no tokens; literals in the CSS: radii 4px/6px/8px (`:297,322,298`), base `1.0625rem/1.65`
(`:286`), h1-h4 `2.1/1.5/1.2/1.0625rem` (`:291-294`), main `72rem`, prose `46rem` (`:287-288`) **[V]**.

## 3. Gate page: `gate-page.mjs`

**What**: `node gate-page.mjs <1|2> spec.md plan.md out.html`: one read-only HTML file for `/design-feature` gates:
flow graph drawn by hand in SVG (no Mermaid), a stage player, then requirements, decisions, must-not-change, files,
tasks **[V** `gate-page.mjs:1-5`, `references/gate-page.md`**]**. Fully offline, no `marked`, no CDN.

**Where the look lives**

| Thing                                                                                                                                                                        | file:line                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `const CSS` (all styles)                                                                                                                                                     | `:521-704` **[V]**                                  |
| comment of intent: "colour means something or it is grey (amber asked in chat, green new, red gone)"                                                                         | `:520` **[V]**                                      |
| light tokens: `--bg #f6f6f4 --node #fdfdfc --line #a3a9a5 --strong/--text #1a1c1b --body #353a37 --dim #555b58 --faint #858a87 --accent #9a5800 --ok #1d7041 --risk #b3361c` | `:524-526` **[V]**                                  |
| fonts `--sans`, `--mono` (names `Cascadia Mono`, `JetBrains Mono` but nothing loads them)                                                                                    | `:527-528` **[V]**                                  |
| motion/space tokens `--ease --pad --cg 32px --sec 44px --gut 2.5rem`                                                                                                         | `:529-533`; `--sec` 40px under 900px `:684` **[V]** |
| `color-scheme: light dark`                                                                                                                                                   | `:523` **[V]**                                      |
| dark tokens (`--bg #0d0e0e --node #141716 --line #59605d --text #eceeed --body #c6ccc9 --dim #a0a8a4 --faint #737b77 --accent #eaa53f --ok #6cc592 --risk #ee7d66`)          | `:535-541` **[V]**                                  |
| SVG arrowheads recoloured by token (`style: fill:var(--line/--faint/--strong/--ok)`)                                                                                         | `:794-811` **[V]**                                  |
| geometry/type sizes of the drawing (`GEOM`, `TOP/GAP/PAD/HALO`), text-width estimates                                                                                        | `:233-249` **[V]**                                  |
| page assembly: single `<style>${CSS}</style>`                                                                                                                                | `:1222` **[V]**                                     |
| reduced motion                                                                                                                                                               | `:703` **[V]**                                      |

**Hard-coded colours outside the token blocks: 0.** 22 hex in the two `:root` blocks (11 light, 11 dark; `--strong`
and `--text` repeat a value). `currentColor` at `:585-586` (play glyph); `color-mix(in srgb, var(--line|--risk) ...)` at
`:594,616`. Inline JS only writes tokens (`style=fill:var(--x)`) or sizes **[V** `rg`**]**.

**Light vs dark**: CSS only; because everything (including SVG) reads CSS variables, a live OS switch recolours the whole
page including the graph **[V** code; behaviour **I]**.

**Delivery**: one self-contained `.html`, data inlined as JSON, script inlined **[V** `:1214-1229`**]**; path printed or shown
inline by the host. **External fonts/CDN: none**, and a test enforces it (section 8).

**Sizes**: base `15px/1.55` (`:544`); scale 11, 12, 12.5, 13, 13.5, 14, 15, 16, 30px plus SVG-only 18.5px/10.5px (px
in user units, scaled by `--k`); max width 1600px, 12-column grid (`:551-562`) **[V]**.

**Coupling worth knowing**: `labelWidth = 0.61 em`, `titleWidth = 0.64 em` (`:248-249`) size boxes and gaps. In the
browser a box title or second line wider than its box is shrunk to fit using the real text length
(`getComputedTextLength`, `:883-891`), but an arrow label has no such fallback **[V]**. A different font stack changes
real glyph widths and nothing in the test suite measures them (section 8).

## 4. BPMN picture: `convert.mjs`, `draw.mjs`, `picture.mjs`

**What**: `draw.mjs <name>.process.json` writes `<name>.bpmn` (XML with colours and layout) and `<name>.png` (plus
`.part-N.png` close-ups) next to it **[V** `draw.mjs:1-3,195-205`**]**. The agent opens the PNG and fixes the process
file until a stranger could follow it (`SKILL.md:8-9`) **[V]**; the user gets both files.

**Where the look lives**

| Thing                                                                                                                                               | file:line                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `COLOURS`: blue `#BBDEFB/#0D4372`, orange `#FFE0B2/#6B3C00`, green `#C8E6C9/#205022`, purple `#E1BEE7/#5B176D`, red `#FFCDD2/#831311` (fill/stroke) | `convert.mjs:24-30` **[V]**                                                                                                 |
| department rotation: blue, orange, green, purple (red only by explicit `colours`)                                                                   | `convert.mjs:31`, used `:119`, per-step `:218-222`; user doc `SKILL.md:54-55` **[V]**                                       |
| colours written into XML as `bioc:fill/bioc:stroke` and `color:background-color/color:border-color`, only on step shapes                            | `draw.mjs:187-194` **[V]**                                                                                                  |
| the PNG: a throwaway page with `body{margin:0;background:#fff}`, bpmn-js loaded as a script (no CSS file), headless Chrome `--screenshot`           | `picture.mjs:130-144,145-171` **[V]**                                                                                       |
| everything not coloured (pools, lanes, flows, annotations, gateway/event markers): bpmn-js defaults, white fill, black stroke                       | `bpmn-js@18.33.1` `lib/draw/BpmnRenderUtil.js:85-102`; label font `Arial, sans-serif` `lib/draw/TextRenderer.js:40` **[V]** |

**Hard-coded colours**: 10 hex in `COLOURS` (the only definition), 1 in `picture.mjs:133` (`#fff`); none in `draw.mjs` or
`arrows.mjs` **[V]**.

**Light vs dark**: none. The PNG's background is opaque white `#fff` (`picture.mjs:133`); strokes are dark, fills pale.
Uncoloured elements are black on white. There is no dark palette, no flag and no CSS. Viewed on a dark UI the PNG is a
white slab; the `.bpmn` in a third-party modeller keeps the same fixed colours, and black default strokes would vanish on
a dark canvas (1.15:1 against `#161512`, computed) **[V** code**; I** for how a viewer behaves**]**.

**Delivery**: `.bpmn` XML file + `.png` file(s) written beside the process file **[V]**. No fonts or CDNs: bpmn-js and
friends come from an npm cache folder (`draw.mjs:3,50-55`), not loaded into the page from the web **[V]**.

**Sizes**: PNG longest side 2000px, close-ups 1600x1000 with 200px overlap (`picture.mjs:9-11`) **[V]**.

## 5. Login page: `tools/http-runner/src/login_page.rs`

**What**: a loopback page the MCP server opens (`xdg-open` on Linux, `rundll32` on Windows, `login_page.rs:304-326`;
tests name another program in `HTTP_RUNNER_OPEN`, `docs/components/http-runner.md:18-19`) where the user confirms hosts and types each login once; also a "Saved" and a "Not saved" page **[V** `login_page.rs:1-4,
133,229-243,476-480,483-513`; `docs/components/http-runner.md:14`**]**.

**Where the look lives**

| Thing                                                                                                                                                                                                                                                | file:line                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `const STYLE` (raw string)                                                                                                                                                                                                                           | `:515-551` **[V]**                                              |
| provenance comment: "Hallmark ... theme: Cobalt ... contrast: pass"; the same word heads `render.mjs:282`                                                                                                                                            | `:515-518` **[V]**                                              |
| light tokens (oklch): `--color-paper 98.6% .005 250`, `-panel 96.2% .008 252`, `-ink 21% .028 262`, `-muted 46% .018 258`, `-rule 86% .012 252`, `-error 50% .19 27`, `-accent 52% .19 258`, `-accent-deep 43% .2 262`, `-accent-ink 98.6% .005 250` | `:520-522` **[V]**                                              |
| fonts `--font-body: system-ui, sans-serif`, `--font-mono: ui-monospace, monospace`, `--radius 6px`, `--dur 120ms`                                                                                                                                    | `:523` **[V]**                                                  |
| dark tokens (9, oklch)                                                                                                                                                                                                                               | `:524-527` inside `@media (prefers-color-scheme: dark)` **[V]** |
| `color-scheme: light dark`                                                                                                                                                                                                                           | `:519` **[V]**                                                  |
| `<style>{STYLE}</style>` injection; `shell()`                                                                                                                                                                                                        | `:476-480` **[V]**                                              |
| CSP: `default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`                                                                                                                                    | `:25`, sent `:378` **[V]**                                      |

**Hard-coded colours outside the token blocks: 0.** 18 `oklch(...)` values (9 light, 9 dark), all in `STYLE`
(`:520-527`). Derived: `color-mix(in oklab, var(--color-accent) 25%, transparent)` (`:531`),
`scrollbar-color` (`:530`) **[V]**. Browser-default `Canvas`/`ButtonText` colours may show for anything unstyled
(checkbox, autofill) **[I]**.

**Light vs dark**: CSS only; follows the OS live **[V** code**]**.

**Delivery**: served live from `127.0.0.1:<random port>/<token>` by a hand-rolled TCP server, `Content-Type: text/html`,
`Cache-Control: no-store` **[V** `:351-386`**]**; not a file. **No external fonts or CDNs, and the CSP would block them**
(`default-src 'none'` covers fonts and images; only inline styles are allowed) **[V]**.

**Sizes**: base `1rem/1.55` (`:532`), `main` `36rem` (`:533`), h1 and legend `1.44rem` (`:534,539`), input/button min height
`2.75rem` (`:542,546`) **[V]**.

## 6. Installer terminal UI

**What**: `tools/installer/install.ts`, screens in `ui/view.ts` (pure render functions) run by `ui/ui.ts` **[V]**. Runs
only in a TTY (`install.ts:44`) **[V]**.

**Where the look lives**: there are no hex values. Everything is `paint = styleText` (`view.ts:41`, "Every colour the
installer prints; styleText drops them for NO_COLOR and a pipe"). Names used **[V** `rg`**]**:

| Use                                                                                                                                                               | file:line                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| per-page colour map: workflow cyan, languages yellow, mcp blue, tools green, danger red, other white; **a page with no entry (`database`) falls back to `white`** | `view.ts:175-182`, fallback `:248,290`; page ids `core/options.ts:16-52,59` **[V]**              |
| frame border default `magenta`                                                                                                                                    | `view.ts:49` **[V]**                                                                             |
| pointer `❯` bold magenta                                                                                                                                          | `view.ts:184` **[V]**                                                                            |
| title `dead-agent-skills` bold magenta                                                                                                                            | `view.ts:257`, `install.ts:74` **[V]**                                                           |
| install/on green, remove/off/danger red, update yellow, Apply `bold green inverse`                                                                                | `view.ts:193-220,252,303-308,321` **[V]**                                                        |
| `confirm` Yes/No `bold inverse`; step result `done` green / `failed` red; `warn` yellow, `error` red                                                              | `ui.ts:110,180,186` **[V]**                                                                      |
| end-of-run `✓` green / `✗` red; diff lines red/green                                                                                                              | `context.ts:27-28`, `install.ts:217-218`, `steps/settings.ts:35-36`, `steps/clean.ts:20` **[V]** |
| glyphs: `╭ ─ ╮ │ ╰ ╯ ● ❯ … ✓ ✗ ← ↑↓`                                                                                                                              | `view.ts:57-59,249,184,...` **[V]**                                                              |

Total: 9 named styles (`magenta cyan yellow blue green red white bold inverse`); 24 lines call `paint(` (`view.ts` 20,
`ui.ts` 4) plus `install.ts:74` and the `red`/`green` helpers in `context.ts:27-28` **[V** `rg -c`**]**.

**Hard-coded colours outside the definitions**: n/a, there are no definitions beyond the call sites above.

**Light vs dark**: none; the terminal's palette decides, so the actual RGB of `white` (the Databases page) and
`yellow` (Languages, updates) is unknowable here and can be unreadable on a light terminal **[I]**. `styleText`
drops all SGR when stdout is not a TTY or `NO_COLOR` is set; verified by running `node:util` `styleText('red','x')` on
a pipe: no escapes **[V]**. In Node 24.22.3 (what is on PATH here) `styleText('#ff0000', ...)` emits 24-bit SGR, so a
truecolor palette is possible at runtime; the repo requires Node `>=26` (`package.json:25-26`) and whether `tsc`
accepts a hex string depends on `@types/node` (not installed here, **not checked**) **[V** runtime; **I** types**]**.

**Delivery**: terminal text, plus cursor-control escapes (`\x1b[?25l/h`, `\x1b[<n>A`, `\x1b[J`, `ui.ts:12-13,55`) **[V]**.
No fonts.

## 7. Vendored surfaces (do not edit by hand)

`treefmt.toml` excludes `plugins/flows/packs/**` (`:7`) and `tools/installer/assets/i-have-adhd/**` (`:16`);
the weekly `sync.yml` overwrites them. Change one only through its adapter in `tools/upstream-sync/src/adapters/`
(`release.ts:23` for `superpowers`, via `sources.ts:199`; `mattpocock.ts` for `mattpocock-picks`, `THIRD_PARTY.md:39-44`)
and update `THIRD_PARTY.md` **[V]**.

| Surface                                                                                     | File                                                                                                   | Palette / fonts                                                                                                                                                            | Dark                                                    | Delivery                                                          | Hard-coded colours                                            |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------- |
| Brainstorming "visual companion" frame (agent pushes HTML fragments, user views in browser) | `plugins/flows/packs/superpowers/skills/brainstorming/scripts/frame-template.html`                     | 14 light tokens `:24-37` (bg `#f5f5f7`, text `#1d1d1f`, accent `#0071e3`, ...) and 11 dark `:42-52`; font `system-ui, -apple-system, BlinkMacSystemFont, sans-serif` `:57` | `prefers-color-scheme` `:40,70` (logo `filter: invert`) | page served by `server.cjs` on localhost                          | 25 in tokens + 1 outside (`rgba(0,0,0,0.1)` `:146`) **[V]**   |
| Its waiting and "session key required" pages                                                | `.../brainstorming/scripts/server.cjs:167-182`                                                         | `#333`, `#666`, `#f0f0f0`, `system-ui`                                                                                                                                     | none                                                    | inline strings                                                    | 6 **[V]**                                                     |
| Class list for agent fragments                                                              | `.../brainstorming/visual-companion.md:179-`                                                           | uses the frame's classes                                                                                                                                                   | inherited                                               | doc                                                               | n/a **[V]**                                                   |
| `improve-codebase-architecture` HTML report scaffold                                        | `plugins/flows/packs/mattpocock-picks/skills/improve-codebase-architecture/HTML-REPORT.md:8-26,94-100` | Tailwind via `https://cdn.tailwindcss.com`, Mermaid 11 from jsDelivr with theme `neutral`, `securityLevel: "loose"`; body `bg-stone-50 text-slate-900 font-sans`           | none (light only)                                       | one self-contained HTML written to the OS temp dir, needs network | 4: `#dc2626` (`:22,72`), `#0f172a`, `#1e293b` (`:23`) **[V]** |
| `teach` skill: "each lesson is one self-contained HTML file ... should be beautiful"        | `mattpocock-picks/skills/teach/SKILL.md:15-18,49`                                                      | free-form, agent-authored                                                                                                                                                  | n/a                                                     | files in the user's `./lessons/`                                  | n/a **[V]**                                                   |
| `i-have-adhd` output style                                                                  | `tools/installer/assets/i-have-adhd/`                                                                  | text formatting only                                                                                                                                                       | n/a                                                     | Markdown file                                                     | none **[V** excluded in treefmt**]**                          |

## 8. Tests that pin looks (and what a colour change would break)

Searched `render.test.mjs`, `gate-page.test.mjs`, `check.test.mjs`, bpmn tests, installer `ui/*.test.ts`,
`tools/http-runner/tests/*.rs`, `scripts/*.test.mjs`, `.github/` for colours, tokens, `prefers-color-scheme`,
contrast, fonts, screenshots, axe, lighthouse **[V]**. No visual-regression, contrast or screenshot test exists anywhere.

| Test                                                            | Asserts                                                                                                                                                                                                                                                                                      | Breaks if...                                                                                     |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `plugins/flows/skills/diagrams/tests/render.test.mjs:86`        | overview has `classDef add/mod/del/move/other`                                                                                                                                                                                                                                               | colour roles renamed or Mermaid `classDef` changes; values free                                  |
| `render.test.mjs:87-90`                                         | `class b1f1,b1f4 add`, `class b1f0 mod`, `class b1f2 move`, `class b1x0 other`                                                                                                                                                                                                               | same                                                                                             |
| `render.test.mjs:513-518`                                       | page loads `cdn.jsdelivr.net/npm/mermaid@<package.json version>/` and `marked@x.y.z`                                                                                                                                                                                                         | CDN/bundling of Mermaid changes (also `docs/solutions/dependabot-mermaid-bump-...md`)            |
| `render.test.mjs:507-511`                                       | `securityLevel: 'strict'`                                                                                                                                                                                                                                                                    |                                                                                                  |
| `render.test.mjs:344-345,356,395,401`                           | regex over the produced script: `function cardFor`, text between `// A map's selected file` and `// Mermaid lays`, `link({ href, tokens })`, `walkTokens`                                                                                                                                    | the script text is reorganised around the theme init (`:385-393`)                                |
| `render.test.mjs` (whole file)                                  | no assertion on `THEME`, tokens, `prefers-color-scheme`, `matchMedia`, fonts                                                                                                                                                                                                                 | **nothing breaks on a palette change**                                                           |
| `gate-page.test.mjs:441-455`                                    | no `<link`, `<script src`, `<img`, `<iframe`, `@import`, `@font-face`, `url(`; the only URL in the page is `http://www.w3.org/2000/svg`; module graph of `gate-page.mjs` follows relative imports, no npm package, no `node:child_process`, no module named `check/render/parse/outline.mjs` | a theme module with an npm dependency, a web font, a CDN, or one that imports `render.mjs`       |
| `gate-page.test.mjs:457-495`                                    | at plot widths 358/900/1300/1424: `--k <= 1`, label font 10.5/12 px times `--k`, no label on a box, no title with inline `font-size`                                                                                                                                                         | `GEOM` sizes change; **not** font stack (the stub makes every text 10 wide, `:344-366`)          |
| `gate-page.test.mjs:586-587`                                    | `style="grid-column: 1 / -1"` on task rows                                                                                                                                                                                                                                                   | grid markup                                                                                      |
| `gate-page.test.mjs` (whole file)                               | no assertion on any colour, token or `prefers-color-scheme`                                                                                                                                                                                                                                  | **nothing breaks on a palette change**                                                           |
| `plugins/default/skills/bpmn/tests/convert.test.mjs:310-340`    | department order blue, orange, green, purple, wrap to blue; exact `#BBDEFB #FFE0B2 #C8E6C9 #E1BEE7`; `s_b` is `{ fill:'#FFE0B2', stroke:'#6B3C00' }`; red is `{ fill:'#FFCDD2', stroke:'#831311' }`                                                                                          | any `COLOURS` value, the 4-colour rotation, or the colour names (`blue orange green purple red`) |
| `convert.test.mjs:162-180,207,244,285-286`                      | `colours` object keyed by step; `toString` key safe; unknown colour `pink` is an error naming the known ones                                                                                                                                                                                 | colour names or error text                                                                       |
| `bpmn/tests/draw.test.mjs:113-120`                              | root has `xmlns:bioc` and `xmlns:color`; each step's `bioc:fill`/`bioc:stroke` match `/^#[0-9A-F]{6}$/` (uppercase 6-digit hex) and mirror `color:background-color`/`color:border-color`                                                                                                     | moving to lowercase hex, `rgb()`, CSS variables, or dropping either attribute family             |
| `draw.test.mjs:124-132,134-146`                                 | `fix: red` is `#FFCDD2`; same department same fill, different department different fill; five organisations: neighbouring tasks differ in fill                                                                                                                                               | palette collapsed to fewer than 4 distinct colours                                               |
| `draw.test.mjs:283-293`                                         | PNG over 1000x1000 and more than 20 distinct byte values ("a blank picture has three at most")                                                                                                                                                                                               | a dark or transparent background would still pass                                                |
| `tools/installer/ui/view.test.ts:2,118`                         | `process.env.FORCE_COLOR='1'`; render contains `\x1b[32m+ mcp-azure`                                                                                                                                                                                                                         | the "pending install" colour is not plain `green` (SGR 32)                                       |
| `view.test.ts:103,182,213`                                      | `…` truncation, `❯ p7` pointer, `… N more`                                                                                                                                                                                                                                                   | glyph change                                                                                     |
| `ui/ui.test.ts:37-41,79-82,96`                                  | cursor-hide/show and arrow-key escapes                                                                                                                                                                                                                                                       | not colour                                                                                       |
| `tools/http-runner/tests/login_page.rs:150-157,206-213,227-230` | escaping, `Referrer-Policy: same-origin`, `<meta name="referrer">`, `type="password"`                                                                                                                                                                                                        | **no assertion on STYLE, tokens, CSP or colour**                                                 |
| `tools/web/web-mcp/src/bot_check.rs:109` and web-mcp tests      | build test HTML, never serve it                                                                                                                                                                                                                                                              | n/a (test code)                                                                                  |

## 9. Rust crates: any HTML or CSS for a human?

Searched `tools/web/web-mcp/src`, `tools/web/browser-core/src`, `tools/ado-mcp/src`, `tools/http-runner/src` for
`<style`, `<!doctype`, `<html`, `text/html`, `color:`, `font-family`, hex, `prefers-color`, ANSI escapes **[V]**.

- `tools/http-runner/src/login_page.rs`: the only crate code that **serves HTML to a person** (section 5).
- `tools/web/web-mcp/src/bot_check.rs:109,190` (`#[cfg(test)]` from `:102`), `engines/brave.rs:82,89` (`:62`),
  `engines/bing.rs:142` (`:89`), `extract.rs:119` (`:77`), `papers.rs:850` (`:791`): HTML only inside test modules;
  `papers.rs:93` parses an Atom `type="text/html"` attribute. Nothing generated for a human **[V]**.
- `tools/web/browser-core/src/profile.rs:194,808` configures a **headed** Chrome (`"headed": true`) that opens
  `about:blank` (`window.rs:95`, `browser.rs:1182`); the user sees real websites and CAPTCHAs, whose look is the site's.
  No dark-mode or forced-colours flag is passed (`rg force-dark|color-scheme` finds nothing) **[V]**.
- `tools/ado-mcp/src/out.rs:49,215` _strips_ ANSI from pipeline logs before returning text; MCP replies from ado-mcp,
  web-mcp (`search`, `fetch`, `rows`) and http-runner are plain text **[V** `rg`; reply bodies **I]**.

## 10. Untracked and stale things that look like surfaces but are not

- `tools/flow-cockpit/` is **untracked** (`git status`: `?? tools/flow-cockpit/`) and holds only generated Tauri
  schema/permission files (`app/gen/schemas/*.json`, `app/permissions/autogenerated/*.toml`); no UI source exists **[V]**.
- `tools/installer/core/themes.js` and `themes.test.js` are **gitignored build leftovers** of a removed feature
  (they rendered a Claude Code theme JSON and a Codex theme from a palette; `.gitignore:11` `tools/installer/**/*.js`).
  60 hex values in `themes.test.js` come from there. Not shipped, not tracked, not a source of truth **[V]**.
- `tools/installer/core/settings.test.ts:36` keeps `theme: 'custom:dead-skills:night-city'` as a fixture for "keeps
  what the user chose"; it is data, not a shipped theme **[V]**.

## 11. Contrast (WCAG 2.x)

Method: relative luminance, ratio `(L1+0.05)/(L2+0.05)`; hex taken from the cited lines; `oklch` converted with
Ottosson's OKLab matrices and clamped to sRGB (one value was out of gamut: login dark `--color-accent-deep
oklch(80% 0.12 254)`, which the browser would gamut-map, ratio there is large either way). Text threshold 4.5:1,
graphics/UI boundaries 3:1. Script: `/tmp/claude-1000/-home-deadmade-projects-dead-claude-skills/b40fc626-fedd-4999-b828-ce37b2941a96/scratchpad/contrast.mjs`
(not part of the repo). All **[V** computed**]**; use of each pair in the page is **[V** by CSS line**]**.

**Passes** (all text pairs of the live tokens, 4.5:1 or better):

| Surface      | Pairs that pass                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| render light | text 16.5 and 15.0 (bg/panel), muted 6.8 and 6.2, link 6.4/5.8, add 6.8, mod 6.8, del 6.3, move 5.1 (4.66 on panel) |
| render dark  | text 15.1/13.6, muted 7.4/6.7, link 8.7/7.9, add 10.5, mod 10.9, del 6.6 (5.95 on panel), move 10.1                 |
| gate light   | text 15.8, body 10.7, dim 6.4 (6.8 on node), ok 5.6, risk 5.6, accent 5.15                                          |
| gate dark    | text 16.6, body 11.9, dim 8.0/7.4, ok 9.2, risk 7.1, accent 9.2                                                     |
| login light  | ink 17.0/15.9, muted 6.8/6.4, error 6.4, button text on accent 5.4 (hover 8.2)                                      |
| login dark   | ink 15.0/13.4, muted 7.5/6.6, error 7.0, button text on accent 7.4 (hover 9.8)                                      |
| bpmn         | label colour (= stroke) on its own fill 7.0-7.3 for all five colours; on white canvas 9.2-11.7; black default 21:1  |

**Problems**

| Where          | Pair                                           | Ratio                                         | Needed                 | Used for                                                                                                                                                                                                                               |
| -------------- | ---------------------------------------------- | --------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| gate light     | `--faint #858a87` on `--bg #f6f6f4`            | **3.24**                                      | 4.5                    | `.foot` 12px text (`:680`), `.sl` slash (`:568`), `.sep` (`:679`)                                                                                                                                                                      |
| gate dark      | `--faint #737b77` on `--bg #0d0e0e`            | **4.45**                                      | 4.5                    | same (just under)                                                                                                                                                                                                                      |
| gate light     | `--line #a3a9a5` on bg / node                  | **2.21 / 2.35**                               | 3 (graphics)           | every edge (`:599`) and node border (`:607`) of the flow graph                                                                                                                                                                         |
| gate dark      | `--line #59605d` on bg / node                  | **3.00 / 2.80**                               | 3                      | same (node border under)                                                                                                                                                                                                               |
| gate light     | `--risk` at `opacity:.8` on the gone-node tint | **3.76**                                      | 4.5                    | `.node.is-gone .s` second line (`:618`)                                                                                                                                                                                                |
| render light   | `--muted` at `opacity:.7` on bg                | **3.35**                                      | 4.5                    | unchanged outline rows `.outline .same > *` (`:358`)                                                                                                                                                                                   |
| render dark    | same                                           | **4.26**                                      | 4.5                    | same                                                                                                                                                                                                                                   |
| render         | `--line` on bg                                 | 1.46 light / 1.56 dark                        | 3 (if it must be seen) | card and table borders, decorative (`:292,298,305,316`); text inside carries the meaning                                                                                                                                               |
| login light    | `--color-rule` on `--color-paper`              | **1.47**                                      | 3                      | the input border (`:542`): the input background is the page background (`:542`) and differs from the fieldset panel by only 1.07:1 (dark 1.12:1), so the field boundary is faint until hover (`:543`, muted 6.8) or focus (accent 5.4) |
| login dark     | same                                           | **1.57**                                      | 3                      | same                                                                                                                                                                                                                                   |
| bpmn           | pastel fills vs white                          | 1.27-1.65                                     | 3                      | the stroke (7-11:1 vs white) carries the shape, so acceptable; fill alone does not                                                                                                                                                     |
| bpmn dark use  | default black stroke vs `#161512`              | 1.15                                          | 3                      | hypothetical: a viewer with a dark canvas                                                                                                                                                                                              |
| vendored frame | text-secondary `#86868b` on `#f5f5f7`          | **3.33** (light), 3.79 on `bg-secondary` dark | 4.5                    | secondary text; tertiary `#aeaeb2` 2.03; success text `#34c759` 2.04; accent 4.31 light                                                                                                                                                |
| installer      | n/a                                            | n/a                                           | n/a                    | ANSI names depend on the terminal theme; `white` and `yellow` are the risky ones on light terminals **[I]**                                                                                                                            |
| `--staged-off` | `opacity:.12` on `[data-s].off`                | 1.27                                          | n/a                    | deliberate de-emphasis in the stage player (`:628`)                                                                                                                                                                                    |

## 12. Constraints any one shared theme must respect

All **[V]** unless marked; they come from files above.

1. **Four deployment units, none sharing files at run time.** `flows` plugin (render, gate), `default` plugin (bpmn),
   the `http-runner` binary (Rust, `STYLE` is a `const &str` in the binary), and the Node installer. A plugin ships only
   what `plugins/catalog.json` `resources` lists (`docs/components/harness-compiler.md:22-23`), so a `.mjs` imported
   across plugins would not be installed **[V** doc; consequence **I]**. The sources would need to be generated or
   copied into each unit by the build (`npm run build:harnesses`), or each unit keeps its own copy.
2. **Gate page: relative import only, no npm, no `child_process`, not named `check|render|parse|outline.mjs`,
   no external resource** (`gate-page.test.mjs:441-455`). A shared module imported by `gate-page.mjs` is allowed if it
   follows those rules and sits inside the flows plugin (precedent: `../../../scripts/glance.mjs`, `gate-page.mjs:18`).
3. **Login page: CSS must be inline** in the response (CSP `style-src 'unsafe-inline'`, `default-src 'none'`,
   `login_page.rs:25`), no web font, no image, no external sheet. A shared CSS string can be `include_str!`-ed or generated into `STYLE`.
4. **Mermaid takes variables, not CSS variables**: it needs concrete colour strings (`themeVariables`, `render.mjs:366-377`);
   `classDef` cannot name a CSS variable (`:176`). Colours are baked at load from one `matchMedia` read (`:386`); a toggle
   would need re-render (the author left this as a `shortcut:`, `:381`).
5. **BPMN needs concrete 6-digit uppercase hex** in `bioc:`/`color:` attributes (`draw.test.mjs:117-118`) and a white or
   light PNG canvas is currently the only form; per-lane/colour semantics (4 departments + red) differ from the
   add/mod/del/move semantics of the other pages.
6. **Installer: only ANSI names** are used today; `styleText` also took a hex string at runtime in Node 24.22.3, which
   needs a truecolor terminal; the test at `view.test.ts:118` pins `green` as SGR 32 **[V** runtime**]**.
7. **Gate-page layout depends on font metrics** (0.61/0.64 em, `:248-249`; titles shrink to fit at run time, arrow labels
   do not); changing `--sans`/`--mono` needs a browser check, not a test run.
8. **No toggle and no `data-theme` exists anywhere**; light/dark is always `prefers-color-scheme` (CSS) or the
   terminal. When a host embeds the page inline, whether the media query follows the host's appearance or the OS is
   undetermined here **[I]** (the host exposes appearance controls, e.g. a `preview_set_appearance` tool, but nothing in
   this repo reads it).
9. Hosts: `treefmt` formats `.mjs/.ts/.rs/.json/.md` but has no CSS formatter (`treefmt.toml`), so a new `.css` file would be
   unformatted **[V]**; new files under vendored paths are overwritten by sync.

## 13. Comparison table

| Surface                                          | Palette (light / dark)                                                                                                                                                                                                                                                                                                                                           | Fonts                                                                                                                         | Dark mode                                                                         | Delivery                                                                | Tests that would break if the colours changed                                                                                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Diagrams page, `render.mjs:17-47`                | warm paper: bg `#fbfaf7` panel `#f2efe7` text `#1c1b19` muted `#5c584f` line `#d6d1c4` link `#1d4ed8`; marks add `#166534` mod `#92400e` del `#b42318` move `#0e7490` / bg `#161512` panel `#211f1b` text `#ece9e1` muted `#aaa597` line `#3b3832` link `#8ab4ff` add `#4ade80` mod `#fbbf24` del `#f87171` move `#22d3ee`; Mermaid `base` theme from 8 of these | system sans and mono stacks (`:19-20`); Mermaid font = sans, 16px                                                             | `prefers-color-scheme` (CSS, live) + one `matchMedia` for Mermaid (baked at load) | self-contained `.html`, 2 jsDelivr scripts                              | **none** (only class names `add/mod/del/move/other` at `render.test.mjs:86-90`)                                                                                                   |
| Gate page, `gate-page.mjs:522-541`               | neutral green-grey: bg `#f6f6f4` node `#fdfdfc` line `#a3a9a5` text/strong `#1a1c1b` body `#353a37` dim `#555b58` faint `#858a87` accent(amber) `#9a5800` ok `#1d7041` risk `#b3361c` / bg `#0d0e0e` node `#141716` line `#59605d` text `#eceeed` body `#c6ccc9` dim `#a0a8a4` faint `#737b77` accent `#eaa53f` ok `#6cc592` risk `#ee7d66`                      | `ui-sans-serif, system-ui,...` and `ui-monospace, "SF Mono", "Cascadia Mono", "JetBrains Mono",...` (`:527-528`), none loaded | `prefers-color-scheme`, CSS only, live including SVG                              | self-contained `.html`, no CDN                                          | **none** for values; `gate-page.test.mjs:441-455` forbids external resources/new imports; `:457-495` pins label px sizes, not font                                                |
| BPMN, `convert.mjs:24-30`, `picture.mjs:133`     | pastel fill / dark stroke: blue `#BBDEFB/#0D4372`, orange `#FFE0B2/#6B3C00`, green `#C8E6C9/#205022`, purple `#E1BEE7/#5B176D`, red `#FFCDD2/#831311`; page `#fff`; rest bpmn-js black on white                                                                                                                                                                  | `Arial, sans-serif` 12px (bpmn-js default)                                                                                    | **none** (opaque white PNG)                                                       | `.bpmn` XML + `.png` (+ close-ups)                                      | `convert.test.mjs:310-340,180`, `draw.test.mjs:113-120,131` (exact hex, uppercase `#RRGGBB`, bioc+color attrs, rotation order); picture test would not notice a background change |
| Login page, `login_page.rs:520-527`              | cool blue (oklch): paper `98.6% .005 250` panel `96.2% .008 252` ink `21% .028 262` muted `46% .018 258` rule `86% .012 252` error `50% .19 27` accent `52% .19 258` deep `43% .2 262` / paper `19% .02 262` panel `24% .024 262` ink `93% .01 250` muted `72% .02 256` rule `34% .025 260` error `72% .16 27` accent `72% .14 256` deep `80% .12 254`           | `system-ui, sans-serif`, `ui-monospace, monospace` (`:523`)                                                                   | `prefers-color-scheme`, CSS only, live                                            | served page on loopback, inline `<style>`, CSP blocks anything external | **none** (tests check escaping, referrer policy, `type=password`)                                                                                                                 |
| Installer, `view.ts:175-185`                     | terminal ANSI: magenta (frame, pointer, title), cyan/yellow/blue/green/red/white per page, green/red/yellow for state, `inverse` for Apply and Yes/No                                                                                                                                                                                                            | terminal's own                                                                                                                | none                                                                              | terminal text                                                           | `view.test.ts:118` (`\x1b[32m+ mcp-azure`, needs `FORCE_COLOR=1`, `:2`)                                                                                                           |
| Vendored frame (`frame-template.html:24-52`)     | Apple grey: bg `#f5f5f7` text `#1d1d1f` accent `#0071e3` / bg `#1d1d1f` text `#f5f5f7` accent `#0a84ff` (+ secondary `#86868b`, success `#34c759`, ...)                                                                                                                                                                                                          | `system-ui, -apple-system, BlinkMacSystemFont, sans-serif`                                                                    | `prefers-color-scheme`                                                            | localhost page from `server.cjs`                                        | none in repo; vendored, change only via `release.ts` adapter                                                                                                                      |
| Vendored HTML-report scaffold (`HTML-REPORT.md`) | Tailwind `stone-50`/`slate-900`, `#dc2626`, `#0f172a`, `#1e293b`; Mermaid `neutral`                                                                                                                                                                                                                                                                              | Tailwind `font-sans` (CDN)                                                                                                    | none                                                                              | self-contained HTML in OS temp dir, Tailwind + Mermaid CDNs             | none; vendored via `mattpocock.ts` adapter                                                                                                                                        |

## 14. Not checked

- No page was opened in a browser; every look claim is from CSS plus computed contrast.
- `@types/node`/`tsc` for hex in `styleText`; Mermaid 12.4.1's own `theme-base` (only 12.3.0 is in the local cache).
- How a host that renders the page inline treats `prefers-color-scheme` (embedding frame vs OS).
- Whether bpmn-js adds default colours to elements the skill leaves uncoloured beyond those in `BpmnRenderUtil.js:85-102`
  (read for fill/stroke/label colour only).
