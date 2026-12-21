---
flow: feature
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# Shared theme: flow

## Request

Hey, could we design a simplae but nice design theme for the whole skills which everyhing uses? Goal would be a good light and dark skill theme

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (source-checked: [grounding/source-check.md](grounding/source-check.md))
- Grounding: [grounding/surfaces.md](grounding/surfaces.md), [grounding/sharing.md](grounding/sharing.md)

- Spec: [spec.md](spec.md) (builder check done: 7 questions, 1 answered by the conversation (order), 6 settled as the agent's calls in plan.md Decisions D2 to D6 and R6 to R8; none for the user)
- Plan: [plan.md](plan.md) (6 tasks)
- ADRs: 0024 one theme file with a generated copy per part, draft [adr-0024-draft.md](adr-0024-draft.md) (Task 1 commits it)
- Glossary: **Theme**, as [glossary-theme.patch](glossary-theme.patch) (Task 1 applies it)

## Gates

- Gate 1, spec and Design section approved: 2026-12-20. Reopened 2026-12-20: Files block gains the test files and the installer callers the tasks touch; plan review round 1 drops the installer copy, renames roles (D3, D12) and rewrites D4, D5, D7; round 2 raises the BPMN outline to 4.5:1 (R7, D4) and gives the soft tint its uses (D8). Re-approved: 2026-12-21.
- Gate 2, plan approved: 2026-12-21, execution: subagent-driven (user).
- Gate 3, review-code: report: 2026-12-21 (picks 1, 2, 3, 4)
- Gate 4, decide: decisions a-h confirmed, Skipped row accepted: 2026-12-21

## Skipped

- /review-code correctness lens: the built-in `code-review` skill did not run (the tree held uncommitted run notes, so
  its scope didn't match); the neutral ponytail brief ran in its place. Accepted by the user, 2026-12-21.

## Grounding

pstack `how`, two readers (workflow `wf_3c9abca3-c6f`): [grounding/surfaces.md](grounding/surfaces.md),
[grounding/sharing.md](grounding/sharing.md). Domain docs: `GLOSSARY.md`, ADRs 0015, 0018, 0020, 0023.

- Five surfaces draw colour and share no code or token names: the spec/plan page (`render.mjs:17` `THEME`, warm
  paper, blue links), the gate page (`gate-page.mjs:522`, green-grey, amber), BPMN pictures (`convert.mjs:24` pastels
  on white `picture.mjs:133`, no dark form), the http-runner login page (`login_page.rs:515`, oklch cobalt) and the
  installer's ANSI names (`view.ts:175`). Vendored pages (brainstorm frame, HTML-report scaffold) change only through
  their adapters.
- Pages switch on `prefers-color-scheme` only; no toggle, no web fonts. The login CSP allows only inline `<style>`; the
  gate page's test forbids any external resource (`gate-page.test.mjs:441`).
- Only BPMN (`convert.test.mjs:310`, `draw.test.mjs:113`) and the installer (`view.test.ts:118`) pin colours.
- Contrast below WCAG today: gate `--faint` 3.24:1 light, gate graph lines 2.21:1, login input border ~1.5:1, render's
  dimmed rows ~3.35:1 (computed by the reader, not measured on a page).
- Plugins can't share files at run time (ADR 0015) and the build can't copy across plugins (`build.ts:30`); the
  precedent is one source plus generated files with a drift check (`flows-uses.mjs`, `check-repo.mjs:103`).
  Mermaid's colour library takes no oklch, so hex has to be the stored form for Mermaid.
- The open diagrams run plans `lib/theme.mjs` for pictures only; its R6 ("gates look as before") conflicts with
  restyling the pages.

## Prior art

[prior-art.md](prior-art.md). Three approaches: (A) a token file with a build step and generated outputs (Primer,
Open Props, Style Dictionary/DTCG); (B) a hand-written CSS custom-property file (Pico, Radix aliases, Open Props
themes); (C) for pictures, one render per mode in a `<picture>`, or one SVG with its own `prefers-color-scheme` (not in
Safari). Constraints: Mermaid 12.4.1 recolours only through `base` with hex values, one set per mode; bpmn-js takes
`defaultFillColor`/`defaultStrokeColor`/`defaultLabelColor`, but a fill written into the diagram wins; `light-dark()`
is Baseline (Chrome 123, Firefox 120, Safari 17.5). Source check: 35 confirmed, 0 not supported, 0 couldn't open,
10 cite nothing; three inferred claims relabelled as following only in part.

## Findings

- Full suite after Task 6 (2026-12-21, commit 45c04cd, tree clean but flow.md; chromium on PATH): `npm test` → repo
  passed, node 510/512 pass, 0 fail, 2 skipped, rust passed, exit 0.
- Latest run, /review-code Phase 2 (2026-12-21, commit 0551636, `git status --short`: ` M docs/features/shared-theme/flow.md`,
  ` M docs/features/shared-theme/plan.md`; chromium on PATH): `npm test` (repo passed; node 511/513 pass, 0 fail,
  2 skipped; rust passed), `npm run typecheck`, `cargo clippy --workspace --all-targets --locked -- -D warnings`,
  `cargo fmt --all -- --check`, and the three `scan-skills` scans through `uvx` (pipx missing) — all exit 0.

- Baseline before any change (2026-12-21, commit d16870d, tree clean): `npm test` → repo passed, rust passed, node
  494/497 pass, 1 fail, 2 skipped. Failing: `plugins/default/skills/bpmn/tests/draw.test.mjs:324` "a broken browser"
  (`chrome-9999.0.0.0/chrome did not start ... no picture`). Likely cause (inferred): the test needs a real browser in
  `~/.agent-browser/browsers` to fall back to; this machine has none (measured: the folder is missing) and gets its
  browser only through `WEB_MCP_CHROME`, which the test blanks. Measured after the user's "Go on": with
  `PATH="$PATH:$(dirname $WEB_MCP_CHROME)"` the test passes (the drawer falls back to `chromium` on PATH), so it is
  this machine's PATH, not the code. The commit hook (installed this session with `nix develop -c true`; none was
  installed before) runs the Node tests, so builders commit with chromium on PATH. User, 2026-12-21: go on.

## Options

### Order with diagrams-in-one-place

Picked: the theme first, as this run; the diagrams merge (`docs/features/diagrams-in-one-place/`, paused at its
grill) comes after and uses the theme instead of its own `lib/theme.mjs` (user: "I first wanted to build this and then
the merge", 2026-12-20).

- Both in one run: one bigger spec, the merge's open grill questions hold the theme up.
- Recommended theme first: smaller, and the merge's R7 ("one shared look") turns into "uses the shared theme".

### The look

Picked: Paper base (warm off-white, soft charcoal dark) with a Cobalt accent (`#2456c7` light, `#7aa5f7` dark),
values in [mock/palettes.mjs](mock/palettes.mjs) `paper` and [mock/accents.mjs](mock/accents.mjs) `cobalt` (user:
"Cobalt looks great", 2026-12-20, on the Paper mock; Paper itself confirmed in the playback).

The user's want, in their words: "general nice and easy on the eyes, nothing overcomplicated or fancy. Something I can
use everyday without even noticing or get annoyed with", plus "one proper and nice accent colour ... something that
stands out but has no negative annotation".

- Bases offered: A Paper (recommended: least glare, closest to today's spec page), B Slate, C Sage
  ([mock/palettes.html](mock/palettes.html)).
- Accents round one: Tangerine, Coral, Rose (recommended), Fuchsia; the user rejected pink
  ([mock/accents-round1.html](mock/accents-round1.html)).
- Accents round two: Tangerine (recommended), Marigold, Teal, Violet, Cobalt ([mock/accents.html](mock/accents.html)).
- Every text pair 4.5:1 and every line 3:1 in both modes, checked by [mock/contrast.mjs](mock/contrast.mjs) and
  [mock/accents-contrast.mjs](mock/accents-contrast.mjs) (measured).

### Scope and BPMN dark pictures

Picked: the spec, plan and gate pages and the http-runner login page switch fully to the theme; BPMN pictures take its
colours with toned-down department fills, light only; the installer keeps terminal colours and gets matching colour
names only. A dark BPMN picture is left to the diagrams merge, which already holds that question (user: "that sounds
great", 2026-12-20, to the playback and this recommendation).

- Dark BPMN pictures here: every diagram drawn twice and shown by mode; the BPMN drawing code changes twice.

### How the theme is shared

Picked: A, one theme file with a copy written from it beside each part's code, and a repo check that fails on a stale
copy (user: "yeah A looks good", 2026-12-20).

- B, a hand-written CSS file as the source (Pico): Mermaid and bpmn-js can't read CSS, so hex copies and drift return.
- C (lite), no shared file: each part keeps its palette set by hand, one test checks they match; four files per change.
- Recommended A: the only option where one theme is literally the source; reuses the `flows-uses` generated-file
  pattern (`scripts/check-repo.mjs:103`).

## Plan review

### Round 1

Four reviewers (workflow `wf_243ce1fa-cff`): [correctness](review/round1-correctness.md), [fit](review/round1-fit.md),
[simpler](review/round1-simpler.md), [naming](review/round1-naming.md). 0 blocking, 13 should-fix, the rest consider.
The user took every recommendation (2026-12-20): the installer's copy goes, one Cobalt, the chat dot Cobalt, the rest
as recommended.

- Installer copy dropped (S1, N3, F5, C8): no `terminal` key or `theme.ts`; one `ACCENT = 'blue'` constant, page
  colours deleted (D7, Task 6).
- `NO_COLOR` test dropped (F2, C4): `FORCE_COLOR` wins (measured by two reviewers); `view.ts:41` is now must-not-change.
- Every `var(--x)` a page uses must be defined, one test per page (F4, C1, Review Focus 4); hairline role renamed
  `divider` so a leftover `--line` is caught (N1, D12); gate markers and `.edge.is-hot` named (C1, C5).
- `readTheme` checks hex, missing and extra roles and BPMN colours (C2); contrast by role class, hard-coded in the
  script, a role in no class refused (S5, D4).
- Mermaid gets cluster, note and secondary/tertiary borders and `fontFamily` per mode (C3, Task 2).
- `draw.test.mjs:131` added to the BPMN task (F1); `departments` renamed `bpmnColours`/`COLOURS`, the picture defaults
  `LIGHT` (N4, N5, N7, F9).
- `accentText` dropped (S3, D11); `.miss` uses `error`, gone marks `del` (N6); the chat dot becomes Cobalt and its
  comment is fixed (F10, N2, D8).
- ADR 0024 says three copies and no installer copy, and is committed in Task 1 with the glossary (F3, C7); glossary
  drops "sizes" (N10); D3 written with the keys (N11).
- Names: generator `scripts/theme-copies.mjs` (N8), `expectedCopies` (N12), "diagrams page" (N9); slug kept, commits say
  "the theme" (N13).
- Copies stay under prettier: one property per line, CSS as a template literal, a check step (F6, S4 option 2); test
  expectations assert with `some` (F7, C6); installer tests name their `.ts` files (F8).
- Tasks folded from 7 to 6: the BPMN and flows copies land with the theme file, so no copy is committed unguarded (S2).

### Round 2: fix check and fresh eyes

[Fix check](review/round1-fixcheck.md): 32 of 35 landed; FAIL a wrong line (`.node .sh` is `:607`), a test expecting
`2.83:1` where the rule rounds down to `2.82:1`, and D4 refusing the background roles. Fresh eyes on two models,
[A](review/round2-fresh-a.md) (Sonnet) and [B](review/round2-fresh-b.md) (Opus), agreed on most of the rest. All fixed
in the plan as the agent's calls; none changes a user decision:

- D4 gains a background class (`bg surface accentSoft`); BPMN outlines reach 4.5:1 on their fill, since other BPMN
  tools draw labels in the outline colour: green `#44703f`, orange `#7d5a26` (measured 4.82, 5.21); spec R7 says so.
- `accentSoft` gets its uses: selected tab and file on the diagrams page, `::selection` on all three pages (D8).
- Tests take colours from the theme, not hex literals (R4); `convert.test.mjs:180` added to Task 4; the bad-theme
  test drops "writes no file"; fonts are checked; each copy ends in one newline.
- Gate page: the stage player's `now` rules keep the arrow and key box Cobalt; the stage ticks mix `--edge`; the Look
  step builds from the test fixtures, since this run's own plan stops building once Task 1's files exist.
- Diagrams page: dimmed overview nodes use `!important` on the label span (Mermaid colours it itself);
  `clusterBkg: bg` as today; `tokens()` and a stale comment go.
- Login page: the group frame uses `divider`, inputs `edge`; the dead `:disabled` opacity goes. Installer: unused
  `type Color` goes.
- Records: the ADR draft and the glossary hunk move into this folder (`adr-0024-draft.md`, `glossary-theme.patch`),
  so a worktree gets them with the run; the ADR now cites the per-plugin build, not ADR 0015, for why copies are
  needed. One line each in `docs/components/flows.md` and `http-runner.md`; the skill scanner runs after Tasks 1, 2, 4.

## Tasks

- Task 1: base 43d9d89d05ad (untracked at start: none; `docs/features/shared-theme/flow.md` modified, run bookkeeping). Commit 9347c0a. files clean (size 483 of ~330, within twice; adds as named). Review: approved, 0 Critical/Important, 6 Minor deferred to the final review.
- Task 2: base 1e02aa91ed59 (untracked at start: none). Commits a977392, 597951f. files clean (size 159 of ~100, within twice). Review: 1 Important (Mermaid's fixed light drop shadow glowed in dark), fixed in round 1 (`dropShadow: 'none'`), re-review clean; 3 Minor deferred.
- Task 3: base ac778471cd78 (untracked at start: none). Commit e91ff11. files clean (size 141 of ~100, within twice). Review: approved, 2 Minor deferred.
- Task 4: base ee3d13e925fd (untracked at start: none). Commit 472cbe2. files clean (size 44 of ~50). Review: approved, 3 Minor deferred.
- Task 5: base 33613b7d9fa0 (untracked at start: none). Commit 5491481. files clean (size 66 of ~45, within twice). Review: approved, Minor deferred.
- Task 6: base e09d14b2403c (untracked at start: none). Commit 45c04cd. files clean (size 41 of ~25, within twice; adds `ACCENT` as named). Review: approved, Minor deferred.
- Task 7 and final-review fix wave: base 4703b9ba3ab6 (untracked at start: none). Commits 75d6236 (Task 7), 0551636
  (ADR 0024 wording, `.diagram-error` → `--error`, a long comment wrapped). files clean (size 23 of ~15 plus three
  minor fixes in listed files). Re-review: all 4 findings addressed, no new breakage.
- Fix 1, Fix 2, Fix 3, Fix 4 (/review-code picks; one fixer, same two files): base 72729a57bf1f (untracked at start:
  `docs/audits/2026-12-21-review-branch-shared-theme.md`). Commit 70bbc5e. files clean (size 38; no new export). Fix check: all four PASS.
- Executor's final whole-branch review (opus): "With fixes": 1 Important (D4 gap → Deviations, decided, Task 7), 3
  Minor fixed in the wave; every per-task deferred Minor triaged "can stay" (two follow-ups in the Parking lot).

## Rulings

- 2026-12-21, Pre-flight: Task 1's BPMN-outline test is named for 4.5:1 on its fill, not 3:1 — its regex and D4
  (round 2) say 4.5:1; the name was left over — costs nothing if wrong. Confirmed 2026-12-21.
- 2026-12-21, Task 1: this machine has no git identity, so builders commit with `git -c user.name=… -c user.email=…`
  copied from d16870d's author (the branch's own author); no git config is changed — if wrong, the branch's commits
  need their author rewritten before a push. Confirmed 2026-12-21.
- 2026-12-21, Pre-flight: the checkout had no commit hook; `nix develop -c true` installed it, so every commit ran the
  repo checks, the Node tests and treefmt — if wrong, nothing: it only adds checks. Confirmed 2026-12-21.
- 2026-12-21, final review: the per-task Minor findings the final reviewer triaged "can stay" stay unfixed (font values
  with a backtick, a non-object mode, temp dirs in tests, narrower Mermaid and tab tests, unescaped renderer defaults,
  no test of the BPMN page background, the login page's `--name:` check, the installer's block-body callback and
  weak heading regex) — none changes what a user sees today — costs a later small fix if one bites. Confirmed 2026-12-21.

## Parking lot

- `docs/features/diagrams-in-one-place/`: replace its planned `lib/theme.mjs` with a generated theme copy and rewrite
  its R6 and R7 against the theme (D1). Follow-up (user, 2026-12-21).
- `scripts/theme-copies.mjs`: refuse unknown keys under `fonts` and `bpmnColours`, as unknown roles already are, so a
  sixth BPMN colour can't quietly become a legal process-file colour name (final review). Follow-up (user, 2026-12-21).
- `scripts/check-repo.mjs`: split a multi-line `readTheme` error into one problem per line (final review). Follow-up (user,
  2026-12-21).

## Deviations

### The contrast check leaves out the change marks on the selected row's tint

Status: open

Then what: the executor's final whole-branch review (opus) found that the diagrams page's selected file row
(`render.mjs`, `.cmap .tree .file.on`, background `--accent-soft`) shows the change marks and counts in `add`, `mod`,
`del` and `move`, but D4 checks only `text`, `muted` and `accent` on `accentSoft`. Today's values pass (lowest: light
`mod` on `accentSoft` 4.87:1, measured by the reviewer); a later `light.mod = '#9a5a00'` would pass the check and give
4.49:1 on that row. Why the plan doesn't hold: spec R3 asks every text colour to reach 4.5:1 against the backgrounds
it sits on, and to fail the checks when a change breaks one; D4's table missed this pair.

Options:

- Recommended: add `error add mod del move` to D4's `accentSoft` class in `scripts/theme-copies.mjs`, one test, and the
  D4 wording in ADR 0024 if it states the table. Today's values pass, so no colour changes.
- Keep D4 as approved and note the gap in the Parking lot.

Status: decided 2026-12-21: add them to the check (user picked the recommendation); plan.md D4 reworded and Task 7
added. Confirmed at Decide 2026-12-21.

## Walkthrough

| goal                                                                                | plan task | file:line                                                                                | test                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 spec, plan and gate pages use the theme in both modes, load nothing from outside | 1, 2, 3   | `plugins/flows/skills/diagrams/scripts/render.mjs:244`, `gate-page.mjs:524` (`ROOT_CSS`) | `render.test.mjs:521` and `:527`, `gate-page.test.mjs:659` and `:665`, the existing "loads nothing from outside" test                                                                     |
| R2 Mermaid matches the theme per mode                                               | 2         | `render.mjs:327-347` (`vars`, `dropShadow: 'none'`, `darkMode`)                          | `render.test.mjs:537`                                                                                                                                                                     |
| R3 every pair reaches its ratio; a breaking change fails naming pair and ratio      | 1, 7      | `scripts/theme-copies.mjs:15` (`FLOORS`), `scripts/check-repo.mjs:114-118`               | `scripts/theme-copies.test.mjs:25`, `:29`, `:39`, `:49`                                                                                                                                   |
| R4 changed in one place; a stale copy fails and says how to update                  | 1         | `scripts/theme-copies.mjs:118` (`staleCopies`), `check-repo.mjs:118`                     | `theme-copies.test.mjs:90` (stale, CRLF not), `:59` (bad files); measured end to end by the final reviewer (one theme edit changed only the three copies, 107 focused tests still passed) |
| R5 login page uses the theme, all inline, CSP unchanged                             | 1, 5      | `tools/http-runner/src/login_page.rs:25`, `:479`                                         | `tools/http-runner/tests/login_page.rs:162`                                                                                                                                               |
| R6 Cobalt only where it should catch the eye; marks have their own colours          | 2, 3      | `render.mjs` `.cmap .tab.on`/`.file.on`, `gate-page.mjs:804` (`mk('ahs', '--accent')`)   | `render.test.mjs:559`, `gate-page.test.mjs:678`                                                                                                                                           |
| R7 BPMN pictures in the theme's light colours, same shapes, names kept              | 1, 4      | `plugins/default/skills/bpmn/scripts/convert.mjs:3`, `:26`; `picture.mjs:134-136`        | `convert.test.mjs:181`, `:311`; `draw.test.mjs` red step; before/after pictures compared in Task 4                                                                                        |
| R8 installer: frame and pointer blue, headings uncoloured, `NO_COLOR` as today      | 6         | `tools/installer/ui/view.ts:42`, `:173`, `:245`; `install.ts:74`                         | `view.test.ts:121`; `NO_COLOR` has no new test: `paint` (`view.ts:41`) is untouched, as the plan's must-not-change row says                                                               |
| R9 a new part gets its copy from the same file and check                            | 1         | `scripts/theme-copies.mjs` `expectedCopies`                                              | `theme-copies.test.mjs:72`                                                                                                                                                                |

## Review

/review-code branch, inline ([audit](../../audits/2026-12-21-review-branch-shared-theme.md)). Verdict: 1 to fix before
merge. 9 lenses and one verifier; 5 findings (1 fix before merge, 4 worth doing), 4 dropped, 3 settled by recorded
decisions. Picks 1-4 fixed in 70bbc5e (`hex` → `checkHex`, a table-driven test of every contrast floor, one
merged `FLOORS` row, `BPMN` → `BPMN_COLOURS`); the fix check passed all four. Finding 5 left (plausible only).

## Learned

/learn, 2026-12-21, three entries, each written here:

- AGENTS.md **Traps**: on a machine whose only browser is `WEB_MCP_CHROME` (Nix), put it on PATH before `npm test` or a
  commit, or `draw.test.mjs` "a broken browser" fails (the baseline failure of this run).
- `docs/solutions/headless-chromium-dark-mode-screenshot-stays-light.md`: `--force-dark-mode` doesn't switch
  `prefers-color-scheme`; set it with `Emulation.setEmulatedMedia` (cost two builders a retry).
- Memory `no-git-identity-on-this-machine`: commits here need `git -c user.name/user.email`; git config left alone.

## Run verdict

Worked as a whole: yes; clean: yes (the baseline's one red Node test, `draw.test.mjs` "a broken browser", was this
machine's PATH and passes with chromium on PATH; one review fix round each for Task 2, the final review and
/review-code, none failing its check). By Decide's rules, 2026-12-21.
