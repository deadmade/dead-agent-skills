# Prior art: diagrams follow-ups

Source check: 26 confirmed, 6 not supported (corrected or dropped below), 1 couldn't open (dropped).

Gaps: Selenium/chromedriver stderr handling not researched (only the JS `chrome.js` wrapper was read; it has none). Yeoman's conflicter source and Hygen's docs page would not load (404 / network); Hygen/Plop facts come from third-party pages, labelled below. No project was found that filters CSS inside Mermaid SVGs; two searches for CSS-in-SVG sanitizer precedent timed out. The Mermaid config page opened is the current one, not 12.4.1's; the 12.4.1 `usage.md` was opened.

## A. No remote requests from a Mermaid page

**Facts that constrain it**

- Mermaid's `secure` default list is `secure, securityLevel, startOnLoad, maxTextSize, suppressErrorRendering, maxEdges`; it lists `themeCSS`/`fontFamily` in none of them. https://mermaid.js.org/config/schema-docs/config.html#secure (current docs, not 12.4.1).
- Advisory GHSA-87f9-hvmw-gh4p: `fontFamily`, `themeCSS`, `altFontFamily` in a diagram's `%%{init}%%` inject CSS that escapes scoping. Workaround: put them in `secure`, or use `securityLevel: sandbox`. Fixed in 11.15.0 and 10.9.6. https://github.com/mermaid-js/mermaid/security/advisories/GHSA-87f9-hvmw-gh4p. 12.4.1 is outside the advisory's affected range (up to 11.14.0).
- `strict` only encodes HTML tags in labels and disables clicks (https://raw.githubusercontent.com/mermaid-js/mermaid/mermaid%4012.4.1/packages/mermaid/src/docs/config/usage.md, "securityLevel"). It says nothing about CSS.
- CSP meta: not supported are `Report-Only`, `report-uri`, `frame-ancestors`, `sandbox`; applies only to content after the meta; later edits to `content` are ignored. https://w3c.github.io/webappsec-csp/#meta-element
- MDN: `img-src`, `font-src`, `style-src` (`-elem`/`-attr`) are fetch directives and `default-src` falls back for them; `form-action` is a navigation directive, listed apart. https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy
- DOMPurify "per default allows CSS" and its source puts `style` in the URI-safe attributes (values not URI-checked) [inferred from source]. https://raw.githubusercontent.com/cure53/DOMPurify/main/README.md, https://raw.githubusercontent.com/cure53/DOMPurify/main/src/purify.ts. jsdom is its server DOM.
- CommonMark fence: a closing fence needs the same character, at least the opening length, up to 3 spaces of indent, only spaces/tabs after; unclosed runs to end of container. https://spec.commonmark.org/0.31.2/#fenced-code-blocks

**Approach A1: lock Mermaid config (`secure` + `securityLevel`)**

- Shape: add `themeCSS`, `fontFamily`, `altFontFamily`, `themeVariables` to `secure`; keep `strict`.
- Used by: the advisory's own workaround.
- Good at: closes the documented user-controlled CSS path at its source, one line.
- Costs: does not cover CSS Mermaid itself emits or `style`/`classDef` lines in the diagram source [inferred].
- Bad fit if: the aim is a guarantee for all url() forms.

**Approach A2: CSP meta element**

- Shape: first element in `<head>`: `default-src 'none'`-style policy plus `form-action 'none'`, `img-src` as needed.
- Used by: MDN's own meta example (`default-src https:`).
- Good at: browser-enforced, covers `@import`, `image-set()`, escapes, presentation attributes, `formaction` without parsing CSS (measured in this run for all but `formaction`, in Chrome 159).
- Costs: CSS `url()` images are governed by `img-src`, as are Markdown `<img>` tags, so the allowed `http/https` Markdown pictures re-open the hole for SVG CSS [inferred]. Cannot use `sandbox`/`frame-ancestors`. Page script and inline `<style>` need nonces/hashes or `'unsafe-inline'`.
- Bad fit if: the Markdown pictures must stay remote and the SVG must not fetch.

**Approach A3: filter each drawn SVG in page script**

- Shape: after render, parse each `<style>`/`style` attr via CSSOM (or regex) and drop rules with `url(`, `@import`, `image-set`; strip presentation attrs and `form`/`formaction`.
- Used by: no project found; DOMPurify hooks (`uponSanitizeAttribute`) are the nearest mechanism (README "Hooks").
- Good at: only way to separate SVG from Markdown images [inferred].
- Costs: a regex misses CSS escapes, and a custom property keeps its raw text [inferred].
- Bad fit if: it is the only layer.

**Approach A4: `securityLevel: sandbox`** (iframes the SVG). Named as a workaround in the advisory. Costs: interactivity, per usage.md. Bad fit for a single static page [inferred].

[inferred] Combine A1 + A3, and A2 only with `img-src` allowing what Markdown needs plus `form-action 'none'`.

## B. Re-checking a plan after partial apply

- **Terraform**: a saved plan is a snapshot; docs say other changes in between can change the effect, so "re-check the final plan". https://developer.hashicorp.com/terraform/cli/commands/plan. `import` blocks map real objects into state. https://developer.hashicorp.com/terraform/language/import. Shape: compare against recorded state, not a path existence check.
- **Thor/Rails `create_file`**: `identical?` compares existing bytes with the rendered content; identical prints `identical`, otherwise `force`/`skip`/`conflict`. https://raw.githubusercontent.com/rails/thor/main/lib/thor/actions/create_file.rb. Shape: content equality decides.
- **Plop/Hygen** (third-party pages): `skipIfExists`, `force`, Hygen `unless_exists`, `skip_if` regex for injection. https://npm-compare.com/hygen,plop,yeoman-generator, https://carloscuesta.me/blog/using-generators-to-improve-developer-productivity (blog). Shape: caller-declared policy per action; marker regex for injections.

Approaches: (1) content-equality (Thor): exact for creates; bad if a user edited a built file [inferred]. (2) State/ledger (Terraform): robust, costs a record to maintain. (3) Declared policy/marker (Plop/Hygen): cheap, but "exists" can't tell ours from a conflict [inferred].

## C. Real reason from Chromium stderr

- **Puppeteer**: keeps last 1000 non-empty lines; on exit rejects with those lines, stdout and stderr merged; then matches known phrases (`Failed to create a ProcessSingleton`, `Missing X server`). https://raw.githubusercontent.com/puppeteer/puppeteer/main/packages/browsers/src/launch.ts, https://raw.githubusercontent.com/puppeteer/puppeteer/main/packages/puppeteer-core/src/node/BrowserLauncher.ts
- **Playwright**: collects recent logs, throws "Failed to launch the browser process.\nBrowser logs:", rewrites per browser (`doRewriteStartupLog`), and defines a fixed message for no X server. https://raw.githubusercontent.com/microsoft/playwright/main/packages/playwright-core/src/server/browserType.ts
- **chrome-launcher**: writes stderr to a file, reads the last 1 MiB, regex for `DevTools listening`, logs that tail on failure. https://raw.githubusercontent.com/GoogleChrome/chrome-launcher/main/src/chrome-launcher.ts

Approaches: (1) dump everything (Puppeteer/chrome-launcher): never wrong, noisy [inferred]. (2) Known-phrase table (Puppeteer, Playwright): clear messages; stale when Chrome's wording changes [inferred]. (3) Success-marker plus tail: bad for `--dump-dom`, which has no marker [inferred]. Puppeteer and chrome-launcher filter no "harmless" ERROR lines by name (Playwright's per-browser rewrite was not opened); a deny-list of noise (D-Bus, GPU, crashpad) is this project's own design [inferred].
