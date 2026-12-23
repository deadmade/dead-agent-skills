---
flow: feature
phase: done
now: 'Done: pull request opened from fix/diagrams-single-package-json; merge it before the 0.7.0 release pull request #264.'
---

# Diagrams in one place: flow

## Request

Hey, so last thing before 0.7.0 release is the fix with the diagrams. I would like to have one place one thing where mermaid, bpmn everything goes and I also dont want to pull anything in the scripts everything in package.json!!!!

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (Design section and nine tasks)
- ADRs: [0028](../../adr/0028-the-diagrams-plugin-ships-its-libraries.md)
- Glossary: Document page ([GLOSSARY.md](../../../GLOSSARY.md))

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2026-12-23. Reopened 2026-12-23: D19 changed by the plan review (D21), approved 2026-12-23
- Gate 2, plan approved: 2026-12-23, execution: subagent-driven
- Gate 3, review-code: report, findings picked (all ten): 2026-12-23
- Gate 4, decisions, commits and pull request approved: 2026-12-23

## Skipped

<!-- Phases the user chose to skip, and why. -->

- Not run before the push: Windows (GitHub's checks do it), macOS, a Claude Code older than 2.1.319 with its repair
  command, the two clean-up commands. Accepted by the user, 2026-12-23.

## Grounding

Read and measured 2026-12-23 at 6000826d: [consumers](grounding/consumers.md), [reasons](grounding/why.md),
[measurements](grounding/measure.md). [refuted.md](grounding/refuted.md) checked all three and corrects them; where they
differ, it is right.

- **Earlier run.** `diagrams-in-one-place` (never committed, files lost) picked a new shared plugin with one install,
  browser and theme module, "lgtm" (`docs/features/shared-theme/grounding/sharing.md`, section 7). The theme then went
  first and is merged (#268). The dark BPMN picture was left to this work.
- **Two installs and a CDN** (verified). `check.mjs:163-193` and `draw.mjs:59-107` each run `npm ci` on the user's
  machine, 394 MB and 17 MB. `render.mjs:13-14` loads Mermaid and marked from jsDelivr. marked is in no package.json.
- **No path between plugins** (measured). Each is copied alone, so one folder for everything means one plugin.
  Loading a skill by its name and running its scripts from its own folder is the way across.
- **`glance.mjs`** (verified). The checker and the gate page import its plan parser; the conductors run it by path.
- **Shipping works** (measured). 14 files, 19.1 MB on disk, 8.0 MB with gzipped grammars, about 3 MB of download, give
  the same outlines, `.bpmn` and pictures as today. Without a DOM, Mermaid's own file needs two small stand-ins, or it
  rejects sequence diagrams with a `box`.
- **Claude Code's own install** (measured, and its docs). It runs `npm ci` when a plugin's root has package.json and a
  lockfile: 409 MB per version, stopped after 60 s, cannot be turned off; Codex and Antigravity don't do it. So the
  package list must not ship at a plugin's root.
- **The skill scan** is a required check and hangs on `mermaid.min.js` inside a skill's folder (measured), so the
  files must sit beside `skills/`.
- **Pages** (measured). Offline, today's page is empty, text included. T3 Code's page tool refuses it (`70vh`,
  `render.mjs:285`). Pages with ready-drawn diagrams showed right at once there; with Mermaid inlined, 2 of 4 diagrams
  were missing in one of two tries. A mindmap passes the checker and fails on the page.
- **Proven in scratch copies** (measured): [pages](grounding/spike-pages.md), [install](grounding/spike-install.md),
  [names](grounding/spike-names.md). No bundler: 19 copied files draw the same bytes. One browser start draws 4 diagrams
  in 2 to 3 s; tabs, clicks and keys work. A flow reaches another plugin's skill by name in all four harnesses. A root
  `.npmrc` that turns install scripts off makes `npm pack` build an empty installer.
- **Overlap.** Branch `test/direct-script-tests` (in execute, not merged) edits the same scripts and tests. Dependabot
  #262 (Mermaid 13) is red: v13 removed the call the checker uses.

## Prior art

Four shapes: let the host install from a lockfile, build the files and ship them, install at first use, and put
Mermaid's own single file beside or into the page. Source check: 24 confirmed / 3 not supported (fixed in the report) /
0 couldn't open.

## Findings

- Design check before Gate 1, 2026-12-23: a builder check (1 finding) and a reviewer who reran the measurements (7: 5
  should-fix, 2 consider, 0 blocking). BPMN bytes and 622 syntax checks are the same as today (measured). All are worked
  in: D16 to D20, R1, R5, R6 and the Files list.

- Task 9, tried as a user on 2026-12-23, at 465e23bd (this branch with main's #286 and #287 merged in), all measured:
  - **Everything here:** `npm ci`, `npm test` (repository checks; 644 Node tests, 642 pass, 2 Windows-only skipped; 859
    Rust tests pass, 1 skipped), `npm run typecheck` and `npm run scan-skills` pass.
  - **Offline:** in a network namespace without any interface, with an empty home and only `node` and a browser on PATH,
    the built plugin drew `order` (the `.bpmn` and the `.png` are the same bytes as before the move), checked and
    rendered `api-mcp-diagrams.md` with all four diagrams in both colour schemes, and built this run's gate page.
    No `dead-agent-skills` folder, nothing left in the temporary folder.
  - **Update from 0.6.96** in a throwaway configuration, Claude Code 2.1.353, a renamed local marketplace: updating
    dead-skills brought `diagrams` along; all four plugins are enabled without an error and `diagrams` lists `bpmn` and
    `pages`.
  - **Other harnesses:** `npm run check:harnesses` passes in Codex 0.179.0, opencode 2.3.0 (from nixpkgs) and
    Antigravity 1.5.13.
  - **Not tried:** the update from a cloned GitHub marketplace (only a local folder), a Claude Code older than 2.1.319
    and its repair command, the two clean-up commands, Windows,
    macOS, and what only GitHub shows (Dependabot's ignore rules, the browser's sandbox on its Ubuntu machine).
- Final review, 2026-12-23, one fresh agent on the whole branch at 465e23bd: 0 critical, 3 important, 7 minor. Fixed in
  81ebd140 and 9a9b1890 (8 points), checked by another fresh agent: all addressed, nothing new broken.
- A gate opened by a real model, 2026-12-23, measured: a toy project, the built packages, `/implement` of a small plan
  that has a diagram. Opus loaded `diagrams:pages` by name, checked and rendered the page in 3 of 3 runs, with the
  diagram drawn in both colour schemes. Sonnet rendered no page in 3 of 3 runs, and none in 3 of 3 with the old wording
  either, so this change didn't cause it.

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

## Options

### Where the drawing code lives

Picked: a new shared `diagrams` plugin that flows and dead-skills pull in (the user, 2026-12-23).

- Everything in flows (the smallest): a machine without flows loses BPMN.
- Everything in dead-skills: no new plugin, but the rules bundle carries all the drawing code.
- Recommended the new plugin: the only one that is one thing; also the earlier run's pick.

### Names, install, dark BPMN and order

Picked (the user, 2026-12-23): `diagrams:bpmn` and `diagrams:pages`; one `npm ci` at the root; BPMN stays light; this is
built before `test/direct-script-tests` is merged (I had recommended after), so that branch follows.

### An older Claude Code

Picked: 0.7.0 needs Claude Code 2.1.319 or newer (the user, 2026-12-23). Rejected: no hard dependency, so the plugin would
be installed by hand on every machine.

### How the libraries reach a machine

Picked: the build copies the needed files into the plugin, and they ship with it (the user, 2026-12-23).

- Claude Code installs them: 409 MB per version, 60 s limit, not on Codex or Antigravity.
- One script on first use (the smallest): still a download by a script.
- Recommended shipping: no download when drawing, offline, all four tools.

### How diagrams get into the pages

Picked: the installed browser draws them first; without one the page shows the diagram's text and says so (the user,
2026-12-23).

- Mermaid inside every page: 5.8 MB a page, diagrams sometimes missing in T3 Code.
- Recommended drawing first: small pages that open at once, and a diagram that can't be drawn is found before the user
  sees it.

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

### Plan review round 1, 2026-12-23

Four reviewers (Correctness, Fit, Simpler, Naming): 25 findings, 0 blocking, 7 should-fix, 18 consider. 22 were worked into the plan, 2 dropped, 1 went to the user (D21).

Should-fix, all worked in:

- **C1, F4** The 90 seconds for a page were not enforced, and one shared limit contradicted D18 for BPMN. `load` takes the
  moment at which time is up; a check stops after 20 seconds (Tasks 3, 5, 6).
- **C2** A browser that exits 0 without a page counted as working. The next one is tried (Task 3).
- **C3** The fake browsers used `sleep` and `cp` with an empty `PATH`. Shell builtins only (Tasks 3, 6).
- **F1** Tasks 2 and 3 left the Node tests red, so the commit hook would refuse. dead-skills depends on diagrams from
  Task 2 on (tried in a scratch clone).
- **F2** (with C6) No test clicked a drawn overview node. A test with the real browser does (Task 6).
- **N2** "Library" already means a vendored skill. A glossary entry "Drawing library" (Task 8).
- **N4** The glossary's "Bundle" and "Shared plugin" become wrong. Both are named (Task 8).

Consider, worked in: C4 the error's own line as the reason; C5 Dependabot ignores `>=13`; C7 the start rule for the
browser; C8 skip on macOS; F3 move files by name; F5 Codex's 0.6 block; F6 #264 is merged after this; S2 one theme copy at
once; S3 three checks folded or dropped; N1 `load`; N3 `package-licences.txt`; N6 `browserInput`; N7 test names.

Dropped: S1 (keep `lib/node_modules`), because the build never ships a folder of that name
(`tools/harness-compiler/src/emit/fs.ts:9`); N5 (rename `pages`), because the user picked it (D4).

S4, the saved Mermaid messages: the user picked verdict, counts and error line only (D21), which changes D19 and
Tasks 1 and 5.

**Fix check**, one fresh agent with a prototype of `browser.mjs`: C1, C2, C3, F1, F2, N2, N4 and F4 all PASS. It found four
gaps beside them, now worked in: a browser that can't read `lib/mermaid.min.js` blamed the diagram; the time limit must be a
whole number; no reason was given when no time was left; an outdated test name.

## Tasks

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

Before Task 1: `node scripts/test.mjs` green at 6000826d (repo, node, rust). Untracked at every start: ADR 0028 and this
folder; `GLOSSARY.md` is changed. All three belong to Task 8.

- Task 1: base 365bad00886efe93ffe2464e76a8350f9387fa33, 7d9be1a8, files clean
- Task 2: base 62cab2f671609e608ae03ce5679f9b4b82b24c90, 026eaeae and 7b271b15, files clean
- Task 3: base 15be5c5cdafafd5f8a79898b2c42aac853c95c26, 89a28a47 and d3eba104, files clean
- Task 4: base 32f703c016d86275c84b1294bbcff567ce31f7cd, 9c79e9b8, files clean
- Task 5: base 83f90dff1dbc6276e38ffadc7c565b5bd2044921, 7b0ccff2 and 19608be8, files clean
- Task 6: base d6557bfddc22212231973847668ac62702f36667, 334e86c0 and 374b8697, files clean
- Task 7: base 5a2aac0e4413e2b69b040b4442247ae0707de104, bf5eeb69, files clean
- Task 8: base 2d5f9d6980289d198168ae0dbdf99b57c86bb390, d4874880 and 3fbe6a3b, files clean but for .github/dependabot.yml (see Rulings)
- Task 9: base 1436b45af80e1ad63fc90641c99a62814074a2f6, only this file, files clean; Steps 5 and 6 at Close (see Rulings)

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-23, Task 5: the second `glance.mjs` stays although a reviewer may call it duplication — D9 and ADR 0028 — if
  wrong: the parser needs another way across plugins.
- 2026-12-23, Task 2: the libavoid-js version leaves the test and THIRD_PARTY.md, although Steps 3 and 8 write it there — R3/G3 want a Dependabot update to change only package.json and the lockfile, and the spec wins over the plan — if wrong: THIRD_PARTY.md names no exact version, lib/package-licences.txt still does.
- 2026-12-23, Task 2: licences.txt can go stale after a mermaid or bpmn-js update and no check says so; it stays — ADR 0028's consequences and D16, approved by the user, say exactly this — if wrong: a release ships a licence list one version behind.
- 2026-12-23, Task 2: 11 licence entries more than Step 7 lists stay — they are inside mermaid.min.js, R9 wants them — if wrong: some extra text ships.
- 2026-12-23, Task 3: a stuck browser is stopped with SIGKILL, although Step 3 is written around SIGTERM — R5 wants 90 seconds also for a stuck browser, and one that ignores SIGTERM was waited for without end (measured twice) — if wrong: Chromium gets no chance to clean up its own temporary files, but it leaves the same ones after SIGTERM.
- 2026-12-23, Task 3: the folder is removed with the async `rm` instead of `rmSync` — the sync one left it in 5 of 21 stuck runs — if wrong: nothing, same options.
- 2026-12-23, Task 3: two tests beyond Step 1's list and the removal of an older picture before each start stay — both check or serve Step 3 — if wrong: two small tests to delete.
- 2026-12-23, Task 4: the catalog's diagrams resource is "skills/bpmn" until Task 5 sets it to "skills" — Task 1's skills/pages/tests/syntax.json makes the build emit a skills/pages without SKILL.md, and opencode's emitter fails on it; the end state is the plan's — if wrong: nothing after Task 5.
- 2026-12-23, Task 4: skill-scanner.yaml no longer exempts scripts/picture.mjs — it starts no program any more, and an exemption nobody needs hides a later finding — if wrong: scan-skills goes red and names it.
- 2026-12-23, Task 3: browser.mjs also passes Chromium's flags that stop its own background traffic, although Step 3 says the flags stay word for word — the plan's file map says withBrowser "opens pages offline" and R2 is "Drawing downloads and installs nothing"; the reviewer saw Chromium connect to outside hosts while drawing — if wrong: two flags to delete; the pictures must stay the same bytes.
- 2026-12-23, Task 5: parse.mjs also gives Mermaid a `document` with getElementById, although Step 5 says "exactly this" — a sequence diagram with a `details` line passes today and was rejected, and R7 wins over the snippet — if wrong: one line to delete.
- 2026-12-23, Task 5: the failure reason also takes an error that Node prints in brackets (`[CompileError: …]`) — the brief's rule gave "node:internal/…:107" for a damaged grammar — if wrong: nothing.
- 2026-12-23, Task 6: maxTextSize is set high, arrowMarkerAbsolute joins Mermaid's `secure` list, and the drawing page's policy gets `img-src data:`, although Steps 1 and 3 give the settings and the policy word for word — R5: a diagram over 50,000 characters came out as an error box that counted as drawn; a document could put a deleted temporary path into its arrowheads; a picture embedded in a diagram stopped the whole page and needs no network — if wrong: three settings to delete.
- 2026-12-23, Task 6: a repeated broken diagram is named by its own block, each name used once — the brief's rule named the first equal block twice — if wrong: nothing.
- 2026-12-23, Task 8: Dependabot also ignores tree-sitter-c-sharp from 0.25 on (Task 7's file), provided a scratch run confirms that it fails the outline test — it sits in the one group of shipped libraries, so it would hold up every library update (G3), as Mermaid 13 would (D13) — if wrong: one ignore entry to delete.
- 2026-12-23, Task 8: the README gives the new names in Codex's and opencode's form too, although Step 2 dictates one line — R1 asks for the names there — if wrong: nothing.
- 2026-12-23, before Task 9: main (#286, #287) is merged into this branch before Task 9, as a merge and not a rebase — Task 9 must try what would ship, and the ledger's and flow.md's commit ids stay valid — if wrong: one merge commit to undo, nothing is pushed.
- 2026-12-23, Task 9: Steps 5 and 6 (push, merge order, #262) are asked at Close's pull request gate, after the final review and Decide, not now — /implement pushes nothing before /learn and Decide, and one question is enough — if wrong: GitHub's checks (Windows, Dependabot) report later than the plan wanted.
- 2026-12-23, Task 9: Step 2's plan check and gate page ran on a copy of the tree before the build — the plan names files this branch has moved, so today they rightly stop — if wrong: nothing, both commands ran offline.
- 2026-12-23, final review: the message about a browser that doesn't start also gives the first useful line of the browser's own output — R5 promises the reason, and as root both pieces of advice in the message are wrong; the handling stays, only the text grows — if wrong: one line of text to delete.
- 2026-12-23, final review: Windows is checked by GitHub after the push and before the merge, no code now — nothing here can run it — if wrong: `test (windows-latest)` goes red and blocks the merge.
- 2026-12-23, final review: findings in files that no task lists went to the Parking lot, not into the fixes — such a file is the user's decision — if wrong: five one-line fixes wait for a yes.
- 2026-12-23, Fix 6: the BPMN test "a broken browser" stays on Windows and goes everywhere else — `browser.test.mjs` can't run its fake browsers on Windows, so deleting it would leave that system without the check — if wrong: one test to delete.

All confirmed by the user, 2026-12-23.

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

- `libraries.ts:47`: a package that loses its licence file points to licences.txt even when that has no entry for it (deferred minor, Task 2)
- `libraries.ts:40-66`: a package of another shape (no repository, no exports) stops the build without naming the package (deferred minor, Task 2)
- `libraries.ts:22`: the licence pattern misses thirdpartynotices.txt (deferred minor, Task 2)
- `browser.mjs:89`: no test for time running out after a failed browser (deferred minor, Task 3)
- `browser.mjs:100`: more than 256 MB of output would be reported as "got stuck" (deferred minor, Task 3)
- `draw.test.mjs:244`: a web request from the script goes unnoticed; Task 9 Step 2 checks it by hand (use `unshare -n --map-current-user`, not -rn: Chromium refuses to run as root) (deferred minor, Task 4)
- `design-feature/SKILL.md:64`: no check notices when references/gate-page.md of diagrams:pages is renamed (deferred minor, Task 5)
- `render.mjs:628`: no test holds the 85-second limit; Step 5's manual run (85.5 s) covers it (deferred minor, Task 6)
- `diagrams pages (render.mjs)`: a flowchart picture from a web address stops the page with "The source image cannot be decoded" and doesn't say that nothing is loaded from the web (deferred minor, Task 6)
- `test.yml`: no restore-keys, so a changed lockfile downloads everything again (deferred minor, Task 7)
- `browser.mjs`, `explanation`: takes the browser's first line that isn't from D-Bus, so a harmless line of Chrome on Windows or macOS can stand as the reason (deferred minor, final review)
- `plugins/flows/steps/gate.toml`: Sonnet skipped the page at a small plan's gate in 3 of 3 runs, with the old wording as well; Opus never did (deferred minor, final review)
- `render.mjs`, `docs/components/diagrams.md`: a `url(//host/…)` in a diagram's styles or SVG attributes still loads when the page opens; closing it needs a CSS parser or fewer of Mermaid's settings (fix check)
- `tools/installer/steps/plugins.ts`: when the refresh fails, the summary shows the failure and still "updated … → 0.7.0" for plugins that stayed; exit code 1; older than this branch (fix check)
- `render.mjs`: a form in a diagram's label keeps its address; it needs a click; older than this branch (fix check)
- `draw.test.mjs`, "a broken browser": on a Windows machine whose only browser is `WEB_MCP_CHROME` it can fail (fix check)

Every line above: a follow-up, by the user, 2026-12-23.

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                   | plan task     | file:line                                                                                                                                                          | test                                                                                                        |
| -------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| R1 one plugin, brought along on update | 2, 4, 5, 8, 9 | `plugins/catalog.json:39`, `plugins/shared/diagrams/plugin.json`, `README.md:29`                                                                                   | `tools/installer/core/plugins.test.ts`; the update trial and the harness check (Findings, Task 9)           |
| R2 no download, no install             | 2 to 6        | `plugins/shared/diagrams/scripts/browser.mjs:61`, `plugins/shared/diagrams/skills/pages/scripts/parse.mjs`, `plugins/shared/diagrams/skills/bpmn/scripts/draw.mjs` | `check.test.mjs:122`, `draw.test.mjs:244`, `browser.test.mjs:135`, `render.test.mjs:613`; the offline trial |
| R3 versions only in `package.json`     | 2, 7          | `plugins/shared/diagrams/package.json:6`, `tools/harness-compiler/src/libraries.ts:51`, `.github/dependabot.yml:17`                                                | `libraries.test.ts:109`, `render.test.mjs:580`; Dependabot itself only on GitHub                            |
| R4 BPMN as before                      | 1, 3, 4       | `plugins/shared/diagrams/skills/bpmn/scripts/draw.mjs`, `plugins/shared/diagrams/skills/bpmn/scripts/picture.mjs:16`                                               | `draw.test.mjs:156`; pictures compared byte for byte by hand                                                |
| R5 pages with their diagrams drawn     | 3, 6          | `plugins/shared/diagrams/skills/pages/scripts/render.mjs:551`                                                                                                      | `render.test.mjs:587`, `:606`, `:638`, `:683`, `:774`, `:783`, `:791`; the 90 seconds by hand (85.5 s)      |
| R6 the gates keep working              | 5             | `plugins/flows/steps/gate.toml:16`, `plugins/flows/steps/missing-piece.toml:9`                                                                                     | `gate-page.test.mjs`; gates opened by a real model; without the plugin: only read, not run                  |
| R7 the syntax check as today           | 1, 5          | `plugins/shared/diagrams/skills/pages/scripts/check.mjs:148`                                                                                                       | `check.test.mjs:106`; 57 full messages compared by hand                                                     |
| R8 inside T3 Code                      | 6, 9          | `plugins/shared/diagrams/skills/pages/scripts/render.mjs:551`                                                                                                      | by hand: `html_preview` took a page in dark and in light mode                                               |
| R9 licences ship along                 | 2             | `tools/harness-compiler/src/libraries.ts:51`, `plugins/shared/diagrams/licences.txt`                                                                               | `libraries.test.ts:63`                                                                                      |
| R10 one clean-up command               | 8             | `plugins/shared/diagrams/README.md:22`                                                                                                                             | none; the command was not run                                                                               |

No goal without code, and no code without a goal.

## Review

- [2026-12-23-review-diagrams-one-place.md](../../audits/2026-12-23-review-diagrams-one-place.md): Verdict: 1 to fix before merge. All ten findings and five one-line corrections were picked and fixed in 0f491015,
  9e8cf1ea, b4ef91e5 and 53784eae; a fresh agent checked each: all pass, one round.

## Learned

- `docs/solutions/claude-p-plugin-dir-still-runs-the-installed-plugin.md`: a build tried in this way can silently be the
  installed version.
- `docs/solutions/headless-chromium-exits-at-once-as-root-or-with-a-long-tmpdir.md`: why the offline trial drew nothing.

## Run verdict

Worked as a whole: not checked: Windows and GitHub's checks haven't run; clean: no (Task 3, the browser module, needed a
second round of fixes). By Decide's rules, 2026-12-23.
