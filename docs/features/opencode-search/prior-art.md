# Prior art: reproducing opencode's "searching"

Source check (fresh agent, opus, every link opened): 22 confirmed, 1 not supported (corrected below), 0 couldn't open. Of the [inferred] trade-off claims, 3 did not follow from the pages and are relabelled or dropped below; the approach cost lines for A and C cite nothing and are guesses.

Gaps: no opencode GitHub issues could be searched (API search returned 422), so pitfalls come from docs and code only. `anomalyco/opencode` is the same repository as `sst/opencode` (the API redirects), so it was effectively read. Codex cached/live semantics rest on one page. Cline, Roo and Cursor were not researched. Aider's page says nothing about tree-sitter or embeddings. `web-mcp` source was not re-read; its description comes from the brief.

## 1. What opencode 2 has (branch `dev`, `specs/v2/` exists)

Both exist. Base: [sst/opencode](https://github.com/sst/opencode) (default branch `dev`, top-level `specs/v2`).

**(a) Web search.** `websearch` is a provider-pluggable tool in v2, no longer hard-wired to Exa.
- Tool: [tool/plugin/websearch.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/tool/plugin/websearch.ts). Input is only `{query}`. It asserts a `websearch` permission with the query as resource, and on first use asks the user to allow, choose a provider or disable.
- Providers: [plugin/websearch/index.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/plugin/websearch/index.ts) lists Exa, Firecrawl, Parallel, Tavily and TinyFish. The docs page lists an env key for each (TinyFish's is optional); "hosted" is my reading, not stated.
- Exa: [exa.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/plugin/websearch/exa.ts) POSTs JSON-RPC `tools/call` for `web_search_exa` to `https://mcp.exa.ai/mcp` with `numResults: 8`. The key is optional (`exaApiKey` query param). It splits the text reply on `\n\n---\n\n` into url/title/published/content.
- Transport limits: [mcp.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/plugin/websearch/mcp.ts) caps the body at 256 KiB and times out at 25 s.
- Tavily: [tavily.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/plugin/websearch/tavily.ts) sends `max_results: 8`, `chunks_per_source: 3`, and a keyless header when no key is set.
- Rate limits and caching: [core/src/websearch.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/websearch.ts) puts a provider on cooldown after HTTP 429 (Retry-After, else 60 s) and retries another provider in `random` mode, with per-session provider affinity. There is no result cache and no ranking of its own; ranking is the provider's.
- Docs: [websearch.mdx](https://raw.githubusercontent.com/sst/opencode/dev/services/www/src/docs/content/websearch.mdx) lists the env keys, the `websearch.provider` config and the `false` switch.
- Older 1.x: [v1.2.0 websearch.ts](https://raw.githubusercontent.com/sst/opencode/v1.2.0/packages/opencode/src/tool/websearch.ts) called Exa only, with `numResults`, `livecrawl`, `type` and `contextMaxCharacters`. [v1.2.0 codesearch.ts](https://raw.githubusercontent.com/sst/opencode/v1.2.0/packages/opencode/src/tool/codesearch.ts) called Exa's `get_code_context_exa` (`tokensNum` 1000-50000, 30 s timeout). [registry.ts at v1.2.0](https://raw.githubusercontent.com/sst/opencode/v1.2.0/packages/opencode/src/tool/registry.ts) gated both on the `opencode` provider or `OPENCODE_ENABLE_EXA`.
- `codesearch` is not in the v2 `dev` tree: no path matched in the full file listing. It was web "API/library docs" search, not local code search.

**(b) Local code search.** Ripgrep only. I found no embeddings and no semantic index in the tool tree.
- [tool/plugin/grep.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/tool/plugin/grep.ts): regex or literal pattern, `path`, `include`, `caseSensitive`, `limit`. Output is grouped `path:` / `Line N:` text with a truncation note.
- [glob.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/tool/plugin/glob.ts) and [ripgrep.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/ripgrep.ts) wrap the `rg` process. [search.ts](https://raw.githubusercontent.com/sst/opencode/dev/packages/core/src/tool/search.ts) fetches limit+1 rows to flag truncation and applies a timeout.
- Both go through `permission.assert`.
- LSP exists (docs and config files) but I did not open its tool surface.

**Which is "the searching"?** [inferred] Most likely (a) web search. Someone wanting this in an MCP server is usually after "search the internet"; grep/glob are plain ripgrep wrappers that Claude Code and Codex already have.

## 2. Comparable implementations (decision level)

- **Exa hosted MCP**: [docs](https://docs.exa.ai/reference/exa-mcp). `web_search_exa` and `web_fetch_exa` work keyless at a free rate limit; 429 means sign in or add a key; keyless needs direct IPv4 (else 403).
- **Claude API web search**: [docs](https://platform.claude.com/docs/en/docs/agents-and-tools/tool-use/web-search-tool). Server-side tool; the API runs searches, `max_uses` caps them, results carry `encrypted_content` and citations. $10 per 1,000 searches.
- **Codex web_search**: [docs](https://learn.chatgpt.com/codex/web-search). Hosted tool with modes cached (OpenAI index, default for local), live, indexed and disabled; "Treat all web results as untrusted input."
- **Aider repo map**: [docs](https://aider.chat/docs/repomap.html). Graph ranking of files by dependency edges under a token budget (default 1k). No embeddings mentioned.

## 3. Pitfalls

- Exa keyless: free rate limit, 429, IPv4-only [source: Exa docs]. opencode copes with provider cooldown and rotation [source: core/src/websearch.ts; the tool file only turns a 429 into an error message].
- Claude API search is metered at $10 per 1,000 [source: Claude docs].
- opencode 1.x gated search to its own provider or a flag [source: registry.ts v1.2.0], so behaviour differs between 1.x and v2.
- Hosted results can carry injection text [source: Codex docs].
- Free-tier terms of Tavily, Firecrawl, Parallel, TinyFish: not researched.

## 4. Reuse

- Licence: MIT, "Copyright (c) 2025 opencode" ([LICENSE](https://raw.githubusercontent.com/sst/opencode/dev/LICENSE)). Copying is allowed with the notice kept.
- opencode's search is not callable from outside: it is an in-process TypeScript (Effect) tool, and I found no endpoint or MCP server of its own. [inferred] The callable piece is Exa's hosted MCP, which is exactly the kind of hosted keyless API the user rejected.
- Copyable parts are small: request shape, the `---` result parser, 429 cooldown, bounded output. Size anchor only: opencode's `exa.ts` and `mcp.ts` are about 69 lines of TypeScript each; I have no estimate for a Rust port.

## Approaches

**A. Hosted-provider adapter (opencode's model).** Tool `query -> POST provider -> parse text blocks`; cool down and rotate on 429. Used by opencode. Good at: 8 results per call (verified: exa.ts, tavily.ts); no browser needed (inferred). Cost: keys or Exa's free rate limit (verified: Exa docs); a third party sees queries (unverified guess). Bad fit [inferred, follows from ADR 0004]: your constraints reject keyed and hosted keyless APIs.

**B. Provider-native hosted tool.** The model vendor searches (Claude API, Codex). Good at: citations, no infrastructure. Cost: $10 per 1,000 on Claude [source]. Bad fit [inferred, follows from ADR 0004]: you rejected delegating to the host's WebSearch, and the Claude API tool needs an API key (an MCP server could call it with one).

**C. Browser-driven SERP + BM25 (current `web-mcp`).** Drive engine pages, fuse, fetch, rank passages. Used by: nothing comparable among the pages I opened. Good at: no keys, no per-query cost (inferred). Cost: engine markup breakage, bot checks, latency (unverified; no cited page covers it, though your own web-mcp-search flow measured some on a VPN).

**D. Local code search (grep/glob/repo map).** ripgrep wrappers (opencode) or graph-ranked file maps (Aider). Good at: repo questions, offline, free. Bad fit [inferred]: it does not search the web. Out of scope now that you picked web search.

Closest to opencode without keys: C, plus opencode's bounded output and per-engine cooldown ideas from A [inferred].
