# How web-mcp performed in past sessions

Measured on 2026-12-14. First pass by the run's author (`scripts/`), then checked and deepened by seven independent
agents (one re-derived every number from scratch; six investigated one question each). Their scripts and outputs are in
the session scratchpad (`wf/`), summarised here; where the first pass was wrong, this file now says what they found.

Sources:

- Claude Code transcripts (`~/.claude/projects/**/*.jsonl`): 8,604 web-mcp calls, 2026-10-16 → 2026-12-14 11:41Z
  (`scripts/sessions.mjs` → `scripts/calls.jsonl`; **never commit it**: it holds past queries and URLs).
- `~/.local/share/web-mcp/blocks.jsonl`: one line per engine run since 2026-11-28 (2,948 lines at the first cut, 3,145
  at the last; tables use the first cut unless noted).
- 745 archived Brave, 138 Google and 23 Semantic Scholar result pages under the projects' `.web/` folders.
- Codex rollouts (`~/.codex/sessions` and `~/.codex/archived_sessions`): 59 web-mcp calls, 2026-11-06 and 11-22.
- 12 live HTTP requests to 3 refusing hosts and doi.org (2026-12-14 11:47Z).

## Answer first

The thing that most looks like a bot is not the browser's fingerprint: **web-mcp keeps querying engines that are
already blocking it, because it doesn't recognise their block pages**, so it never rests them.

| #   | Finding                                                                                                                                                                                    | Numbers                                                                                                                                                                                                         | Kind                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| 1   | **Brave's proof-of-work captcha goes unrecognised**, so Brave never rests and is asked again on every search                                                                               | 377 of 715 unrecognised Brave runs since 11-28 were the captcha (`div.captcha-wrapper`, no form; `brave.rs:54` looks for `#captcha` / a captcha form: 0 of 444 pages match); 0 rests ever; each waits out 8.3 s | detection bug → bot behaviour |
| 2   | **Brave's new result layout is dropped** as unrecognised: every result link is `/go/v1#<token>` on Brave's own host, which `brave.rs:51` filters out                                       | 295 of 715; Brave's last answer was 2026-11-17 20:21Z                                                                                                                                                           | parser bug                    |
| 3   | **Google's soft and hard blocks go unrecognised**                                                                                                                                          | 13 "Verifying your request" interstitials and 3 "403. That's an error" pages in the block log (26 more 403s on 11-17); none rests Google                                                                        | detection bug → bot behaviour |
| 4   | **Google's and Semantic Scholar's zero-result pages read as unrecognised** and wait out the full timeout                                                                                   | Google 19 ("About 0 results"; the parser only knows "did not match any documents", on 0 of 138 pages); Semantic Scholar 14 ("No Papers Found" sits outside the `main` it checks)                                | parser bug                    |
| 5   | Real CAPTCHAs are rare                                                                                                                                                                     | 16 since 11-28: Google 6, DuckDuckGo 8, Scholar 2, in ~2,200 non-Brave runs                                                                                                                                     | bot signal                    |
| 6   | DuckDuckGo CAPTCHAs came only on **result-URL loads**, but a URL load happens exactly when the tab is new or its last run failed; typing vs "fresh or just-failed tab" can't be told apart | DuckDuckGo URL 8/113 vs typed 0/513 (Fisher p = 9e-7); new tab 4/47, after a failure 3/21, other warm URL loads 1/45 (p = 0.08). Google: no difference (URL 2/137, typed 4/404)                                 | confounded                    |
| 7   | One Google CAPTCHA drops Google from every search for 30 min                                                                                                                               | 12-14: 132 of 212 searches had Google resting                                                                                                                                                                   | policy                        |
| 8   | Parallel searches don't go with CAPTCHAs                                                                                                                                                   | captcha rate with 1 search running 9/404, 2–3: 2/535, 4+: 2/222; at most 2 sessions ever searched at once                                                                                                       | no signal                     |
| 9   | **`fetch` refusals are Cloudflare challenges the user agent doesn't change**                                                                                                               | stackoverflow.com, dl.acm.org, manualslib.de: 9 of 9 requests 403 `cf-mitigated: challenge` with web-mcp's, curl's and a Chrome user agent                                                                      | bot block (client, not UA)    |
| 10  | Search's own top-5 page fetches never use the browser fallback, so Cloudflare'd pages are just lost                                                                                        | 213 × 403 in 163 searches (stackoverflow.com 59), 87 × 429 (deepwiki.com 77)                                                                                                                                    | gap                           |
| 11  | `fetch`'s browser fallback rescues a third                                                                                                                                                 | 15 of 45 (dl.acm.org 5, manualslib.de 4, github.com 4 × 503); same status 16, empty 4, no browser 10                                                                                                            | partial                       |
| 12  | Not bot-related, found on the way                                                                                                                                                          | all 34 `fetch` 406s are doi.org: `text/markdown` first in web-mcp's Accept sends Crossref DOIs to Crossref's API instead of the publisher (measured); one 200 "Verify you are human" page came back as content  | bugs                          |

## What is no longer a problem

- **Timeouts and busy engines were the biggest loss before 11-25, and have been 0 since.** 62 searches timed out on
  all four engines and 48 named a busy engine, 10-28 → 11-22. The cause was every engine's ready check ending in `;`,
  which agent-browser never finishes (fixed in 530b65d6, 2026-11-25), plus the turn wait eating the engine deadline
  before 11-09. Since 11-25: 0 all-timeouts and 0 busy in 708 searches, 184 of them beside 4+ others.
- **"No browser for search" (51) was one outage**, 12-09 17:45Z → 12-14 10:40Z: Helium left PATH on 12-08, and Chrome for
  Testing can't start on NixOS. Fixed by the `WEB_MCP_CHROME` wrapper in nix-configuration (uncommitted there).
- **Google went from ~0 % to ~90 % answered in the week of 11-23.** ADR 0009 landed on 11-04, two weeks earlier, so
  the jump is more likely the 11-24/25 fixes (#182, #189, the `;` fix) than the automation flag.

## Search engines over time (transcripts)

Answered / searches without an explicit `engines` list, per week (fixed parser; Monday-UTC weeks).

| week of | google  | bing    | duckduckgo | brave  |
| ------- | ------- | ------- | ---------- | ------ |
| 11-02   | 2/98    | 44/98   | 30/98      | 34/98  |
| 11-09   | 5/207   | 117/207 | 79/207     | 49/207 |
| 11-16   | 5/103   | 80/103  | 42/103     | 6/103  |
| 11-23   | 33/36   | 36/36   | 35/36      | 0/36   |
| 11-30   | 328/401 | 367/401 | 353/401    | 0/401  |
| 12-07   | 40/46   | 44/46   | 20/46      | 0/46   |
| 12-14   | 76/212  | 212/212 | 177/212    | 0/212  |

## Block log (2026-11-28 → 12-14 11:40Z, 2,948 runs)

| engine          | runs | ok  | empty | captcha | unrecognised | timeout | resting | p50 / p90 ms |
| --------------- | ---- | --- | ----- | ------- | ------------ | ------- | ------- | ------------ |
| bing            | 701  | 647 | 18    | 0       | 9            | 27      | 0       | 4816 / 7079  |
| duckduckgo      | 699  | 511 | 85    | 8       | 3            | 19      | 73      | 2216 / 4906  |
| google          | 692  | 470 | 4     | 5       | 37           | 11      | 165     | 2729 / 6946  |
| brave           | 688  | 0   | 0     | 0       | 667          | 21      | 0       | 8297 / 8463  |
| scholar         | 84   | 81  | 0     | 2       | 0            | 0       | 1       | 916 / 2658   |
| semanticscholar | 84   | 66  | 0     | 0       | 16           | 2       | 0       | 1405 / 6480  |

Brave's 8.3 s is its ready check running out on the captcha page (results-page runs: 1.1 s median). Since this cut,
Google logged a 6th captcha (11:41Z) and 2 more zero-result pages.

## Other tools

| tool    | calls | errors | p50 / p90 ms    | main failures                                                                                        |
| ------- | ----- | ------ | --------------- | ---------------------------------------------------------------------------------------------------- |
| fetch   | 5,244 | 378    | 210 / 2,240     | 155 × 404, 68 × JSON refused, 34 × 406 (doi.org), 17 + 5 × 403                                       |
| search  | 1,532 | 232    | 11,359 / 27,795 | 62 all timed out (before 11-25), 51 no browser (12-09 → 12-14), 43 with a busy engine (before 11-18) |
| browser | 1,814 | 45     | 1,006 / 4,464   | 9 screenshot CDP timeouts, 5 target navigated                                                        |
| lookup  | 9     | 2      | 276 / 2,711     |                                                                                                      |
| rows    | 5     | 5      |                 | all errors                                                                                           |

Codex: 59 calls (43 fetch, 16 search) in 3 rollouts, all before the block log; same fan-out pattern, too few to change
anything above.

## Limits

- Typed vs URL load is confounded by design: a run types only when its engine's last run in this process returned
  results (`search.rs:227`, `:272`, `:486`), so there is no typed run on a new tab. Only a randomised trial separates
  them (new vs warm tab × typed vs URL, ~150 runs a cell).
- Google CAPTCHA counts are small (6); "bursts cause them" is not supported (9/593 at 0–9 same-engine runs in the prior
  10 min vs 5/574 at 10+).
- One IP throughout. The Cloudflare test used curl (OpenSSL), not web-mcp's rustls client.
- Two checkers disagree on Brave's mix on 12-14 (215 captcha / 21 results across all 745 archived pages vs 0 / 14
  among the 420 pages transcripts cite); the all-pages count is the wider one.
