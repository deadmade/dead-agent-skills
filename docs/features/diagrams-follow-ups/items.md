# diagrams-follow-ups: the parked items

The parked follow-ups of the diagrams plugin: the BPMN pictures, the spec, plan and gate pages, the shared browser starter, the plan overview script and the build step that copies the drawing libraries.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. dg-1

- **What:** When a drawing library's npm package has no licence file, the build writes "see ../licences.txt" into lib/package-licences.txt without checking that the hand-kept licences.txt really has an entry for that package. A package that loses its licence file in an update would then ship with a pointer to nothing.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** check, small
- **Seen:** tools/harness-compiler/src/libraries.ts:43-47: `const text = texts.join('\n\n') || 'see ../licences.txt';` with no read of plugins/shared/diagrams/licences.txt anywhere in the file. tools/harness-compiler/test/libraries.test.ts:63-75 asserts licence text only for bpmn-js, libavoid-js, mermaid and min-dash, nothing for the fallback.
- **Files:** `tools/harness-compiler/src/libraries.ts`, `tools/harness-compiler/test/libraries.test.ts`, `docs/components/diagrams.md`
- **Note:** Match the entry by package name only, not by name and version: licences.txt is kept by hand (its line 1; docs/components/diagrams.md:29-31) and the run ruled that a Dependabot update must change only package.json and the lockfile, so a version match would turn every bump of bpmn-auto-layout or bpmn-moddle red. Today bpmn-auto-layout and bpmn-moddle have entries there (licences.txt:957, 985). node_modules is not installed in this worktree, so which listed packages take the fallback today was not checked. Test with the existing fakePackages helper (libraries.test.ts:89), which writes no licence file.

## 2. dg-2

- **What:** The build step that copies the drawing libraries stops with a bare TypeError that does not name the package when a package has no `repository` field or no `exports` map (or an `exports` entry of another shape).
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, small
- **Seen:** tools/harness-compiler/src/libraries.ts:40 `(repository.url ?? repository).replace(...)` throws on a missing repository; :65-66 `json.exports['.']` and `join(dir, entry.import ?? entry)` throw on missing exports or an entry such as `{ default: … }`. No try/catch or message with `name` around either. libraries.test.ts has no test of these shapes.
- **Files:** `tools/harness-compiler/src/libraries.ts`, `tools/harness-compiler/test/libraries.test.ts`
- **Note:** Only shows after a library update changes a package's shape. The other errors in this file are sentences that name the package (lines 35, 62, 67, 76); follow that form. fakePackages (libraries.test.ts:89-100) can install a package without the fields.

## 3. dg-3

- **What:** The pattern that finds a package's licence files does not match a file named ThirdPartyNotices.txt (no underscores), so such a file would not be copied into lib/package-licences.txt.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** tools/harness-compiler/src/libraries.ts:22 `const LICENCE_FILE = /^(licen[cs]e|copying|notice|third_party_notices)/i;` matches THIRD_PARTY_NOTICES but not ThirdPartyNotices or third-party-notices.
- **Files:** `tools/harness-compiler/src/libraries.ts`, `tools/harness-compiler/test/libraries.test.ts`
- **Note:** node_modules is not installed here, so whether one of the twelve listed packages ships such a file today was not checked; if one does, the built package-licences.txt grows and the licence test still passes.

## 4. dg-4

- **What:** The shared browser starter has a branch for "a first browser failed and then the time ran out before the next could start", which reports the last failure. No test covers it.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** test, small
- **Seen:** plugins/shared/diagrams/scripts/browser.mjs:104-105 `if (timeout <= 0) throw reasons.length ? failure(reasons.at(-1)) : new Error('no time was left to start a browser');`. browser.test.mjs:101-108 tests only the branch without an earlier failure; the stuck test (:93-99) ends before a second browser is reached.
- **Files:** `plugins/shared/diagrams/scripts/browser.test.mjs`
- **Note:** Trap: the fake browsers may use shell builtins only (PATH is an empty folder, browser.test.mjs:28) and are skipped on Windows. A fake that fails after the deadline is racy: if it is still running at the deadline it is killed and counts as stuck, which throws at once (:126). A stable test needs a first fake that exits non-zero quickly and an `until` that passes between the two starts, e.g. the fake busy-loops a fixed count before `exit 1`, or `until` is read from a clock the test controls.

## 5. dg-5

- **What:** A browser that writes more than 256 MB of output is stopped by Node, and the message then says the browser "got stuck (it took over N seconds)", which is the wrong reason.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/scripts/browser.mjs:112 `maxBuffer: 2 ** 28`; :115 `stuck = child.killed` (Node kills the child when maxBuffer is exceeded, so `killed` is true); :126 `if (stuck) throw failure(`${browser} got stuck (it took over …`. The error code (ERR_CHILD_PROCESS_STDIO_MAXBUFFER) is never read; git grep finds it nowhere.
- **Files:** `plugins/shared/diagrams/scripts/browser.mjs`, `plugins/shared/diagrams/scripts/browser.test.mjs`, `docs/components/diagrams.md`
- **Note:** A test with a fake browser that prints 256 MB using shell builtins would be slow; a smaller limit that the test can set (an option of `load`) keeps it fast. Decide whether too much output tries the next browser or stops like a stuck one; today it stops.

## 6. dg-6

- **What:** The BPMN test "needs no npm and writes no cache" proves only that drawing works with an empty PATH and leaves no package.json or cache folder. A web request made by the Node script itself would go unnoticed; the run checked that once by hand without a network.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** test, small
- **Seen:** plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs:189-198: env sets HOME/cache folders and `PATH: ''`, asserts exit 0, the .bpmn and that no `package.json`/`dead-agent-skills` is left; nothing blocks or records network use. The browser side is covered (browser.mjs:91 host-resolver flag, browser.test.mjs:135-145 'a real browser reaches no host').
- **Files:** `plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`, `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`
- **Note:** The pages checker's twin test has the same gap (check.test.mjs:127-133). Ways: start the script with a preload (`--import`) that makes net/dns/fetch throw or record, or Node's permission flags if the Node in use can deny network (package.json wants Node >=26; this machine has 24.22.3, not checked which flags it has). `unshare -n --map-current-user` works by hand on Linux but not on Windows or every CI, and `-rn` makes Chromium refuse (docs/solutions/headless-chromium-exits-at-once-as-root-or-with-a-long-tmpdir.md).

## 7. dg-8

- **What:** The page renderer gives the browser until second 85 of the command so that a page never takes more than 90 seconds. No test holds that number; it was confirmed once by hand (85.5 s).
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** test, small
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/render.mjs:647-648 `load(page(POLICY, mermaid, DRAW), { until: 85_000, budget: 60_000 })`. `grep -n "85\|until" plugins/shared/diagrams/skills/pages/tests/render.test.mjs` finds nothing; git grep for 85_000 finds only render.mjs.
- **Files:** `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`
- **Note:** render() in the test file already replaces performance.now so that each call starts at 0 (render.test.mjs:30-35). A test can move that clock past 85 000 and expect `warning: diagrams not drawn: no time was left to start a browser` with a fake browser that would otherwise answer (renderWith, :67-71), and just under it expect the browser to be started. Fake browsers are skipped on Windows.

## 8. dg-9

- **What:** A flowchart node that takes its picture from a web address makes the page command fail with Mermaid's raw message "The source image cannot be decoded". The message does not say that drawing loads nothing from the web and that the picture must be embedded as data:.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/render.mjs:554 policy `img-src data:`; :541-543 takes the first line of Mermaid's error unchanged; :664 prints `Mermaid cannot draw it: ${error}`. No code mentions 'decoded' or the web (grep over render.mjs, check.mjs, parse.mjs, SKILL.md: none). The cause is only in the docs: docs/components/diagrams.md:92-93 and plugins/shared/diagrams/README.md:19.
- **Files:** `plugins/shared/diagrams/skills/pages/scripts/render.mjs`, `plugins/shared/diagrams/skills/pages/scripts/check.mjs`, `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`, `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`, `docs/components/diagrams.md`
- **Note:** Two places to do it: add a hint to the error when the diagram's text holds an `img:` with an address that is not data: (does not depend on Chromium's wording), or let the checker reject such a node before a browser starts. Matching the text "cannot be decoded" alone is brittle across browser versions. A render test needs a real browser (skipped locally without one, never on CI).

## 9. dg-11a

- **What:** When a browser does not start, the message quotes the first line of the browser's error output that is not a D-Bus line as the reason. Any other harmless line a browser prints first would be shown as the reason; the rule should pick a line that is really an error.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/scripts/browser.mjs:46-50: `err.split('\n').find((l) => l.trim() && !/^\[[^\]]*:dbus\//.test(l))`, only D-Bus lines are skipped. The only test of it uses Linux lines (browser.test.mjs:59-71).
- **Files:** `plugins/shared/diagrams/scripts/browser.mjs`, `plugins/shared/diagrams/scripts/browser.test.mjs`
- **Note:** Depends on dg-11b for the real lines. Without them a rule can still be tightened and tested with fakes (for example prefer a line Chromium marks FATAL or ERROR over WARNING/INFO lines), but which harmless ERROR lines Chrome writes on Windows and macOS stays a guess. The message keeps both pieces of advice either way; only the quoted reason changes.

## 10. dg-13

- **What:** The finished page filters the `src` and `href` addresses of a drawn diagram, but not a `url(//host/…)` inside a diagram's styles (themeCSS, fontFamily, a label's style) or SVG attributes (mask, clip-path). Such an address is still requested when the user opens the page; from a file on Windows that is a network share.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, medium; **choice open**
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/render.mjs:483-484 `// shortcut: a url() in a diagram's styles or in an SVG attribute such as mask is not checked, which needs a CSS parser`; :486-503 checks only src, href, xlink:href, srcset, poster, background. docs/components/diagrams.md:97-98 says the same. The audit confirms it as left over from its finding 2 (docs/audits/2026-12-23-review-diagrams-one-place.md:40).
- **Files:** `plugins/shared/diagrams/skills/pages/scripts/render.mjs`, `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`, `docs/components/diagrams.md`
- **Note:** This is also the audit's only open remainder of finding 2. Open choice: parse the CSS of each drawn SVG (style elements, style attributes, url() attributes) and drop every url() that is not `#id` or data:; or lock more of Mermaid's settings (themeCSS, fontFamily) through its `secure` list (render.mjs:518), which does not cover a label's `style` line; or give the user's page a Content-Security-Policy of its own, which would also change which pictures in the document's text load. Internal `url(#…)` markers must stay (render.test.mjs:811 asserts one). The Windows share was never tried (audit line 17) and cannot be tried here. Render tests need a real browser.

## 11. dg-15

- **What:** A `<form action="…">` written into a diagram's label survives into the finished page with its address; the document's own text loses forms, the drawn diagrams do not. Sending needs a click by the reader.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/render.mjs:411 removes `form` (and script, style, iframe …) from the document text in clean(); the filter for drawn SVGs, :486-503, removes only the attributes src, href, xlink:href, srcset, poster and background, no element and no `action`/`formaction` (git grep formaction: none). The form test covers only the text (render.test.mjs:465-469).
- **Files:** `plugins/shared/diagrams/skills/pages/scripts/render.mjs`, `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`, `docs/components/diagrams.md`
- **Note:** Smallest fix: in the fill-in loop drop form elements (or their `action`, and `formaction` on buttons and inputs) the way clean() does. The page's script is a template literal: backslashes in regexes are doubled (diagrams.md:106-107). Add the case to the MIXED fixture (render.test.mjs:707-721) so it shares the one browser start; that test needs a real browser. First confirm with a drawn page that Mermaid's strict level really lets a form through today: the parked line says so, it was not re-run here.

## 12. dg-16

- **What:** The BPMN test "a broken browser", which now runs only on Windows, decides whether to skip with the machine's normal environment but then runs with WEB_MCP_CHROME emptied. On a Windows machine whose only browser is the one WEB_MCP_CHROME names it finds no browser and fails instead of skipping.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** test, tiny
- **Seen:** plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs:213-216 NEEDS_BROWSER probes with `env: {}` (WEB_MCP_CHROME inherited); :262-274 the test sets `WEB_MCP_CHROME: ''`, a new HOME with junctions only to ~/.agent-browser/browsers, and asserts order.png exists. The audit records it as the remainder of its finding 6 (docs/audits/2026-12-23-review-diagrams-one-place.md:39-40).
- **Files:** `plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`
- **Note:** The change can be written here (skip when no browser is found under the test's own environment, i.e. probe with WEB_MCP_CHROME emptied), but the test runs only on Windows and the failing case needs a Windows machine without Chrome or Edge in Program Files; GitHub's windows-latest runner has both, so CI shows only that the test still passes there. Never skip on CI (ci.md:13-14). The test stays on Windows by the user's ruling, because browser.test.mjs cannot run its shell-script fakes there.

## 13. tt-4

- **What:** The BPMN test "a very large process is drawn" draws a 120-step process without a browser, so no test takes pictures of a diagram that large; the largest one photographed has 60 steps.
- **Source:** `docs/features/faster-tests/flow.md`
- **Kind and size:** test, small
- **Seen:** plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs:92-100 calls `draw(...)` with the default env NO_BROWSER (line 31, 34) and asserts only exit code 0. The only large picture test is 'close-ups, and fewer of them than before' at :229-247 with 60 steps.
- **Files:** `plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`
- **Note:** The picture path was taken out of this test on purpose to make the suite faster (faster-tests spec.md:64). A new picture test must assert something about the pictures and be skipped without a browser (`skip: NEEDS_BROWSER`, env `{}`); measure what it adds to the suite's time.

## 14. ft-2

- **What:** When a plan is approved a second time after the build has started (a reopened gate), the gate page script refuses the plan because a file the plan says to create already exists, so that gate is shown without its page.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** bug, medium; **choice open**
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs:365-366 (`if (existsSync(file)) problems.push(... already exists)`), called for `new file` rows (:390), `+` and `>` file-map lines (:394-395) and a task's `Create` item (:469); the script takes no argument that tells it a task is built. The only relief is prose tied to the phase: plugins/shared/diagrams/skills/pages/references/gate-page.md:29-32 and skills/pages/SKILL.md:25-27 speak of a run 'at `execute`, `finish` or `done`', but a reopened gate sets `phase:` back to the phase that produces the artifact (plugins/flows/steps/gate.toml:10-12), so that sentence does not cover the case. That wording dates from 96081d2d (2026-12-10), before the live run that hit the problem.
- **Files:** `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs`, `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs`, `plugins/shared/diagrams/skills/pages/references/gate-page.md`, `plugins/shared/diagrams/skills/pages/SKILL.md`, `plugins/flows/steps/gate.toml`, `docs/components/diagrams.md`
- **Note:** Never reproduced in the run that parked it: reproduce first (a plan fixture with a `Create` path that exists; gate-page.test.mjs:630-640 already pins the refusal as wanted behaviour for a first approval). Open choice: teach the script which tasks are built (an argument, or reading flow.md's Tasks) so the page is drawn, or only widen the wording so a reopened gate falls back to the document page or text. Run `npm run build:harnesses` before a single diagrams test (lib/ is built). The old path in the parked line (plugins/flows/skills/diagrams/) is gone.

## 15. hr-8a

- **What:** On the plan page, each task's file map is found by walking the Markdown and switching "inside a code block" on every fence line, whatever its length. A longer code block that contains ``` lines therefore confuses the walk, and a later file map can be attached to the wrong task.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/check.mjs:52-57, in taskFences: `if (/^\s*(```|~~~)/.test(line)) fence = !fence;`, while extractBlocks in the same file (:24-46) tracks the fence character and length. The same any-fence toggle is in two more parsers of the same documents: plugins/flows/scripts/glance.mjs:79, :91 and :145 (the plan parser's `parse`, which finds the tasks; plugins/shared/diagrams/scripts/glance.mjs is its byte-identical copy) and plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs:34-36 (`sections`).
- **Files:** `plugins/shared/diagrams/skills/pages/scripts/check.mjs`, `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`, `plugins/flows/scripts/glance.mjs`, `plugins/shared/diagrams/scripts/glance.mjs`, `plugins/flows/tests/glance.test.mjs`, `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs`, `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs`
- **Note:** The parked line names only taskFences in check.mjs (fix: reuse extractBlocks' fence tracking). With the input that triggers it (a longer fence holding an odd number of ``` lines), glance.mjs's `parse` flips its state too and loses the later tasks, so fixing check.mjs alone does not make such a plan draw right. Decide whether to fix the three walks together. glance.mjs is edited only in plugins/flows/scripts/ and copied over the diagrams copy; scripts/check-repo.mjs:124-127 fails when the two differ. The diagrams tests need `npm run build:harnesses` first (`lib/`).

## 16. hr-8b

- **What:** The plan page shows each changed file's outline (its functions and classes). All files are outlined in one helper process, and one file that cannot be read makes that process fail, so the page loses the outlines of every file.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/skills/pages/scripts/outline.mjs:104-114: the loop calls `readFileSync(path, 'utf8')` and `parser.parse` with no try, so one error ends the script. plugins/shared/diagrams/skills/pages/scripts/check.mjs:253-258 then warns `not outlined: ...` and returns `outlines: null` for all files.
- **Files:** `plugins/shared/diagrams/skills/pages/scripts/outline.mjs`, `plugins/shared/diagrams/skills/pages/scripts/check.mjs`, `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`, `docs/components/diagrams.md`
- **Note:** A per-file try that yields null already fits downstream: check.mjs:161 accepts null per file and render.mjs:227 prints "no outline for this file". Decide whether the checker should also warn which file was unreadable (null today means "no grammar"). Reachable case for a test: a path that exists but is a folder named like a source file (check.mjs's `here` tests existence only). docs/components/diagrams.md:82-83 describes the warning.

## 17. hr-9a

- **What:** The BPMN skill checks a process file in two rounds: first its shape (unknown keys, wrong types), then its logic (unknown step kinds, arrows to missing steps). Any shape mistake ends the check, so the logic mistakes appear only at the next draw. It should report all of them in one go.
- **Source:** `docs/history.md`
- **Kind and size:** feature, medium
- **Seen:** plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs:101-105: `const mistakes = [...repeatedKeys(text)..., ...shapeMistakes(file)]; if (mistakes.length) return failed(mistakes);` returns before the logic checks that start at :107. The comment at :52 says why: "What is wrong with the file's shape, so the rest can rely on it."
- **Files:** `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs`, `plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs`, `docs/components/diagrams.md`
- **Note:** The logic part relies on a valid shape, so it has to skip or repair the broken parts (an unknown key can be ignored, a non-text step dropped) and must not report follow-up mistakes caused by the skipped part. A missing or empty `pools` still ends the check. convert.mjs is under Stryker; `lib/` must be built before the tests run.

## 18. hr-9b

- **What:** In a BPMN picture, a start event that also has a note gets its name placed about 60 px to the right, where its outgoing arrow runs, so the arrow covers the name.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs:70-88 `moveNames`: an event's name is moved under the event only when `nameBox.y < box.y + box.height` (:84); a name the layout put to the right at the same height or lower stays. Notes are read only after the names moved (:50-51). The file has zero changed lines since the bug was parked (`git diff 559c7380 HEAD -M --stat` shows the rename to plugins/shared/diagrams only), and no test in tests/arrows.test.mjs covers a start event with a note.
- **Files:** `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs`, `plugins/shared/diagrams/skills/bpmn/tests/arrows.test.mjs`, `docs/components/diagrams.md`
- **Note:** Not reproduced here (no build allowed in this check); the status rests on unchanged code. First step: draw a start event with a note and look at the picture. The note sits where the name normally goes, so the fix has to pick a free place (above the event, or left of it). The test fixtures' `.bpmn` files pin positions and may need regenerating. AGENTS.md: `bpmn-auto-layout` is an alpha, look at sample diagrams before and after.

## 19. sf-3

- **What:** The plan overview script (glance) is wrong on a plan without a `# ` title: the first run writes "Plan: Plan", but a second run reads the title from the header row of its own table (`#  does  files …`) and writes "Plan: does files adds size".
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/scripts/glance.mjs:137 takes the title from the first line that starts with `# ` without skipping fenced lines, and render() at :230 writes the table header `#  does …` inside the block's fence. Probe today (node -e, writes nothing): first run `Plan: Plan · 1 tasks …`, second run `Plan: does  files  adds  size · 1 tasks …`. plugins/flows/tests/glance.test.mjs has no case for it.
- **Files:** `plugins/flows/scripts/glance.mjs`, `plugins/shared/diagrams/scripts/glance.mjs`, `plugins/flows/tests/glance.test.mjs`
- **Note:** The diagrams copy is byte-identical today (cmp) and must never be edited by hand: change the flows file and copy it over (AGENTS.md). Skip fenced lines, or the glance block, when looking for the title; `glance()` at :267 has the same `^# ` search but only runs when no block exists yet.
