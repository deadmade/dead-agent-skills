# diagrams

`plugins/shared/diagrams/`: everything that draws. `diagrams:bpmn` draws business processes, `diagrams:pages` checks and
shows specs, plans and the gate page. flows and the bundle depend on it. Why it ships its libraries:
`docs/adr/0028-the-diagrams-plugin-ships-its-libraries.md`.

Both skills share three files in `scripts/`:

- `browser.mjs` finds and starts the installed browser.
- `theme.mjs` is the generated copy of the theme (ADR 0024), changed only through `tools/theme/theme.json` and
  `node scripts/theme-copies.mjs`.
- `glance.mjs` is the plan parser, the same file as `plugins/flows/scripts/glance.mjs`, because no plugin can read
  another's files. Change flows' file and copy it over this one; check-repo fails when they differ.

## The libraries

`package.json` lists every library with its exact version, and no script names one. It is a workspace of the root, so
the root's `npm ci` installs them. `copyLibraries` in `tools/harness-compiler/src/libraries.ts` copies the files the
scripts open into the gitignored `lib/`. It runs at the start of every build and of check-repo, so **after an `npm ci`,
`lib/` is old or missing until the next `npm run build:harnesses`**.

- **A new library** goes into `package.json`, the table in `libraries.ts` (a missing entry stops the build), the file
  list in `libraries.test.ts` and THIRD_PARTY.md. If npm warns about its install script, deny it with
  `npm install-scripts deny <name>`, which writes the root `package.json`. A root `.npmrc` with `ignore-scripts` would
  also skip `prepack` and leave the installer's package empty.
- **An ES module** (`'module'` in the table: the BPMN layout and what it imports) must be one file. The copy changes
  only its import lines, from package names to files beside it. The build stops when such a package splits into several
  files or two versions of one are needed.
- **`licences.txt` is kept by hand.** It covers what sits inside Mermaid's and bpmn-js's ready-made files, and
  bpmn-auto-layout, which has no text on npm. Its first lines say where the names come from. No check notices when an
  update of one of the three makes it stale. The licences of the listed libraries are copied into
  `lib/package-licences.txt`, with the link to the source of the shipped libavoid-js that the LGPL asks for. The build
  stops, naming the package, when one without a licence file has no entry here (matched by its name) or lacks a
  repository address or an ES module in `exports`.
- **No `package.json` in the built plugin.** With a lockfile beside it, Claude Code would install all of it, 409 MB. A
  test keeps both out of `plugins/catalog.json`.
- **No library under `skills/`.** The skill scan, a required check, doesn't finish on Mermaid's file.

Dependabot puts all of them into one pull request, so one library that fails a test holds up every update. The tests
draw the BPMN samples byte for byte (`skills/bpmn/tests/fixtures/`) and compare saved Mermaid verdicts
(`skills/pages/tests/syntax.json`), so a changed layout or verdict fails them. Three are left out in
`.github/dependabot.yml`:

- `bpmn-auto-layout`, an alpha that is updated by hand.
- tree-sitter-c-sharp from 0.25 on: it puts the declarations after a C# `namespace X;` inside the namespace, no longer
  beside it. `outline.mjs` has to walk into it there, or the outline misses them and a test fails.
- Mermaid from 13 on ([below](#what-mermaid-13-needs)).

## The browser

`withBrowser` takes `WEB_MCP_CHROME`, or tries the browsers it finds: web-mcp's own download first, then Chrome and Edge
in their usual places, then `helium`, `chromium`, `google-chrome` and `microsoft-edge` on PATH. One that doesn't start
or gives no page is followed by the next. When none works, the user gets the first one's reason: the first `FATAL` line
of its error output, else the first `ERROR` line, else the first line left, never a D-Bus one (Chromium writes those
when it works, too). One that gets stuck is not followed by the next: it is killed with SIGKILL, because it can ignore
the polite signal, and the user gets the reason. So is one that prints more than 256 MB (the limit on its output): it is
named as such.

Each command has its own temporary folder with the page and a fresh browser profile, removed at the end. **No page can
reach a host, `localhost` included** (`--host-resolver-rules`), which also keeps the browser's own traffic off the
network.

Time limits:

- BPMN: 40 seconds for each start of a browser. `draw.mjs` before it tries up to ten arrangements and starts no new one
  after 30 seconds.
- A page: 90 seconds in all, below the 120 after which Claude Code stops a command. The syntax check, the outlines and
  the check of the overviews get 20 seconds each, and the browser gets what is left until second 85.

## bpmn

`convert.mjs` turns the process file into BPMN and collects its mistakes. `draw.mjs` places the boxes with
bpmn-auto-layout, `arrows.mjs` draws every arrow again with libavoid-js, and `picture.mjs` takes the pictures with
bpmn-js. Why, and why a changed process file format breaks users' files: ADR 0020.

`convert.mjs` lists a file's shape mistakes and logic mistakes together, but only certain ones: none that may merely
follow from a part it couldn't read. So "no such step" needs every step to have been read, "nothing leads to it" and
"leads nowhere" also every arrow of that pool, and a step whose kind is unclear gets no complaint about its role or
arrows.

The name of an event with a note, unless the event sits on a step, takes the first clear one of six places (centred
below or above, then beside the event: right above, right below, left above, left below), or the first of them when none
is clear. A centred place is left out when a message needs that side, and both are when a note covers the message's side,
so that every message ends at the event's edge. Arrows are drawn after the names, so one can still cross a name in rare
cases.

## The document page

`check.mjs` checks the `mermaid` and `files` blocks of a document, and `render.mjs` runs it and writes the page. Every
gate that shows a spec or plan has them run (`plugins/flows/steps/gate.toml`), except /design-feature's.

**The syntax check** is Mermaid itself, in `parse.mjs`. That is a process of its own, because it changes
`Function.prototype`. Mermaid expects a browser there, and `parse.mjs` fakes three things: DOMPurify's functions,
`window.CSS` (for the colour of a sequence diagram's `box`) and `document.getElementById` (for its `details` line). An
update of Mermaid can need a fourth; `syntax.json`'s verdicts show it.

**The outlines** come from tree-sitter, in `outline.mjs`. When Mermaid or the outlines can't run, the checker warns
`not parser-checked: <reason>` or `not outlined: <reason>` once and checks the rest. A file that can't be read or parsed
costs only its own outline: `not outlined: <file>: <reason>`, and the other files keep theirs. A file type without a
grammar gets only a note in its pane, and so does an unreadable file.

**Drawing.** `render.mjs` writes the page twice, the same up to its ending, so both have the same diagrams in the same
order. The first goes to the browser: it loads Mermaid from `lib/`, draws each diagram light and dark and leaves only
their SVGs as JSON. The second is the user's: it holds these SVGs and no Mermaid. A document without a diagram starts no
browser.

- The browser's page has a policy: scripts from files and the page itself, the page's own styles, pictures as `data:`
  and nothing else. A flowchart node with a picture from the web therefore can't be drawn: `parse.mjs` lists each node
  whose `img` isn't a `data:` address, and the checker refuses the diagram, naming the node and the address.
- Mermaid runs at its `strict` level. Its text and edge limits are off, because over the first it draws a box with an
  error and reports none. A diagram's own settings can't set `arrowMarkerAbsolute`, which would put the temporary file's
  address into the user's page.
- Mermaid keeps every address in a label, so the user's page passes each `src` and `href` of a drawing through its
  `safe()`, as it does with the text's, and keeps pictures embedded as `data:`.
- The user's page has a policy too, with or without a diagram: its own scripts and styles, pictures from `http:`,
  `https:` and `data:`, nothing else, and no form is sent. It also covers what `safe()` doesn't see: a `url()` in a
  diagram's styles (`themeCSS`, `fontFamily`, a label's `style`) or in an SVG attribute (`mask`, `clip-path`). `safe()`
  stays, because no policy covers links.
- A picture from the user's disk doesn't show, only its description. The page is opened as a file, so `//host/a.png` is
  a `file:` address like that of a picture beside the document, and on Windows it names another computer. A policy can
  only allow or block `file:` as a whole.
- The layout is elk. What elk can't draw, such as a mindmap, gets dagre.
- A diagram that Mermaid can't draw stops the command: no page, exit 1, and the message names the block. One in a quote,
  where the checker doesn't look, is named by its number on the page. When no browser can draw, the page is written with
  each diagram's text and the reason, and the command warns `diagrams not drawn: <reason>`.
- The boxes are sized with the fonts of the computer that draws. With wider fonts elsewhere a label can run over its
  box.

The page's script is a template literal in `render.mjs`, so each backslash in its regexes is written twice
(`/^[\\\\/]{2}/` produces `/^[\\/]{2}/`). The tests run the produced page's `safe` and `clean`, so check the output, not
the template. `cardFor` finds a clicked node's file by Mermaid's internal element id; a test clicks a drawn node.

## The gate page

/design-feature's gates get this page when spec.md has `## Requirements` and plan.md has `## Design`; an older run keeps
the document page. `gate-page.mjs` reads both files and writes one self-contained HTML file, without a browser, a
library or a child process. It shares the `files` parser with `check.mjs` through `files-block.mjs`, which imports
nothing; a test follows every module it loads and fails on `node:child_process` or an npm package.

It writes nothing and names the line or the task when a part has the wrong form, when the page would leave something
out, when an arrow or its label hits a box, or when a path is wrong. The input forms and the whole list of problems live
once, in `skills/pages/references/gate-page.md`; /design-feature's SKILL.md names that file, and no check notices when
it is renamed. For a gate reopened during the build, `--started` names the tasks that have begun, and the paths in their
Files lists aren't checked against the repository. The page has no symbol or Mermaid check; `/diagrams:pages` still runs
both on request.

## What Mermaid 13 needs

Dependabot ignores it, because it no longer has the `mermaidAPI` object. Before the `ignore` in `.github/dependabot.yml`
goes:

- `parse.mjs` needs another source for the nodes, edges and participants it counts. `mermaid.parse` gives only the
  verdict, though without a browser and without the fakes.
- `render.mjs` reads the list of locked settings (`defaultConfig.secure`) from the same object.
- Check that it still has elk, and the element ids that `cardFor` reads.
- `licences.txt` needs another source: the names came from Mermaid's source map, and 13.0.0 has none.
