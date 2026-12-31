# Prior art: five robustness behaviours of a web MCP server

Source check (2026-12-24, another model): of 35 sourced claims 33 confirmed, 2 not supported (fixed below), 0 could not be opened; of 10 inferred ones 5 follow, 2 did not (removed), 3 are our own reasoning. Links point at `main`/`latest`, not a pinned version.

Gaps: browser-use not researched (searches timed out). Playwright MCP's behaviour for a closed tab not found (only its idle-relaunch option). No hedging library read; (b) rests on gRPC docs and crawl4ai. No source gives how long a Cloudflare check takes; only one sample figure. Live doi.org behaviour was measured afterwards, see flow.md **Grounding**. Your code was not read.

## (a) 406 from `Accept: text/markdown, text/html;q=0.9, */*;q=0.8`

Sources:

- [RFC 9110 12.1](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.1): a server may ignore Accept instead of sending 406. 15.5.7: 406 means no acceptable representation and no default.
- [DOI content negotiation](https://citation.doi.org/docs.html): a non-`text/html` Accept is redirected to the registration agency's metadata service. Its 406 means "Can't serve any requested content type". `text/html` goes to the landing page.
- [Crossref](https://www.crossref.org/documentation/retrieve-metadata/content-negotiation/): the same mechanism. It lists known bugs on Jira (not opened).

Approaches:

1. **Retry once on 406 with a plain Accept** (`text/html,*/*` or none). No project found that does it; it is my reading of the RFC (a 406 is a per-request answer). Cheap and keeps markdown where it works. Bad fit if the 406 body lists usable types: the retry ignores it [inferred]. A second request costs the budget of (b) [inferred].
2. **Never send `text/markdown` to hosts that answered 406**: remember it per host. Saves the second request. Needs state and expiry; a 406 is request-specific [source: [acceptmarkdown.com](https://acceptmarkdown.com/guides/returning-406), a site's guide, not a standard: "Don't cache 406 aggressively"].
3. **Always send a browser-style Accept.** Never 406s on conforming servers; loses markdown negotiation. That guide also says agents "should not retry without changing Accept", which supports 1 or 2 over repeating.

Pitfall: DOI q-values and order matter ("highest q... or first") [source: citation.doi.org]. The pages do not say what a mixed header like ours gets; measured, it is a 406 for Crossref DOIs (flow.md).

## (b) One deadline, browser first, HTTP fallback

1. **Absolute deadline, remaining time passed down** (gRPC). [gRPC deadlines](https://grpc.io/docs/guides/deadlines/): the deadline is converted to a timeout minus elapsed time on each hop. Fits sequential steps. It gives no reserve, so a slow first step can starve the fallback [inferred].
2. **Browser attempt, then a fallback function** (crawl4ai). [Anti-bot and fallback](https://docs.crawl4ai.com/advanced/anti-bot-and-fallback/): `max_retries` default 0, then `fallback_fetch_function(url)` as last resort; "Start with `max_retries=0`... without burning time on retries". It shows the shape, but no time split is documented. Reserve = my design [inferred]: cap the browser at deadline minus a fixed reserve.
3. **Hedging** (parallel attempts). Not researched; costs double load and a second browser [inferred].

Cancellation: [tokio::time::timeout](https://docs.rs/tokio/latest/tokio/time/fn.timeout.html) cancels the inner future and polls it before the clock is checked. chrome-devtools-mcp's [raceWithTimeout](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/src/utils/raceWithTimeout.ts) says its timeout "bounds how long we WAIT, not how long the work lasts".

## (c) Waiting for "Just a moment"

1. **Poll until the challenge markers vanish, bounded by one request timeout** (FlareSolverr). [Code](https://raw.githubusercontent.com/FlareSolverr/FlareSolverr/master/src/flaresolverr_service.py): `maxTimeout` default 60000 ms, 1 s waits per attempt (`BROWSER_WAIT_TIMEOUT`), loop until the title and selectors clear; a comment says "cloudflare reloads the page every 5 s". It sends a click on timeout. [README](https://github.com/FlareSolverr/FlareSolverr/blob/master/README.md) example metrics show one solve of 5.858 s: one sample only. Good where solving is the whole job. Bad fit with a shared 15 s budget: 60 s is its default [inferred].
2. **Detect, retry and fall back** (crawl4ai). Detects "Just a moment" and escalates to proxies or a fallback, with `wait_until="load"` advised [source: crawl4ai page]. No wait duration documented.

No source says how long a check usually takes; this machine's block log does (flow.md).

## (d) Time limit on starting the browser

1. **Launch timeout in the library.** [Puppeteer](https://pptr.dev/api/puppeteer.launchoptions): `timeout` default 30 s, 0 disables. [Playwright](https://playwright.dev/docs/api/class-browsertype#browser-type-launch): default 180 s, 0 disables (shown under launchPersistentContext). Docs do not say what happens to the half-started browser [gap].
2. **Bound the wait, abandon the attempt, retry on the next call** (chrome-devtools-mcp). [ToolHandler.ts](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/src/ToolHandler.ts): `TOOL_CALL_TIMEOUT_MS` is 60 s ([browser-options.ts](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/src/config/browser-options.ts)) and covers only acquiring the browser; on timeout `abandonPendingBrowserAttemptOnTimeout` runs and the error says the attempt "will be retried automatically on the next tool call". Callers share one `ensureBrowser` and join a pending init (`#browserReady`); a late result for a replaced browser throws "Browser was replaced while initializing" ([McpContext.ts](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/src/McpContext.ts)). Bad fit if cleanup of the orphan process is not done by the abandon step [inferred].
3. **Per-request fresh browser** (FlareSolverr README: "With each request a new browser is launched"). No sharing problem, high memory.

## (e) Telling the agent its tab or browser is gone

1. **Error naming the recovery** (agent-browser, chrome-devtools-mcp). [agent-browser commands](https://github.com/vercel-labs/agent-browser/blob/main/skill-data/core/references/commands.md): with `--pin-tab` a closed tab gives `tab_gone` (with last URL), not a fallback; `tab new` or `tab list` recover. chrome-devtools-mcp: "The selected page has been closed. Call list_pages to see open pages."
2. **Fall back and say so** (both too). agent-browser: closing the active tab gives the warning "Active tab is now t2. Refs from the previous tab were cleared; run `snapshot`." chrome-devtools-mcp: `consumeReconnectNotice()` sets a one-time note after a new browser, and `getSelectedPageFallback()` reports `wasClosed`. Page ids come from a process-wide counter so old ids fail instead of hitting another page. Tab ids in agent-browser are never reused in a session, but `t<N>` ids are per-daemon counters; `targetId` survives a daemon restart. Silent replacement is the failure these designs avoid [inferred].
3. **Relaunch on next call** (Playwright MCP). [README](https://raw.githubusercontent.com/microsoft/playwright-mcp/main/README.md): `--idle-timeout` closes the browser and "the next tool call relaunches it". The README does not say whether the agent is told.
