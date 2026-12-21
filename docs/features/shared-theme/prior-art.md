# Prior art: one shared light/dark theme

Source check (2026-12-20, [grounding/source-check.md](grounding/source-check.md)): 35 confirmed / 0 not supported / 0 couldn't open; 10 cite nothing. Three [inferred] claims relabelled below as following only in part, two marked as citing no page.

Gaps: Context7 quota was exhausted, so I used raw docs and source. The live mermaid.js.org theming page describes a newer Mermaid (`auto` theme, `--mermaid-*` colour variables); I used the 12.4.1 tag's docs and grepped the shipped 12.4.1 bundle: no `prefers-color-scheme`, no colour `--mermaid-*`. Found nothing on how GitHub themes Mermaid, or on sharing web tokens with ANSI terminal colours. GitHub's "theme an image is shown to" section did not render. MDN's compat tables were empty (used webstatus). `var()` as a bpmn-js fill is untested.

## 1. Comparable implementations

- **Primer primitives**: DTCG-style JSON5 tokens compiled by Style Dictionary into one CSS file per theme; modes such as high-contrast are "overrides" holding only the changed tokens ([README](https://raw.githubusercontent.com/primer/primitives/main/README.md), "Extending and Overwriting"). Mode picked by `data-color-mode` auto/light/dark ([docs](https://primer.style/product/primitives/), "Theming"). CI runs `npm run check:contrast` on built tokens ([workflow](https://raw.githubusercontent.com/primer/primitives/main/.github/workflows/a11y-contrast.yml)).
- **Radix Colors**: pre-computed 12-step scales, each step with a fixed job; text steps 11/12 are guaranteed APCA Lc 60/90 on step 2 ([scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)). Dark scales are separate files under `.dark` ([usage](https://www.radix-ui.com/colors/docs/overview/usage), "Vanilla CSS"); semantic names are aliases remapped per mode ([aliasing](https://www.radix-ui.com/colors/docs/overview/aliasing), "Mutable aliases").
- **Open Props**: plain CSS properties, also shipped as JSON, JS, Style Dictionary and DTCG-resolver tokens. Themes are `--text-1-light`/`--text-1-dark` pairs plus theme-neutral aliases switched in `@media (prefers-color-scheme)` ([site](https://open-props.style/), "Color 101: Themes"). **Pico CSS** is the minimal case: dark follows the media query, `data-theme` overrides ([docs](https://picocss.com/docs/color-schemes)).
- **DTCG Resolver 2025.10**: a "modifier" holds contexts (light, dark) and a tool takes an input to pick one ([spec](https://www.designtokens.org/TR/2025.10/resolver/)). Style Dictionary v4 supports DTCG but not yet 2025.10 fully ([docs](https://styledictionary.com/info/dtcg/)).
- **mermaid-cli**: `-t dark -b transparent` for a dark PNG; `--cssFile` feeds Mermaid's `themeCSS` ([README](https://raw.githubusercontent.com/mermaid-js/mermaid-cli/master/README.md), "Examples").

## 2. Constraints from the docs at our versions

- **Mermaid 12.4.1**: only `base` is modifiable; the engine "will only recognize hex colors" ([theming.md](https://raw.githubusercontent.com/mermaid-js/mermaid/mermaid%4012.4.1/docs/config/theming.md), "Color and Color Calculation"). `darkMode` changes how derived colours are computed. [`theme-base.js`](https://raw.githubusercontent.com/mermaid-js/mermaid/mermaid%4012.4.1/packages/mermaid/src/themes/theme-base.js) derives `lineColor` from `invert(background)`, so set `background` as well as `darkMode` [inferred from the source]. So `oklch()`, `light-dark()` and `var()` cannot be the base colours Mermaid derives the others from [inferred, partly: `theme-base.js` copies the user's own overrides back after deriving, so the pages don't show a non-hex value set directly on one variable being rejected]; one render per mode.
- **bpmn-js 18.33.1**: `bpmnRenderer` takes `defaultFillColor`, `defaultStrokeColor`, `defaultLabelColor` ([BpmnRenderer.js](https://raw.githubusercontent.com/bpmn-io/bpmn-js/v18.33.1/lib/draw/BpmnRenderer.js), typedef). Fallbacks are `white` and `hsl(225, 10%, 15%)`; a per-element `bioc:fill`/`color:background-color` wins over the default ([BpmnRenderUtil.js](https://raw.githubusercontent.com/bpmn-io/bpmn-js/v18.33.1/lib/draw/BpmnRenderUtil.js), "color access"). Per-department pastels written into the diagram therefore bypass the config [inferred].
- **CSS**: `light-dark()` needs `color-scheme: light dark` ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark), "Description"). Baseline widely available since 2026-11-13: Chrome 123, Firefox 120, Safari 17.5 ([webstatus](https://api.webstatus.dev/v1/features/light-dark)).
- **SVG as `<img>`**: `currentColor` and page variables do not reach it. `prefers-color-scheme` in the SVG's `<style>` works in Chrome and Firefox, not Safari; `light-dark()` in non-inline SVG works in Firefox and Chromium, not Safari ([interop #1058](https://github.com/web-platform-tests/interop/issues/1058)). The embedded SVG follows the parent element's `color-scheme` ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme), "Embedded elements"). GitHub Markdown supports `<picture>` ([docs](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax), "The Picture element").

## 3. Known pitfalls

- Fixed fill and stroke colours tuned for light "look odd" in dark; the bpmn-js issue asks to swap them by mode ([#1962](https://github.com/bpmn-io/bpmn-js/issues/1962)).
- Adjacent graphic parts need 3:1: a pie example passes only after "a darker border" was added ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), "Pie charts"). In dark mode an outline is one way for pastel fills to reach 3:1; darker fills or text labels are others [inferred, partly: WCAG gives the outline as one fix among several].
- Radix guarantees APCA Lc, not WCAG 2 ratios, so check ratios separately [inferred].
- A user reports external SVGs not refreshing when the OS mode changes while the page is open ([Stack Overflow](https://stackoverflow.com/questions/70232559/need-dark-light-mode-change-in-os-to-force-refresh-of-external-svg-files)); the excerpt shows no answer.

## 4. Approaches

**A. Token file, build step, generated outputs** (Primer; Open Props; Style Dictionary with DTCG). A token file builds CSS (the cited pages show only CSS output; Primer's extra modes hold only the tokens that change); a CI contrast check gates it.

- Good at: one source for Node, Rust (`include_str!` of the CSS [inferred, no cited page]) and renderers; drift caught by the build.
- Costs: a build step the repo lacks; Style Dictionary lags the 2025.10 spec [source: docs above].
- Bad fit: a handful of values, where the tool outweighs the data [inferred, no cited page].

**B. Hand-written CSS custom-property file as the source** (Open Props themes; Pico; Radix aliases). Scales and aliases in a `.css` file, `light-dark()` or a media query for modes. Node pages inline it, Rust embeds it.

- Good at: no tooling; browsers resolve modes.
- Costs: Mermaid, bpmn-js and ANSI cannot read it, so each needs a hex copy, and drift returns [inferred, partly: the pages show only that Mermaid can't read a CSS file; bpmn-js passes its config string straight into SVG attributes, `var()` there is untested, and no page covers ANSI].
- Bad fit: when most outputs are not CSS [inferred].

**C. Pictures: one render per mode, or one self-adapting SVG.** Two files in a `<picture>`, or `prefers-color-scheme` rules inside the SVG.

- Good at: pictures that work as files and in READMEs.
- Costs: double rendering, with Mermaid `themeVariables` or bpmn `bpmnRenderer` set per mode. Safari lacks in-SVG media queries [source: interop #1058].
- Bad fit: relying on one SVG for Safari; BPMN fills fixed in the diagram [inferred].
