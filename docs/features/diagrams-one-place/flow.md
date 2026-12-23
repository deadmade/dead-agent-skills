---
flow: feature
phase: execute
now: 'Building the nine tasks, subagent-driven, on fix/diagrams-single-package-json; next is Task 8. /implement diagrams-one-place resumes it.'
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

## Skipped

<!-- Phases the user chose to skip, and why. -->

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
- Task 8: base 2d5f9d6980289d198168ae0dbdf99b57c86bb390

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-23, Task 5: the second `glance.mjs` stays although a reviewer may call it duplication — D9 and ADR 0028 — if
  wrong: the parser needs another way across plugins.

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

<!-- /review-code's verdict and what it fixed. -->

## Learned

<!-- What /learn kept, and where. -->

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->
