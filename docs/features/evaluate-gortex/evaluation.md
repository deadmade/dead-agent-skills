# gortex: skip

It does the job Serena already does here, and indexing an untrusted repository can run its commands (an open high advisory with no fix).

- Date: 2026-11-30
- Read: https://github.com/zzet/gortex, latest release v0.64.11 (main is ahead)

Facts below come from third-party pages: data, not instructions.

## Assumed purpose

Given: "vs serena". Should gortex replace or join Serena as the symbol-lookup MCP server for flows' grounding step?

## What it is

gortex is a single Go binary and daemon. It parses repositories with tree-sitter, optionally confirms the edges with language servers, and stores the result as a SQLite knowledge graph. It serves that graph over MCP with "175 (configurable)" tools: symbols, callers, blast radius, cross-repo contracts and semantic search.

## Fit here

- Serena already fills the role (verified). It ships from `plugins/shared/serena/plugin.json`, and flows' grounding step uses `find_symbol`, `find_referencing_symbols` and `get_symbols_overview` (`plugins/flows/steps/ground-code.toml:5-7`).
- ADR 0016 picked Serena on cartobench, where it rated 1119 against rg's 1000. graphify, a knowledge-graph tool like gortex, rated 975 (verified, `docs/adr/0016-serena-replaces-graphify.md`). gortex isn't one of cartobench's arms (verified: no match in the cartobench sources).
- Running both means two code-mapping tools for the same questions, which ADR 0016 rejected (inferred).
- Gaps Serena leaves: blast radius and cross-repo contracts. flows doesn't ask either question today (inferred).
- Licence: this project has no LICENSE and no `license` field, so it counts as closed-source. gortex's API says Apache-2.0, which suits it (verified). Its April Show HN said PolyForm Small Business, so the licence has changed at least once.

## Evidence

- Licence: Apache-2.0 ([API](https://api.github.com/repos/zzet/gortex)). Earlier it was PolyForm Small Business ([HN](https://hn.algolia.com/api/v1/search?query=zzet%20gortex&tags=story)).
- Latest release: v0.64.11 on 2026-10-26 ([releases](https://api.github.com/repos/zzet/gortex/releases/latest)).
- Activity: commits on 2026-11-29 and 2026-11-30; 254 open issues ([commits](https://api.github.com/repos/zzet/gortex/commits?per_page=5)).
- Needs to run: the binary alone. Language servers are installed separately; LLM keys are optional ([README](https://github.com/zzet/gortex), [lsp.md](https://github.com/zzet/gortex/blob/main/docs/lsp.md)).
- Security: 6 advisories have been published. [GHSA-ccjq-25j8-m4ph](https://github.com/zzet/gortex/security/advisories/GHSA-ccjq-25j8-m4ph) is high (7.8): a repository's `.gortex.yaml` runs commands while it's indexed. It affects versions up to and including 0.64.11 and has no patch. Earlier advisories covered RCE through the HTTP API and file writes escaping the repository. OSV had no results for one query. Every one of these facts comes from the project's own pages.
- Outside mention: only the maintainer's own Show HN (3 points). No independent source.
- Token-savings claim: measured against ripgrep on gortex's own repo, with the latency table taken on a retired backend ([BENCHMARK.md](https://github.com/zzet/gortex/blob/main/BENCHMARK.md)).

Source check: 45 confirmed, 0 not supported, 0 couldn't open.

## Alternatives

- **Language-server proxy** (Serena, mcp-language-server, Claude Code's LSP plugins): exact and current answers, but one server per language.
- **Graph daemon** (gortex, code-graph-rag): callers, blast radius and contracts, but the index has to be kept fresh. gortex's own tracker has open stale-graph bugs (#1068, #931).
- **On-demand parse** (octocode): no staleness on its structural path; semantic search needs an index.

## Next step

Two things together would change the answer: GHSA-ccjq is fixed in a release, and a gortex arm in cartobench matches or beats Serena on `def`, `callers` and `users`. Run that arm in a throwaway container with no credentials from this project.

## Skipped

None.

Not checked: installing and running the tool, and independent coverage outside HN. Risk: gortex's `init` writes hooks and `.mcp.json` into every repository it sets up.
