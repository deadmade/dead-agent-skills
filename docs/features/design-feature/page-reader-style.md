# Style rules behind visual-explainer's look, and which ones a renderer can enforce

**Citation key.** `U/` is `plugins/visual-explainer/` at pin 916b2121 and `EX` is `examples/replay-job-queue.html` (200 lines, 18,979 B). `RM` is `README.md` (555 lines). `OURS` is `plugins/flows/skills/diagrams/scripts/render.mjs` in the worktree.

**What I read.**

- Assigned files: `SKILL.md` (92 lines, 8,767 B), `references/style-guide.md` (74, 7,574 B), `plans.md` (113, 7,163 B), `themes.md` (35, 3,763 B), `kit.md` (94, 6,958 B), the example page and the README.
- Extra files, read to get real token values and what upstream already enforces: `kit/kit.css` (339 lines, 27,387 B), `plan/plan.css` (311, 27,868 B), `templates/plan.html` (149), `plan/render.mjs` (558) and `kit/render.mjs` (294), `kit/mermaid.css` (21), and the function outline of `kit/kit.js` (8,476 B).
- Not read: `motion.md`, `diagrams.md`, `extras.md`, `machines.md`, `flow.mjs`, `tags.mjs`, `look.mjs`, `plan.js`, `reply.js`, `pele.mjs`. I did not view `banner.png` or `replay.gif`.

## 1. What makes the pages look good

Their look comes from a small closed set of values, plus a figure-first rule. It does not come from decoration.

**Quiet ground, one signal**

- "About 90% of the page is neutral. The accent marks only what the reader must look at now" (`U/references/style-guide.md:18`).
- "One accent, on 10% of the screen or less; `ok warn risk info` only mean status" (`U/references/style-guide.md:70`).
- `is-key` gives one node a halo (`U/kit/kit.css:164`) and `is-hot` gives one path a glow (`U/kit/kit.css:171`). The guide says "one key node, one hot path" (`U/references/style-guide.md:21`).

**Closed token set** (`U/kit/kit.css:6-12`)

- Type steps: `--t-label .75rem`, `--t-small .875rem`, `--t-body 1rem`, `--t-lead 1.25rem`, `--t-h2 1.625rem`, `--t-h1 clamp(2.25rem,5.5vw,4rem)`.
- Root size is 17px (`kit.css:91`), so label is about 12.75px, body 17px, lead 21px, h2 27.6px and h1 38–68px.
- Spacing is `--s-1`…`--s-8`, from .25rem to 4.5rem. Radii are only `--r-1 4px` and `--r-2 10px`.
- Rules for your own CSS: "uses only the kit's steps" (`U/references/style-guide.md:66`). "Nothing else is rounded" (`:69`).
- Spacing guide: `s-2`–`s-4` inside a component, `s-5`–`s-6` between components, `s-8` between sections (`:68`).

**Fonts and mono chrome**

- Default (Instrument) pairs Geist with Geist Mono (`kit.css:20-21`). Blueprint uses IBM Plex Sans and Plex Mono (`plan.css:10-11`).
- All chrome is mono at 12.75px: eyebrow (600, uppercase, `.08em`, accent, with a 1.25rem × 2px rule before it; `kit.css:112-113`), `.ve-label` (`:114`), `.meta` (`:118`), chip (`:295`) and table head (`:305`). Content is in the sans.
- `h1`: line-height 1.05, letter-spacing `-.035em`, `text-wrap: balance`, `max-width: 16ch` (`kit.css:102`). Plan page: 20ch (`plan.css:36`).
- `h1 .num` colours the key number in the accent (`kit.css:103`; example `EX:52`).
- `.lead`: 1.25rem, `--text-dim`, max 44ch, with one `<b>` key phrase in full text colour (`kit.css:116-117`).
- Numerals: "`tabular-nums` in tables, KPIs… number columns right-aligned", with `5.6k`, `−86%`, no-break space before a unit (`style-guide.md:27-28`).
- Never: "Inter, Roboto, Arial, or system-ui as the only font; violet or fuchsia Tailwind accents; neon; glassmorphism; gradient text, backgrounds, or blobs; clip-art, mascots, or emoji markers; centered everything; an accent bar on a rounded card; `01/02/03` when order does not matter" (`U/SKILL.md:73`).

**Colour tokens and dark mode** (`kit.css:15-33`, Instrument)

|       | bg        | surface   | border    | border-bright | text      | text-dim  | accent    |
| ----- | --------- | --------- | --------- | ------------- | --------- | --------- | --------- |
| dark  | `#0b0d0c` | `#121614` | `#1f2522` | `#5e6662`     | `#e6ebe8` | `#919d97` | `#f2a93b` |
| light | `#f4f5f3` | `#ffffff` | `#dfe3e0` | `#888e8b`     | `#121614` | `#545e59` | `#955700` |

- Blueprint (the plan page, `plan.css:5-8` and `:17-24`): dark `#0d1520` / `#132031` / accent `#ffb547`. Light `#f2f6fa` / `#ffffff` / accent `#a34700`.
- Dark mode comes only from `prefers-color-scheme` (`kit.css:25`, `plan.css:17`). There is no toggle unless themes are requested (`themes.md:3`).
- The accent is darker in light mode so text reaches 4.5:1 (`style-guide.md:56`, `themes.md:7`). "`--border-bright` (3:1) carries meaningful outlines, `--border` only decorative rules" (`style-guide.md:14`).
- Status is never colour alone: chip glyphs are a circle for ok and a triangle for warn (`kit.css:295-299`). SKILL rule: "Encode state in form: shape, position, and pattern, plus color" (`SKILL.md:33`).
- Print pins the light values (`kit.css:322-323`).
- Palettes: a theme is "one fixed palette, not a light/dark pair" (`themes.md:3`); tokens are columns in the table at `themes.md:9-21`. The picker is opt-in (`RM:503`).

**Layout grid and measure**

- `main { max-width: 64rem; display: grid; gap: var(--s-8) }` (`kit.css:96`). Plan page: 64rem, becoming 78rem at ≥80rem, with `7fr / 5fr` columns and the hero sticky beside the claim tree (`plan.css:49-58`).
- Style-guide grid: "12 columns; text about 8, figures 12, section labels and side notes 3. Every left edge on a column line… Center only a single number or a title slide" (`style-guide.md:33`).
- Section opener `.sec-head`: a 1px top hairline, a mono label in columns 1–3 and the h2 in 4–12 (`3fr 9fr` at ≥52rem, `kit.css:106-107`). The guide says use "one kind per page" (`style-guide.md:35`).
- Measure: 65ch on a section's `p/ul/ol` (`kit.css:124`), 65ch on `figcaption` (`:156`), side notes 40–50ch (`style-guide.md:26`).
- Proximity: "space above a heading is 2–3× the space below it" (`style-guide.md:36`). Rhythm: "wide figure → number strip → small multiples → short text. Never three identical blocks in a row" (`:37`).

**Hairlines vs cards**

- "Space first, a hairline second, a frame last. No card inside a card" (`style-guide.md:38`).
- Instrument register: "Cells split by hairlines, not floating cards" (`:9`). The KPI strip is one frame whose cells are separated by a 1px `gap` over a `--border` background (`kit.css:268-269`). Tables carry row rules only (`kit.css:301-307`).
- Callout: "surface, `r-2`, padding `s-4`, a status chip as its title. No colored side bar" (`style-guide.md:72`).
- The only routinely framed element is the figure `.frame`, which sits on a faint dot-grid "stage" so nodes read as objects placed on it (`kit.css:154-155`). Blueprint uses a 24px line grid (`kit.css:42`).

**Figure rules** (the core of the look)

- One claim per figure; `<figcaption>` states it in one sentence (`SKILL.md:28`). "Figures lead, words label… A sentence that describes the picture becomes a label in it" (`:29`).
- "Draw the mechanism, not the name. Every arrow gets a verb" (`:31`). "Draw the difference" (`:32`). "Every number gets a picture" (`:34`). "Cases become small multiples" (`:35`). "Give every fact a place in a figure before it becomes a sentence" (`:36`).
- Data-ink: "No chart borders, plot backgrounds, heavy gridlines, or 3D bars" (`style-guide.md:43`). Labels sit on the data, horizontal, with the unit (`:46`). Bars start at zero and are sorted by value (`:48`).
- Line weights: "1 for structure, 1.5–1.75 for data and outlines, 2.5–3 for the signal" (`:49`). Edges are 1.75px, hot 2.75px (`kit.css:170-171`).
- Nodes are typed. In the example each carries a mono uppercase kind (`fact`, `decision`, `state`, `effect`), then a name, then a dim sub-line (`EX:95-97`; CSS `kit.css:167`). Absent items are dashed (`EX:18`, `EX:126`).
- Captions: `<figcaption><span class="fig-n">Fig. 1</span>One sentence…` (`EX:189`, `kit.md:25`). The renderer numbers an empty `.fig-n` itself and links `<a href="#id">` to `Fig. N` (`kit.md:37`).
- Numbered callouts: Blueprint has "Numbered callouts ① ② on the drawing" (`style-guide.md:10`). They are 11-radius circles with an accent stroke (`kit.css:209`; `EX:152-160` has nine). On the plan page the hero's ①②③ are the level-1 claims (`plans.md:22`), shown as 1.75rem circles that fill with the accent when lit (`plan.css:109-111`).
- Linked highlighting: hovering a `data-ref` part lights its term and the matching claim (`style-guide.md:19`, `kit.css:226-237`, `kit.js:5-6`).
- Motion: only `transform`, `opacity` and `stroke-dashoffset` (`style-guide.md:71`). "Under reduced motion, show the final state" (`:21`; `kit.css:320`).

**First viewport is the answer**

- "First viewport = the answer: the main idea as a picture plus one sentence… No decorative hero" (`SKILL.md:30`).
- Plan page anatomy (`plans.md:17-22`): header (eyebrow, h1 of 3–7 words, one-sentence lead, diff stat plus file map, the user's own words), then the hero figure, then the claim tree.
- The example follows it: eyebrow, h1 that is the takeaway ("A timeout costs one job 2 s, not the whole queue", `EX:6`, `EX:52`), a 2-sentence lead with one bold phrase (`EX:53`), meta, then the figure (`EX:57`). It ends with a visible `Sources` section (`EX:192-195`). Sources stay visible: "readers check them without hunting for a toggle" (`kit.css:313`).
- Each step caption in the example is one sentence plus a code citation, for example `(admit.ts:14)` (`EX:175-182`).
- Two other layout rules: `header + figure` has a tightened gap (`kit.css:99`), and section nav appears only for 4+ sections (`SKILL.md:79`).

**What the README shows.** Only the banner (`RM:2`), the replay GIF (`RM:29`, a stepper on the example page) and two video links (`RM:19`, `RM:490`). The only prose description of the look is `RM:538`: "Pages are figure-first… Terms in the text and parts of the figure light up together on hover. Diagrams are hand-drawn inline SVG… Mermaid is used only when you ask for it. Tables carry status chips, metrics get bars and sparklines, and prose follows a Simplified Technical English style."

## 2. Density limits (documented number vs what upstream actually enforces)

| Limit                | Documented                                                           | Enforced by upstream renderer                                                |
| -------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Claim length         | "about 12 words" (`plans.md:48`)                                     | warn above 16 words (`U/plan/render.mjs:141`)                                |
| Level-1 claims       | 2–5 (`plans.md:21`)                                                  | warn above 5 (`render.mjs:128`)                                              |
| Children / depth     | 5 children, 3 levels (`plans.md:48`)                                 | warn above either (`render.mjs:147-148`)                                     |
| Decisions            | 2–5 (`plans.md:97`)                                                  | warn only above 6 (`render.mjs:160`)                                         |
| h1                   | 3–7 words (`plans.md:18`)                                            | warn above 8 words or ending in `.!?` (`render.mjs:164`)                     |
| Decision wording     | question ~15 words, option notes ~12 (`plans.md:97`)                 | no                                                                           |
| Sentence / paragraph | "mostly under 20 words… Paragraphs of 1–3 sentences" (`SKILL.md:67`) | no                                                                           |
| Prose per screen     | "About a short paragraph of prose per screen" (`SKILL.md:29`)        | counted and reported, not limited (`kit/render.mjs:42,52`)                   |
| Hero shape           | viewBox near 560×340 (`plans.md:37`)                                 | warn if height/width > 0.72 (`render.mjs:403`)                               |
| Code slice           | 10–25 lines, with line range required (`render.mjs:186,194`)         | warn at more than 40 lines                                                   |
| Call tree / mock     | about 15 rows; mock width ≤ 480 (`plans.md:91`)                      | warn above 18 rows (`render.mjs:279`) and width above 640 (`render.mjs:286`) |
| Chart text           | bar labels ≤ 9 chars, values ≤ 6 (`kit.md:70`)                       | render error                                                                 |
| Arrow label          | about 12 chars (`kit.md:90`)                                         | no                                                                           |
| Rendered label size  | ≥ 12px (`kit.css:160`)                                               | Mermaid font loop (`kit/render.mjs:120-124`)                                 |

## 3. Rules a renderer can enforce mechanically from spec/plan Markdown

**A. Upstream already does these** (from tags, not Markdown): `<h1>` is a short non-sentence; every claim is a sentence of at most 16 words and ends in `.?!`; each claim has at most one exhibit and no claim has none; counts of children, levels and decisions; the decision comes after the exhibit; an `aux="scope"` ("not changing") claim exists (`render.mjs:132`); the hero exists and every top claim has a part in it (`:397-401`); cited `path:line` exists (`:156,260`); secrets are scanned in code excerpts (`:189`); figures without a caption are counted and reported in the `Page:` line (`kit/render.mjs:34-52`), a checklist item rather than an error (`SKILL.md:89`); every SVG and Mermaid block needs `aria-label` (`kit/render.mjs:118,149`); unclosed tags are an error (`:159`).

**B. We could enforce from spec.md/plan.md.** Our checker already caps flowcharts at 8 nodes and sequence diagrams at 6 participants, and flags orphan nodes (`check.mjs:19-20,327-330`).

1. First `# h1` has 8 words or fewer and no terminal punctuation.
2. Every ` ```mermaid ` and ` ```files ` block has a caption. This needs a Markdown convention, such as a one-line caption after the fence, which I propose and have not verified against `docs/features/design-feature/`. A missing caption is an error. The same text feeds `aria-label` and the auto `Fig. N`.
3. Lead: the first paragraph after the h1 is a single sentence of 25 words or fewer.
4. Paragraph of more than 3 sentences, or a sentence of more than 20 words: warn.
5. Prose words per h2 section above a threshold: warn. The number is ours to choose, since upstream only reports it. Also warn when words before the first figure exceed a threshold (the "first viewport" rule).
6. Mermaid edges without a label: warn. Edge labels over about 12 characters: warn (we can read the parser output).
7. Decision count of 2–5, once a "Decisions" section convention exists. Claim length of 16 words or fewer and 5 children at most, if plan claims get a list structure.
8. Emoji or `01/02/03` markers in headings and bullets: warn (`SKILL.md:73`).
9. A `Sources` or evidence section is present. `inferred` and `guess` markers in the text are styled by the renderer, as upstream does with a dashed warn underline (`plan.css:117`).
10. By construction (typography the renderer applies, not checks): curly quotes, dashes and no-break space before units (`style-guide.md:28`); tabular numerals; automatic section nav at 4 or more h2 (`SKILL.md:79`); `Fig. N`; hairline openers; the 65ch measure; tables rendered as `.ve-table`.

**C. Depends on the author, so it can only be reviewed:**

- Whether a claim can be false, and whether it is the real takeaway ("headings state the takeaway", `SKILL.md:67`).
- Whether a figure draws the mechanism rather than the name, the difference, or every number.
- Whether each arrow verb is right.
- Whether plan claims are split by behavior, not by file or layer (`plans.md:47`).
- Whether the decisions are real forks that change what gets built (`plans.md:97`).
- Whether "inferred" is marked honestly.
- Whether a picture earns its place (our own rule, `SKILL.md:28` in `diagrams`).
- STE wording.

## 4. Flags for the decision (the user's scope: HTML, CSS, client JS, templates, style rules only)

1. **Font conflict.** `OURS:19` puts `system-ui` first, which upstream lists under Never (`U/SKILL.md:73`). Upstream does not embed fonts. It adds a Google Fonts `<link>` (`U/kit/render.mjs:178-180`), and its fallback is `'Segoe UI', sans-serif` (`kit.css:20`). A self-contained gate page would need a self-hosted or embedded font. I have not tested size or licence.
2. **Mermaid is the big gap.** Upstream avoids Mermaid by default (`SKILL.md:63`). When Mermaid is used, a render-time node script draws it to static inline SVG with vendored `kit/vendor/pele.mjs` (677,817 B, `PELE-LICENSE`; `kit/render.mjs:110-135`, `RM:551`). `kit/mermaid.css:9-14` maps Pele variables onto the kit tokens. We load Mermaid 12.3.0 from jsDelivr in the browser (`OURS:12`).
   - Pele is node-side JS, outside the stated scope.
   - Staying with browser Mermaid means restyling through `themeVariables` and CSS.
   - [inferred] That will look like tidy diagrams, not like their typed-node SVG. I did not render it to compare.
3. **Their hand-drawn figure vocabulary** (`<ve-flow>`, `<ve-bars>`, `<ve-waffle>`, `<ve-stack>`) is expanded by node `.mjs` (`flow.mjs` 12,497 B, `tags.mjs` 6,635 B). Only the CSS classes (`.ve-n`, `.ve-e`, `.ve-co`, `.kpis`, `.cases`, `.chip`, `.ve-table`, `.frame`) are vendorable under the stated scope. Our renderer would emit that markup itself; `mapHtml` already builds the file map (`OURS:198`).
4. **Not needed under the constraints:** the reply and ask machinery (`kit/reply.js`, 16,281 B; `<ve-ask>`), the stepper and replay, and `plan.js` (21,633 B).
5. **Nothing in the README is a screenshot of the plan page.** The best evidence of the look is `EX` plus the CSS, and I did not render either in a browser.
