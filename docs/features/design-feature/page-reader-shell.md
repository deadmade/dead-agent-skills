All of this comes from reading the files at the pinned SHA 916b212. I ran nothing, because there is no `node` on PATH. Paths are relative to `plugins/visual-explainer/` ("U/"). Local copies are in `/tmp/claude-1000/-home-deadmade--t3-worktrees-dead-claude-skills-design-feature-30c35d7e1fec6407/abf89298-65ab-439e-b3f1-d0f17484a1a3/scratchpad/ve/`, which may vanish.

## 0. Which files make up the plan page

- A plan page inlines three files verbatim: `plan/plan.css`, `kit/reply.js` and `plan/plan.js` (U/plan/render.mjs:446-447). The only substitution is `</script` becoming `<\/script`. There are no placeholders or tokens in any of them.
- `kit/kit.css`, `kit/kit.js`, `kit/ask.css`, `kit/ask.js` and `kit/mermaid.css` belong to the other page type, the kit page (`templates/page.html`). The plan page never loads them (U/plan/render.mjs:446-447 versus U/kit/render.mjs:173-174).
- `plan.css` repeats the kit's SVG rules itself (U/plan/plan.css:222-269). It also has its own `.ask` and `.chip` rules, so it needs nothing from `kit.css`.
- Sizes in bytes (matches the tree listing and `wc -c`):

| File                                             | Bytes      | Lines    |
| ------------------------------------------------ | ---------- | -------- |
| plan/plan.css                                    | 27,868     | 311      |
| plan/plan.js                                     | 21,633     | 341      |
| kit/reply.js                                     | 16,281     | 229      |
| **Plan bundle** (css + reply.js + plan.js)       | **65,782** |          |
| plan/render.mjs                                  | 41,098     | 558      |
| kit/kit.css                                      | 27,387     | 339      |
| kit/kit.js                                       | 8,476      | 143      |
| kit/ask.css                                      | 1,572      | 16       |
| kit/ask.js                                       | 3,281      | 39       |
| kit/ask.mjs                                      | 4,124      | 51       |
| kit/flow.mjs                                     | 12,497     | 134      |
| kit/files.mjs                                    | 2,537      | 40       |
| kit/html.mjs                                     | 3,950      | 68       |
| kit/tags.mjs                                     | 6,635      | 100      |
| kit/mermaid.css                                  | 1,869      | 21       |
| kit/defs.svg                                     | 831        | 8        |
| templates/plan.html                              | 7,349      | 149      |
| templates/page.html                              | 13,080     | 143      |
| references/plans.md                              | 7,163      | 113      |
| references/kit.md                                | 6,958      | 94       |
| kit/vendor/pele.mjs (render-time Mermaid drawer) | 677,817    | not read |

- `reply.js` also injects about 3,927 bytes of its own CSS at runtime, as `<style data-ve-reply>` (U/kit/reply.js:14-46). That CSS uses the page's tokens.
- The kit set is `kit.css` + `reply.js` + `kit.js` + `defs.svg`, which is 52,975 bytes. `ask.*` and `mermaid.css` are added only when the page has those parts (U/kit/render.mjs:173).

## 1. How plan/render.mjs assembles the page

Authored source is custom tags: `<ve-plan>`, `<ve-claim>`, `<ve-flow>`, `<ve-ask>`, `<ve-files>`, `<ve-why>`, `<ve-revision>`, `<ve-code>`, `<ve-calls>`, `<ve-mock>`. The renderer expands them to plain HTML. The client files never see the `ve-*` tags.

Output skeleton (U/plan/render.mjs:450-484):

```
<!doctype html><html lang>
<head> meta charset, meta viewport, <title>, favicon (data: URI, :456/:504),
       preconnect x2 + Google Fonts <link> (:457-459),
       <style data-ve-plan>plan.css</style>, then the source <head>'s remaining nodes (:463)
<body> DEFS svg (:466)
 <main class="plan-page [no-hero]" data-v="N" [data-send-back]>
  {header}                                  <- source <header>, taken verbatim (:413-416)
  <div class="plan-grid">
    <div class="plan-col">
      <div class="plan-meta"><p class="counts">…</p>{p.progress}<p class="tools"></p></div>
      <section class="plan" aria-label="Plan">{top-level details.claim…}</section>
      {section.done}
    </div>
    [<aside class="plan-hero">{figure.hero}</aside>]     <- DOM order: tree first, hero second
  </div>
  {rest}                                    <- leftover body content, e.g. ve-revision (:419)
 </main>
 <script data-ve-plan>reply.js + "\n" + plan.js</script>
```

- `p.counts` reads "N claims · M decisions · K guesses to check · ~T min". The minutes figure is `max(1, round(proseWords/220 + asks*0.3 + claims*0.15))` (:421-433).
- The `<ve-plan>` wrapper is dropped so a rendered page never looks like a source (:415).
- The DEFS svg holds two things, `marker#ve-ah` and `linearGradient#ve-node` (:507). The CSS depends on both ids: `url(#ve-node)` at plan.css:233 and `url(#ve-ah)` at :243. Without them nodes have no fill and edges have no arrowheads.
- The marker uses `fill="context-stroke"`. I did not check browser support for that [inferred risk].

## 2. DOM the CSS and JS expect (a)

**Header.** `main.plan-page > header` must be a direct child (plan.css:50, :68). Template contents (U/templates/plan.html:11-27):

- `p.eyebrow`, then `h1`, then `p.lead` (with `<b>`).
- The file map `div.files`.
- `details.why`, which is `<summary>Why · N requests</summary>` plus `blockquote.quote` (`p.quote-head` with `span.via`, `<b>` and `span.at`, then `div.quote-body`) (:317-321).
- `plan.js` reads `h1` for the title (:75).

**Hero** (flow.mjs:133 and render.mjs:475). Structure and size:

```
<aside class="plan-hero"><figure class="hero"><div class="frame">
  <svg class="ve-svg" viewBox="x0 y0 w h" role="img" aria-label="…">
     [<rect class="ve-bnd"/><text class="ve-bnd-t"/>]   regions
     <g><path class="ve-e [is-hot|is-async|is-new|is-gone]" data-ref="claim-1 claim-2" d="M…"/>
        <text class="ve-el [l|r]" data-ref x y>label</text> [<text class="ve-x">✕</text>]</g>   edges
     <g class="ve-n [is-key|is-new|is-gone|…]" data-ref="claim-1" transform="translate(x y)">
        <rect class="sh" width=140 height=64 rx=6/>      (shape="db": <path class="sh"/><ellipse class="sh lid"/>)
        <text x y>Title</text><text class="sub" x y>sub</text></g>                              nodes
     <g class="ve-co" data-ref="claim-N" transform="translate(x+i*26 y)"><circle r="11"/><text>N</text></g>  callouts, last
  </svg></div>
  <figcaption><span class="fig-n">Fig. 1</span>caption</figcaption></figure></aside>
```

- Layout constants are W=140, H=64, GY=56, PAD=16, GX=84 in plan mode (flow.mjs:11,19). So a 3×3 grid gives viewBox about 620×336 [derived]. The renderer warns when height/width exceeds 0.72 (render.mjs:402-403).
- A callout is drawn once per claim, on the first box that names it, at that box's top-left corner (render.mjs:333-334). Edges get no callout.
- The `.hero` selectors that need the figure to carry that class are plan.css:225, :227 and :228.
- `figcaption .fig-n` is hand-typed "Fig. 1" in plans. Only the kit renderer auto-numbers it (U/kit/render.mjs:~30-33).
- If there is no hero, `main` gets the class `no-hero`. No CSS or JS keys on it (grep found only render.mjs:467).

**Sticky hero beside the tree** (plan.css:49-58):

- `.plan-page` is a grid with `max-width: 64rem`.
- `.plan-grid` is one column by default, and `.plan-hero { order: -1 }` puts the hero above the tree.
- At `min-width: 80rem` (about 1280 px in a media query, since media queries use the browser's 16 px root [inferred]):
  - `.plan-page` widens to `78rem`.
  - `.plan-grid` becomes `minmax(0,7fr) minmax(0,5fr)` with `align-items: start`.
  - `.plan-hero` gets `position: sticky; top: var(--s-5)`.
- Sticky needs no ancestor with overflow and needs `align-items: start`.
- The CSS comment says the hero renders at about 460 px wide (:226). `.hero .ve-svg` gets `min-width: 520px` below 80rem and `0` above it (:227-229).

**Claim tree** (render.mjs:361, with `claim-id = "claim-" + no.replace(/\./g,"-")`, or `claim-shared` / `claim-scope`):

```
<details class="claim" id="claim-1-2" data-no="1.2" data-l="2"
         [data-aux="shared|scope"] [data-evidence="guess|inferred"] [data-status="built|changed|dropped"] [data-rev="2"]>
  <summary [data-ref="claim-1.2"]>               <- data-ref only when the claim is numbered (not aux)
    <span class="c-no">1.2</span><span class="c-text">claim sentence html</span>
    <span class="c-meta">chips… <span class="c-asks">N decisions</span></span>
  </summary>
  <div class="c-body">
    [p.c-at] exhibits/asks/ul… [fieldset.guess] [p.c-check] [p.c-status] nested <details class="claim">…
```

- There is no `open` attribute, so every claim starts collapsed. Print opens them all (plan.js:334-337).
- `data-l` levels (plan.css:104-115):
  - Level 1: top border, a 1.75rem circle number, `--t-lead` text. When open it is sticky at `top:0` (:105).
  - Level 2: 500 weight.
  - Level 3 and deeper: small mono, dim.
- Aux claims show "∗" (shared) or "—" (not changing), with a dashed circle (render.mjs:360, plan.css:110).
- The "done when" table is `section.done > table` with `a[href="#claim-1-1"]` links (render.mjs:442).

**Hover-to-light linking** (plan.js:12-25):

- `linked = $$("[data-ref]")` is read once at startup.
- On `pointerenter`/`focus`, every element sharing a space-separated token with the hovered element gets `.is-lit`.
- Every `<svg>` containing `.is-lit` gets `.has-lit`.
- Matching is exact per token: `claim-1` does not match `claim-1.2`.
- The effects are in plan.css:
  - Level-1 number circle fills with the accent (:111).
  - Summary background (:103).
  - Callout circle fills (:260).
  - Unlit paths and node shapes in a `.has-lit` svg drop to opacity .25, and unlit labels go dim (:264-266).
  - Prose `span.ve-ref` gets a dotted underline and highlights (:268-269). The template does not use it in the plan lead [inferred that it works there; the CSS and generic JS support it].
- The link runs both ways: hovering a hero part lights its claim summary.
- Hero parts without `claim=` get no `data-ref` and are never dimmed.
- Svg parts are not keyboard-focusable unless the renderer adds `tabindex`.

**Decision card** (kit/ask.mjs:50):

```
<fieldset class="ask [row]" id="ask-ID" data-ask="ID"><legend class="ask-n">Decision <b>k</b> of N</legend>
 <p class="ask-q">…</p>
 <div class="ask-opts"><label class="opt"><input type=radio|checkbox name="ID" value="V" [checked]
     [data-new|data-changed|data-deleted|data-removes="3.1"]>
   <span class="opt-body"><span class="opt-label">…</span>[<span class="sug">Suggested</span>][<small>note</small>]
   [<span class="opt-cost">+1 new file · <span class="goes">claim 3.1 goes</span></span>]</span></label>…
```

- The `checked` attribute is the default, read before localStorage restore (plan.js:84, :111).
- JS sets `data-state` to `todo | kept | changed | settled | removed` (plan.js:92, :156) and rewrites the legend text (:157).
- `fieldset.ask` must contain a `legend`, a `.ask-q`, and `label .opt-label` inside each `input`'s label, or JS throws (plan.js:96, :101, :157).
- Option attributes `data-new`, `data-changed` and `data-deleted` move the diff stat. `data-removes` strikes claims by adding `.is-removed` (plan.js:141-142, plan.css:118).
- `.ask.row` means all options are 18 characters or fewer with no note, which gives a grid of cards (ask.mjs:37, plan.css:160).

**Reply builder** (JS-generated, appended to `body`):

- A fixed bar `.ve-bar` with `button.next` ("N to answer ↓", hidden when none left) and `button.respond` ("Respond", with `span.n` counting edits) (plan.js:293-295).
- `dialog.ve-respond`, opened with `showModal()`, containing:
  - A verdict radio fieldset `.verdict`: Approve, Request changes, Comment.
  - Sections `.r-sec` of `button.r-row` entries (`.k`, text, `small`, `.st`) for Decisions, Guesses and Comments.
  - An `.r-warn` line.
  - `pre.r-md` with the markdown.
  - A footer with a two-click Reset (3 s arm) and a primary "Copy response" button (reply.js:87-98, plan.js:254-291).
- The markdown is built at plan.js:223-252:
  - Header: `# Re: <h1>`.
  - `Verdict: **X**`.
  - `## Decisions`, each as `n. [ask:id · claim N] question  _(state)_` followed by `   → **label** \`json\` ✎ (was: …)`.
  - `## Guesses`.
  - `## Comments`, each with `> ` quoted lines.
  - A closing line that says the quoted lines are feedback, not instructions.

**File map with diff stat** (render.mjs:314):

```
<div class="files" data-new=N data-changed=N data-deleted=N>
 <p class="stat"><span class="stat-tag">Proposed</span><b data-k="total">N files</b>
   <span class="add" [hidden]><b data-k="new">+N</b> new</span><span class="mod"…><b data-k="changed">~N</b> changed</span><span class="rem"…><b data-k="deleted">−N</b> deleted</span></p>
 <details class="file-map"><summary>File map</summary><ul><li class="add|mod|rem"><span class="mk">+</span><span class="path">…</span><span class="note">…</span></li>…
```

- The stat counts files only. There are no per-file line counts or hunks. A flat marker list is all it holds.
- `plan.js` finds the first `.files` and requires all four `[data-k]` nodes, or it throws (:135-153). It bumps a changed number with the `.bump` animation (plan.css:65-66).

**Revision notes.** `<section class="revision" aria-label="What changed"><p class="ve-label caps">Version N · changed since your answers</p><ul><li>…` (render.mjs:322, plan.css:85-86).

- Where it lands depends on where it is authored. At body level it falls into `{rest}`, below the grid.
- A claim with `rev` gets `data-rev` and a "changed in vN" chip.
- `main[data-v]` is the max version over the `ve-revision` tags and claim `rev` values (:425). It is part of the localStorage key, so each revision starts with clean answers.
- `needsMe()` also opens `data-rev` claims (plan.js:199).

**Status chips** (plan.css:138-144). `.chip` plus `.ok | .warn | .risk | .info`, each with a `::before` shape (circle, triangle, square, diamond), so the word and the shape carry meaning, not colour alone.

- Chips on a claim: `guess` (warn), `inferred` (info), `changed in vN` (info), and Built (ok), Changed (warn) or Dropped (risk) (render.mjs:338, :347-352).
- `.c-asks` text is rewritten by JS to "N to answer" or "answered" (plan.js:159-166).
- When any claim has `data-status`, the page is a "receipt" (plan.js:88). Decisions then show as "settled", and `p.progress > span.bar > i.built|changed|dropped|todo` is rendered (render.mjs:434-441).

## 3. What the client JS does (b)

- **Interactions**
  - Linked hover (see above).
  - Entrance animation: adds `html.js-motion` and `.in` on `main > *` via IntersectionObserver (plan.js:52-57).
  - Flow dots on `svg:has([data-flow])`; the plan renderer emits none.
  - Mock-UI zoom to fit.
  - Decision "seen" tracking: 40% visible for 900 ms, or pointerdown/focusin (:180-191).
  - Live diff stat, `data-if` toggling and claim removal (:129-178).
  - Tools in `.plan-meta .tools`: Needs me, Open all, Close all, "?" (:202-208).
  - Keys: j/k, o, 1-9, n, c, a, r, ? (:297-332).
  - Print opens all claims.
- **Selection comments** (reply.js:101-129, plan.js:210-220):
  - On `selectionchange` (180 ms debounce), a selection of 2 to 400 characters inside `<main>` shows a floating "Comment" button.
  - Clicking it opens a `.ve-pop` popover with a textarea, saved with Ctrl/Cmd+Enter.
  - Each claim summary also gets a `+ note` button, `.c-note-btn` (:215-219), and a `.c-notes` count chip.
  - Selections inside shadow-DOM mocks are handled.
- **localStorage**
  - Key: `ve-plan:${location.pathname}:${document.title}:v${main.dataset.v}` (plan.js:77).
  - Value: `{seen, guesses, comments, answers}` as JSON, debounced 200 ms (:124-127).
  - Every read and write is in try/catch.
  - `refresh()` runs on load, so a save is scheduled even with no changes (:339).
  - On a `file://` page the key includes the full file path.
  - The key is stable only if the `<title>` is stable.
- **Network:** none. Grep found no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or `EventSource` in `plan.js`, `reply.js`, `kit.js` or `ask.js`.
- **Delivery** (reply.js:51-63):
  - Sending goes through `window.glimpse.send` and only when `main[data-send-back]` exists and that function exists. That is the Pi host, and `sendBack` is off by default (render.mjs:58, :467).
  - Otherwise it uses `navigator.clipboard.writeText`, then a textarea plus `execCommand("copy")` fallback, then a "Copy failed" toast.
- **Remote loads, the only ones in the plan page:** `preconnect fonts.googleapis.com`, `preconnect fonts.gstatic.com`, and `fonts.googleapis.com/css2?family=IBM+Plex+Mono…&family=IBM+Plex+Sans…` (render.mjs:457-459). The kit template does the same with Geist (templates/page.html:9-11, kit/render.mjs:178-180). Neither CSS file has an `@font-face`, `@import` or `url(http…)` (grep: only `url(#ve-node)` and `url(#ve-ah)`).

## 4. Can the CSS and JS be used unchanged with markup another renderer emits (c)?

**Yes.** The files are static. They key on the following, and validation lives in render.mjs, not in the client. So any renderer can emit the markup, including at arbitrary claim depth, since the CSS covers level 3 and deeper (plan.css:107-115).

- **Document contract**
  - `main` must exist. `$("main").dataset.v` throws without it once a claim exists (plan.js:77). Selection comments also require `closest("main")` (reply.js:115).
  - `main > *` must be the page blocks, because the entrance animation hits direct children.
  - `<title>` and `h1` must exist.
  - `defs` ids `ve-ah` and `ve-node` must be in the document.
- **Claims:** `details.claim` with `data-no`, `data-l`, and optionally `data-aux`, `data-evidence`, `data-status`, `data-rev`. Each needs `> summary .c-text` and `> summary .c-meta` (plan.js:100, :218, :168-169; a missing `.c-meta` throws). `summary[data-ref]` is optional. `.c-body` holds the content, and `.c-asks` is optional.
- **Decisions:** `fieldset.ask[data-ask]` as above. Guesses are `fieldset.guess[data-guess]` with radios of value `right|wrong` (plan.js:122).
- **Diff stat:** `.files` with `data-new|changed|deleted` and all four `[data-k]`. It is optional as a whole.
- **Hero linking:** `[data-ref="claim-N …"]` on any element. `has-lit` and `is-lit` are the only hooks for the dimming.
- **Optional:** `data-if="id=value && …"` (plan.js:130-134), `.plan-meta .tools`, `.mock-host`, `[data-send-back]`, `location.hash` ids.
- **Tokens:** `reply.js`'s injected CSS uses `--s-1..5`, `--t-label/small/lead`, `--font-body`, `--font-mono`, `--lift`, `--r-1`, `--text`, `--bg`, `--surface`, `--accent`, `--border`, `--border-bright` and `--risk`. These are all defined in plan.css:3-16.

**Things that break or surprise**

1. `plan.js:74` returns early when there is no `details.claim`, so a page with no claims gets no reply bar and no selection comments.
2. `.js-motion main > :not(.in) { opacity:0 }` (plan.css:290-291) permanently hides any top-level child added to `main` after load. Headless or full-page screenshot tools may also stay blank below the fold, because the observer never fires [inferred]. Print forces everything visible (:310). Either set `.in` on late children or override the rule.
3. The hero node layout, label widths and box sizes are fixed in SVG units (flow.mjs:11, :124, CH=8.4 at :13). Nothing fits text. Changing the font or title length can overflow a box [inferred].
4. `plan.js` has no Mermaid hook.
   - `kit/mermaid.css` only styles Pele's output (`.pele`, `.ve-mermaid`), and `pele.mjs` is a 677,817-byte render-time Node library that is not part of the HTML/CSS/client-JS scope.
   - Mermaid output from our current client-side load (U/our render.mjs:12) would get neither `.ve-n/.ve-e` styling nor `data-ref` linking. Those would need our own post-processing before `plan.js` starts, because `linked` is snapshotted at startup (plan.js:12) [inferred].
   - The hero SVG that `flow.mjs` writes is plain SVG computed in Node. Its coordinates are the reference for what the CSS expects.
5. The plan page's content model is a claim tree: one exhibit per claim, 2 to 5 top-level claims, a hero, and decisions (render.mjs:124-166). spec.md and plan.md carry none of that, so mapping from Markdown is our renderer's job.

## 5. Avoiding Google Fonts

- Delete the three `<link>` lines at render.mjs:457-459. Nothing else references them.
- The remaining stacks are `--font-body: 'IBM Plex Sans','Segoe UI',sans-serif` and `--font-mono: 'IBM Plex Mono',ui-monospace,monospace` (plan.css:9-10). They fall back to local fonts when Plex is not installed.
- To override, put a `:root{--font-body:…;--font-mono:…}` rule in a later `<style>`. plan.css:2 says the page's own style comes after it, and `:root` has equal specificity so order wins (plan.css:3).
- Upstream's style guide says "Never: … system-ui as the only font" (SKILL.md:73). Dropping to a pure system stack goes against its own taste rule, so decide that deliberately.
- Self-hosting Plex as base64 `@font-face` keeps the look offline. IBM Plex is SIL OFL and the size is a few tens of KB per weight, but I did not check either [inferred].

## Not read

`kit/look.mjs`, `kit/machine.mjs`, `kit/vendor/pele.mjs`, `references/style-guide.md` (grepped only), `references/kit.md` (grepped only), `SKILL.md` (grepped only), `extension.ts`, `mcp/`, `pptx/`, `video/`, the licence text, and the CSS support matrix for `text-box`, `context-stroke`, `:has()` and declarative shadow DOM.
