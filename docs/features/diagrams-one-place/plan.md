# Diagrams in one place Implementation Plan

<!-- glance -->

```
Plan: Diagrams in one place · 9 tasks · ~13960 lines · 56 files
 1  [1 Save today's drawings a…]  [2 One package.json, copie…]
 2  [3 One module that finds a… ←2]
 3  [4 Move the BPMN skill ←1,3]
 4  [5 Move the pages skill an… ←4]
 5  [6 Pages with their diagra… ←5]  [7 Updates and checks on G… ←5]
 6  [8 Documentation ←6,7]
 7  [9 Try it as a user would,… ←8]

#  does                                                          files  adds                            size
1  Saves what today's scripts draw and say, so the later tasks…  2      seven sample process files wi…  ~2700
2  Creates the diagrams plugin with one list of every drawing …  6      the plugin `diagrams`, an npm…  ~6500
3  Moves finding and starting an installed browser into one mo…  2      `withBrowser` in a new file `…  ~240
4  Moves the BPMN skill into the diagrams plugin, where it dra…  15     the skill `diagrams:bpmn` in …  ~950
5  Moves the checker, the pages and the gate page into the dia…  19     the skill `diagrams:pages` in…  ~2600
6  Draws a page's diagrams with the installed browser while th…  3      nothing new                     ~430
7  Gives Dependabot one place for all npm packages and lets th…  1      nothing new                     ~90
8  Tells users what to install, update and clean up, and tells…  7      two documents: the plugin's R…  ~420
9  Installs, updates and uses the built plugin in every harnes…  1      nothing new                     ~30
```

<!-- /glance -->

## Design

One shared plugin, `plugins/shared/diagrams/`, holds everything that draws: the skills `bpmn` and `pages`, the scripts
they share, and one `package.json` with every library. The build copies the needed library files into the plugin's
`lib/`, and they ship with it, so no script installs or downloads anything.

### Wiring map

| kind            | where                                                      | what                                                         | req        |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------------ | ---------- |
| entry point     | `plugins/default/skills/bpmn/SKILL.md:60`                  | the BPMN command; becomes `diagrams:bpmn`                    | R1, R4     |
| entry point     | `plugins/flows/skills/diagrams/SKILL.md:87`                | checker and page; becomes `diagrams:pages`                   | R1, R5     |
| entry point     | `plugins/flows/skills/diagrams/references/gate-page.md:16` | the gate page command                                        | R6         |
| entry point     | `tools/harness-compiler/src/cli.ts:12`                     | `build` copies the libraries first                           | R2, R3     |
| call site       | `plugins/flows/steps/gate.toml:16`                         | every gate loads `diagrams:pages` by name, no longer by path | R6         |
| call site       | `plugins/flows/steps/missing-piece.toml:9`                 | what a gate does without the plugin                          | R6         |
| call site       | `plugins/flows/skills/design-feature/SKILL.md:64`          | names the gate page's forms                                  | R6         |
| call site       | `scripts/check-repo.mjs:41`                                | copies the libraries before it loads the plugins             | R3         |
| call site       | `scripts/test.mjs:59`                                      | installs both skills' packages before the tests; goes away   | R3         |
| module touched  | `plugins/flows/skills/diagrams/scripts/check.mjs:163`      | `npm ci` into the cache; goes away                           | R2         |
| module touched  | `plugins/default/skills/bpmn/scripts/draw.mjs:59`          | `npm ci` into the cache; goes away                           | R2         |
| module touched  | `plugins/flows/skills/diagrams/scripts/render.mjs:13`      | Mermaid and marked from a CDN; goes away                     | R2, R5, R8 |
| module touched  | `plugins/flows/skills/diagrams/scripts/parse.mjs:4`        | the syntax check, from jsdom to Mermaid's own file           | R7         |
| module touched  | `plugins/default/skills/bpmn/scripts/picture.mjs:15`       | finding and starting the browser moves into a shared module  | R4, R5     |
| module touched  | `plugins/catalog.json:10`                                  | flows and dead-skills depend on the new plugin               | R1         |
| module touched  | `.github/dependabot.yml:18`                                | one npm entry; shipped libraries make a release, tools don't | R3         |
| must not change | `plugins/default/skills/bpmn/scripts/convert.mjs:92`       | the process file format: such files exist in projects        | R4         |
| must not change | `plugins/default/skills/bpmn/scripts/arrows.mjs:21`        | how arrows are routed, so drawings stay the same bytes       | R4         |
| must not change | `plugins/flows/scripts/glance.mjs:134`                     | the plan parser and its path: the conductors run it          | R6         |
| must not change | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:489`  | what the gate page shows and the forms it reads              | R6         |
| must not change | `plugins/flows/skills/diagrams/scripts/render.mjs:455`     | the file map's tabs, clicks and keys                         | R5         |
| must not change | `tools/harness-compiler/src/emit/build.ts:21`              | the build itself: its tests run it without this plugin       | R3         |
| new file        | `plugins/shared/diagrams/package.json`                     | the one list of drawing libraries, a workspace of the root   | R3         |
| new file        | `plugins/shared/diagrams/scripts/browser.mjs`              | finds and starts the installed browser for both skills       | R4, R5     |
| new file        | `tools/harness-compiler/src/libraries.ts`                  | copies library files and licences into `lib/`                | R2, R3, R9 |

### Flow

```flow
you     @1,1  You
flows   @2,1  A flow's gate                                 {stage 1}
pages   @3,1  diagrams:pages | check, page, gate page       {key, new, stage 1}
bpmn    @3,3  diagrams:bpmn | process to picture            {key, new, stage 1}
browser @4,1  Installed browser                             {stage 2}
lib     @3,2  Shipped library files                         {new, db, stage 2}
pkg     @5,2  package.json | every library                  {new, stage 3}
build   @4,2  Build | copies 19 files                       {stage 3}
npm     @4,3  npm and CDN | on your machine                 {gone, stage 4}
you -> flows: starts            {stage 1}
flows -> pages: loads           {hot, stage 1}
you -> bpmn: asks               {hot, stage 1}
pages -> lib                    {new, stage 2}
bpmn -> lib                     {new, stage 2}
pages -> browser: draws         {new, hot, stage 2}
pkg -> build                    {new, stage 3}
build -> lib                    {new, stage 3}
bpmn -> npm                     {gone, stage 4}
stage 1: Every kind of picture comes from one plugin with two skills.
stage 2: Both use the libraries that came with the plugin and the browser you already have.
stage 3: Those files are taken from one package.json when a release is built.
stage 4: The downloads on your machine are gone.
```

### Files

```files
+ plugins/shared/diagrams/package.json  every drawing library and its version
+ plugins/shared/diagrams/plugin.json  the new plugin
+ plugins/shared/diagrams/README.md  what it draws, what it needs, how to remove the old downloads
+ plugins/shared/diagrams/scripts/browser.mjs  the one place that finds and starts a browser
    + withBrowser  opens pages offline, returns their content, one clear message on failure
+ plugins/shared/diagrams/scripts/theme.mjs  one generated theme copy instead of two
+ plugins/shared/diagrams/scripts/glance.mjs  the plan parser, the same file as flows'
+ plugins/shared/diagrams/scripts/browser.test.mjs  no browser, a wrong one, a stuck one
+ plugins/shared/diagrams/licences.txt  hand-kept: what sits inside ready-made files, and texts npm doesn't have
+ tools/harness-compiler/src/libraries.ts  copies library files and licences into lib/
    + copyLibraries
+ tools/harness-compiler/test/libraries.test.ts
+ docs/components/diagrams.md  how the plugin works and what a change can break
> plugins/default/skills/bpmn/SKILL.md -> plugins/shared/diagrams/skills/bpmn/SKILL.md
> plugins/default/skills/bpmn/scripts/arrows.mjs -> plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs
> plugins/default/skills/bpmn/scripts/convert.mjs -> plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs
> plugins/default/skills/bpmn/scripts/draw.mjs -> plugins/shared/diagrams/skills/bpmn/scripts/draw.mjs  loads the libraries from lib/
    - findNpm
    - packagesFolder
    ~ draw
> plugins/default/skills/bpmn/scripts/picture.mjs -> plugins/shared/diagrams/skills/bpmn/scripts/picture.mjs  uses the shared browser module
    - browsers
    ~ takePictures
> plugins/default/skills/bpmn/tests/arrows.test.mjs -> plugins/shared/diagrams/skills/bpmn/tests/arrows.test.mjs
> plugins/default/skills/bpmn/tests/convert.test.mjs -> plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs
> plugins/default/skills/bpmn/tests/draw.test.mjs -> plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs
> plugins/flows/skills/diagrams/SKILL.md -> plugins/shared/diagrams/skills/pages/SKILL.md
> plugins/flows/skills/diagrams/references/gate-page.md -> plugins/shared/diagrams/skills/pages/references/gate-page.md
> plugins/flows/skills/diagrams/scripts/check.mjs -> plugins/shared/diagrams/skills/pages/scripts/check.mjs  no install, no cache
    - findNpm
    - parserFolder
    - installParser
    ~ parseDiagrams
    ~ outlineFiles
> plugins/flows/skills/diagrams/scripts/files-block.mjs -> plugins/shared/diagrams/skills/pages/scripts/files-block.mjs
> plugins/flows/skills/diagrams/scripts/gate-page.mjs -> plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs
> plugins/flows/skills/diagrams/scripts/outline.mjs -> plugins/shared/diagrams/skills/pages/scripts/outline.mjs  grammars from lib/
    ~ LANGS
> plugins/flows/skills/diagrams/scripts/parse.mjs -> plugins/shared/diagrams/skills/pages/scripts/parse.mjs  Mermaid's own file, no jsdom
    ~ inspect
> plugins/flows/skills/diagrams/scripts/render.mjs -> plugins/shared/diagrams/skills/pages/scripts/render.mjs  draws first, then writes the page
    ~ renderPage
> plugins/flows/skills/diagrams/tests/check.test.mjs -> plugins/shared/diagrams/skills/pages/tests/check.test.mjs
> plugins/flows/skills/diagrams/tests/gate-page.test.mjs -> plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs
> plugins/flows/skills/diagrams/tests/render.test.mjs -> plugins/shared/diagrams/skills/pages/tests/render.test.mjs
> plugins/flows/skills/diagrams/tests/fixtures -> plugins/shared/diagrams/skills/pages/tests/fixtures
+ plugins/shared/diagrams/skills/bpmn/tests/fixtures  today's drawings, to compare with
+ plugins/shared/diagrams/skills/pages/tests/syntax.json  valid and broken diagrams with today's verdicts
- plugins/default/skills/bpmn/package.json
- plugins/default/skills/bpmn/package-lock.json
- plugins/default/skills/bpmn/scripts/theme.mjs
- plugins/flows/skills/diagrams/package.json
- plugins/flows/skills/diagrams/package-lock.json
- plugins/flows/skills/diagrams/scripts/theme.mjs
- scripts/install-skill-packages.mjs
- scripts/install-skill-packages.test.mjs
- docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md  can no longer happen
~ plugins/catalog.json  the new plugin and who depends on it
~ plugins/default/plugin.json
~ plugins/default/README.md
~ plugins/flows/README.md
~ plugins/flows/steps/gate.toml
~ plugins/flows/steps/missing-piece.toml
~ plugins/flows/skills/design-feature/SKILL.md
~ package.json  the workspace, no install scripts, the installer without library files
~ package-lock.json
~ tools/harness-compiler/package.json  smol-toml is a tool, not a shipped library
~ tools/harness-compiler/src/cli.ts  copies the libraries before a build
    ~ command
~ tools/installer/core/plugins.test.ts  the bundle now brings diagrams along
    ~ bundle
~ scripts/check-repo.mjs  copies the libraries first; the two glance files must be equal
    ~ plugins
~ scripts/test.mjs
    ~ SUITES
~ scripts/theme-copies.mjs  one copy for the plugin
    ~ expectedCopies
~ scripts/theme-copies.test.mjs
    - FLOWS_COPY
~ scripts/flows-uses.mjs
    ~ flowsSkills
~ scripts/flows-uses.test.mjs
    ~ ROOT
~ .gitignore
~ .github/dependabot.yml
~ .github/skill-scanner.yaml
~ .github/workflows/test.yml
~ README.md  install and update steps, the new names, the oldest Claude Code
~ AGENTS.md
~ GLOSSARY.md
~ THIRD_PARTY.md
~ docs/solutions/headless-chromium-dark-mode-screenshot-stays-light.md  names a moved file
~ docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md  names a moved file
~ docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md
~ docs/components/flows.md
~ docs/components/ci.md
~ docs/components/harness-compiler.md
plugins/shared/diagrams/skills/bpmn/scripts/picture.mjs uses plugins/shared/diagrams/scripts/browser.mjs
plugins/shared/diagrams/skills/pages/scripts/render.mjs uses plugins/shared/diagrams/scripts/browser.mjs
plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs uses plugins/shared/diagrams/scripts/glance.mjs
tools/harness-compiler/src/cli.ts uses tools/harness-compiler/src/libraries.ts
scripts/check-repo.mjs uses tools/harness-compiler/src/libraries.ts
tools/harness-compiler/src/libraries.ts uses plugins/shared/diagrams/package.json
```

### Seams

- Library versions: resolved in `plugins/shared/diagrams/package.json`; never seen by any script, which only opens a
  file in `lib/`.
- Copying the libraries: resolved in `tools/harness-compiler/src/libraries.ts`; never seen by the skills and by
  `build()`, whose tests run without this plugin.
- The browser: resolved in `scripts/browser.mjs`; never seen by `check.mjs`, `gate-page.mjs` and `draw.mjs`. It throws
  one message for the user; `picture.mjs` and `render.mjs` decide what to do without a picture. A browser that got
  stuck is not followed by the next one.
- The look: resolved in `scripts/theme.mjs`, the generated copy; never seen by the flows.
- Which skill shows a gate: resolved in `steps/gate.toml`; never seen by the pages skill, which takes a document and
  knows no flow but /design-feature's two documents.

### Decisions

- **D1** Where does everything that draws live? → In a new plugin, `plugins/shared/diagrams/`, that flows and
  dead-skills depend on (the user).
- **D2** How do the libraries reach a machine? → The build copies the needed files into the plugin (the user).
- **D3** How do diagrams get into a page? → The installed browser draws them when the page is made; without a browser
  the page shows their text (the user).
- **D4** What are the skills called? → `diagrams:bpmn` and `diagrams:pages`; the old names stop working (the user).
- **D5** Where are the libraries installed in this repository? → By the root's `npm ci`, one lockfile; the plugin has
  its own `package.json` as a workspace (the user).
- **D6** Do BPMN pictures get a dark version? → No, they stay light (the user).
- **D7** Does this wait for the branch `test/direct-script-tests`? → No, this is built first and that branch follows
  (the user).
- **D8** Does the build need a bundler? → No. It copies 19 files and turns the import lines of six into paths; the
  drawings are the same bytes (measured).
- **D9** How does the pages skill get the plan parser? → It has the same `glance.mjs` as flows, and check-repo fails
  when the two differ.
- **D10** What does a flow do without the diagrams plugin? → It names the plugin and shows the document as text. Only
  Codex and Antigravity can get there: Claude Code doesn't load flows without it (measured).
- **D11** What if Mermaid's layout can't draw a diagram? → It tries the simpler layout, so mindmaps, which fail today,
  draw; if that fails too, no page is written and the block is named.
- **D12** What about other fonts on the computer that opens the page? → Labels may run over their box, never lose a
  word.
- **D13** Which Mermaid version? → 12.4.1, as today; Dependabot ignores 13 until its own work, and #262 is closed.
- **D14** How are install scripts of packages kept off? → By name in the root `package.json`. A root `.npmrc` would make
  `npm pack` build an empty installer (measured).
- **D15** What happens to the old download folders? → The plugin's README has one command that removes them; no code.
- **D16** Which licence texts ship? → The licence file of each listed package, copied by the build, and one hand-kept
  file for what sits inside Mermaid's and bpmn-js's ready-made files and for bpmn-auto-layout, which has no text on npm.
- **D17** What about a Claude Code older than 2.1.319, which doesn't bring a new dependency along on an update? →
  0.7.0 needs 2.1.319 or newer; the README names the command that repairs an older one (the user).
- **D18** How long may drawing take? → A page 90 seconds in all, below the 120 seconds after which Claude Code stops a
  command; BPMN keeps its 40 seconds for each browser start.
- **D19** How is "the same as today" proven? → Today's `.bpmn` files and the checker's verdicts, with counts
  and error lines, are saved before the move and compared in tests. The pictures and the checker's full messages are
  compared once by hand: pictures depend on browser and fonts, messages on Mermaid's version (D21).
- **D20** What runs before the release? → The harness check and the Windows and skill checks on this branch, because the
  release itself runs no tests.
- **D21** Does the saved list of checker results hold Mermaid's full messages, so that a Mermaid update that only
  rewords
  one turns its pull request red? → No. The lasting test compares verdict, counts and error line (the user).

## Global Constraints

- Node 26 or newer, npm workspaces, one root lockfile. Run everything through `nix develop -c …` from the repository
  root, or with Node 26 on PATH. `npm ci` once before the first task.
- Mermaid 12.4.1, marked 18.2.0, bpmn-js 18.33.1, bpmn-moddle 10.4.0, bpmn-auto-layout 2.0.0-alpha.2, libavoid-js 0.5.0,
  web-tree-sitter 0.27.2, tree-sitter-c-sharp 0.24.0, -javascript 0.25.0, -python 0.25.0, -rust 0.24.0, -typescript
  0.23.2: the versions of today, exact, in `plugins/shared/diagrams/package.json` and nowhere else.
- No script on a user's machine runs npm, opens a web address or writes to a cache folder.
- `plugins/` names no harness. Never edit `.claude-plugin/` or `.agents/`; `npm run build:harnesses` writes them.
- One build or `npm test` at a time. Format only the files you changed (AGENTS.md, Traps).
- A commit message is one sentence without co-author lines. Stage only the task's own paths, by name.
- Library versions: resolved in `plugins/shared/diagrams/package.json`; never seen by any script, which only opens a
  file in `lib/`.
- Copying the libraries: resolved in `tools/harness-compiler/src/libraries.ts`; never seen by the skills and by
  `build()`, whose tests run without this plugin.
- The browser: resolved in `scripts/browser.mjs`; never seen by `check.mjs`, `gate-page.mjs` and `draw.mjs`. It throws
  one message for the user; `picture.mjs` and `render.mjs` decide what to do without a picture. A browser that got stuck
  is not followed by the next one.
- The look: resolved in `scripts/theme.mjs`, the generated copy; never seen by the flows.
- Which skill shows a gate: resolved in `steps/gate.toml`; never seen by the pages skill, which takes a document and
  knows no flow but /design-feature's two documents.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- No stack skill matches: the plan touches no Rust, C# or SQL.

## Review Focus

- The plugin sits in a folder with a space, a `#` or an umlaut (a Windows user name): the page still gets its diagrams.
  Task 6, "a plugin folder with a space, a # and an umlaut".
- A label or the document's text holds `</script>`, `<!--` or `$&`: the page is complete and nothing in it runs. Task 6,
  "text that looks like markup or a replacement pattern".
- A broken diagram stands in a quote, where the checker doesn't look: the command names it and writes no page. Task 6,
  "a broken diagram in a quote".
- The first browser starts but can't read the page, as a Chromium from Snap: the next one draws. Task 3, "a browser that
  gives no page is followed by the next".
- `npm ci` brought a new library version and the old copy is still in `lib/`: the next build replaces it. Task 2, "a
  changed library is copied again".

## Test seams

- `draw.mjs` as a command: catches a wrong `.bpmn`, message or exit code; misses how the picture looks.
- `check.mjs` as a command, `parseDiagrams` and `outlineFiles`: catch a changed verdict, message or outline; miss
  whether a diagram can be drawn.
- `render.mjs` as a command: catches a missing diagram, a wrong exit code, markup that runs; misses how it looks. A fake
  browser in `WEB_MCP_CHROME` shows a test what the browser is given.
- `gate-page.mjs`'s `gatePage`, `pageData` and `run`, as today.
- `withBrowser` and `takePictures`: catch the choice of browser, the messages and the time limit; miss other systems'
  browsers.
- `copyLibraries`: catches a missing, extra or stale file; misses whether the library works, which the skills' tests do.
- `expectedCopies` of `theme-copies.mjs` and `node scripts/test.mjs repo`: catch a stale copy, a use no plugin has and a
  broken package.

### Task 1: Save today's drawings and messages

**Does:** Saves what today's scripts draw and say, so the later tasks can prove that nothing changed. It delivers no
requirement by itself; it is the measure for R4 and R7.
**Depends on:** none
**Adds:** seven sample process files with their drawings, one list of diagram texts with today's verdicts
**Size:** ~2700

**Files:**

- Create: `plugins/shared/diagrams/skills/bpmn/tests/fixtures`
- Create: `plugins/shared/diagrams/skills/pages/tests/syntax.json`

**Interfaces:**

- Produces: `fixtures/<name>.process.json` with `fixtures/<name>.bpmn` for the names `skill`, `order`, `leave`,
  `ticket`, `lanes`, `three-pools`, `boundary`; `syntax.json` as `[{ "text": string, "result": object }]`, where
  `result` is what `parseDiagrams` gives for `text`, but with `line` in place of `error`: the first number after `line`
  in the message, or `null`.

- [ ] **Step 1: Write the process files.** Take the inputs from today's sources, unchanged: the example in
      `plugins/default/skills/bpmn/SKILL.md` (`skill`), `ORDER` in `draw.test.mjs` (`order`), `LEAVE` and `TICKET` in
      `arrows.test.mjs`, `BASE` in `convert.test.mjs` (`lanes`), and the inputs of the tests "three pools" and "a way
      back under a step with a timer" in `arrows.test.mjs` (`three-pools`, `boundary`). Two-space JSON, LF.
- [ ] **Step 2: Draw them with today's code.** Run
      `for f in plugins/shared/diagrams/skills/bpmn/tests/fixtures/*.process.json; do node plugins/default/skills/bpmn/scripts/draw.mjs "$f"; done`.
      Expected: seven times `Wrote …bpmn`. Move the `.png` files to the scratchpad as `before/`; Task 4 compares them.
      Draw a second time into a temporary folder and compare: `cmp` finds no difference in any `.bpmn`.
- [ ] **Step 3: Write `syntax.json`** with a throwaway script that calls today's `parseDiagrams` from
      `plugins/flows/skills/diagrams/scripts/check.mjs`. Its texts: every `mermaid` fence of
      `tests/fixtures/api-mcp-diagrams.md`; one valid and one broken text of each of flowchart, sequence, class, state,
      er, gantt, pie, mindmap, timeline, gitGraph, journey, quadrantChart, xychart, sankey, block, packet, architecture,
      C4Context, requirementDiagram and kanban; and these forms: `sequenceDiagram` with `box Aqua Team`, with
      `box rgb(1,2,3) Team` and with `box Team`; a flowchart node named `call`; one named `end`; labels with `<br/>`,
      `<b>`, an umlaut and `"<script>x</script>"`; front matter with `layout: elk`; a broken `%%{init: {bad json}%%`;
      `click a href "javascript:alert(1)"`; CRLF line ends; an empty text. Write the unchanged results, with their full
      messages, to the scratchpad as `before/syntax-full.json`; Task 5 compares them once.
- [ ] **Step 4: Check the list.** Run
      `node -e "const l=JSON.parse(require('fs').readFileSync('plugins/shared/diagrams/skills/pages/tests/syntax.json'));console.log(l.length,l.filter(e=>!e.result.ok).length,l.filter(e=>e.text.includes('box ')&&!e.result.ok).length)"`.
      Expected: at least 50 texts, at least 15 rejected, and 0 of the `box` texts rejected.
- [ ] **Step 5: Commit** both paths: "save today's BPMN drawings and Mermaid verdicts to compare with".

### Task 2: One package.json, copied into the plugin by the build

**Does:** Creates the diagrams plugin with one list of every drawing library, and lets the build copy the needed files and
their licences into it.
**Delivers:** R2, R3, R9
**Depends on:** none
**Adds:** the plugin `diagrams`, an npm workspace, `copyLibraries`, a generated `lib/` folder, `licences.txt`; no new
library but marked, which the pages load from the web today
**Size:** ~6500

About 6,100 of these lines are licence texts and the lockfile.

**Files:**

- Create: `plugins/shared/diagrams/package.json`, `plugins/shared/diagrams/plugin.json`
- Create: `plugins/shared/diagrams/licences.txt`
- Create: `tools/harness-compiler/src/libraries.ts`, `tools/harness-compiler/test/libraries.test.ts`
- Modify: `tools/harness-compiler/src/cli.ts`, `tools/harness-compiler/package.json`
- Modify: `scripts/check-repo.mjs`, `plugins/catalog.json`, `package.json`, `package-lock.json`, `.gitignore`
- Modify: `THIRD_PARTY.md`, `tools/installer/core/plugins.test.ts`

**Interfaces:**

- Produces: `copyLibraries(root: string): void` in `libraries.ts`; `root` is absolute. It fills
  `<root>/plugins/shared/diagrams/lib/` with exactly these 19 files and `package-licences.txt`: `mermaid.min.js`,
  `marked.umd.js`, `web-tree-sitter.mjs`, `web-tree-sitter.wasm`, `tree-sitter-c_sharp.wasm`,
  `tree-sitter-javascript.wasm`, `tree-sitter-python.wasm`, `tree-sitter-rust.wasm`, `tree-sitter-tsx.wasm`,
  `tree-sitter-typescript.wasm`, `libavoid.mjs`, `libavoid.wasm`, `bpmn-navigated-viewer.production.min.js`,
  `bpmn-auto-layout.mjs`, `bpmn-moddle.mjs`, `moddle.mjs`, `moddle-xml.mjs`, `min-dash.mjs`, `saxen.mjs`.

- [ ] **Step 1: The workspace.** `plugins/shared/diagrams/package.json`: name `@dead-claude-skills/diagrams`, version
      `0.0.0`, private, type module, `dependencies` as in Global Constraints. Root `package.json`: add the workspace and
      `"!.claude-plugin/diagrams/lib/"` in `files`. `tools/harness-compiler/package.json`: move `smol-toml` to
      `devDependencies`. Add `/plugins/shared/diagrams/lib/` to `.gitignore`. Run `npm install`, then
      `npm install-scripts deny --all`, which writes an `allowScripts` block of names with `false`. Expected: `npm ci`
      prints no warning about install scripts, `npm ls jsdom` shows one version.
- [ ] **Step 2: The plugin.** `plugin.json` with a description ("Draws business processes as BPMN pictures and shows
      specs and plans as pages with their diagrams.") and the author as in `plugins/flows/plugin.json`. Catalog entry:
      `"name": "diagrams"`, `"source": "plugins/shared/diagrams"`, `"resources": ["lib", "licences.txt"]`,
      `"dependencies": []`. `dead-skills` depends on it from now on (`["web-mcp", "diagrams"]`), or the installer would
      offer it as a choice; `bundleIds` in `plugins.test.ts` is then dead-skills, web-mcp and diagrams, and its test's
      name says "the bundle and its dependencies".
- [ ] **Step 3: Write the failing tests** in `libraries.test.ts`. Each makes a temporary root with a copy of the
      workspace's `package.json` and a `node_modules` link to the real one (`symlinkSync(…, 'junction')`):
  - `lib holds exactly the files the scripts open`: the folder's sorted names equal the 19 above plus
    `package-licences.txt`.
  - `every listed library is copied with its licence and version`: for each entry of `dependencies`,
    `lib/package-licences.txt` has the line `<name> <version>`; for `libavoid-js` also
    `https://github.com/Aksem/libavoid-js/tree/v0.5.0` (check the address in the package's `repository` field).
  - `the copied modules import only each other`: no `.mjs` of the six has `from '<bare name>'`, and
    `await import(<lib>/bpmn-auto-layout.mjs)` gives a function `layoutProcess`.
  - `a changed library is copied again`: overwrite `marked.umd.js`, add `old.js`, call again: the first is restored, the
    second is gone, and `mermaid.min.js` keeps its modification time.
  - `a missing library is named`: a root without `node_modules` throws `/is not installed: run npm ci/`.
  - `the package list never ships`: the catalog's `resources` for `diagrams` name neither `package.json` nor
    `package-lock.json`. Claude Code would install all of it (ADR 0028).
- [ ] **Step 4: Run them.** `node --test tools/harness-compiler/test/libraries.test.ts`. Expected: FAIL, `libraries.ts`
      not found.
- [ ] **Step 5: Write `copyLibraries`.** One table maps each package to its files and their names in `lib/`; two
      packages, `bpmn-auto-layout` and `bpmn-moddle`, are ES modules copied with what they import. Find a package with
      `findPackageJSON(name, <importer's package.json, absolute>)`: marked and tree-sitter-javascript are installed
      twice. For a module, replace each match of `/^((?:import|export)\b[^'"\n]*?|\} from )(['"])([^'"]+)\2/gm` by the
      same line with `./<name>.mjs`, follow that package, throw when it imports a relative or `node:` path ("is no
      longer one file") or when two versions of one package are needed. `lib/package-licences.txt` has, per copied
      package, `<name> <version>`, its repository and the text of its licence files
      (`/^(licen[cs]e|copying|notice|third_party_notices)/i`); one without a text says `see ../licences.txt`. Throw when
      a dependency of `package.json` is not in the table. Write only bytes that differ, and delete what is no longer
      listed.
- [ ] **Step 6: Call it** in `cli.ts` for `build`, before `build(root)`, and in `check-repo.mjs` before its first
      `loadPlugins`. When it throws in `check-repo.mjs`, print the message and exit 1 at once, so the later crash on the
      missing `marketplace.json` can't hide it.
- [ ] **Step 7: Write `licences.txt`.** Its first line says that it is kept by hand for mermaid 12.4.1, bpmn-js 18.33.1
      and bpmn-auto-layout 2.0.0-alpha.2 and must be checked when one of them changes. Then one entry per package,
      `<name> <version>`, licence, repository, text: the packages that `node_modules/mermaid/dist/mermaid.min.js.map`
      names in its `sources` (`.pnpm/<name>@<version>/`; 60 today, among them elkjs under EPL-2.0, and js-yaml 4.3.2 and
      fastdom 1.0.12, which npm doesn't install here), all dependencies of bpmn-js, and bpmn-auto-layout from the
      `LICENSE` in its repository. Read the texts from `node_modules` or the project's repository; write none from
      memory.
- [ ] **Step 8: `THIRD_PARTY.md`.** Replace the section `## bpmn` by `## diagrams`: which libraries ship, that their
      texts are in the plugin's `licences.txt` and `lib/package-licences.txt`, that pictures drawn with bpmn-js keep its
      bpmn.io mark, and that libavoid-js is LGPL-2.1-or-later, unchanged and replaceable (`lib/libavoid.mjs`,
      `lib/libavoid.wasm`), with its source link.
- [ ] **Step 9: Run** `node --test tools/harness-compiler/test/libraries.test.ts`, `npm run typecheck` and
      `node scripts/test.mjs repo node`, which is what the commit hook runs. Expected: all pass, and
      `.claude-plugin/diagrams/lib/` and `.agents/plugins/diagrams/lib/` hold 20 files each. Then
      `npm pack --dry-run 2>&1 | grep -c diagrams/lib`. Expected: 0, and the tarball still has more than 600 files.
- [ ] **Step 10: Commit** the task's files: "list every drawing library in one package.json and ship its files with the
      new diagrams plugin".

### Task 3: One module that finds and starts the browser

**Does:** Moves finding and starting an installed browser into one module that the BPMN pictures and the pages will share.
**Delivers:** R4, R5
**Depends on:** Task 2
**Adds:** `withBrowser` in a new file `browser.mjs`
**Size:** ~240

**Files:**

- Create: `plugins/shared/diagrams/scripts/browser.mjs`, `plugins/shared/diagrams/scripts/browser.test.mjs`
- Modify: `plugins/catalog.json`

**Interfaces:**

- Produces: `withBrowser(use)`: calls `use(load)` and returns its result. `load(html, { size, picture, until, budget })`
  starts the browser once and resolves with the loaded page's DOM as text. `size` is `[width, height]`, default
  `[1200, 1000]`; `picture` is a PNG path to write; `until` is the `performance.now()` at which the time is up for all
  browsers it tries (left out: 40 seconds for each start, as D18 says for BPMN); `budget` is Chromium's
  `--virtual-time-budget`, default `5000`. One temporary folder and profile per `withBrowser`, gone afterwards.

- [ ] **Step 1: Write the failing tests.** Fake browsers are shell scripts in
      `<home>/.agent-browser/browsers/chrome-<n>/`, run in a child process whose `HOME`, `USERPROFILE` and `PATH` are
      empty folders, so the scripts use shell builtins only; those tests skip on Windows.
  - `a WEB_MCP_CHROME that is no file`: rejects with `/WEB_MCP_CHROME names .* which is not a file/`.
  - `no browser`: rejects with `/^No browser was found\. Install Chrome, Chromium or Edge/`. Skip on macOS, where
    `/Applications` is always searched.
  - `a broken browser is followed by the next`: chrome-2 exits 1, chrome-1 prints `<p>ok</p>`; the result is
    `<p>ok</p>`.
  - `a browser that gives no page is followed by the next`: chrome-2 exits 0 and prints nothing, as Chromium does for a
    file it can't read; the result comes from chrome-1. The same with `picture` when chrome-2 writes none.
  - `a stuck browser is named with its time, and no other is tried`: chrome-2 is
    `trap 'exit 0' TERM; while :; do :; done`, chrome-1 writes a file; with `until: performance.now() + 500` it rejects
    with `/got stuck \(it took over \d/`, and the file is not there.
  - `the temporary folder is gone`: a fake prints its `--user-data-dir`; that folder's parent doesn't exist afterwards.
  - `a real browser returns the page after its scripts`: `setTimeout(() => (document.title = 'done'), 200)` gives a DOM
    with `<title>done</title>`. Skip without a browser, but throw when `process.env.CI` is set.
- [ ] **Step 2: Run them.** `node --test plugins/shared/diagrams/scripts/browser.test.mjs`. Expected: FAIL, module not
      found.
- [ ] **Step 3: Write `browser.mjs`** from `picture.mjs:15-42`, `:51-59`, `:77-95` and `:141-170`: `isFile`,
      `browsers()`, the `WEB_MCP_CHROME` rule, the flags and all messages stay word for word. Changes: always
      `--dump-dom`; ask `child.killed`, not the error, for a time-out, because Chromium exits 0 after SIGTERM; a
      time-out ends the search with "`<browser>` got stuck (it took over N seconds)" and the same advice about a
      sandbox; `execFile` gets what is left until `until`, rounded up to a whole millisecond, or it throws; when nothing
      is left before a start, `load` starts nothing (Node reads a timeout of 0 as none) and rejects with the last
      browser's reason, or "no time was left to start a browser"; no output, or no picture when one was asked for,
      counts as a failed start; the first browser that works is kept for the later `load` calls.
- [ ] **Step 4: Run them again.** Expected: PASS. Add `"scripts"` to the plugin's `resources` in the catalog, run
      `node scripts/test.mjs repo node`. Expected: PASS.
- [ ] **Step 5: Commit** the three files: "find and start the installed browser in one shared module".

### Task 4: Move the BPMN skill

**Does:** Moves the BPMN skill into the diagrams plugin, where it draws with the shipped libraries and no download.
**Delivers:** R1, R2, R4
**Depends on:** Task 1, Task 3
**Adds:** the skill `diagrams:bpmn` in place of `dead-skills:bpmn`; one generated `theme.mjs` for the plugin
**Size:** ~950

**Files:**

- Create: `plugins/shared/diagrams/skills/bpmn/SKILL.md`
- Create: `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs`, `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs`
- Create: `plugins/shared/diagrams/skills/bpmn/scripts/draw.mjs`, `plugins/shared/diagrams/skills/bpmn/scripts/picture.mjs`
- Create: `plugins/shared/diagrams/skills/bpmn/tests/arrows.test.mjs`, `plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs`
- Create: `plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`, `plugins/shared/diagrams/scripts/theme.mjs`
- Delete: `plugins/default/skills/bpmn/SKILL.md`, `plugins/default/skills/bpmn/scripts/arrows.mjs`
- Delete: `plugins/default/skills/bpmn/scripts/convert.mjs`, `plugins/default/skills/bpmn/scripts/draw.mjs`
- Delete: `plugins/default/skills/bpmn/scripts/picture.mjs`, `plugins/default/skills/bpmn/scripts/theme.mjs`
- Delete: `plugins/default/skills/bpmn/tests/arrows.test.mjs`, `plugins/default/skills/bpmn/tests/convert.test.mjs`
- Delete: `plugins/default/skills/bpmn/tests/draw.test.mjs`
- Delete: `plugins/default/skills/bpmn/package.json`, `plugins/default/skills/bpmn/package-lock.json`
- Delete: `scripts/install-skill-packages.mjs`, `scripts/install-skill-packages.test.mjs`
- Modify: `scripts/test.mjs`, `scripts/theme-copies.mjs`, `scripts/theme-copies.test.mjs`
- Modify: `plugins/catalog.json`, `plugins/default/plugin.json`, `plugins/default/README.md`
- Modify: `.github/skill-scanner.yaml`

**Interfaces:**

- Consumes: `withBrowser` (Task 3), the `lib/` names (Task 2), the fixtures (Task 1).
- Produces: `plugins/shared/diagrams/scripts/theme.mjs` with `THEME`, `ROOT_CSS`, `COLOURS` and `LIGHT`, written by
  `scripts/theme-copies.mjs` under the constant `DIAGRAMS_COPY`. `takePictures(xml, viewerFile, base)` keeps its form.

- [ ] **Step 1: Move the skill** with `git mv`. Task 1 already made the target folder, so move `SKILL.md`, `scripts/`
      and each file of `tests/` by name, or git puts the skill one folder too deep. Delete the two package files. In the
      catalog, `dead-skills` gets `"resources": ["rules.md"]` and `diagrams` gets
      `["skills", "scripts", "lib", "licences.txt"]`.
- [ ] **Step 2: Write the failing tests** in the moved `draw.test.mjs`:
  - `draws each fixture byte for byte`: every `fixtures/*.process.json`, drawn in a temporary folder, gives the text of
    its `.bpmn` (both read with `\r\n` as `\n`).
  - `needs no npm and writes no cache`: `draw(ORDER)` with `PATH` empty and `HOME`, `USERPROFILE`, `XDG_CACHE_HOME`,
    `LOCALAPPDATA` in one empty folder exits 0, writes the `.bpmn`, and leaves no file named `package.json` and no
    folder `dead-agent-skills` in that folder.

  Delete "no npm", "failed download" and "two first runs at once", and every `PACKAGES` and `NEEDS_PACKAGES`; the
  libraries are always there after a build. Run
  `node --test plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`. Expected: FAIL.

- [ ] **Step 3: `draw.mjs`.** Import `layoutProcess`, `BpmnModdle` and `AvoidLib` from `../../../lib/<name>.mjs` and
      take the viewer from the same folder. Delete `findNpm`, `packagesFolder`, `absolute`, `cacheDir`, `SKILL`, `WIN`
      and the imports only they used. `arrows.test.mjs` loses its `packagesFolder` lines the same way.
- [ ] **Step 4: `picture.mjs`.** Use `withBrowser` for all shots of one drawing, with `size` and `picture` and the
      default times. Everything about browsers leaves the file; the viewer page, the close-ups and the count of boxes
      and arrows stay.
- [ ] **Step 5: The theme.** In `theme-copies.mjs`, `BPMN_COPY` and `FLOWS_COPY` become one `DIAGRAMS_COPY`, whose text
      holds all four exports. Flows' old `theme.mjs` stays as it is until Task 5 deletes it. Run
      `node scripts/theme-copies.mjs`. Adapt `every part gets its copy`.
- [ ] **Step 6: SKILL.md.** The `name` stays `bpmn`. Replace `<skill-folder>` by `<skill-dir>` and add, before "Draw
      it":

  ```markdown
  ## Where its files are

  `<skill-dir>` below is the folder this SKILL.md sits in; it holds `scripts/`. The host gives its full path when it
  loads the skill (a "Base directory" line or the path in the skill list): use that, never the working directory.
  ```

  "It needs the network once, the user's cache folder and an installed Chrome, Chromium or Edge. If a sandbox blocks one
  of them, …" becomes "The picture needs an installed Chrome, Chromium or Edge. If a sandbox blocks it, …".

- [ ] **Step 7: Around it.** `scripts/test.mjs`: drop the `install-skill-packages.mjs` command; delete that script and
      its test. The diagrams tests in flows still install by themselves until Task 5. `skill-scanner.yaml`: the `bpmn`
      entry names `scripts/draw.mjs` no longer and its reason says "of a browser that is already installed".
      `plugins/default`: description and README say that BPMN comes with the diagrams plugin, which the bundle brings
      along.
- [ ] **Step 8: Run** `node scripts/test.mjs repo node`. Expected: PASS. Compare the pictures with Task 1's `before/`:
      draw each fixture with the moved script and `cmp` the `.png`. Expected: no difference on the same machine.
- [ ] **Step 9: Commit** the task's paths: "move the bpmn skill into the diagrams plugin and draw without a download".

### Task 5: Move the pages skill and its checks

**Does:** Moves the checker, the pages and the gate page into the diagrams plugin, and lets every flow load them from there
by name.
**Delivers:** R1, R2, R6, R7
**Depends on:** Task 4
**Adds:** the skill `diagrams:pages` in place of `flows:diagrams`; a second copy of `glance.mjs`; a check that the two are
equal
**Size:** ~2600

**Files:**

- Create: `plugins/shared/diagrams/skills/pages/SKILL.md`, `plugins/shared/diagrams/skills/pages/references/gate-page.md`
- Create: `plugins/shared/diagrams/skills/pages/scripts/check.mjs`, `plugins/shared/diagrams/skills/pages/scripts/files-block.mjs`
- Create: `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs`, `plugins/shared/diagrams/skills/pages/scripts/outline.mjs`
- Create: `plugins/shared/diagrams/skills/pages/scripts/parse.mjs`, `plugins/shared/diagrams/skills/pages/scripts/render.mjs`
- Create: `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`, `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs`
- Create: `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`, `plugins/shared/diagrams/skills/pages/tests/fixtures`
- Create: `plugins/shared/diagrams/scripts/glance.mjs`
- Delete: `plugins/flows/skills/diagrams/SKILL.md`, `plugins/flows/skills/diagrams/references/gate-page.md`
- Delete: `plugins/flows/skills/diagrams/scripts/check.mjs`, `plugins/flows/skills/diagrams/scripts/files-block.mjs`
- Delete: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`, `plugins/flows/skills/diagrams/scripts/outline.mjs`
- Delete: `plugins/flows/skills/diagrams/scripts/parse.mjs`, `plugins/flows/skills/diagrams/scripts/render.mjs`
- Delete: `plugins/flows/skills/diagrams/scripts/theme.mjs`
- Delete: `plugins/flows/skills/diagrams/tests/check.test.mjs`, `plugins/flows/skills/diagrams/tests/gate-page.test.mjs`
- Delete: `plugins/flows/skills/diagrams/tests/render.test.mjs`, `plugins/flows/skills/diagrams/tests/fixtures`
- Delete: `plugins/flows/skills/diagrams/package.json`, `plugins/flows/skills/diagrams/package-lock.json`
- Modify: `plugins/flows/steps/gate.toml`, `plugins/flows/steps/missing-piece.toml`
- Modify: `plugins/flows/skills/design-feature/SKILL.md`, `plugins/flows/README.md`, `plugins/catalog.json`
- Modify: `scripts/check-repo.mjs`, `scripts/flows-uses.mjs`, `scripts/flows-uses.test.mjs`
- Modify: `.github/skill-scanner.yaml`

**Interfaces:**

- Consumes: the `lib/` names (Task 2), `theme.mjs` (Task 4), `syntax.json` (Task 1).
- Produces: `parseDiagrams(texts)`, `outlineFiles(paths, root)`, `checkMarkdown`, `extractBlocks` and `planMap` of
  `check.mjs`, all with today's form and messages.

- [ ] **Step 1: Move the skill** with `git mv` to `skills/pages/`, again `SKILL.md`, `references/`, `scripts/` and each
      entry of `tests/` by name. Delete the package files and flows' `theme.mjs`. The import
      `../../../scripts/glance.mjs` stays; `cp plugins/flows/scripts/glance.mjs plugins/shared/diagrams/scripts/`.
      `./theme.mjs` becomes `../../../scripts/theme.mjs`.
- [ ] **Step 2: Write the failing tests** in the moved `check.test.mjs`:
  - `gives each saved verdict`: `parseDiagrams` on all texts of `syntax.json`, its `error` turned into `line` as in Task
    1, deep-equals their `result`s.
  - `needs no npm and writes no cache`: the checker on `api-mcp-diagrams.md` plus a `~ sample.ts` file map, with an
    empty `PATH` and empty home folders, exits 0, prints neither `not parser-checked` nor `not outlined`, and the home
    folder stays empty.
  - `a library that is missing is a warning, with the reason`: a copy of the plugin without `lib/` exits 0; the
    `not parser-checked` warning names `mermaid.min.js`, the `not outlined` warning names `web-tree-sitter.mjs`.

  Delete the six tests about npm, the cache folder and node_modules (`check.test.mjs:140-184`, `:191-236`, `:570-584`),
  the helpers only they used, and the `READY` probe with its skips. Expected: FAIL.

- [ ] **Step 3: `check.mjs`.** `runInCache` becomes `runScript(script, input)`, which starts the script beside
      `check.mjs` with `cwd` as it is. `run` gives as the reason the first line of stderr that matches `/^\w*Error\b/`,
      else the first line: Node prints the failing source line before the error. `PARSE_MS` becomes 20,000, so that
      three runs and the drawing fit into 90 seconds; a check takes about half a second. Delete `findNpm`, `cacheDir`,
      `parserFolder`, `installParser` and the header's sentence on the cache folder.
- [ ] **Step 4: `outline.mjs`.** `LANGS` holds the grammar's file name in `lib/`; import `Parser` and `Language` from
      `lib/web-tree-sitter.mjs` inside the command part, as today.
- [ ] **Step 5: `parse.mjs`.** Mermaid's ready-made file expects a page. Without jsdom it needs exactly this, in this
      order:

  ```js
  // Mermaid reads DOMPurify's functions off a factory that stays bare without a page, and asks window.CSS for the
  // colour of a sequence diagram's box.
  for (const [name, value] of Object.entries({ sanitize: String, addHook() {} }))
    Object.defineProperty(Function.prototype, name, { value, writable: true, configurable: true });
  vm.runInThisContext(readFileSync(MERMAID, 'utf8'), 'mermaid.min.js');
  globalThis.window = { CSS: { supports: () => true } };
  console.log = console.error;
  const { mermaid } = globalThis;
  ```

  It changes `Function.prototype`, so it stays a process of its own. The rest of the file stays.

- [ ] **Step 6: Run** `node --test plugins/shared/diagrams/skills/pages/tests/*.test.mjs`. Expected: PASS. Then compare
      `parseDiagrams` on the same texts with Task 1's `before/syntax-full.json`, messages included. Expected: no
      difference. `render.test.mjs`'s CDN test, which read the skill's own `package.json`, is deleted here; Task 6 adds
      what replaces it.
- [ ] **Step 7: The two copies of glance.** In `check-repo.mjs`: a problem
      `plugins/shared/diagrams/scripts/glance.mjs differs from plugins/flows/scripts/glance.mjs: cp the second over the first`
      when the texts differ, `\r\n` read as `\n`. Try it: change a line in the copy, run `node scripts/check-repo.mjs`,
      see the message and exit 1, `cp`, exit 0.
- [ ] **Step 8: The skill's text.** Frontmatter `name: pages`; the description starts "Shows a spec or plan as one page
      with its diagrams drawn and its file map to click through", keeps the rest of its meaning and names
      `/diagrams:pages <file.md>`. Add the "Where its files are" section of Task 4 with `references/` and this sentence:
      "Run the scripts from the repository, because the checker compares file maps with the files there." Every
      `<flow-root>/skills/diagrams/` in both Markdown files becomes `<skill-dir>/`. The two outputs are called "the gate
      page" and "the document page". The paragraph on the first download becomes: "When Mermaid or the outlines can't
      run, the checker prints `warning: not parser-checked: <reason>` or `warning: not outlined: <reason>` and checks
      the rest. Pass that on to the user with the gate summary."
- [ ] **Step 9: The flows.** `gate.toml`: `uses = ["diagrams:pages"]`, and the last bullet is

  ```text
  - Before a gate shows a spec or a plan, load `pages` (`diagrams:pages`) and follow it; the gate shows its page beside
    the usual summary.
  ```

  `missing-piece.toml`, before the stack-skill bullet: ``- `diagrams:pages`: the document as text, no page``.
  design-feature's SKILL.md: line 49 "its gates show the document page.", line 64
  `` `references/gate-page.md` of `diagrams:pages` ``. Its built text has 9 characters left under the limit.
  `flows/README.md`: the row `/flows:diagrams` goes, with one sentence below the table that `/diagrams:pages <file.md>`
  shows a document as a page. Then run `node scripts/flows-uses.mjs`, which writes flows' dependencies
  (`dead-skills`, `diagrams`, `web-mcp`) and the README's tree.

- [ ] **Step 10: Around it.** `flows-uses.test.mjs`: "every flows skill is a conductor, so none starts on its own",
      without the exception; the comments on `diagrams` in `flows-uses.mjs` go. `skill-scanner.yaml`: the `diagrams`
      entries name `pages`, and the reason for `check.mjs` is "execFile of node on the skill's own parse.mjs and
      outline.mjs, with fixed argument arrays and no shell".
- [ ] **Step 11: Run** `node scripts/test.mjs repo node`, `npm run typecheck` and `npm run scan-skills`. Expected: all
      pass.
      `git grep -nE "flows:diagrams|dead-skills:bpmn|skills/diagrams/" -- plugins scripts tools .github ':!plugins/flows/packs'`
      shows only `prompts.test.mjs:158`, whose text is sample input, and what Task 7 changes in `.github/`.
- [ ] **Step 12: Commit** the task's paths: "move the spec, plan and gate pages into the diagrams plugin and check them
      without a download".

### Task 6: Pages with their diagrams already drawn

**Does:** Draws a page's diagrams with the installed browser while the page is made, so it opens at once, offline, and in
T3 Code.
**Delivers:** R2, R3, R5, R8
**Depends on:** Task 5
**Adds:** nothing new
**Size:** ~430

**Files:**

- Modify: `plugins/shared/diagrams/skills/pages/scripts/render.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/SKILL.md`
- Modify: `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`

**Interfaces:**

- Consumes: `withBrowser` (Task 3); `lib/mermaid.min.js` and `lib/marked.umd.js` (Task 2).
- Produces: `renderPage(markdown, root)`, still a promise of the page's HTML, still throwing the lines for the user.

- [ ] **Step 1: Write the failing tests.** `render()` keeps its empty `PATH`, so no browser is found there; the tests
      that need that skip on macOS, where `/Applications` is always searched. A second helper keeps the real
      environment, and its tests skip without a browser but not when `process.env.CI` is set. `browserInput(markdown)`
      sets `WEB_MCP_CHROME` to a shell script, builtins only, that copies the page it is given to a file and exits 1,
      and returns that file's text; its tests skip on Windows.
  - `every diagram is in the page, in both colour schemes`: `api-mcp-diagrams.md` gives four `.diagram`s, each with one
    `svg` in `.light` and one in `.dark` (read with JSDOM after running the page's script); no `id` occurs twice; the
    file has no `cdn.`, no `src="http` and no `mermaid.min.js`; its CSS has no `vh` unit, which T3 Code refuses, and has
    `.diagram foreignObject { overflow: visible; }`.
  - `a click on a drawn overview node opens its file`: a `files` block with `src/a.ts uses src/b.ts`, read with JSDOM; a
    click on the node of `src/b.ts` in `.light`, and on another page load in `.dark`, shows the Files view with that
    file's pane. It fails when a Mermaid update changes the ids that `cardFor` reads.
  - `a mindmap is drawn`: exit 0, one `svg` per scheme.
  - `a diagram that can't be drawn is named and no page is written`: a `gantt` with `T1 :a1, bad-date, 3d` as the second
    block: exit 1, no file, output matches `/^error: block 2: gantt: Mermaid cannot draw it: Invalid date/m`.
  - `without a browser the page has the text and the reason`: exit 0, stderr matches
    `/^warning: diagrams not drawn: No browser was found/m`, the page holds the diagram's text and "Shown as text:" with
    the same reason.
  - `a document without a diagram starts no browser`: `# T\n\nA sentence about mermaid.\n` without a browser gives no
    warning.
  - `the browser loads nothing from the web`: `browserInput` has this policy, `securityLevel: 'strict'` and one theme
    per scheme, with the values the test "Mermaid gets one variable set per mode" checks today:
    `default-src 'none'; script-src file: 'unsafe-inline'; style-src 'unsafe-inline'`.
  - `a plugin folder with a space, a # and an umlaut`: a copy of the plugin in `Müller #1 x/` draws one diagram.
  - `text that looks like markup or a replacement pattern`: a label and a paragraph with `</script>`, `<!--` and `$&`
    come out as that text, and no script of the document runs.
  - `a broken diagram in a quote`: `> ` before each line of a broken flowchart: exit 1, no file, the message starts
    `error: diagram 1: `.

  Change four of today's tests: the map script's test ends its cut at the new comment and says "the handlers come before
  the diagrams are filled in"; "keeps markdown HTML inert" expects 4 closing script tags; the strict-level and
  variable-set tests go into the `browserInput` test above. A new test replaces the CDN one,
  `no script names a library's version or address`: no `.mjs` under `plugins/shared/diagrams/scripts/` and
  `skills/*/scripts/` matches
  `/cdn\.|unpkg|jsdelivr|@\d+\.\d+\.\d+/`. Run the file. Expected: FAIL.

- [ ] **Step 2: Build the page from one function with two endings.** The final page has marked inlined from
      `lib/marked.umd.js` (with `</script` written as `<\/script`), a `<script type="application/json" id="drawn">` and
      a last script part that fills the `.diagram > pre.source` elements in page order: `.light` and `.dark` with the
      SVGs, or, when the block is `{ why }`, `<p class="undrawn">Shown as text: <why></p>` above the text. CSS shows one
      of the two by `prefers-color-scheme`. JSON gets `<` as `\u003c`. Join strings; never pass library text or SVGs to
      `String.replace` as a replacement. `min(70vh, 34rem)` becomes `34rem`.
- [ ] **Step 3: The page the browser gets** has the same body, the policy above, `<script src>` of `lib/mermaid.min.js`
      as a `pathToFileURL(…).href`, and this ending instead:

  ```js
  const drawn = pres.map((pre) => ({ text: pre.textContent }));
  // The settings hold for the whole session, so they are set again before each diagram.
  const draw = async (id, text, scheme, layout) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      layout,
      theme: 'base',
      themeVariables: themes[scheme],
    });
    return (await mermaid.render(id, text)).svg;
  };
  // The scheme is part of the id: with equal ids, one copy's styles win in both.
  for (const scheme of ['light', 'dark'])
    for (const [n, one] of drawn.entries()) {
      const id = 'diagram-' + n + '-' + scheme;
      try {
        // elk can't draw a mindmap.
        one[scheme] = await draw(id, one.text, scheme, 'elk').catch(() => draw(id, one.text, scheme, 'dagre'));
      } catch (e) {
        one.error = String(e?.message ?? e).split('\n')[0];
      }
    }
  ```

  Then it replaces the whole body by the `drawn` element with this JSON. When `mermaid` is undefined, because the
  browser may
  not read the plugin's folder, it writes no `drawn` element: the fault is the browser's, not the diagram's.

- [ ] **Step 4: `renderPage`.** Start a browser only when a map has an overview or the text has, anywhere in a line,
      three or more backticks or tildes followed by `mermaid` with only spaces between. That finds every fence marked
      draws, in a quote or list too. One `withBrowser` with one `load`, `until: 85_000` and `budget: 60_000`:
      `performance.now()` counts from the start of the command, so the check's time is part of it and the whole command
      stays under 90 seconds.
  - Read the JSON between `<script type="application/json" id="drawn">` and the next `<`. When it isn't there, the
    reason is "The browser did not finish drawing the diagrams."
  - Any error of `withBrowser` gives the page with `{ why }` and `warning: diagrams not drawn: <why>` on stderr.
  - A diagram with `error` throws `error: <name>: <first line of its text>: Mermaid cannot draw it: <error>`. The name
    is `block <n>` when `extractBlocks` has that text, `<map>: overview` for a map, else `diagram <n>`.
- [ ] **Step 5: Run** the test file and `npm run scan-skills`. Expected: PASS. Run the command once with
      `WEB_MCP_CHROME` set to the stuck script of Task 3 and `time`. Expected: exit 0, a page with the text and the
      reason, under 90 seconds. Then look at one page in light and dark in a browser with the network off: diagrams,
      both tabs, a click on an overview node, the up and down keys.
- [ ] **Step 6: Show it in T3 Code** when the session has `html_preview`: pass the page of `api-mcp-diagrams.md`.
      Expected: accepted, all four diagrams visible, no console message.
- [ ] **Step 7: SKILL.md.** After step 3 of its Steps: "It draws the diagrams with an installed Chrome, Chromium or
      Edge. When it prints `warning: diagrams not drawn: <reason>`, the page shows their text instead. If a sandbox
      blocked the browser, ask to run the command outside it, and run it again; otherwise pass the warning on with the
      gate summary."
- [ ] **Step 8: Commit** the three files: "draw a page's diagrams while it is made, so it opens complete and offline".

### Task 7: Updates and checks on GitHub

**Does:** Gives Dependabot one place for all npm packages and lets the checks install everything once.
**Delivers:** R3
**Depends on:** Task 5
**Adds:** nothing new
**Size:** ~90

**Files:**

- Modify: `.github/dependabot.yml`, `.github/workflows/test.yml`, `docs/components/ci.md`

**Interfaces:**

- Consumes: the root lockfile and workspace of Task 2.

- [ ] **Step 1: `dependabot.yml`.** The two skill entries go. The root npm entry gets `prefix: fix`,
      `prefix-development: build`, and in place of its group:

  ```yaml
  groups:
    # Shipped with the diagrams plugin, so an update makes a release.
    diagrams:
      dependency-type: production
    tools:
      dependency-type: development
  ignore:
    # An alpha, chosen by hand.
    - dependency-name: bpmn-auto-layout
    # From 13 on it lacks the call the syntax check uses.
    - dependency-name: mermaid
      versions: ['>=13']
  ```

- [ ] **Step 2: `test.yml`.** The cache holds only npm's own folder (`npm config get cache`), is restored before
      `npm ci`, and has the key `npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}`. Only main saves it, as
      today.
- [ ] **Step 3: `ci.md`.** Replace the sentences on the skill packages, the 74-128 s and `install-skill-packages.mjs`
      by: what is cached, the key, and that `npm ci` brings about 450 MB for the drawing libraries.
- [ ] **Step 4: Run**
      `npx -y prettier@3 --check --no-config --print-width 120 --single-quote .github/dependabot.yml .github/workflows/test.yml docs/components/ci.md`.
      Expected: no difference. The workflow itself runs on the pull request (Task 9).
- [ ] **Step 5: Commit** the three files: "update all npm packages from one Dependabot entry and cache one install".

### Task 8: Documentation

**Does:** Tells users what to install, update and clean up, and tells the next developer how the plugin works.
**Delivers:** R1, R6, R10
**Depends on:** Task 6, Task 7
**Adds:** two documents: the plugin's README and its page for developers
**Size:** ~420

**Files:**

- Create: `plugins/shared/diagrams/README.md`, `docs/components/diagrams.md`
- Modify: `README.md`, `AGENTS.md`, `GLOSSARY.md`
- Modify: `docs/components/flows.md`, `docs/components/harness-compiler.md`
- Modify: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`
- Modify: `docs/solutions/headless-chromium-dark-mode-screenshot-stays-light.md`
- Modify: `docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md`
- Delete: `docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md`

- [ ] **Step 1: The plugin's README:** the two skills with one example each, that they need an installed Chrome,
      Chromium or Edge and no network, where the licences are, and one command that removes the old downloads, which
      nothing else uses: `rm -rf "${XDG_CACHE_HOME:-$HOME/.cache}/dead-agent-skills"`, on Windows
      `Remove-Item -Recurse -Force "$env:LOCALAPPDATA\dead-agent-skills"`. Try the first with `XDG_CACHE_HOME` set to a
      temporary folder.
- [ ] **Step 2: The main README.** Under Install: "Version 0.7.0 needs Claude Code 2.1.319 or newer." and, for an older
      one whose dead-skills and flows stopped loading after the update,
      `claude plugin install diagrams@dead-claude-skills`. Codex: `codex plugin add diagrams@dead-agent-skills` in the
      list, "four commands" becomes "five commands", the update steps say to add the plugin once, and the block that
      moves a setup of the 0.6 installer adds it after its `marketplace upgrade`. Antigravity: the install line, also in
      its update steps. opencode: "brings `dead-skills`, `diagrams`, `web-mcp` and `flows`". The sentence on which
      plugins to install together names diagrams. The plugin table gets a row, and dead-skills' row says that BPMN comes
      with it. One line gives the new names: `/flows:diagrams` is `/diagrams:pages`, `dead-skills:bpmn` is
      `diagrams:bpmn`.
- [ ] **Step 3: `docs/components/diagrams.md`.** Move flows.md's "Diagrams" section there and bring it up to date: the
      parts, where the libraries come from and that `npm ci` needs a build after it, why `parse.mjs` is its own process
      and what it fakes, the page the browser gets and its policy, the time limits, both glance copies, `licences.txt`
      kept by hand, no `package.json` at the built root, no library under `skills/`, and what Mermaid 13 needs. flows.md
      keeps two sentences and a link.
- [ ] **Step 4: AGENTS.md.** Layout: a line for `plugins/shared/diagrams/` → `diagrams.md`; the lines for
      `plugins/default/` and `plugins/flows/` lose their skills. Dependency updates: the Mermaid and marked line goes;
      `bpmn-auto-layout`, Mermaid 13 and `licences.txt` are named. Traps: the theme line names the one copy; a new trap
      "`lib/` is made by the build: after `npm ci` and before a single test of the diagrams plugin or `lint.test.ts`,
      run `npm run build:harnesses`"; "never edit the diagrams plugin's `glance.mjs`, copy flows' over it".
      `harness-compiler.md`: `libraries.ts` in the list of `src/` and when it runs.
- [ ] **Step 5: The rest.** ADR 0020: "All are downloaded from npm at exact versions and are not shipped" gets
      "(replaced by ADR 0028)". The two solutions name the new paths. GLOSSARY.md: "Bundle" loses the `bpmn` skill and
      names web-mcp and diagrams as its dependencies; "Shared plugin" names both without "Today that is only"; a new
      entry "Drawing library": an npm package whose files the build copies into the diagrams plugin's `lib/`, to avoid:
      library skill, which is a vendored skill. "Gate page" and "Document page" are already written.
- [ ] **Step 6: Check.**
      `git grep -nE "flows:diagrams|dead-skills:bpmn|bpmn-node|diagrams-node|install-skill-packages|jsdelivr" -- ':!docs/features' ':!docs/audits' ':!docs/history.md' ':!CHANGELOG.md' ':!plugins/flows/packs'`.
      Expected: the README's line with the new names, ADR 0028's history and `prompts.test.mjs:158`, nothing else. Then
      `node scripts/test.mjs repo`. Expected: PASS.
- [ ] **Step 7: Commit** the task's paths with `docs/adr/0028-the-diagrams-plugin-ships-its-libraries.md` and
      `docs/features/diagrams-one-place`: "document the diagrams plugin and how to update to it".

### Task 9: Try it as a user would, before the release

**Does:** Installs, updates and uses the built plugin in every harness, and runs the checks the release itself doesn't run.
**Delivers:** R1, R2, R6, R8
**Depends on:** Task 8
**Adds:** nothing new
**Size:** ~30

**Files:**

- Modify: `docs/features/diagrams-one-place/flow.md`

- [ ] **Step 1: Everything here.** `npm ci && npm test && npm run typecheck && npm run scan-skills`. Expected: all pass,
      no suite NOT RUN but `rust` without `cargo-nextest`.
- [ ] **Step 2: Offline.** Copy `.claude-plugin/diagrams/` to a temporary folder. With `unshare -rn`, an empty home, and
      a `PATH` that holds only `node` and the browser: draw `order.process.json`, check and render
      `api-mcp-diagrams.md`, build this run's gate page. Expected: exit 0 each, picture and diagrams there, no
      `dead-agent-skills` folder in the home. In Chromium's own sandbox `unshare -rn` may refuse; then block the network
      with `--proxy-server` in a wrapper script and say so.
- [ ] **Step 3: An update from 0.6.96** in a temporary `CLAUDE_CONFIG_DIR` with Claude Code 2.1.319 or newer: a local
      git marketplace, renamed because this machine pins `dead-claude-skills`, first with the `release` branch's
      packages, then with this build. Expected: after `claude plugin update`, `claude plugin list` shows dead-skills,
      flows, web-mcp and diagrams enabled without an error, and `diagrams:pages` and `diagrams:bpmn` are listed.
- [ ] **Step 4: The other harnesses.** `npm run check:harnesses`. Expected: PASS for each one on PATH. For one that is
      missing, start `harnesses.yml` by hand on this branch after the push.
- [ ] **Step 5: Ask the user** before the push. First look whether 0.7.0 is still unreleased; when it isn't, the README
      names the next version instead. Then push, open the pull request against `main` with the title
      `feat!: draw every diagram from one plugin, without a download`, and wait for `test (ubuntu-latest)`,
      `test (windows-latest)`, `skills` and `typed-title`. Expected: green, and in the Windows log no browser test is
      skipped.
- [ ] **Step 6: Ask the user** to merge it before the release pull request #264, and whether to close pull request #262
      (Mermaid 13), which Dependabot now ignores (D13).
- [ ] **Step 7: Record** in flow.md what each step showed and what could not be tried.
