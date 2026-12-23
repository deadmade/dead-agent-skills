# Spike: pages with their diagrams drawn beforehand

Taken 2026-12-23 on one Linux machine (16 cores, load average 12 to 20 during the runs, Node 24.22.3, Chromium 159,
Mermaid 12.4.1, marked 18.2.0). Labels: **measured** = I ran it. **verified** = read at file:line. **inferred** = my
conclusion, not run.

`X` = `/tmp/claude-1000/-home-t3--t3-worktrees-dead-agent-skills-t3-cea9f980-53278a0afe1b6f73/2c6d8a41-7b0e-4711-a2f2-1b18c81cb6b7/scratchpad/spike-pages`.
It is throwaway measuring code, not the product. A reboot can clear it. `R` = `plugins/flows/skills/diagrams/scripts/render.mjs`,
`PIC` = `plugins/default/skills/bpmn/scripts/picture.mjs`, both as they are in the repository today.

## Answer

- **It works with the real render.mjs.** One browser start draws every diagram in light and dark. The page holds the
  SVGs and shows one copy by `prefers-color-scheme`. No npm, no CDN, no network (measured).
- The pictures are the same as today's, apart from Mermaid's own randomness (measured, below).
- Tabs, clicks on overview nodes and the arrow keys work in both schemes (measured).
- `safe` and `clean` stay as they are and still hold (measured).
- **One real loss: fonts.** If the page is made on a machine with a narrow font and opened on one with a wide font,
  words are cut off without a sign. One CSS rule makes them visible again, not pretty (measured).
- T3 Code's `html_preview` accepts the page once `min(70vh, 34rem)` is `34rem` (measured).

## How it works

`X/flows/skills/diagrams/scripts/render.mjs`: 88 lines added, 32 removed (measured, `git diff --stat`, with a few measuring lines in it).

1. render.mjs builds the same page twice from one function. Only the last lines of the page's script differ.
2. The **drawing page** also loads `mermaid.min.js` with `<script src="file://…">`. After marked, `clean` and the map
   insertion, it takes `.diagram > pre.source` in page order, draws each one in light and dark, and replaces the whole
   body with one `<script type="application/json" id="drawn">`.
3. render.mjs reads that JSON out of the browser's output and puts it into the **final page**.
4. The final page finds the same `pre` elements in the same order and fills them in.

Why the same page twice: the order and number of diagrams match by construction. marked also draws fences inside lists
and quotes, which `extractBlocks` partly doesn't see. In my test document a fence in a list (indented by four spaces) and one in a quote were both drawn (measured).
`extractBlocks` finds neither, so a list made by it would have been two short.

**marked stays in the page**, inlined (51 kB). I did not move it to Node. `clean` needs a DOM, which Node doesn't have
without jsdom. And without a browser the page still needs marked to show its text. One path serves both cases (inferred).

## Getting the SVGs out of the browser

**Use `--dump-dom` with a marker**, as `PIC` does (verified, PIC:146-173), but with JSON in place of the title.

| Way                                           | Result                                                                                                                                        |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `--dump-dom`, JSON in a script element        | worked in all runs; up to 7.6 MB for 100 diagrams (measured)                                                                                  |
| `--remote-debugging-pipe` (`X/tools/cdp.mjs`) | same speed: 2.7 s against 2.9 s for 4 diagrams, 3.9 to 5.6 s against 3.9 to 5.8 s for 25. One of 6 runs broke on a race in my code (measured) |

So the debugging pipe gives nothing back for its extra code. Rules that made `--dump-dom` safe:

- **Escape `<` as `\u003c` in the JSON.** Then a plain `[^<]*` finds it, and no text of the document can fake or end it (measured with a document that tries).
- **A missing marker means "not finished".** `--virtual-time-budget` can run out in the middle. With 1 or 10 ms nothing
  came, with 100 ms 4 diagrams did and 25 did not, with 1000 ms all 25 did, with 5000 ms all 100 did (measured). Each
  short run was noticed. A budget of 60,000 costs at most 0.5 s more (measured, noisy). I would take 60,000.
- **Limits.** `maxBuffer` is 2^28 bytes in PIC, far enough. The time limit is 40 s. 100 diagrams took 29.5 s, 25 on one CPU 11 s (measured). Make the limit an option and give pages more, 120 s for example (inferred).
- **A time-out is reported wrongly today.** Chromium ends with exit code 0 after the SIGTERM, so `execFile` gives no
  error. A stuck page says "did not start (exit code 0, no picture)" after 40 s, never "it took over 40 seconds"
  (measured with today's PIC and `while(1)`). Ask `child.killed` instead of `e.killed` (measured: right message). No process was left over (measured).

**No network while drawing.** Without care, the drawing page fetches the pictures a document or a label links to: 3 requests in
my test. With `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file: 'unsafe-inline'; style-src 'unsafe-inline'">`
in the drawing page only: 0 (measured). A label with a web image is then measured without the image, so its box can be wrong (inferred).

## Ids

- The render id is `diagram-<n>-light` and `diagram-<n>-dark`. Mermaid puts it in front of nearly every id.
- No id was used twice in three pages: 4 diagrams, 25 types, and 2 maps with 4 diagrams (measured, `X/tools/ids.mjs`).
- **Drawing everything in one browser start matters.** Some ids have no prefix (`actor4`, `root-4`, sankey's `node-1`). They
  come from a counter for the whole session. Drawn in two starts, light and dark would share them (measured that the counter goes on; the clash is inferred).
- With the same id for light and dark the page is broken: 244,535 wrong pixels in light, 95,469 in dark. The styles are
  `#diagram-0 …` rules, so the dark ones win in light too. With one id for all diagrams, 9,000 pixels differ (measured, `X/tools/collide.mjs`).
- `cardFor` needs no change. Its pattern `-flowchart-([^-]+)-\d+$` (verified, R:455) also fits `diagram-0-dark-flowchart-b1f0-0` (measured).

## File maps

Tested offline on two maps, in both schemes, with a hit test at the node's middle (measured, `X/tools/click.mjs`):

- Relations opens. Exactly one of the two copies is visible.
- A click on `b.ts` in the overview opens Files, selects `src/b.ts` and puts the focus on its button.
- Down goes to the next file. Up wraps from the first to the last.
- A click on a file outside the map, or on a folder (over 12 files), does nothing, as today.
- The border colours of the overview nodes (`.overview .node.add` and so on) follow the scheme.

## Same pictures as today?

Compared with today's page, its two imports read from disk (measured, `X/tools/rel.mjs`, `X/tools/bands.mjs`):

- `four`, `five` and the maps page, both schemes: at most 817 pixels differ, by at most 5 of 255. All lie on the stadium-shaped
  node, whose outline Mermaid draws with random numbers.
- 25 types: the SVG texts are equal apart from that randomness (two outlines, git commit ids), counters inside ids, and gantt's
  "today" line. Two runs of today's page differ in the same random places.
- Setting the theme twice in one session leaves nothing behind.

## Sanitising

- `safe`, `clean` and the marked renderers are unchanged, character for character. They run before the SVGs go in, as today.
- The SVGs go in with `innerHTML` after `clean`, as today (verified, R:485). They still come from Mermaid at `strict`.
- A document with script tags, `onerror`, `javascript:` links in a flowchart, a sequence and a class diagram, a `loose` security
  setting in the text, and `</style><script>` in `themeCSS`: nothing ran, no handler and no script element was left, no `javascript:` address was left. Same as today's page (measured, `X/tools/evil.mjs`).
- The file has exactly its own four closing script tags with that document (measured).
- New: the document's code is now also handled by a browser while the page is made, on the agent's machine. The CSP line above keeps that offline.

## A diagram that parses but can't be drawn

I ran 109 different texts: 86 parse, 82 of them draw with `elk` and with `dagre` (measured, `X/tools/undrawable.mjs`):

| Text                              | elk                                             | dagre    |
| --------------------------------- | ----------------------------------------------- | -------- |
| both mindmaps                     | `Cannot read properties of null (reading 'pe')` | draws    |
| gantt with a date that isn't one  | `Invalid date:bad-date`                         | the same |
| flowchart with a node `__proto__` | draws                                           | fails    |

- **Try `dagre` when `elk` fails.** With that all 25 types draw, the mindmap included (measured). Set the config again before each diagram, or the next one keeps `dagre`.
- What still fails stops the page: exit 1, no file (measured). render.mjs prints, in the checker's style:
  `error: block 3: gantt: parses, but Mermaid cannot draw it: Invalid date:bad-date`.
- The browser sends each failed diagram's text back. render.mjs looks that text up in `extractBlocks` for the block number, and in
  the maps for `plan map: overview`.
- **Trap:** the checker never sees a fence in a quote, so a syntax error there is found only while drawing. It is
  named `diagram 3`, its place in the page (measured). Leave "parses, but" out of the message; it is wrong there. Today such a diagram shows the red box on the page.
- mermaid.min.js itself never gave its "error picture" instead of an error (measured, 0 of 109).

## Without a browser

- The page has all text, each diagram's text, and the reason above each one. The file map works; its Relations tab shows the
  text (measured, and looked at). 72 kB for `five`.
- The command prints `warning: diagrams not drawn: <reason>` on stderr and exits 0 (measured for: no browser found, a wrong `WEB_MCP_CHROME`, a browser that exits with 1, a stuck page).
- "Installed but blocked by a sandbox" ends the same way. So SKILL.md must tell the agent to run the command again outside the sandbox, as the message says (inferred).
- A document without a diagram starts no browser: my copy looks for the word `mermaid` first (verified in `X`, not timed).

## Fonts: the one loss

Mermaid measures the text on the machine that draws. Tested with two font setups (measured, `X/tools/overflow.mjs`):

| Drawn with                       | Opened with     | Labels too large for their box |
| -------------------------------- | --------------- | ------------------------------ |
| Liberation Sans (narrow)         | the same        | 0 of 27                        |
| DejaVu Sans (wide, this machine) | Liberation Sans | 0 of 27                        |
| Liberation Sans                  | DejaVu Sans     | **10 of 27**                   |

In the last case text is cut off: "6 fixed tools (MCP std", and "envelope" and "40k" are gone completely. Nobody would notice.
It happens when a page is made on one machine and opened on another, for example T3 Code on a server or a page sent to a
colleague. Today's page doesn't have it, because it draws where it is opened.

`.diagram foreignObject { overflow: visible; }` brings every word back. Some then stand on the box's border or, in a dark
box, half invisible below it (measured, looked at: `X/out/visible.png`). With the same fonts the rule changes 620 pixels by at most 13 of 255 (measured). I recommend it.

## Time and size

Medians of 5 runs, load average about 15 (measured, `X/tools/time.mjs`). "Command" is the whole `node render.mjs`, with a syntax check
that also uses `mermaid.min.js`. An empty page alone takes this browser 0.7 to 0.8 s.

| Document                |      Command | of that, the browser | Opening the page |     Page |   gzip |
| ----------------------- | -----------: | -------------------: | ---------------: | -------: | -----: |
| 1 diagram               |        2.1 s |                1.6 s |            0.6 s |   192 kB |  56 kB |
| 4 diagrams              | 2.7 to 3.6 s |         2.1 to 2.9 s |     0.7 to 0.9 s |   351 kB |  71 kB |
| 25 diagrams, many types | 5.0 to 7.3 s |         4.0 to 5.9 s |     1.0 to 1.2 s |   956 kB | 121 kB |
| 25 large flowcharts     | 9.4 to 9.6 s |         8.4 to 8.6 s |            1.7 s | 1,962 kB | 380 kB |

- Ranges are two series; the second ran the code with the `dagre` retry.
- Two schemes in one start cost less than two starts, which measure.md took as 3.5 s each.
- About 70 kB of each page is fixed: marked, the styles and the script (measured on the pages without diagrams, 65 to 72 kB).
- Escaping only `</` and `<!` in the JSON would save 2 to 4 %. Not worth a second rule.

## Shared module

`X/lib/browser.mjs`, 105 lines. `picture.mjs` on top of it has 84 lines, today 175.

```js
// Calls `use(open)` with a temporary folder and profile that are gone afterwards.
// open(html, { size: [width, height], picture: '<file>.png', timeout: ms }) loads a page and resolves with its DOM as text.
export async function withBrowser(use)
```

- **Moves in:** `isFile` and `browsers()` (PIC:15-42), the `WEB_MCP_CHROME` rule, "No browser was found", trying one browser after the
  other and staying with the first that starts, the temporary folder, all flags, the time limit, and the sentence about a broken browser or a sandbox.
- **Stays in picture.mjs:** the size of the drawing, the close-ups, the viewer page, counting boxes and arrows.
- **Stays in render.mjs:** the drawing page, reading the JSON, naming a failed diagram, the page without drawings.
- `withBrowser` throws one Error whose message is for the user. picture.mjs prints it after "No picture:", render.mjs after "diagrams not drawn:".
- Proof: the six BPMN cases and one large diagram with 10 close-ups give the same `.png` bytes as today's picture.mjs (measured, `X/tools/bpmn-same.mjs`).
- A time-out should not go on to the next browser: each costs another 40 s (inferred; my copy still does it, as today).
- The module belongs in the plugin's shared scripts, beside neither skill (inferred).

## T3 Code

`html_preview` (measured):

| Page                                         | Result                                                 |
| -------------------------------------------- | ------------------------------------------------------ |
| today's CSS                                  | refused: "The page uses a viewport height unit (70vh)" |
| maps page, dark                              | accepted, complete, no console message, 728 x 2450     |
| `five`, light, 390 px wide                   | accepted, complete; small text in wide diagrams        |
| 25 flowcharts, 1.96 MB, light                | accepted; 7,271 px high, its picture stops at 4,000    |
| page without a browser                       | accepted                                               |
| document whose text says `70vh` and `100dvh` | accepted; only real CSS counts                         |

- **What replaces 70vh:** `height: 34rem`. In windows higher than about 777 px that is what the page shows today. In lower
  windows the map gets taller than today, up to 544 px. Narrow pages keep `height: auto` (verified, R:309).
- `appearance` light and dark both picked the right copy, so the tool sets `prefers-color-scheme`.
- I did not call `html_render`, because it would show the page in the user's thread. Its limits (20,000 px high) are read from its description only.

## Tests in render.test.mjs

I ran today's file unchanged on the new render.mjs: 28 of 33 pass, 5 fail (measured, `X/out/tests.txt`):

| Test                                                                    | Why                                                                              | Change                                                                           |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| the page's map script, set up before Mermaid draws …                    | cuts the script at a comment that is gone, and looks for `await mermaid.render(` | new end mark; "the handlers come before the diagrams are filled in"              |
| keeps markdown HTML inert …                                             | expects 2 closing script tags                                                    | 4                                                                                |
| Mermaid runs at the strict security level                               | the final page has no Mermaid                                                    | look at the drawing page                                                         |
| Mermaid gets one variable set per mode                                  | the same                                                                         | look at the drawing page                                                         |
| the page loads the Mermaid the checker parses with, and an exact marked | there is no CDN address any more                                                 | replace: the page and the script hold no web address of a library and no version |

- For the two Mermaid tests the drawing page needs a way in for tests, such as an exported function (inferred).
- The tests run with an empty PATH, so on Linux they find no browser and check the page without drawings. On macOS `browsers()` looks in `/Applications` (verified, PIC:36-37), so every test with a diagram would start one there (inferred).
- New tests that need a browser: both schemes drawn, no id twice, a click on an overview node, a gantt with a bad date is named and no file is written, a mindmap draws, no request while drawing. Without: no browser, a browser that fails.
- The branch `test/direct-script-tests` changes the same file and render.mjs (135 lines), check.mjs and picture.mjs (measured with `git diff --stat`). Its version of the tests was not run here.

## Not tested

- Windows and macOS, Edge, other Chrome versions. The flags are the ones PIC uses there already (verified).
- A Chromium from Snap. It can't read hidden folders, and the plugin lies in one, so the drawing may fail with "stopped before every diagram was drawn" (inferred). Today's viewer file lies in `~/.cache`, which is hidden too.
- Node 26, which `package.json` asks for. I used Node 24.
- Printing the page.
