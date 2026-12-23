# The three reports, checked again

Taken 2026-12-23 on the same Linux machine (Node 24.22.3, Claude Code 2.1.353, Codex 0.179.0). Labels: **measured** = I ran it.
**verified** = read at file:line. **inferred** = my conclusion. I changed nothing in the repository but this file.

`R` = `/tmp/claude-1000/-home-t3--t3-worktrees-dead-agent-skills-t3-cea9f980-53278a0afe1b6f73/2c6d8a41-7b0e-4711-a2f2-1b18c81cb6b7/scratchpad/refute`.
`R/M` is my copy of measure.md's folder. D = `plugins/flows/skills/diagrams`, B = `plugins/default/skills/bpmn`.

## What changes the design

1. **Claude Code runs `npm ci` itself** when a plugin's root folder holds `package.json` and a lockfile. why.md says it
   does not. consumers.md lists the ways to install and leaves it out. It installed all 409 MB in 15 s (measured).
   Codex and Antigravity do not do it (measured). It is a way to meet the request on Claude Code only, and a trap for
   every design that puts the package list at a plugin's root.
2. **The Mermaid check without a DOM is wrong as measured.** It rejects every sequence diagram with a `box`. That is an
   `error`, so it blocks a gate. One more line fixes it (measured).
3. **The bundled files fail the required `skills` check** if they sit in a skill's folder. `mermaid.min.js` made the scanner
   run past 9 minutes. Put the files outside `skills/`, or exclude them.
4. The rest of the "ship the files" case holds: same outlines, same `.bpmn`, same pictures, same sizes, the inlined page draws.

## measure.md

- **holds** One merged `package.json` resolves; 409 MB on disk. Measured: `du -sm` gives 409. Claude Code's own install of it also gives 409 MB.
- **holds** The merged lock changes 13 indirect packages. Measured with `lockdiff.mjs`: 13, and `marked` is new.
- **wrong** "Same answers, 34 of 34" as proof that `mermaid.min.js` without a DOM equals today's check. The 34 are the same, also
  against the real locked install (measured). But the 34 miss a common case. With 69 more diagrams (`R/wide.mjs`), one differs:
  `box Aqua Team` in a sequence diagram gives `window is not defined`. All 7 `box` forms I tried fail. Today all 7 pass (measured, `R/box.json`).
  Cause: Mermaid's `parseBoxData` reads `window.CSS`, else `new Option()` (verified, `sequenceDiagram-*.mjs:1475-1482` in mermaid 12.4.1).
- **wrong** The same holds for four other rows marked 34 of 34: own bundle `nodom`, `slim`, `parse-shared`, and linkedom (`Option is not defined`).
  Only the jsdom and happy-dom bundles pass `box` (measured).
- **holds, with a fix** One file can serve page and check. Add `globalThis.window = { CSS: { supports: () => true } }` after loading
  `mermaid.min.js`. Then 34 of 34, 69 of 69 and 7 of 7 are the same as today (measured, `R/M/dist2/parse-minjs5.mjs`).
  So "one line" is really two tricks. Tests need a `box` case.
- **holds** Published `mermaid.min.js` is the same file in the skill's real install and in the merged one (measured, sha256 `9b5293fd…`).
- **holds** jsdom bundled by esbuild crashes at start; with one line patched it works (measured).
- **holds** Outlines: same bytes, 0.55 s against 0.6 s (measured, six fixture files).
- **holds** BPMN: 6 of 6 `.bpmn` and 6 of 6 `.png` are the same bytes, for both bundles, with the installs renamed away. I also ran
  the repository's own `draw.mjs` on its real locked install: the same 12 files (measured).
- **holds, with a limit** "Byte-identical" is only true while a drawing takes under 30 s: `draw.mjs` stops trying new layouts after
  30 s of clock time (verified, `draw.mjs`, `performance.now() - started > 30_000`). A slow machine can differ today too. Two of the six cases are the same
  input, so it is five cases. None has over 100 steps.
- **holds** Sizes: 14 files, 19,146,605 bytes; 7,953,555 with gzipped grammars; 3.0 and 2.9 MB as `.tar.gz` (measured).
- **holds** Both packages in git: 2.93 MiB (measured). Binaries on `release` v0.6.96: 146.9 MB (measured with `git ls-tree`).
- **holds** Today's page is empty offline; inlined it draws 4 of 4 offline (measured again).
- **holds** A mindmap passes the checker and fails on the page; with `layout: 'dagre'` all 25 draw (measured).
- **wrong, harmless** "The SVGs are the same except for one". Three differ: 0, 10 and 14. They also differ between two runs of the same
  inlined page, so it is Mermaid's own randomness (measured).
- **now tested** Clicks on the overview, which measure.md left out: on the inlined page, offline, a click on `b.ts` opens its pane (measured,
  `R/click.mjs`). For pages with ready-made SVGs this is still untested.
- **now tested** "Whether T3 Code shows a 5.8 MB page well". It accepts the size. But see "Missed by all" 4 (measured).
- **holds** `</script>` 0 times, `$&`-like text 83 times in `mermaid.min.js` (measured).
- **holds** The build never copies `node_modules`, `dist`, `build`, `tests` (verified, `emit/fs.ts:9`).
- **holds** elkjs, libavoid-js and bpmn-auto-layout licences, and no licence file in bpmn-auto-layout (measured from the packages).
- **misleading** The table says a `package.json` install puts 409 MB "outside the plugin". If Claude Code does the install, it is inside the
  plugin's cache folder, once per version. Old versions stay at least 14 days (verified, Claude Code docs, "loading"). Three
  versions are on this machine now, so about 1.2 GB (inferred).
- **not checkable here** Windows, macOS, Node 26.

## why.md

- **wrong** "A plugin is a copied folder that Claude Code does not `npm install`" (short answer 1). It does. Measured: a test plugin from git
  with the merged `package.json` and lock in its root got `node_modules` (409 MB, 15.0 s). Docs: code.claude.com/docs/en/plugins/loading.md,
  "Node.js package dependencies". Rules there: registry packages only, no workspaces, no `overrides`, no install scripts, **stopped
  after 60 seconds**, cannot be turned off, not for a marketplace added from a local folder.
- **holds** Our plugins do not trigger it today: the package files are in a skill's folder, not in the plugin's root. `flows/0.6.96/skills/diagrams`
  has no `node_modules` (measured).
- **holds** The CDN was chosen and "bumped by hand" was accepted (verified, `render.mjs:12-14`; the solutions note).
- **holds** Quotes from the user on "eco systems" and "Full Mermaid via npm" (verified, `git show 1c73c11d:…/flow.md` lines 133, 195).
- **holds** bpmn has to be on every machine: G4 and R7 (verified, `git show 559c7380:docs/features/bpmn-skill/spec.md` lines 19, 64).
- **holds** No rejected "bundle" option is on record in ADR 0018 or 0020 (verified). ADR 0018 rejects "fetch on first start", but for the MCP servers.
- **holds, incomplete** `diagrams-in-one-place` is not on disk. But its worktree and branch exist: `t3/diagrams-in-one-place`
  in `t3-97869725-ef56b5aac22b35da`, clean, no commit of its own (measured). That session's log exists under `~/.claude/projects/`. I did not read it.
- **holds** Two caches, 394 MB and 34 MB. There is also a stray third one, 17 MB, straight under `dead-agent-skills/` (measured).
- **slightly wrong** `findNpm` and `cacheDir` "pasted": they differ by one `return null` and the folder name (measured with `diff`). consumers.md says "word for word"; same correction.
- **holds** PR #262 is open and red; `getDiagramFromText` is gone in Mermaid 13, the CDN pin fails, the C# namespace test fails (measured from
  the CI log: 11 different failing tests).
- **too dark** "Hold Mermaid 13". Its `mermaid.min.js` is 2.66 MB, not 5.76, and `mermaid.parse` runs in plain Node with **no DOM and no trick**. It
  gives the same verdict on 66 of 69 and 33 of 34 diagrams (measured, `R/m13b.mjs`). But it returns no nodes or
  participants, so the 8-node, orphan and 6-participant rules need another source. I did not check whether it still has the `elk` layout.

## consumers.md

- **holds** Two plugins cannot share a folder by path; each is copied alone (measured, cache listing).
- **holds** `glance.mjs` is imported by `check.mjs:13` and `gate-page.mjs:18`, and run by `steps/plan-check.toml` (verified).
- **holds** The compose check wants every `node` path under `<flow-root>` or `<skill-dir>` (verified, `compose.ts`, `checkBuilt`).
- **holds** Dependency cycles are rejected (verified, `load.ts:48-61`). Codex's and Antigravity's manifests have no `dependencies` (verified).
- **holds** flows depends on dead-skills through `uses`, not through bpmn (verified, `flows-uses.mjs`, `expectedDeps`).
- **holds** The `diagrams` name is hard-coded in `flows-uses.test.mjs` (verified).
- **holds** `bundleIds` is pinned to dead-skills and web-mcp in `plugins.test.ts` (verified).
- **wrong** Section 6, "how can it be installed": three options. The fourth is Claude Code's own install (above). So its sentence
  "nobody runs `npm ci` for a user" is only true because of where our files are now.
- **trap** Option (iii) suggests `resources: ["skills", "package.json", "package-lock.json"]`. That puts both files in the plugin's root. Claude Code then installs
  409 MB on every machine and at every update, even if we also ship bundles. `devDependencies` do not avoid it: a root `package.json` with only
  `devDependencies` was installed too (measured).
- **not checkable** Codex and Antigravity "honour a dependency field". But neither runs `npm ci`: I installed the same test plugin in both, no
  `node_modules` (measured).
- **slightly wrong** 154 and 23 packages in the locks: 153 and 22; the count took in the root entry (measured).
- **incomplete** `.github/skill-scanner.yaml` "survives a move". The scan itself is the problem, see 2 below.

## Missed by all

1. **Claude Code's own install and Windows.** The limit is 60 s. Our diagrams install took 74-128 s on the Windows runner (verified,
   `docs/components/ci.md`). So it would often fail there (inferred), and the plugin then loads without its packages. A merged list is bigger still.
2. **The skill scanner is a required check** (`skills` job, 10 minutes for everything; it scans `plugins` and the built `.claude-plugin/flows/skills`). I scanned
   the diagrams skill with the files added (measured, scanner 2.3.2):
   - without them: 11 s, passes.
   - with `mermaid.min.js`: stopped at 540 s, no result. All 14 files: stopped at 500 s.
   - with the small `.js` files: 4 critical findings, in `index-node.mjs` (libavoid) and `web-tree-sitter.js`.
   - with only the `.wasm` files: 1 high finding, `LOW_ANALYZABILITY`.
     Files beside `skills/` in the plugin, as `libexec/` is, are outside those paths (inferred from `package.json`'s `scan-skills`).
3. **Dependabot would stop making releases.** The root npm entry uses `build:`, the two skill entries use `fix:` "so that it makes a release" (verified,
   `dependabot.yml:1`). If the libraries move into the root `package.json`, a Mermaid update reaches nobody until something else releases. The
   `ignore: bpmn-auto-layout` must move too.
4. **T3 Code refuses today's diagrams page.** SKILL.md step 4 says to show it inline where a tool can. T3's tool rejects it: "The page uses a viewport
   height unit (70vh)" (measured with `html_preview`; `render.mjs:285`). With that one value changed it accepts all three kinds of page. The CDN page was captured with no
   diagram drawn. The inlined page had 2 of 4 drawn once and 4 of 4 the next time, and its height was read too large both times (1986 and 1812 px, not
   1470). The page with ready-made SVGs was right at once (measured).
5. **The installer.** `npm pack` includes `.claude-plugin/` and runs the build first (verified, `package.json` `files`, `prepack`; `release.yml`). Files made by
   the build go into `installer.tgz`: about 3 MB more. Binaries avoid this because they are placed after the pack. And the libraries must be
   `devDependencies` in the root: as `dependencies`, every `npx` run of the installer would download them (inferred).
6. **Every clone and worktree pays.** In the root `package.json`, each `npm ci` brings about 400 MB. This machine has 14 worktrees (measured). CI also runs `npm ci` in both the
   `test` and `skills` jobs and in the release (verified).
7. **Other open work on the same files.** Branch `test/direct-script-tests` (committed today, tests running now) changes `draw.mjs`, `check.mjs`, `outline.mjs`,
   `render.mjs`, `gate-page.mjs` and their tests (measured). A move will conflict with it. PR #262 changes the package files. Release PR #264 for 0.7.0 is open.
8. **Texts that say "downloaded, not shipped"** and become false: `THIRD_PARTY.md:145`, ADR 0020, `dependabot.yml:28,40`, `skill-scanner.yaml:37,61`,
   `plugins/default/README.md:9`, `B/SKILL.md:64`, `D/SKILL.md:100`, `docs/components/flows.md:293` (verified).

### Other places that download something or name a version in code

Outside the vendored packs (verified by grep):

| Place                                       | What                                                         | When                                     |
| ------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| `D/scripts/check.mjs`, `B/scripts/draw.mjs` | `npm ci`                                                     | on the user's machine                    |
| `D/scripts/render.mjs:13-14`                | Mermaid and marked from jsDelivr                             | on the user's machine                    |
| `tools/web/browser-core/src/profile.rs:22`  | cookie extension v1.1.9 from GitHub, with sha256             | on the user's machine, first browser use |
| `tools/installer/assets/tools.json`         | agent-browser 0.45.1, with sha256; the weekly sync bumps it  | at release                               |
| `scripts/place-binaries.mjs`                | fetches that file                                            | at release                               |
| `package.json` `scan-skills`                | scanner 2.3.2, four times                                    | CI and by hand                           |
| `test.yml:39`, `crates.yml`                 | Claude Code 2.1.316, cargo-nextest                           | CI                                       |
| `harnesses.yml:34,39`, `sync.yml:72`        | newest Codex, opencode, Antigravity, Claude Code; no version | CI                                       |

So the two drawing skills and the cookie extension are the only ones that fetch code on a user's machine. The extension is Rust and npm does not have it in our
list, so "everything in package.json" does not fit it (inferred).

### Windows

- The bundles hold no native code and use no shell, so I expect them to work (inferred, not run).
- Two of the tests that cover a missing or broken install are skipped on Windows (`check.test.mjs:140,151`), and so is "no npm" (`:570`) (verified). With no install these cases go away.
- The build turns CRLF into LF in text files. None of the 14 has CRLF as text, so it changes none of them (measured).
- `picture.mjs` still needs an installed browser. Shipping files does not change that (verified).

### tutor, audit and other skills

- `tutor` draws and loads nothing: only `write-block.mjs`, no package (verified). It uses Context7 and web pages through the host.
- `audit-prompts` runs only `git` (verified, `skill-scanner.yaml` and its script). `review-code` has no script.
- `explain` may show a Mermaid diagram, drawn by the host, not by us (verified, `explain/SKILL.md:79`). It does not use the checker.
- `shop`, `http-runner` and web-mcp do not use the drawing libraries (verified by grep).
