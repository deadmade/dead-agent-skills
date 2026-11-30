# Prior art: symbol-level code navigation over MCP

Source check (2026-11-30): 45 confirmed, 0 not supported, 0 couldn't open. Caveats: the 2hvx and vfwm advisory pages say no patched version is known while the API lists v0.64.8; #1744's title was not verifiable (its body confirms the claim); "no independent coverage" was not checked beyond HN.

Gaps: web search timed out on all engines, so candidates came from GitHub search and docs I knew to open. OSV had no API result (query 405, vuln lookup 404); only its list page was read. Gortex's `docs/mcp.md` and `architecture.md` were not read, and Serena's own benchmarks were not fetched. No independent accuracy comparison of any tool was found. Only the 2025-06-18 MCP spec was read.

## Approaches

### 1. Live language-server proxy (no index)
Shape: the MCP server spawns real language servers and forwards definition, references and rename. Used by Serena, mcp-language-server and Claude Code's own LSP plugins.
- Serena: classic one-tool-per-operation, or a v2 REPL where one tool runs Python so intermediate results stay out of context ([tools](https://oraios.github.io/serena/01-about/035_tools.html), "Serena's REPL"). Its basic file tools are typically disabled by default inside Claude Code or Codex ([README](https://github.com/oraios/serena/blob/main/README.md), "Basic Features").
- mcp-language-server: six tools (definition, references, diagnostics, hover, rename, edit_file) over any stdio LSP ([README](https://github.com/isaacphi/mcp-language-server), "Tools"). It calls itself beta.
- Claude Code: a plugin's `.lsp.json` plus an `LSP` tool and post-edit diagnostics; default `requestTimeout` 60s, `restartOnCrash` true ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference.md), "lspServers"; [code intelligence](https://code.claude.com/docs/en/plugins/code-intelligence.md), "See what Claude gains").

Good at: exact, current answers, since the server reads the files [inferred, uncited]. Costs: a server process per language and per-language install. Bad fit: an unsupported or poorly served language [inferred].
Pitfalls: Serena's find-implementations works only for some languages and find-declaration generally fails for external dependencies ([README](https://github.com/oraios/serena/blob/main/README.md), "Retrieval" footnotes) [source]. [Serena #1744](https://github.com/oraios/serena/issues/1744) (body): zls rename silently omits edits in files that are not open. Claude Code's docs list high memory while a server indexes, and false unresolved imports in monorepos ([code intelligence](https://code.claude.com/docs/en/plugins/code-intelligence.md), "Troubleshoot code intelligence") [source].

### 2. Persistent graph daemon (tree-sitter, LSP as optional enrichment)
Shape: index into a store, serve graph queries. Used by gortex and code-graph-rag.
- Gortex: tree-sitter edges are upgraded to `lsp_resolved` by a per-daemon router that spawns servers lazily, reaps them after 10 minutes idle and keeps at most 6 ([lsp.md](https://github.com/zzet/gortex/blob/main/docs/lsp.md), "Lifecycle"). clangd without a compile database degrades to reference confirmation only ("Compile-database preflight"). jdtls runs no-build so an untrusted repo's build never runs ("Java — build-backed resolution").
- code-graph-rag: tree-sitter into an embedded SQLite graph (Memgraph and Neo4j optional); an LLM writes Cypher; it also merges runtime traces ([README](https://github.com/vitali87/code-graph-rag), "How It Works").

Good at: callers, blast radius, cross-repo contracts, queries no single LSP request answers. Costs: gortex's `lsp.md` says the enrichment sweep "carries most of the cost" ("Enrichment cost model"), and a daemon plus store to keep fresh [source]. Bad fit: one repo where grep plus LSP already answers [inferred].
Pitfalls, all in gortex's own tracker: [#1068](https://github.com/zzet/gortex/issues/1068) (title) returns "stale graph" refusals from change tools; [#931](https://github.com/zzet/gortex/issues/931) a stale view in a linked worktree; [#695](https://github.com/zzet/gortex/issues/695) an extractor bump never restages a quiet repo (closed); [#711](https://github.com/zzet/gortex/issues/711) token-savings accounting omits the JSON envelope (open) [source]. Its savings headline is measured against ripgrep on its own repo, and its latency table was measured on a retired backend and is pending re-measurement ([BENCHMARK.md](https://github.com/zzet/gortex/blob/main/BENCHMARK.md), sections 2 and 4) [source].

### 3. On-demand parse plus optional index (octocode)
Shape: structural search, signatures and the dependency graph read current source with no index; semantic search needs one. LSP tools are opt-in via `--with-lsp`. By default the MCP server does not update the index ([README](https://github.com/Muvon/octocode), "Available tools") [source].
Good at: no staleness on the structural path [inferred from the same section]. Bad fit: needing cross-repo contracts [inferred]. Its published benchmark covers retrieval only, dated June 2026, and says it does not measure the current release ("Retrieval benchmark").

## Protocol constraints
- Tool descriptions and schemas ship in `tools/list`; annotations must be treated as untrusted unless the server is trusted; clients SHOULD keep a human in the loop ([spec](https://modelcontextprotocol.io/specification/2025-06-18/server/tools), "User Interaction Model", "Tool"). [inferred] 100+ schemas are a standing context cost; Serena's REPL targets this ("Progressive disclosure").
- Servers MUST validate inputs and sanitise outputs ("Security Considerations"). [inferred] Two of gortex's advisories (w42c path confinement, 2hvx Origin check) are this failing; ccjq and vfwm are of other kinds.

## Tool facts: gortex
- What it is: Go single-binary daemon, tree-sitter plus optional LSP, SQLite graph, "175 (configurable) MCP tools" [source](https://github.com/zzet/gortex) (README).
- Licence: Apache-2.0 [source](https://api.github.com/repos/zzet/gortex). The April Show HN says "PolyForm Small Business" [source](https://hn.algolia.com/api/v1/search?query=zzet%20gortex&tags=story), so the licence changed or one is stale; date unknown.
- Latest release: v0.64.11, 2026-10-26 [source](https://api.github.com/repos/zzet/gortex/releases/latest). Repo created 2026-04-06; 2612 stars; 254 open issues.
- Activity: commits on 2026-11-29 and 2026-11-30, latest a merge of #1708 [source](https://api.github.com/repos/zzet/gortex/commits?per_page=5). Main is ahead of the release.
- Needs: nothing at runtime beyond the binary; Go 1.26+ and CGO only to build. LSP servers are not shipped. Telemetry is off by default. LLM providers and keys are optional [source](https://github.com/zzet/gortex) (README), [lsp.md](https://github.com/zzet/gortex/blob/main/docs/lsp.md).
- Advisories, 6 published [source](https://api.github.com/repos/zzet/gortex/security-advisories):
  - [GHSA-ccjq-25j8-m4ph](https://github.com/zzet/gortex/security/advisories/GHSA-ccjq-25j8-m4ph): high 7.8, `.gortex.yaml` `index.transforms` runs commands when an untrusted repo is indexed; affects <= 0.64.11, no patched version listed, published 2026-11-20.
  - [GHSA-2hvx-wq2g-73xw](https://github.com/zzet/gortex/security/advisories/GHSA-2hvx-wq2g-73xw): high 8.8, HTTP API without Origin validation allows cross-origin file write and RCE; fixed 0.64.8 per the API (its page says no patched version is known).
  - [GHSA-vfwm-crxp-4mh8](https://github.com/zzet/gortex/security/advisories/GHSA-vfwm-crxp-4mh8): high 7.2, CI workflow shell injection; fixed 0.64.8 per the API (its page says to be confirmed).
  - [GHSA-w42c-h7hr-f67p](https://github.com/zzet/gortex/security/advisories/GHSA-w42c-h7hr-f67p): high 7.8, `write_file`/`edit_file` escape repo confinement; fixed 0.55.0.
  - Medium (symlink read, CVE-2026-87003) and low (path traversal) also published.
- OSV: `osv.dev/list?q=zzet/gortex` returned no results [source](https://osv.dev/list?q=zzet%2Fgortex). One query only; treat as unconfirmed.
- Outside mention: the author's Show HN post (same HN link above), by the maintainer, with 3 points and 0 comments. No independent coverage found.
