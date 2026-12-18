# Keyless hosted search first, browser search as backup

## Problem

`web-mcp`'s `search` reads the result pages of Bing, Brave, DuckDuckGo and Google in a browser of its own. You call it
"flaky at best" (not measured). opencode 2's `websearch` works differently: it sends the query to a hosted service that
needs no key, gets 8 results back, and rotates to another service when one is rate-limited. ADR 0004 rejected hosted
keyless endpoints, but you have now chosen them as the primary search and kept the browser search as the last backup.

## Decisions you made

- Five hosted searches, tried before the browser: Exa, Parallel, Firecrawl, TinyFish and Tavily ("also add tavily,
  TinyFish etc").
- The current browser search stays as the backup.
- Only `search` moves. `fetch`, `lookup` and `browser` do not.
- No API keys.
- Grill round 1 (all "yes"):
  - hosted results skip the page fetch;
  - the backup runs only on errors or zero results;
  - an explicit `engines` argument means the browser;
  - the term is "Hosted search";
  - the cooldown lives in memory;
  - Task 1 compares hosted and browser search and only reports;
  - only the query is sent.

## Goals

1. **Hosted searches in a fixed order.** A web-mode `search` call tries these in order until one returns results:
   Exa, Parallel, Firecrawl, TinyFish, Tavily. Each request carries only the query (plus `numResults`/`limit` 8 where
   the service takes one), with no key, a 25 s timeout and a response cap of 256 KiB. The request and reply shapes
   follow opencode's plugins at `packages/core/src/plugin/websearch/` ([providers.md](providers.md), read from the
   code; not run here):
   - Exa: JSON-RPC `tools/call` `web_search_exa` to `https://mcp.exa.ai/mcp`; the reply is split on `---` into URL,
     title, published, highlights or text. Keyless access needs a direct IPv4 connection.
   - Parallel: `web_search` at `https://search.parallel.ai/mcp`; results with url, title, publish date and excerpts.
   - Firecrawl: `firecrawl_search` at `https://mcp.firecrawl.dev/v2/mcp`; results with url, title, description.
   - TinyFish: `search` at `https://agent.tinyfish.ai/mcp` with the header `X-TinyFish-Access-Mode: keyless`; results
     with url, title, snippet.
   - Tavily: `POST https://api.tavily.com/search` with the header `X-Tavily-Access-Mode: keyless`; results with title,
     url, content. Tavily's own docs do not describe that header, so keyless access is unproven.
2. **Rotate on failure.** If a hosted search errors, times out, answers 429 or 403, returns a reply that cannot be
   parsed, or returns no results, `search` tries the next one, and after the last one the browser engines. The first line of
   the result names the source that answered and the services skipped before it (`Source: parallel (skipped: exa:
   HTTP 429) (searched <time>)`). When the browser engines answer, that line is unchanged and a second line,
   `Hosted searches skipped: ...`, names each service and why.
3. **Cooldown.** After a 429, a hosted search is skipped for `Retry-After` seconds, or 60 s without that header
   (opencode's rule). The cooldown is kept in memory, per server process. A 403, a failure to connect or a timeout also
   rests the service for 60 s. Calls in that time skip it and say so.
4. **Same output.** A hosted search's results become passages and enter the existing pipeline (`rank::MemIndex`,
   `fuse::final_order`, `max_passages`), but they skip the top-5 page fetch. `.web/` archives only the URLs and titles
   of a hosted result, not its content, because no service's terms on storing results were found. The result is the
   same text block, marked untrusted.
5. **What does not change.** Papers mode (`papers: true`), an explicit `engines` argument and a `since` argument use
   only the browser path (the services take no date filter). `search` keeps its name and parameters.
6. **Decision record.** A new ADR (0009) says hosted searches are primary and the browser search is the backup. It
   supersedes the part of ADR 0004 that rejects hosted keyless endpoints; the rest of 0004 (isolated profile, no
   stealth, archive) stands. `GLOSSARY.md` gains "Hosted search".
7. **Tests offline.** Stub HTTP servers stand in for the services, so no test reaches the network. To allow this,
   `config.rs` makes each service's URL overridable.
8. **Measured first.** Task 1 sends about 10 fixed queries to each service and to the browser path from this machine.
   It reports which services answer without a key and, for each, the time, the result count, the content length, and
   whether the passages hold the expected fact. It only reports. A service that does not answer without a key is
   dropped from the order and reported to you at the end. A service that answers but is clearly worse than the browser
   goes to you as a decision before anything is built on it.

## Seams

- Which source answered: resolved in `search::web`; never seen by `fuse`, `rank`, `passages` or `tools.rs`.
- Each service's URL and its cooldown: resolved in a new hosted-search module (one adapter per service behind one
  trait); `search::web` sees nothing of them beyond "the next source".
- Service URLs: resolved in `config.rs`; never seen by `tools.rs`.

## My calls (not yet confirmed by you)

- The order is fixed (Exa, Parallel, Firecrawl, TinyFish, Tavily), not random as in opencode, because a fixed order is
  testable and puts the best-documented keyless service first and Tavily last. You agreed to a fixed order.
- Rotation means one service answers a search, not all of them; results are not fused across services.
- An explicit `engines` argument means "use the browser engines".
- Services that return only short snippets (Firecrawl, TinyFish) still skip the page fetch; Task 1 shows whether that
  leaves the passages too thin.

## Not in this feature

Keys of any kind, other services, `fetch` via the services' fetch tools, local code search, an off switch, any change
to ranking.

## Risks

- Keyless access is not proven from this machine for any of the five. opencode's code treats the credential as
  optional for all five, and the docs say so for Exa, Parallel and Firecrawl; TinyFish's and Tavily's keyless headers
  appear only in opencode's code. Firecrawl, Parallel and TinyFish do not disclose their free daily limits. If a
  service needs a key in practice, the spec stays keyless and drops that service.
- Exa answers 403 to a connection that is not direct IPv4 (through a proxy, a VPN or IPv6); such a search falls
  through to the next service.
- No page we found covers any service's terms on caching results or giving them to an AI model. Archiving results in
  `.web/` is caching, and nobody has checked whether the terms allow it.
- Queries leave the machine and go to up to five companies. That is the cost of the choice, and it reverses part of
  ADR 0004.
- Nobody has measured whether hosted results beat the engines.
