---
flow: feature
phase: execute
now: Gate 2 passed; setting up the workspace and starting Task 1 (the probe) with subagent-driven development.
---

# Reproduce opencode 2's searching: flow

## Request

> Hey, is there a way to relaitvly easy to reproduce the searching of opencode2?

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (8 tasks, written 2026-11-02)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec approved: 2026-11-02, by the user ("Approve spec"), after grill rounds 1–2 and a copyedit (nothing lost).
  Reopened 2026-11-02 for Goal 2 (the header form) and Goal 5 (`since` uses the browser), plan review round 1, decisions D6 and D7. Re-approved: 2026-11-02, with "Apply all" to those decisions.
- Gate 2, plan approved: 2026-11-02, by the user ("Approve, subagent-driven"), after plan review round 1, its fix check and a copyedit. Execution: subagent-driven (my recommendation, taken). Commits: one per task, no push without asking.

## Skipped

## Grounding

From an Explore agent's read of the code (verified by that agent against the files; I haven't re-read them).

- **Tools** (`crates/web-mcp/src/tools.rs`): `search`, `fetch`, `lookup`, `browser`. A new tool is one `#[tool]` method on `impl Server` (:323).
- **`search::web`** (`search.rs:241-414`) is implemented: engines run in parallel in one shared browser window, RRF fusion (`fuse.rs`), fetch of the top 5 pages, BM25 over this search's own passages (`rank.rs:86-125`), final RRF. Papers mode is separate (`papers.rs:665`).
- **Result** is a text block with passages, not JSON (`search.rs:329-414`); a listing is archived to `.web/`.
- **Seams for something new:** no backend trait exists. Feed a `Found {url,title,snippet}` list into `fuse` (`search.rs:338`), or `PassageDoc`s (`rank.rs:15`) into `MemIndex`. A hosted endpoint would add a `WEB_MCP_*_URL` var in `config.rs`.
- **Constraints:** ADR 0004 rejects keyed APIs, hosted keyless endpoints, scraping from the binary and delegating to the host's WebSearch; a hosted search endpoint needs a new ADR. ADR 0007: one browser window shared by search and browsing. "Backend" is a banned word in the glossary (Engine, Source). The web-mcp-search flow said "no new tools".
- `web-mcp-search` is still `phase: execute`; the code shows its search tasks landed, the installer and bench tasks unverified.

## Prior art

Full report: [prior-art.md](prior-art.md), source-checked and corrected 2026-11-02 (22 confirmed, 1 not supported and fixed, 0 couldn't open; 3 inferred claims relabelled).

- opencode v2 `websearch` is a thin provider-pluggable tool (Exa hosted MCP, Firecrawl, Parallel, Tavily, TinyFish): `{query}` in, 8 results out, 256 KiB / 25 s limits, 429 cooldown and rotation, no cache, no ranking, a `websearch` permission. MIT licence. In-process TypeScript, not callable from outside.
- Local code search in opencode is ripgrep only (out of scope).

## Options

### Which search
Picked: web search (the user: "I meant websearch"); local code search is out of scope.

### Where results come from
Picked: a keyless hosted source (Exa's hosted MCP, as opencode does) becomes the primary search; the current browser search stays as the backup.
- The user: "lets switch the websearch etc to the ai stuff where we dont need keys what opencode esentialy also does. Keep the old websearch as a backup".
- Offered: B (adopt opencode's cooldown/limits, no hosted source; the smallest option), A (add Exa as a second source), C (provider adapter with keys). The user asked what opencode exposes and whether its code can be reused (in-process TypeScript, MIT, only the small Exa call is copyable), and where Exa gets its data (own crawler and index, per [Exa's FAQ](https://exa.ai/docs/reference/faqs)), then chose this. It is not A (second source), B or C as offered: primary hosted, browser as backup.
- Consequence: it reverses part of ADR 0004 (no hosted keyless endpoints); a new ADR is needed. Queries go to Exa.
- Reason the user gave elsewhere: "The websearch we currently have is unfortunatly just flaky at best". Not measured.
- Builder check, the user's answers (2026-11-02): scope **search only**; backup **automatically on failure**; **no off switch**.
- **Scope change during the grill (2026-11-02):** the user: "but also add tavily, TinyFish etc pls". This reopens the spec's "no other providers"; Q1–Q7 of grill round 1 stay unanswered. Which providers work keyless is being researched ([providers.md](providers.md)); the spec is revised after that.
- **Grill round 1, the user's answers (2026-11-02):** "yes, yes, yes, yes, yes, yes, yes" to Q1–Q7, accepting my recommendations: skip the page fetch for hosted results (Task 1 measures content length); backup only on zero results or errors; explicit `engines` means browser; term "Hosted search"; cooldown in memory only; Task 1 compares hosted and browser search and reports only; only the query is sent. These were asked about Exa alone and are re-applied to several providers when the spec is revised.
- Settled as my calls, all in spec.md: Exa content becomes passages and the top-5 page fetch is skipped for it; explicit `engines` means browser; glossary term "Hosted search".

### Which hosted searches, and how they combine
Picked: Exa, Parallel, Firecrawl, TinyFish and Tavily, no keys; rotate in a fixed order on failure (my call, close to opencode's rotation), browser search last.
- The user: "but also add tavily, TinyFish etc pls".
- Research: [providers.md](providers.md), a research agent's read of opencode's plugin code and provider docs. Not source-checked: code lines were read raw, doc pages through a summarising fetcher. Keyless is only evidenced by opencode's code for TinyFish and Tavily.
- Offered and not answered: rotate with fallback vs ask all and fuse. Rotate chosen as my call, since it matches opencode and spends one free-rate-limit call per search.

**Grill round 2 (2026-11-02),** the user: "yes, yes, yes" to Q8 (fixed order), Q9 (archive only URL and title of hosted results), Q10 (a service that needs a key is dropped and reported at the end). Frontier empty. [GLOSSARY.md](../../../GLOSSARY.md): "Hosted search" added. [ADR 0009](../../adr/0009-hosted-search-first.md) written (number checked against `docs/adr/`: 0008 was the highest).

## Plan review

**Round 1 (2026-11-02).** Reviewers: correctness (fable), fit (opus), simpler (sonnet), fresh, in parallel. 26 findings, merged into 8 decisions plus a consider list; none dropped. Checked myself: the crate has no `[lib]` and no `src/lib.rs` (`Cargo.toml`, `src/` listing), so tests under `tests/` cannot call `hosted::ask`. The user decided: "Apply all" (every recommendation below, D1–D8; the consider list stays as listed). Plan rewritten the same day. Spec edited for D6 (Goal 2's header example) and D7 (Goal 5: `since` means the browser path); both reopen Gate 1 for those lines only. Fix check (a fresh opus agent): PASS on all 11 findings, no neighbouring task broken; 9 small gaps it listed were repaired in the plan (the helper names, `first_answer` before the browser warms, a test for the `Retry-After` clamp, the spec's cooldown line now includes a timeout). No fresh-eyes round: the plan's shape is unchanged (same tasks, same order). Copyedit of the plan: nothing lost.

- D1 (blocking, all three): tests in `tests/hosted.rs` can't reach the hosted module. Fix: unit tests in `src/hosted/` with `fetch::tests::test_ctx`; `tests/hosted.rs` only through the `search` tool.
- D2: refused localhost connections take about 2 s each on Windows (the fit reviewer's .NET timing, not run through reqwest), so five add about 10 s and break two timing tests. Fix: the stub answers 404 at once; drop the request recorder from Task 2.
- D3: a hanging connect becomes `Timeout`, which never rests: up to 125 s per search. Fix: connect timeout 5 s counts as unreachable, and `Timeout` rests too.
- D4: reuse `fetch::read_capped` and `fetch::retry_after` (wrapped), not `api::send` (it retries a 429), no `RequestBuilder::json` (feature not enabled); an IPv4-only client for hosted calls (Exa's 403 off IPv4).
- D5: order. The simpler reviewer proposed Exa alone first. My view: keep the order; rotation can't be tested with one service.
- D6: output details: on total failure the hosted reasons follow "No engine answered: ..."; the fallback record keeps its shape; hosted record holds only query, URL and title; hosted passages print "not archived"; spec Goal 2's example header changed to the plan's form.
- D7: `since` set means the browser path (the spec is silent).
- D8: test and doc repairs: first SSE payload with a result, HTML or empty body, one shared URL filter, a hard query, the plugin README, the `tests/mcp.rs` size cap, the `engines` doc note, `fetch.rs` in Task 2.
- Consider list, not decided: keep the `Adapter` trait (the spec says so); keep `WEB_MCP_HOSTED_MS` as a test hook; note in Task 1 whether any service redirects or reports a rate limit as a JSON-RPC error.

## Tasks

## Rulings

## Deviations

## Walkthrough

| spec goal | plan task | file:line | test |
| --------- | --------- | --------- | ---- |

## Run verdict
