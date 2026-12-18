# Keyless hosted search providers (opencode `dev`)

**Gaps:** Terms of service on caching/storing results and on feeding results to AI models were NOT found for any provider (Exa terms PDF was unreadable; others not fetched; the docs pages fetched are silent). Tavily and TinyFish keyless limits and the Tavily `X-Tavily-Access-Mode` header are not described on any page I could open (TinyFish `/mcp` returned HTTP 405; Firecrawl `/keyless` 404). No keyless daily-cap numbers for Firecrawl, Parallel, TinyFish. Page summaries came from a summarising fetcher; code lines were read raw via curl.

Source base: `https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/plugin/websearch/` (`exa.ts`, `tavily.ts`, `firecrawl.ts`, `parallel.ts`, `tinyfish.ts`, `mcp.ts`, `index.ts`).

## Shared mechanics
- `mcp.ts` (all but Tavily): POST JSON-RPC `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":tool,"arguments":...}}`, `Accept: application/json, text/event-stream`; reply is JSON or SSE `data:` lines; body cap 256 KB; 25 s timeout; non-2xx fails (`filterStatusOk`). [source]
- Every provider's `execute(input, credential)` treats credential as optional (`credential?.type === "key"`); no key never throws. [source]
- Docs table (`services/www/src/docs/content/websearch.mdx`) marks only TinyFish's env var "(optional)", but code is keyless-capable for all five. [source]

## Error handling (all providers; `packages/core/src/websearch.ts`)
- No 401/403-specific handling anywhere; any failure becomes `RequestError`. [source]
- 429 only matters when provider is `"random"`: `cause.response?.status !== 429` returns the error otherwise; on 429 the provider enters cooldown from `Retry-After` (seconds or HTTP date), default 60 000 ms, and another provider is tried. [source]

## Exa
1. POST `https://mcp.exa.ai/mcp`, tool `web_search_exa`, args `{query, numResults: 8}`. Key goes in URL query `exaApiKey`. Reply text split on `---`; per block `URL:`, `Title:`, `Published:` (`N/A` ignored), body from `Highlights:`/`Text:`. [source]
2. Keyless: `if (credential?.type === "key") url.searchParams.set("exaApiKey", credential.key)`, so no key means no param. Works. [source]
3. Docs (https://docs.exa.ai/reference/exa-mcp): no key needed "at a free rate limit"; search and fetch only; keyless works only from direct IPv4 (IPv6 or proxied path gives 403); 429 means free limit hit. No numbers, no caching/AI terms. [source]
4. Per shared handling; Exa's 403 (IPv6/proxy) surfaces as plain error. [inferred]

## Tavily
1. POST `https://api.tavily.com/search`, body `{query, search_depth:"basic", chunks_per_source:3, max_results:8}`; headers `User-Agent`, `X-Client-Name: opencode2`, and `Authorization: Bearer <key>`. Reply `results[]` of `{title, url, content}`; no date. [source]
2. Keyless: `: { "X-Tavily-Access-Mode": "keyless" }` sent when no key. [source] Whether Tavily honours it: the rate-limits page (https://docs.tavily.com/documentation/rate-limits) says keyless access has "a different error format and separate limits" but gives none. Tavily's own credits page (https://docs.tavily.com/documentation/api-credits) only says get a free key (1,000 credits/month, no card). Treat keyless as unproven; key is the safe path. [source/inferred]
3. Keyed limits: dev 100 RPM, prod 1,000 RPM; 429 carries `Retry-After`. No caching/AI terms found. [source]
4. Shared handling only.

## Firecrawl
1. POST `https://mcp.firecrawl.dev/v2/mcp`, tool `firecrawl_search`, args `{query, limit: 8}`; `Authorization: Bearer` if key. Reply: first text item is JSON `{success, data:{web:[{url,title,description}]}}`; no date. [source]
2. Keyless: header spread is `...(credential?.type === "key" ? { Authorization: ... } : {})`. [source]
3. https://docs.firecrawl.dev/mcp-server: "No account or key. Search, Scrape, and Parse within daily limits"; limits not stated; OAuth endpoint `/v2/mcp-oauth` for full tools. Docs show the bearer-key URL as `/v2/mcp`; that keyless works on that same URL is [inferred]. No caching/AI terms.
4. Shared handling only.

## Parallel
1. POST `https://search.parallel.ai/mcp`, tool `web_search`, args `{objective: query, search_queries: [query]}`; Bearer if key. Reply `structuredContent.results[]`: `url`, `title`, `publish_date`, `excerpts[]` (joined with blank lines). [source]
2. Keyless: Authorization omitted without key. [source]
3. https://docs.parallel.ai/integrations/mcp/search-mcp: "free to use — no API key required, great for exploration and light use"; anonymous = lower limits, `fast` mode, overrides ignored; ~25,000 chars excerpts per call; `/mcp-oauth` returns 401 anonymously. No numbers or terms. [source]
4. Shared handling only.

## TinyFish
1. POST `https://agent.tinyfish.ai/mcp`, tool `search`, args `{query}`. Reply JSON text `{results:[{url,title,snippet}]}`; no date. Keyed calls first do MCP `initialize` + `notifications/initialized` (protocol 2025-06-18) and send `Mcp-Session-Id`, header `X-API-Key`. [source]
2. Keyless: `{ "X-TinyFish-Access-Mode": "keyless" }`; comment: "Keyed requests are rejected without the `Mcp-Session-Id`...; keyless ones are not", so no handshake. Works per opencode; docs mark key optional. [source]
3. https://docs.tinyfish.ai: Search/Fetch/Research "free within a daily allowance" (size not stated); nothing on keyless header, IP or region. [source]
4. Shared handling only; `initialize` fails with an Error if no session id returned. [source]

## Practical verdict
Keyless is credible for Exa (IPv4-only), Parallel, Firecrawl, TinyFish. Tavily keyless is only evidenced by opencode's header. All have undisclosed free caps; plan for 429 and an optional key. [inferred]
