Source check (2027-01-01, a second agent): 27 confirmed, 2 not supported, 0 couldn't open. The two are removed, and the
inferences it found too strong are reworded. Most links point at moving branches, read on that day.

Gaps: no library source for a count-stable wait; nothing on hashed utility classes specifically; no maintainer issue threads on list detection or infinite scroll; MDR paper not opened; dom_query's serializer source not opened; Chrome, CDP and agent-browser.dev pages aren't version-pinned. Nothing was run.

Marks: [source] = the linked page says it; [inferred] = my reading.

## (a) Same kind, (b) items rather than wrappers

- **Tree alignment**, [MDR](https://github.com/scrapinghub/mdr) ([mdr.py](https://raw.githubusercontent.com/scrapinghub/mdr/master/mdr/mdr.py)). Candidates are the common ancestors of repeated text paths; children are clustered by tree match, no links needed. Good: ignores class noise, allows records spanning siblings [inferred]. Cost: pairwise matrix, quadratic; old Python 2 code; numpy/scipy [source: same links].
- **Class similarity and geometry**, [Maxun scraper.js](https://raw.githubusercontent.com/getmaxun/maxun/develop/maxun-core/src/browserSide/scraper.js). `findSimilarElements`: same tag, class Jaccard ≥0.7. `scrapableHeuristics`: samples a viewport grid, scores size uniformity. Good: no links needed; tolerates an extra state class only from three shared classes on, since 2 of 3 is under 0.7 [inferred]. Bad fit: elements without classes return nothing [source]; geometry needs a live DOM, not dom_query [inferred].
- **Learn from an example**, [AutoScraper](https://raw.githubusercontent.com/alirezamika/autoscraper/master/autoscraper/auto_scraper.py). Builds tag/class/style paths from wanted strings; optional fuzzy attribute match [source]. Bad fit: zero-configuration use [inferred].

For here, our own judgement, which no cited page carries: comparing class sets is a small change, but at 0.7 `card` and `card active` would stay apart. No source prefers the more numerous level over its wrapper.

## (c) One line per element

- **CSS-aware innerText** ([HTML spec](https://html.spec.whatwg.org/multipage/dom.html#the-innertext-idl-attribute)): block boxes add line breaks, cells tabs; inline elements add nothing [source]. So `Mon<b>itor</b>` stays whole, but adjacent spans glue, even if CSS spaces them visually [inferred]. Needs `eval` in the page; Maxun splits rows this way.
- **Tag table**: [dom_query `formatted_text`](https://docs.rs/dom_query/0.30.1/dom_query/struct.NodeRef.html) normalizes whitespace and breaks after block elements [source]; [html-to-text](https://raw.githubusercontent.com/html-to-text/node-html-to-text/master/packages/html-to-text/README.md) lets selectors override inline/block. Cost: CSS-made blocks are invisible [inferred].
- **Spacing profile**, [Inscriptis](https://raw.githubusercontent.com/weblyzard/inscriptis/master/README.rst): its default pads `span` and `div` against glued words; `strict` doesn't [source]. Treating `span` as separate but `b`, `i`, `em` as joined is a heuristic [inferred].
- **Separator everywhere** ([BeautifulSoup `get_text`](https://www.crummy.com/software/BeautifulSoup/bs4/doc/#get-text), today's behaviour): splits inline-marked words [source: the example yields `|example.com|`].

## (d) Late lists

- **Condition wait**: agent-browser [`wait --fn`](https://raw.githubusercontent.com/vercel-labs/agent-browser/v0.43.0/skill-data/core/references/commands.md). A "count ≥ N and unchanged for T" predicate is possible [inferred]; it cannot know that more is coming [inferred]. Default timeout is [25 s](https://github.com/vercel-labs/agent-browser/blob/v0.43.0/skill-data/core/SKILL.md) [source]; this code sets 8 s for attached calls (`browser.rs`), and its `rendered_page` already takes a wait.
- **Network idle**: [Playwright](https://playwright.dev/docs/api/class-page#page-wait-for-load-state) marks it discouraged; [agent-browser](https://github.com/vercel-labs/agent-browser/blob/v0.43.0/skill-data/core/SKILL.md) says SSE, WebSockets and polling make it time out [source].
- **Auto-scroll**, [Crawlee infiniteScroll](https://crawlee.dev/js/api/playwright-crawler/namespace/playwrightUtils#InfiniteScrollOptions): stops after 4 s without new content by default; `timeoutSecs` 0 means until the bottom; some sites need scroll down-and-up [source]. Endless feeds need a hard cap [inferred].

## (e) Private landing

Resolving again after the load is the pitfall: [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html#domain-name) says connect only to the validated addresses [source]. [Open WebUI](https://github.com/open-webui/open-webui/security/advisories/GHSA-4v28-j6q3-5m4r) had exactly this Python-check, browser-re-resolves flaw [source].

- **Intercept and fulfil** (Open WebUI's fix): the server fetches with a pinned, redirect-checking client and hands the browser the response [source]. Bad fit: agent-browser's `network route` answers a request with a fixed body, and its docs name no callback per request [inferred].
- **Egress proxy**, [Smokescreen](https://github.com/stripe/smokescreen/blob/master/README.md): resolves and connects only to public IPs [source]. [Chrome](https://chromium.googlesource.com/chromium/src/+/HEAD/net/docs/proxy.md#Implicit-bypass-rules) leaves DNS to an HTTP proxy, but bypasses it for localhost and link-local unless `<-loopback>` is set [source]. Cost: a launch setting on a window shared with tools that may allow local URLs; an already running browser keeps its old flags [inferred].
- **Check the connected IP** (CDP [`remoteIPAddress`](https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/domains/Network.pdl)): optional field [source]. agent-browser 0.43.0 [records it](https://raw.githubusercontent.com/vercel-labs/agent-browser/v0.43.0/cli/src/native/actions.rs) for HAR entries; that file holds no command output that returns it [source]. It is after the request, and behind a proxy shows the proxy [inferred].
- **Browser features**: `--allowed-domains` is a domain list, [not a firewall](https://agent-browser.dev/security) [source]. [Local Network Access](https://developer.chrome.com/blog/local-network-access) gates subresources, fetches and subframes from public pages [source]; don't rely on it for top-level redirects [inferred].
