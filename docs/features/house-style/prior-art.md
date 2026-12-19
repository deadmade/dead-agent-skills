# House style for generated HTML: prior art

Source check (2026-12-16, live pages): 24 confirmed, 4 not supported as worded (corrected below), 0 could not be opened.

Gaps: GOV.UK typography page returned 404, so GOV.UK/USWDS are not covered. The BDA guide PDF returned 403; I read a university copy and Dyslexia Scotland's guide instead. I found no ADHD-specific reading study, only W3C's cognitive-accessibility note. Font licences (OFL) were not checked at a primary source. Simple.css and Tufte CSS: README only, CSS not read; that they are classless and themed by variables is unverified. Anthropic's `web-artifacts-builder` and the `themes/` files were not fetched. The DTCG draft calls itself non-authoritative.

## Approaches

### A. Token file that agents read (DESIGN.md, brand-guidelines, theme-factory)

- Shape: one Markdown file with hex values, font names and rationale; the agent writes the CSS itself.
- Used by: Google's DESIGN.md, Anthropic's skills, Atlassian (tested).
- Good at: freehand agent pages; portable across harnesses; has a linter.
- Costs: every page re-implements the values, so drift is possible [inferred]. Atlassian measured about 92% more tokens for DESIGN.md as sole context than for its MCP server, on one log-in screen, and says this is not conclusive [source].
- Bad fit: script-built pages, unless a script generates their CSS from the same file [inferred]. The CLI exports CSS only as a Tailwind v4 `@theme` block, so plain CSS needs our own generator.

### B. Classless stylesheet driven by CSS custom properties (Pico, Simple.css, Tufte CSS)

- Shape: one CSS file styles bare semantic HTML; you theme by overriding variables.
- Used by: Pico, Simple.css, Tufte CSS.
- Good at: both producers. Scripts and agents emit plain `<main>`, `<h1>`, `<table>` with no class names to forget [inferred].
- Costs: Pico defines dark colours twice, only because it also has a forced dark toggle [source]. The CSS has to be inlined into each single-file page, since Pico and Tufte CSS ship as linked files [source]. Tufte CSS excludes print [source] and needs its own font folder.
- Bad fit: rich components (gate panels, diagrams) need classes anyway [inferred].

### C. Steering skill (frontend-design, avoid-ai-design)

- Shape: prose rules naming the generic defaults to avoid.
- Good at: stopping "AI-looking" output. Weak at consistency on its own: frontend-design aims for a distinctive look per brief [inferred], but follows a visual direction the brief pins down. avoid-ai-design also ships a Node scanner usable as a CI gate.
- Bad fit: as the only source of a house style, since it holds no values of ours [inferred].

A and B combine well: tokens in one source, generated into CSS, plus a short prose rules file [inferred].

## Implementations

1. **DESIGN.md.** YAML tokens plus prose sections in a fixed order. The CLI has `lint`, `diff` and `export` (`--format css-tailwind`, `--format dtcg`). Lint checks broken token references and WCAG AA contrast of component pairs (contrast only as a warning). Status is `alpha`. [Spec and CLI](https://github.com/google-labs-code/design.md) (sections "The Format", "Linting Rules"). Decision that matters: tokens are normative and prose explains them, so a script can export CSS from the same file an agent reads.
2. **Anthropic brand-guidelines.** Names 4 neutrals, 3 accents, a heading font and a body font with Arial/Georgia fallbacks. It says it "works with existing system fonts". [SKILL.md](https://github.com/anthropics/skills/blob/main/skills/brand-guidelines/SKILL.md), sections "Colors", "Typography", "Technical Details". It says it applies to any artifact, but ships no HTML or CSS.
3. **Anthropic theme-factory.** Ten fixed themes. The user must pick one, and the agent reads that theme's file. [SKILL.md](https://github.com/anthropics/skills/blob/main/skills/theme-factory/SKILL.md), "Usage Instructions". It requires a human choice step and does not fit unattended runs [inferred].
4. **Pico CSS.** Full variable list with a `--pico-` prefix, 1.5 line height, a system font stack, and a classless build. [css-variables](https://picocss.com/docs/css-variables), [classless](https://picocss.com/docs/classless). Decision: `body > header/main/footer` become containers, so unstyled structure still looks right.
5. **Tufte CSS.** Single stylesheet; maintainers state print and JS are out of scope and the project is feature-complete. [README](https://github.com/edwardtufte/tufte-css), "Project Scope and Status".
6. **Anthropic frontend-design.** Lists the generated-page tells to avoid: cream with terracotta (near #D97757), identical rounded cards, tracked caps eyebrows, middle-dot meta strings, a "→" on links. It also says to plan 4-6 named hex colours before building. [SKILL.md](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), "Process". Note that brand-guidelines uses #d97757 as its accent while this skill names it as a tell.

## Standards that constrain the design

- **Contrast:** 4.5:1 body, 3:1 large text. Brand guidelines do not exempt text, only logos. [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), "Intent". A soft grey caption or an orange accent used as text can fail [inferred].
- **Text spacing:** content must survive line height 1.5, paragraph spacing 2x, letter spacing 0.12em and word spacing 0.16em, so no fixed-height text boxes. [WCAG 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), "Success Criterion".
- **Line length and justification:** An AAA criterion asks that readers can get 80 characters or fewer, no justification and line spacing 1.5; it does not require a page to use those values. [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html), "Success Criterion". Dyslexia Scotland suggests 50-75 characters, with shorter lines helping dyslexic readers. [formats.pdf](https://dyslexiascotland.org.uk/wp-content/uploads/2025/09/formats.pdf), "Line length".
- **Readers with ADHD:** the W3C cognitive note says chunk text, put the purpose first in each paragraph, split paragraphs over about 50 words, use lists for 3+ items, and group with borders or shading. It is a Working Group Note, not a study. [COGA](https://www.w3.org/TR/coga-usable/), section 4.4.5.4 and the "structure" pattern.
- **Dark mode:** `light-dark()` needs `color-scheme: light dark` on `:root`, and one declaration covers both. [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark), "Description".
- **Print:** `@media print` and `@page` control print pages. [MDN Printing](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing).
- **Embedded fonts:** base64 adds about 33% (a vendor tool page, not a standard). A blog says to keep embedded fonts to a few KB, subset them, and settle the licence. [fontsconverter](https://fontsconverter.com/tools/base64-encoder), [Type Project blog](https://staffblog.typeproject.com/en/4710). System stacks (Pico's list above) cost nothing; this brief already requires them.

## Pitfalls

- Style guides written only for humans do not constrain agents; screenshots lead to near-miss colours. [md-design.io](https://www.md-design.io/learn/ai-ui-consistency) (vendor blog, "What doesn't fix it").
- Vague names ("our brand colour is orange") lose to exact values. [mydesignmd](https://www.mydesignmd.com/design-tokens-for-ai-coding-agents) (vendor blog, "Common mistake").
- Given DESIGN.md as context, Atlassian's agents tended to recreate components rather than reuse existing ones. They pair guidance with lint rules, which cost no tokens. [Atlassian](https://www.atlassian.com/blog/how-we-build/atlassians-design-md-is-here-what-we-learned-testing-portable-design-context-in-practice), "Limitation #3". They never compare the two.
- "Tasteful" defaults become tells too (cream and terracotta). [avoid-ai-design](https://github.com/funboy322/avoid-ai-design) (third-party repo README).
- Copies of tokens in plugins that cannot import each other will drift unless a build step or test compares them. I found no source on this exact case [inferred].
