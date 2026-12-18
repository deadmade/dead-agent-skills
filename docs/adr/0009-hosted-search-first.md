# web-mcp tries keyless hosted searches first and reads engines' pages only as the backup

ADR 0004 had `search` read engines' result pages in a browser of its own and rejected hosted keyless endpoints. The user
now calls that search "flaky at best" (not measured) and wants what opencode 2's `websearch` does: send the query to a
hosted service that needs no key, rotate to another when one is rate-limited. So `search` now tries **hosted
searches** first, in a fixed order (Exa, Parallel, Firecrawl, TinyFish, Tavily), and runs the engines of ADR 0004 only
when none of them returns results. This replaces the part of ADR 0004 that rejects hosted keyless endpoints; the rest
of it stands.

## Considered options

- **Adopt only opencode's cooldown and limits, no hosted service.** Rejected: it does not remove the engines'
  flakiness, only retries around it.
- **One hosted service (Exa) with the browser as backup.** Rejected by the user in favour of several: "but also add
  tavily, TinyFish etc pls".
- **Ask every hosted service at once and fuse the results.** Not chosen: it spends every free limit on each search.
  One answering service per search matches opencode (inferred, not measured).
- **Services with keys.** Rejected: the user wants no keys. A service that does not answer without one is dropped.

## Consequences

- **Queries leave the machine**, to up to five companies. Only the query is sent.
- **Keyless access is theirs to change.** Their free limits are undisclosed for Firecrawl, Parallel and TinyFish, Exa
  answers 403 off a direct IPv4 connection, and TinyFish's and Tavily's keyless headers are known only from opencode's
  code. A failing service is skipped and rested; the browser search remains.
- **Hosted results are not stored.** Only their URLs and titles go into `.web/`. No page found covers the services'
  terms on storing results, and Brave's terms forbade it (ADR 0004).
- **Hosted results skip the page fetch.** Their content is ranked as passages directly; a service that returns only
  short snippets gives thinner passages.
- **Papers and an explicit `engines` argument still use the browser.**
