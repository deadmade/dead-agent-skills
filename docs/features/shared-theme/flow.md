---
flow: feature
phase: execute
now: 'Waiting for you: /implement shared-theme'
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

## Skipped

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

## Rulings

## Parking lot

- `docs/features/diagrams-in-one-place/`: replace its planned `lib/theme.mjs` with a generated theme copy and rewrite
  its R6 and R7 against the theme (D1).

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
