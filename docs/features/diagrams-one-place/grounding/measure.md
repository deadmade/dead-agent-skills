# Measurements: diagrams in one place

Taken 2026-12-23 on this machine (Linux x64, 16 cores, Node 24.22.3, npm 11.19.1, esbuild 0.28.2, Chromium 159).
Labels: **[measured]** = I ran it. **[verified]** = read in the file named. **[inferred]** = my conclusion, not tested.

`M` below is
`/tmp/claude-1000/-home-t3--t3-worktrees-dead-agent-skills-t3-cea9f980-53278a0afe1b6f73/2c6d8a41-7b0e-4711-a2f2-1b18c81cb6b7/scratchpad/measure`.

## Answer

- One `package.json` for everything works. There is no version conflict.
- No install at run time also works. 14 files replace both installs: 19.1 MB on disk, 3.0 MB compressed.
- With the six grammars gzipped it is 8.0 MB on disk.
- 13 of the 14 files are plain copies out of `node_modules`. One is a small bundle (155 kB, for the BPMN layout).
  Mermaid needs no bundling.
- **One Mermaid file serves both jobs.** Mermaid's own `dist/mermaid.min.js` draws the page and also checks the syntax
  in Node. jsdom is not needed.
- Every recommended file gave the same output bytes as the unbundled code, with the installs renamed away.

| What                                       |                               Today |    One `package.json`, still installed |            Nothing installed at run time |
| ------------------------------------------ | ----------------------------------: | -------------------------------------: | ---------------------------------------: |
| On the user's disk, outside the plugin     |                   about 394 + 17 MB |                                 409 MB |                                        0 |
| In one plugin package                      |                                tiny |                                   tiny | 19.1 MB, or 8.0 MB with gzipped grammars |
| In both packages (Claude Code + `.agents`) |                                tiny |                                   tiny |                      38.3 MB, or 15.9 MB |
| Added to the `release` branch in git       |                                none |                                   none |    about 3 MB (git stores the copy once) |
| First run                                  | install, 11 s with a warm npm cache | 14 s cold, 9 s warm for `npm ci` alone |                                     none |
| Needs npm and the network                  |                                 yes |                                    yes |                                       no |

## 1. One merged package.json

13 dependencies: the 12 the skills pin now, plus `marked` 18.2.0. File: `M/merged/package.json`.

| `npm ci --ignore-scripts` | Result                                                         |
| ------------------------- | -------------------------------------------------------------- |
| Resolves                  | yes, exit 0, no conflict, 176 packages **[measured]**          |
| Cold npm cache            | 14.1 s **[measured, once]**                                    |
| Warm npm cache            | 9.3 s; 9.8 s with `--prefer-offline` **[measured, once each]** |
| `node_modules`            | 409 MB on disk, 368 MB of file content **[measured]**          |
| npm cache it leaves       | 66 MB **[measured]**                                           |

A fresh lock took newer versions of 13 indirect packages (for example dompurify 3.4.17 to 3.5.2, elkjs 0.12.1 to
0.12.2). The direct pins stayed the same. **[measured]** (`lockdiff.mjs`)

What makes it big **[measured]**:

| Package                |     Size | Needed from it                                        |
| ---------------------- | -------: | ----------------------------------------------------- |
| mermaid                | 133.1 MB | one file, 5.8 MB; 89 MB of the package is source maps |
| tree-sitter-c-sharp    |  88.2 MB | one `.wasm`, 7.25 MB                                  |
| tree-sitter-typescript |  43.8 MB | two `.wasm`, 1.41 + 1.45 MB                           |
| es-toolkit             |  18.7 MB | already inside mermaid's file                         |
| tree-sitter-rust       |  14.8 MB | one `.wasm`, 1.10 MB                                  |
| cytoscape-fcose        |   9.4 MB | already inside mermaid's file                         |
| jsdom                  |   9.0 MB | nothing (see 2a)                                      |
| elkjs                  |   8.1 MB | already inside mermaid's file                         |
| tree-sitter-python     |   7.4 MB | one `.wasm`, 0.46 MB                                  |
| bpmn-js                |   7.1 MB | one file, 0.2 MB                                      |
| tree-sitter-javascript |   6.5 MB | one `.wasm`, 0.41 MB                                  |

The five grammar packages are 161 MB. The six `.wasm` files in them are 12.1 MB. The rest is prebuilt native modules
and C sources, which these skills never load.

## 2. Nothing installed at run time

How it was proven: first the unbundled scripts ran over `M/merged`. Then the bundles ran on the same input while
`merged/` and `tools/` were renamed away, so nothing could fall back to them. The outputs were compared byte by byte.

- **Diagram input**: 34 diagrams. The four of `api-mcp-diagrams.md`, the ones from `check.test.mjs`, one overview from
  `overviewMermaid`, and more types I added. 29 are valid and 5 are broken, so error texts are compared too.
- **Outline input**: all six files of `tests/fixtures/outline`.
- **BPMN input**: SKILL.md's example and five processes from the tests (two of them are the same `ORDER`). I compared the `.bpmn` and the `.png`.

`check.mjs` and `render.mjs` were not changed or run on top of the bundles. Only the parts they start were.

### 2a. The Mermaid syntax check (`parse.mjs`)

| Way                                              |      Raw |    Gzip | Same answers?        | Run time |
| ------------------------------------------------ | -------: | ------: | -------------------- | -------: |
| Today, unbundled, mermaid + jsdom                |        - |       - | reference            |    2.4 s |
| **`mermaid.min.js` as published, no DOM**        |  5.76 MB | 1.66 MB | **34 of 34**         |    1.2 s |
| Own bundle, no DOM                               |  5.65 MB | 1.62 MB | 34 of 34             |    1.1 s |
| Own bundle, no DOM, layout libraries left out    |  3.14 MB | 0.86 MB | 34 of 34             |    1.0 s |
| Own bundle for page and check (mermaid + marked) |  5.65 MB | 1.62 MB | 34 of 34             |    1.1 s |
| Bundle with linkedom                             |  6.14 MB | 1.78 MB | 34 of 34             |    1.1 s |
| Bundle with happy-dom                            |  6.73 MB | 1.89 MB | 34 of 34             |    1.2 s |
| Bundle with jsdom, as esbuild makes it           | 10.77 MB | 2.80 MB | **crashes at start** |        - |
| Bundle with jsdom, one line patched              | 10.77 MB | 2.80 MB | 34 of 34             |    2.1 s |
| No DOM and nothing done about it                 |  5.65 MB | 1.62 MB | no, 19 differ        |    0.9 s |

All **[measured]**.

- The parser itself does not need a document. Only DOMPurify, inside mermaid, does. Without a document it has no
  `addHook` and no `sanitize`, and mermaid calls both.
- For the published `mermaid.min.js` the fix is one line before loading: it gives every function a `sanitize` and an
  `addHook`. That is a trick. It is safe here because the check is a process of its own and prints only a type, counts,
  ids and error texts. See `M/dist2/parse-minjs2.mjs`.
- With an own bundle the fix is cleaner: export DOMPurify and set the two functions on it. See `M/dist2/parse-shared.mjs`.
- Both can break on a mermaid update. The skill's tests would show it. **[inferred]**
- jsdom breaks on `require.resolve("./xhr-sync-worker.js")` in `XMLHttpRequest-impl.js:36`. **[verified]** css-tree made
  no trouble in this version.

### 2b. Outlines (`outline.mjs`)

| File                   |      Raw |    Gzip |
| ---------------------- | -------: | ------: |
| `outline.mjs`, bundled |    80 kB |   21 kB |
| `web-tree-sitter.wasm` |   211 kB |   83 kB |
| C# grammar             | 7,252 kB |  395 kB |
| TSX grammar            | 1,446 kB |  136 kB |
| TypeScript grammar     | 1,414 kB |  133 kB |
| Rust grammar           | 1,103 kB |  114 kB |
| Python grammar         |   458 kB |   64 kB |
| JavaScript grammar     |   412 kB |   49 kB |
| **Together**           | 12.37 MB | 1.00 MB |

- Works, and the output is the same. 0.53 to 0.57 s, before 0.57 to 0.63 s. **[measured]**
- Works without a bundler too: `web-tree-sitter.js` (155 kB) copied as it is. **[measured]**
- Works with the grammars shipped as `.wasm.gz` and unpacked in memory: same output, 0.58 to 0.70 s, 1.26 MB on disk in
  all. **[measured]** It needs one changed line in `outline.mjs`, the one that loads the grammar (line 109).

### 2c. BPMN layout, model and arrows

| Way                                                   |                     Raw |             Gzip | Same `.bpmn` and `.png`? |
| ----------------------------------------------------- | ----------------------: | ---------------: | ------------------------ |
| One bundle, libavoid-js's code inside, `.wasm` beside |         217 kB + 476 kB |   68 kB + 177 kB | 6 of 6, both files       |
| **Bundle of the MIT parts; libavoid-js copied**       | 155 kB + 61 kB + 476 kB | 45 + 23 + 177 kB | 6 of 6, both files       |

**[measured]** The times are the same as before (2.4 to 8.8 s). I recommend the second row because of libavoid-js's
licence (see 4). `bpmn-auto-layout` and `bpmn-moddle` are the only ones that need a bundler: they import other packages.

### 2d and 2e. Files for the browser

| File                                      |      Raw |     Gzip | Works?                             |
| ----------------------------------------- | -------: | -------: | ---------------------------------- |
| `bpmn-navigated-viewer.production.min.js` |   195 kB |    55 kB | yes, 6 of 6 pictures are the same  |
| `mermaid.min.js`                          | 5,758 kB | 1,657 kB | yes, drawn with no network (see 3) |
| `marked.umd.js`                           |    51 kB |    16 kB | yes, same page                     |

All three are ready-made files of their packages. **[measured]**

### What would ship

14 files: mermaid, marked, web-tree-sitter (2), 6 grammars, bpmn bundle, libavoid (2), bpmn-js viewer. Copies are in
`M/ship/`.

|                        | Raw, one package | Raw, both packages | As one `.tar.gz` |
| ---------------------- | ---------------: | -----------------: | ---------------: |
| Grammars as `.wasm`    |          19.1 MB |            38.3 MB |           3.0 MB |
| Grammars as `.wasm.gz` |           8.0 MB |            15.9 MB |           2.9 MB |

- **[measured]** Both packages together in a git repository take 3.0 MB. Git stores the same file only once. So a second
  package costs disk, not download.
- For scale: the binaries on `release` v0.6.96 are 147 MB. **[measured]**
- Each release adds nothing new for a file that did not change. **[inferred]**
- Trap: the build never copies folders named `node_modules`, `dist`, `build` or `tests`
  (`tools/harness-compiler/src/emit/fs.ts:9`). **[verified]** The shipped files need another folder name. `outline.mjs`
  must stop looking in `node_modules/`.
- A checkout without the build step has no such files. Tests would read them from the repository's `node_modules`.
  **[inferred]**

## 3. The HTML page

Three documents: `four` (the fixture), `five` (the fixture and a file map), `types` (25 diagrams of many types). Each
page was opened headless. "No network" means every host name was blocked.

| `four`, 4 diagrams                     | Page size |     Gzip | Drawn              | Time to open and draw |
| -------------------------------------- | --------: | -------: | ------------------ | --------------------: |
| Today, from the CDN, with network      |     20 kB |     7 kB | 4 of 4             |                 2.5 s |
| Today, from the CDN, **no network**    |     20 kB |     7 kB | **0, and no text** |                 0.7 s |
| Mermaid and marked inlined, no network |  5,829 kB | 1,680 kB | 4 of 4             |                 3.4 s |
| SVGs drawn beforehand, light and dark  |    267 kB |    50 kB | 4 of 4             |                 0.9 s |

All **[measured]**, one run each. The time includes starting Chromium. `types` gave the same picture: 24 of 25 drawn from
the CDN and inlined; 764 kB with the SVGs drawn beforehand.

- **Today's page is completely empty without the network.** marked also comes from the CDN, so even the text is missing.
  The `<noscript>` copy (`render.mjs:559`) does not help: it only shows when scripts are off. **[measured]**
- Inlined, the SVGs are the same as from the CDN, except for one hand-drawn-style outline that mermaid draws with random
  numbers. **[measured]** (`domdiff.mjs`)
- `</script>`: no literal one in mermaid 12.4.1, marked 18.2.0 or the bpmn-js viewer. **[measured]** A later version may
  have one, so replace `</script` with `<\/script` anyway. **[inferred]**
- `$&` and similar: mermaid's file holds 83 of them. `String.replace(x, library)` would change the code silently. Join
  strings, or give `replace` a function. **[measured]**
- `<!--` occurs in all the files. Keep each library in its own `<script>` element. **[inferred]**

**The page draws nothing itself (SVG drawn beforehand)**

Gains:

- 22 times smaller than the inlined page for four diagrams. Each diagram costs 20 to 60 kB per colour scheme.
- Opens at once. No mermaid and no marked in the page. The screenshots are the same pixels as the inlined page, light and
  dark. **[measured]**
- A diagram that parses but does not draw is found before the user sees the page. This is real: a **mindmap passes the
  checker but fails on the page** ("Cannot read properties of null"). With `layout: 'dagre'` instead of `'elk'`
  (`render.mjs:361`) all 25 draw. This bug is there today. **[measured]**
- Follows a change of the colour scheme while open. Today's page does not. **[inferred]** from the media query.

Losses:

- Needs an installed browser when the page is made, as bpmn does for its picture. No browser means a fallback is needed:
  the inlined page.
- Making it takes longer: I opened the page twice, about 3.5 s each. Drawing both schemes in one opening should be
  faster. **[inferred]**
- Text sizes are fixed with the fonts of the machine that drew it. On another machine text can be cut off. **[inferred]**
- The SVG ids must differ between the light and the dark copy. My test did that by renaming them. The file map's click on
  an overview node reads these ids, so it needs a change. I did not test clicks. **[inferred]**

## 4. Licences

This is not legal advice. Today nothing is shipped, only downloaded (`THIRD_PARTY.md:145`). **[verified]** Licence fields
are read from the installed packages. **[measured]** (`licences.mjs`) For `mermaid.min.js` the
package list comes from my own bundle of the same mermaid; the published file should hold the same ones. **[inferred]** What they oblige is my reading. **[inferred]**

| Shipped file                    | Packages in it                                                     | Licence                         | What shipping obliges                                                                        |
| ------------------------------- | ------------------------------------------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------- |
| `mermaid.min.js`                | mermaid and 21 others (cytoscape, katex, khroma, …)                | MIT                             | copyright line and licence text                                                              |
|                                 | 30 packages, nearly all d3                                         | ISC                             | the same                                                                                     |
|                                 | 5 more d3 packages                                                 | BSD-3-Clause                    | the same; don't use the names to advertise                                                   |
|                                 | chevrotain, 5 packages                                             | Apache-2.0                      | licence text; NOTICE if there is one                                                         |
|                                 | dompurify                                                          | MPL-2.0 or Apache-2.0           | pick Apache-2.0: licence text                                                                |
|                                 | **elkjs**                                                          | **EPL-2.0** or GPL-3.0-or-later | pick EPL-2.0: licence text, and say where its source is                                      |
| `marked.umd.js`                 | marked                                                             | MIT                             | licence text                                                                                 |
| `web-tree-sitter.*`             | web-tree-sitter                                                    | MIT                             | licence text                                                                                 |
| 6 grammars                      | the five tree-sitter packages                                      | MIT                             | licence texts                                                                                |
| bpmn bundle                     | bpmn-auto-layout, bpmn-moddle, moddle, moddle-xml, min-dash, saxen | MIT                             | licence texts; **bpmn-auto-layout has none in its npm package**, take it from its repository |
| `libavoid.mjs`, `libavoid.wasm` | libavoid-js                                                        | **LGPL-2.1-or-later**           | licence text, a notice, a pointer to the exact source, and users must be able to swap it     |
| bpmn-js viewer                  | bpmn-js, with diagram-js and small MIT packages                    | MIT plus the **bpmn.io mark**   | licence text; the mark must stay, fully visible, nothing over it                             |

- **libavoid-js**: ship its two files unchanged and separate, not inside a bundle. Then anyone can replace them, and it
  does not touch the licence of our code. Its npm package holds only built files and the licence text, not the C++
  source. So name the version and link to its repository (github.com/Aksem/libavoid-js) at that version.
- **bpmn-js**: the published viewer file already has the mark and its licence line. `picture.mjs:73` already leaves room
  for the mark. Nothing changes, but the full licence text must ship.
- **elkjs** is new here: `THIRD_PARTY.md` does not name it. It sits inside mermaid's file.
- `mermaid.min.js` holds only DOMPurify's licence line. Mermaid's `THIRD_PARTY_NOTICES` (2 kB) covers one ported part,
  not its dependencies. So the notice file must be made from the package list. `licences.mjs` prints that list.
- esbuild's `legalComments` is not enough: it found 1.8 kB of notices for 65 packages.
- Six texts I checked (mermaid's two, libavoid-js, bpmn-js, elkjs, dompurify) are 57 kB together.
- A page with mermaid inlined also hands mermaid on, when the user shares it. A page with ready SVGs does not.

One more effect: `mermaid.min.js` has its own dompurify inside (3.4.17). A newer dompurify in `package-lock.json` does
not change it. Only a new mermaid version does. Today's CDN file is built the same way. **[measured]** for the version
inside `mermaid.min.js`, **[inferred]** for the CDN file.

## Not measured

- Windows and macOS. The files hold no native code, so they should work there. **[inferred]**
- Other Node versions than 24.22.3.
- Whether T3 Code or another host shows a 5.8 MB page well.
- The skills' own test suites on top of the new files.

## Scripts

All in `M/scripts/`. `M` is a scratch folder that a reboot can clear.

| Script                                                 | Does                                              |
| ------------------------------------------------------ | ------------------------------------------------- |
| `install-times.sh`, `lockdiff.mjs`                     | section 1                                         |
| `corpus.mjs`                                           | the 34 diagrams                                   |
| `bundle.mjs`, `bundle2.mjs`, `make-minjs-parse.mjs`    | every bundle and the check over `mermaid.min.js`  |
| `prove-parse-outline.sh`, `prove2.sh`, `diffparse.mjs` | 2a and 2b, compared with the unbundled run        |
| `gz-wasm.mjs`                                          | gzipped grammars                                  |
| `make-bpmn-run.mjs`, `prove-bpmn.sh`                   | 2c and 2d                                         |
| `pages.mjs`, `domdiff.mjs`, `script-close.mjs`         | section 3; pages and screenshots are in `M/page/` |
| `ship.mjs`, `meta.mjs`, `licences.mjs`                 | totals, what is in a bundle, licences             |
