# rows-and-shop-follow-ups: the parked items

The parked follow-ups of web-mcp's rows tool and of the shop skill.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. hv-7

- **What:** `rows` refuses a public address that lands on a private one, but it decides whether the requested address was private only after the page has loaded, by asking DNS again. A host that gives web-mcp a different answer than it gave the browser (or whose lookup fails then) is taken for a private address the user asked for, and the landing check is skipped.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** tools/web/web-mcp/src/rows.rs:79-84 loads the page first (`ctx.browser.rendered_html(url, ...)`), then :91-96 `if !private_landing(url).await && private_landing(&landed).await { return Err(.. redirected to a non-public address ..) }`. `private_landing` (tools/web/web-mcp/src/fetch.rs:744-755) resolves the name at that moment and counts any private answer or a failed lookup as private.
- **Files:** `tools/web/web-mcp/src/rows.rs`, `tools/web/web-mcp/tests/rows.rs`, `docs/components/web-mcp.md`, `plugins/shared/web-mcp/README.md`
- **Note:** Two ways, with different results for users. (1) Decide from the URL text alone before the load and treat an unresolvable name as public (the old review's advice): a dev hostname that maps to loopback through the hosts file is then refused. (2) Resolve once before the load and keep that answer: dev hostnames keep working, a rebinding host still has a small window. Either way the browser has already sent its request when the landing is judged (accepted for search pages in ADR 0021). Existing tests: `rows_refuses_a_private_landing`, `rows_reads_a_private_address_it_is_asked_for` (tests/rows.rs:231, :246); `WEB_MCP_TEST_PUBLIC_IP` is the test hook.

## 2. hv-8

- **What:** `rows` puts a space between every two pieces of text, also where formatting splits one word: `Mon<b>itor</b>` comes out as "Mon itor", and prices split the same way ("1 299"). Words that belong together should stay together.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** tools/web/web-mcp/src/rows.rs:301-320 `push_words`: for every word of every text node, `if *len > 0 { ... out.push(' '); }` before the word, so the first word of a new text node always gets a space; `text_of` (:325-344) calls it once per text node. No test covers inline markup (test names at rows.rs:498-730).
- **Files:** `tools/web/web-mcp/src/rows.rs`, `tools/web/web-mcp/tests/rows.rs`, `tools/web/web-mcp/tests/fixtures/rows/README.md`, `plugins/opt-in/shop/skills/shop/SKILL.md`
- **Note:** The open question is when a boundary between two text nodes is a space. Whitespace in the source text is one signal (join only when neither side has it); the tag is the other (`b`, `i`, `em`, `strong` are inline, but shops also put separate fields in adjacent `span`s, which would then be glued: 'Title' + '12,99'). The run left it at 'decide after the live check'. A change moves the text length of items, so the 16-character minimum, the scores and the counts asserted on the three captured pages can shift; re-check them and the skill's examples such as `2 86150 Augsburg`.

## 3. hv-9a

- **What:** `rows` groups siblings by tag plus their first two class names (sorted). Items that carry an extra state class, such as promoted ads, therefore form a group of their own and are missing from the main list: 10 normal ads plus 4 top ads return 10.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** tools/web/web-mcp/src/rows.rs:278-288 `kind_of`: 'The element and its first two sorted classes'; :357-365 groups children `by_kind` with that key. tools/web/web-mcp/tests/fixtures/rows/README.md shows the effect on a real page: '10 `div.filter-element` elements ... 9 of them in the group'. The shop skill only hints at it ('a group far smaller than the page', plugins/opt-in/shop/skills/shop/SKILL.md, section 'A blocked or changed page').
- **Files:** `tools/web/web-mcp/src/rows.rs`, `tools/web/web-mcp/tests/rows.rs`, `tools/web/web-mcp/tests/fixtures/rows/README.md`, `plugins/shared/web-mcp/README.md`, `plugins/opt-in/shop/skills/shop/SKILL.md`, `docs/components/web-mcp.md`
- **Note:** The old review named two ways: group by tag plus the first class only (risk: a shared utility class merges unrelated lists), or keep the rule and say in the README and skill to use `item` when a total looks short. A third is to merge same-parent groups whose class sets overlap. Any change must keep the three captured pages' group 1 (ads 25, products 30, tiles 43) and the Geizhals ranking that the squared link share fixed.

## 4. hv-9b

- **What:** On a page whose items hold no links, `rows` can return the page's sections instead of the items inside them: 6 link-less sections with 50 cards each come back as one group of 6.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/web/web-mcp/src/rows.rs:391-405 `drop_wrapped` drops an inner group when a wrapping group's score is equal or higher: `.any(|n| best.get(&n.id).is_some_and(|&s| s >= c.score))`. Without links every score is 0 (:378 `volume * linked * linked / ...`), so the wrapper always wins, although the sort at :198 uses `(score, volume)`. The only link-less test, `without_links_the_larger_group_comes_first` (:551-561), has sibling groups, not nested ones.
- **Files:** `tools/web/web-mcp/src/rows.rs`, `plugins/shared/web-mcp/README.md`, `plugins/opt-in/shop/skills/shop/SKILL.md`
- **Note:** The old review warned that comparing `(score, volume)` in `drop_wrapped` is only a partial fix: an outer item's text is capped at 400 characters, so the inner group wins only when its volume exceeds 400 times the outer count. Write the failing test first (6 sections of 50 cards) and check the nested-group tests at rows.rs:498-515 still hold. It also proposed one sentence in the skill: a page without links needs `item`.

## 5. hv-10c

- **What:** `rows` reads a page the moment it has loaded. Shops that fill their list afterwards (Galaxus: 43 tiles once, 3 four minutes later, 15 of about 373 in another load) give a short or wrong list. `rows` should wait for, or scroll to, a list that loads late.
- **Source:** `docs/history.md`
- **Kind and size:** feature, medium; **choice open**
- **Seen:** tools/web/web-mcp/src/rows.rs:79-84 calls `ctx.browser.rendered_html(url, ...)`, which is `render(.., None, deadline)` with no wait (tools/web/browser-core/src/browser.rs:892-899, :801-814: `open`, then `get html body`). plugins/opt-in/shop/skills/shop/SKILL.md:16 'It reads what has loaded. It does not scroll, and it does not turn pages.' and :27 on Galaxus' lazy tiles.
- **Files:** `tools/web/web-mcp/src/rows.rs`, `tools/web/web-mcp/src/tools.rs`, `tools/web/browser-core/src/browser.rs`, `tools/web/web-mcp/tests/rows.rs`, `tools/web/web-mcp/tests/bin/fake_agent_browser.rs`, `docs/components/web-mcp.md`, `docs/components/browser-core.md`, `plugins/shared/web-mcp/README.md`, `plugins/opt-in/shop/skills/shop/SKILL.md`
- **Note:** Open: wait until the item count stops growing, wait for the caller's `item` selector, scroll like a person (the spec called scrolling 'a later question'), or a new parameter. browser-core already has a wait (`rendered_page` with `Wait { js, timeout }`, two `wait --fn`) that could carry a 'count is stable' expression. The Galaxus case of 3 tiles on a second load may be a different page variant, not late loading: measure before building. The fake agent-browser must learn whatever is added.

## 6. hv-10a

- **What:** The `shop` skill knows only Kleinanzeigen and Geizhals. Add recipes for Galaxus, idealo, eBay and Amazon: which address to give `rows`, what the groups are, and what each shop's robots.txt forbids.
- **Source:** `docs/history.md`
- **Kind and size:** feature, medium
- **Seen:** plugins/opt-in/shop/skills/shop/SKILL.md:66-68 '## Not covered yet / Galaxus, idealo, eBay, Amazon, and a price timeline.'; :27 'Galaxus has no recipe here'. The skill's description and plugins/opt-in/shop/plugin.json name only Kleinanzeigen and Geizhals; README.md:239 too.
- **Files:** `plugins/opt-in/shop/skills/shop/SKILL.md`, `plugins/opt-in/shop/plugin.json`, `README.md`, `docs/adr/0013-rows-tool-and-shop-skill.md`
- **Note:** The spec's rule (docs/features/shopping-search/spec.md:38): a shop becomes a recipe only after `rows` was tested on its pages. So each recipe needs a few live page loads through web-mcp from a machine with a browser, plus reading that shop's robots.txt; the result may be that a shop gets no recipe (Galaxus forbids `*/search`; eBay and Amazon were never tried). Galaxus also depends on hv-10c. After the edit run `npm run scan-skills`, and keep the descriptions and README true.

## 7. hv-10b

- **What:** The `shop` skill gives only today's price. Wanted: a way to show how a product's price changed over time (a price timeline). Nobody has yet looked where a shop shows it or whether web-mcp can read it.
- **Source:** `docs/history.md`
- **Kind and size:** question, small; **choice open**
- **Seen:** plugins/opt-in/shop/skills/shop/SKILL.md:66-68: '## Not covered yet … Galaxus, idealo, eBay, Amazon, and a price timeline.' docs/features/shopping-search/spec.md:39: 'A price timeline. It probably sits on Geizhals' product page, which has not been opened yet. It comes as a recipe after v1.' No file of the plugin or of web-mcp mentions a timeline otherwise.
- **Files:** `plugins/opt-in/shop/skills/shop/SKILL.md`, `plugins/opt-in/shop/plugin.json`, `README.md`
- **Note:** Files corrected: `tools/web/web-mcp/src/rows.rs` and ADR 0013 removed. The source plans this as a recipe in the skill, and whether `rows` needs a change is unknown until someone opens a Geizhals product page: a price chart is usually drawn by a script from a data request, which `rows` (repeating sibling elements) would not read. So research first, then choose between a recipe over `rows`, `fetch` or `browser` and a change to web-mcp; only the last touches Rust and docs/components/web-mcp.md. The plugin's description (plugin.json) and README.md:239 name what the skill covers and must stay true. Geizhals' robots.txt rules are in SKILL.md:25. After changing the skill: `npm run scan-skills`.
