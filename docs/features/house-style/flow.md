---
flow: feature
phase: grill
now: 'Waiting for you: grill round 1, five questions (when the cat appears, diagrams offline, published pages, the gate page, what is not a document).'
---

# House style for generated HTML documents: flow

## Request

> Hey, would it be possible to draft a beautiful coorporate design for myself and my skills (so essentialy the documents that are created with html have always the same style and are great and also easiy to read etc

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (source-checked)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (Design section only until Gate 1)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec and Design section approved:
- Gate 2, plan approved:

## Skipped

## Grounding

Read at 596e8230.

- Two scripts of ours build HTML documents, each with its own look (_verified_): the diagrams page
  (`plugins/flows/skills/diagrams/scripts/render.mjs`, `THEME` at line 18, warm paper, blue links) and the gate page
  (`gate-page.mjs`, `CSS` at line 521, cool grey, amber accent, the gate-v7 look).
- A third page is a form, not a document: http-runner's login page (`tools/http-runner/src/login_page.rs:478`), in
  Rust, under a strict CSP, with its own colours.
- A vendored skill also writes HTML: `improve-codebase-architecture` (Tailwind from a CDN), run by /review-code's `all` scope
  (`review-code/references/harden-all.md:25`). Its `HTML-REPORT.md` can't be edited; an override is possible.
- mattpocock `teach` writes HTML lessons, but /understand overrides that away, so no flow produces them.
- Nothing tells an agent how to style an HTML page it writes by itself, in any project. The only always-loaded text is
  `plugins/default/rules.md`.
- Fixed constraints: the gate page loads no web font, CDN or npm package (`tests/gate-page.test.mjs:443`); the diagrams page links no
  web font (`tests/render.test.mjs:534`). Plugins can't import from each other.
- The user's recorded taste, from [design-feature's flow.md](../design-feature/flow.md) (2026-12-01): locked gate-v7
  ("lets lock this design in"). Wanted: clean, refined, full width, overview first. Rejected: half-empty width, hard
  navigation, two tables of contents, long pages, anything that overwhelms.
- The hallmark design plugin was removed in #211. No logo or brand file exists.

## Prior art

Source check: 24 confirmed, 4 not supported as worded (corrected), 0 could not be opened.

- Three shapes: a token file agents read (DESIGN.md), a stylesheet on plain HTML (Pico), a steering skill (frontend-design).
- Token file plus generated CSS plus short rules looks like the best fit, but no source shows that combination (_inferred_).
- No source compares an automatic check with written guidance; Atlassian pairs them.
- No ADHD-specific reading study was found; W3C's cognitive-accessibility note is the nearest.

## Findings

Builder check (2026-12-16): seven questions. Answered by the picks: the look itself, skill plus rule instead of a hook (D6), the
gate page's layout wins over the "In short" box. Minor, my call: `teach` is overridden by /understand. Asked in the grill: D7 to D11.

- Mermaid's browser file is 5.8 MB (measured, 12.4.1), so storing it in every document is costly.
- claude.ai pages accept letters stored in the file, block most outside sources, and set `data-theme` for light and dark
  (verified against the artifacts guide). The style file must follow that setting too.

## Options

The user on why (2026-12-16): "mainly so every document I create has the same style and not 10 different styles and is
always nice and cosy and easy to read".

### How the style reaches every document

Picked: B, one style file plus a wrapper: agents write only content, a script adds the style, one global rule points to it
(2026-12-16).

- A, only the two script-built pages share a style file (smallest): pages agents write stay mixed.
- B, style file, a skill with a wrapper script, the vendored architecture report included (recommended, picked).
- C, a written style guide agents follow: each page recreates the style, so pages can drift.

Left out: http-runner's login page (a form, not a document); documents that already exist.

### The look

Mockups: [looks.html](mocks/looks.html), built by [build.mjs](mocks/build.mjs) (throwaway). Looked at all three at 1300 px,
Linen at 728 px, Plaster dark at 390 px. Lowest text contrast in any look is 5.14:1 (measured).

- Linen (recommended): Literata, moss green, section names beside the text.
- Plaster: Nunito, berry, soft rounded boxes, the short version beside the text; leaves the right side empty further down.
- Honey: system fonts, the gate-v7 layout warmed, amber.

For the build: a wide diagram is unreadably small at phone width. Linen and Plaster need an embedded font (about 52 KB and 39 KB before
encoding), which two tests forbid today.

Round 2 (the user: "im not sure, Honey feels a bit better. Could you give me pls more ideas"):
[looks-2.html](mocks/looks-2.html), built by [build2.mjs](mocks/build2.mjs). Looked at Walnut, Inkwell, Hearth and Desk at 1300 px and
Walnut dark at 728 px. All keep Honey's section names on the left. Lowest text contrast 4.99:1 (measured; Walnut's title band not included).

- Honey: round 1's, for comparison.
- Walnut: Honey with a dark brown title band; system fonts.
- Inkwell: Literata headings, system text, ink blue.
- Hearth (recommended): Atkinson Hyperlegible Next (34 KB), the short version in a honey-coloured box.
- Desk: Figtree (20 KB), one sheet of paper on sage green.

Round 3 (the user on round 2: "idk, all these feel like boring ofice depresso stuff. sry"): beige and office layouts are out.
[looks-3.html](mocks/looks-3.html), built by [build3.mjs](mocks/build3.mjs): Campfire, Window at dusk (recommended), Record sleeve, Comic;
each with a drawn, gently moving header. One mode each so far, no light and dark pair. Four fonts under the OFL.
The header must not slow a reader down: at real use it can be smaller on long or dense documents (open).

Round 4 (the user on round 3: "its a bit too much for me. The style is nice and well made but I think you overshot it a bit"): the
middle. [looks-4.html](mocks/looks-4.html), built by [build4.mjs](mocks/build4.mjs): plain pages, one small drawing on the header line,
one accent colour, light and dark each. Cat and mug (recommended), Rooftops, Small campfire. Bricolage Grotesque and
Figtree (61 KB together). Lowest text contrast 4.82:1 (measured).

The user on round 4: "the thing is im not sure if this style just gets tired really fast after a few documents". Picked (2026-12-16,
"yeah I think you are right"): colours, letters and layout everywhere; no drawing on everyday documents; the cat only on rare occasions,
such as a finished big project (which occasions exactly: open, for the grill).

Round 5: [looks-5.html](mocks/looks-5.html), built by [build5.mjs](mocks/build5.mjs): the picked direction on a plan, a review report and an
explanation, with slightly calmer plum backgrounds than round 4. Approved (2026-12-16, "I like that :)"). Lowest text contrast 5.20:1 in light,
5.82:1 in dark (measured). Phone width not looked at.

## Plan review

## Tasks

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
