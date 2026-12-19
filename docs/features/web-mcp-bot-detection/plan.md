# web-mcp is treated as a normal user: plan

<!-- glance -->

```
Plan: web-mcp is treated as a normal user: plan · 8 tasks · ~1480 lines · 70 files
 1  [1 Engines recognise their…]
 2  [2 Rests by kind ←1]
 3  [3 Block-log lines that ca… ←2]
 4  [4 A browser read that wai… ←3]  [8 DuckDuckGo types from i… ←3]
 5  [5 `fetch` recognises a bo… ←4]
 6  [6 Passed checks carry ove… ←5]
 7  [7 A search's own pages ge… ←6]

#  does                                                          files  adds                            size
1  Teaches the engine parsers the pages they missed (Brave's p…  17     `Block::Interstitial`, `Block…  ~300
2  Makes each kind of block rest its engine for its own fixed …  7      `search::rest_length`           ~90
3  Adds to each engine's `blocks.jsonl` line the kind of block…  8      `Ctx::append_block_log`; `Bro…  ~150
4  Starts PR 2: lets browser-core load a page in a fetch tab, …  8      `browser_core::browser::Wait`…  ~200
5  Makes `fetch` recognise a bot check in a refusal or a 200 p…  10     `UseBrowser::{Never, OnRefusa…  ~300
6  Remembers, for the life of the process, the hosts whose rec…  5      `Ctx::passed_hosts`, `Ctx::ch…  ~170
7  Lets a search take up to two of its result pages that met a…  6      `MAX_CHECKED_PAGES`, `CHECK_P…  ~140
8  Measures, then (if it passes) makes a DuckDuckGo search wit…  9      `Engine::home`; `duckduckgo::…  ~130
```

<!-- /glance -->

## Design

Drawn from origin/main (52449a74), the session analysis in [sessions.md](sessions.md) and the grill's grounding
(workflow wf_985176f1-a9c: four agents, measured against 6,074 archived pages, the block log and 4 live fetches),
revised after plan review round 1 (workflow wf_0c306cd6-95d).

### Wiring map

| kind            | where                                                 | what                                                                                                                                      | req         |
| --------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| entry point     | `tools/web/web-mcp/src/tools.rs:406`                  | the `fetch` tool builds its `GetOpts` (may use the browser, may reach private addresses)                                                  | R4, R5      |
| entry point     | `tools/web/web-mcp/src/tools.rs:442`                  | the `browser` tool's description names bot-check pages and says to wait them out                                                          | R11         |
| entry point     | `tools/web/web-mcp/src/search.rs:47`                  | `WEB`, the engines a search runs when it names none: Brave leaves it                                                                      | R7          |
| call site       | `tools/web/web-mcp/src/search.rs:234`                 | typed search or result-URL load; DuckDuckGo with no results open goes through its home page                                               | R8          |
| call site       | `tools/web/web-mcp/src/search.rs:297`                 | a block rests the engine for its kind's length                                                                                            | R1, R2, R3  |
| call site       | `tools/web/web-mcp/src/search.rs:324`                 | the block-log line: kind, rest end, new tab, load method, process                                                                         | R10         |
| call site       | `tools/web/web-mcp/src/search.rs:692`                 | a search's page fetches: may use the browser for recognised bot checks, at most two                                                       | R6          |
| call site       | `tools/web/web-mcp/src/lookup/wayback.rs:47`          | Wayback's fetch says it never uses the browser                                                                                            |             |
| call site       | `tools/web/web-mcp/src/fetch.rs:224`                  | the browser fallback's gate, today tied to `allow_private`                                                                                | R4, R6      |
| call site       | `tools/web/web-mcp/src/fetch.rs:363`                  | the near-empty re-render, which can return a check page as content                                                                        | R4          |
| call site       | `tools/web/web-mcp/src/fetch.rs:402`                  | an archived page is cached, check pages included                                                                                          | R4          |
| module touched  | `tools/web/web-mcp/src/fetch.rs:183`                  | `Inflight`'s key gains the browser mode                                                                                                   | R6          |
| module touched  | `tools/web/web-mcp/src/fetch.rs:432`                  | `blocked_in_browser`: waits for the check to clear, remembers passed hosts, one wait per host, logs the check                             | R4, R5, R10 |
| module touched  | `tools/web/web-mcp/src/fetch.rs:547`                  | `download` reads Cloudflare's `cf-mitigated` header before its 429/503 retry                                                              | R4          |
| module touched  | `tools/web/web-mcp/src/fetch.rs:37`                   | `GetOpts`: "may use the browser" split from `allow_private`                                                                               | R6          |
| module touched  | `tools/web/web-mcp/src/main.rs:28`                    | `Ctx` holds the passed hosts and a per-host lock for check waits                                                                          | R5          |
| module touched  | `tools/web/web-mcp/src/engines/brave.rs:16`           | Brave's READY and parse look for `.captcha-wrapper`                                                                                       | R1          |
| module touched  | `tools/web/web-mcp/src/engines/google.rs:19`          | Google's READY and parse: the Verifying page, the 403 page, "About 0 results"                                                             | R2, R9      |
| module touched  | `tools/web/web-mcp/src/engines/semanticscholar.rs:44` | "No Papers Found" read from `[data-test-id="no-papers-found"]`                                                                            | R9          |
| module touched  | `tools/web/web-mcp/src/engines/mod.rs:62`             | `Block` gains the kinds that rest differently                                                                                             | R2, R3      |
| module touched  | `tools/web/web-mcp/src/engines/mod.rs:109`            | DuckDuckGo's home-page URL and search box                                                                                                 | R8          |
| module touched  | `tools/web/browser-core/src/browser.rs:741`           | `render_read` takes a wait expression with its own timeout, reads the title, reports whether the wait held, without keeping the tab       | R4          |
| module touched  | `tools/web/browser-core/src/browser.rs:673`           | `batch_with` lets several commands fail and reports each entry's success                                                                  | R4          |
| module touched  | `tools/web/browser-core/src/browser.rs:841`           | `rendered_page` passes the wait on                                                                                                        | R4          |
| module touched  | `tools/web/browser-core/src/profile.rs:342`           | `rest` keeps the later of the running rest and the new one                                                                                | R3          |
| new file        | `tools/web/web-mcp/src/bot_check.rs`                  | the bot-check list and the wait expression `fetch` uses                                                                                   | R4          |
| must not change | `tools/web/browser-core/src/profile.rs:194`           | headed window, `AutomationControlled` off, no `userAgent` key (ADR 0009)                                                                  |             |
| must not change | `tools/web/browser-core/src/browser.rs:124`           | `ATTACHED_TIMEOUT` 8 s, part of agent-browser's daemon fingerprint; new waits carry their own timeout                                     |             |
| must not change | `tools/web/browser-core/src/profile.rs:337`           | the `rest` file stays one timestamp, so an older web-mcp on the machine keeps resting                                                     | R3          |
| must not change | `tools/web/web-mcp/src/fetch.rs:533`                  | `private_landing` before the browser and on its landing, for search pages too                                                             | R6          |
| must not change | `tools/web/web-mcp/src/fetch.rs:423`                  | `wants_fallback` keeps `allow_private`: only the user's own `fetch` re-renders a near-empty page (ADR 0020 covers recognised checks only) |             |
| must not change | `tools/web/web-mcp/src/engines/mod.rs:218`            | rows win over a block or an empty marker, so a false marker can't hide results                                                            |             |
| must not change | `tools/web/web-mcp/src/search.rs:338`                 | one append-mode write per block-log line, shared by every process; no query or URL in it                                                  | R10         |
| must not change | `tools/web/web-mcp/src/fetch.rs:125`                  | the plain client's `web-mcp/` user agent and its lack of a cookie store                                                                   |             |
| must not change | `docs/adr/0009-no-automation-flag.md:1`               | no faked user agent, no overridden `navigator`, no hidden CDP; no click, solve or reload of a check                                       |             |

### Flow

```flow
you     @1,1  Agent                    {stage 1}
search  @1,2  search | Brave if named  {key, stage 1}
tab     @1,3  Engine tab | DDG types   {stage 1}
parse   @1,4  Parser | check kind      {key, stage 2}
rest    @1,5  Rest | by kind           {db, stage 2}
log     @2,5  blocks.jsonl             {db, stage 2}
fetch   @2,1  fetch, search pages      {key, stage 3}
checks  @2,2  Bot-check list           {new, stage 3}
browser @2,3  Browser | waits 15 s     {key, stage 3}
you -> search: query          {hot, stage 1}
search -> tab: each engine    {hot, stage 1}
tab -> parse: page            {hot, stage 2}
parse -> rest: check          {stage 2}
rest -> log: kind, end        {stage 2}
you -> fetch: URL             {hot, stage 3}
fetch -> checks: refused      {stage 3}
checks -> browser: known check {new, stage 3}
browser -> log: host, cleared {new, stage 3}
stage 1: A search reaches the engines it names, Brave only when asked; DuckDuckGo types on a new tab too.
stage 2: A recognised bot check rests the engine as long as its kind calls for, and is logged.
stage 3: A fetch or a search page that meets a known bot check waits it out in the browser, remembers the pass and logs it.
```

### Files

```files
+ tools/web/web-mcp/src/bot_check.rs  the bot-check list and wait expression for fetch
~ tools/web/web-mcp/src/fetch.rs  recognise, wait out and remember bot checks
    ~ blocked_in_browser  waits for the check to clear, one wait per host, logs it
    ~ download  reads the cf-mitigated header before the retry
    ~ get  browser mode in the in-flight key; a passed host's HTML fetch goes to the browser first
~ tools/web/web-mcp/src/search.rs  rests by kind, Brave out of WEB, DDG home page, log fields, search pages via browser
    ~ run_engine  rest length by kind; log fields
    ~ web  a second pass in the browser for checked pages
~ tools/web/web-mcp/src/engines/mod.rs  new Block kinds; DuckDuckGo home page
    ~ Block  kinds that rest differently
~ tools/web/web-mcp/src/engines/brave.rs  the real check marker
    ~ parse  .captcha-wrapper
~ tools/web/web-mcp/src/engines/google.rs  Verifying and 403 pages; About 0 results
    ~ parse  new block kinds and the empty marker
~ tools/web/web-mcp/src/engines/semanticscholar.rs  No Papers Found
    ~ parse  the empty marker
~ tools/web/web-mcp/src/engines/duckduckgo.rs  home-page URL and search box
~ tools/web/web-mcp/src/tools.rs  fetch options; the browser tool's description names bot checks
~ tools/web/web-mcp/src/lookup/wayback.rs  never uses the browser, said explicitly
~ tools/web/web-mcp/src/main.rs  passed hosts and check locks in Ctx; the block-log append
~ tools/web/browser-core/src/browser.rs  a render that waits without keeping the tab
    ~ render_read  takes a wait expression, reads the title
    ~ rendered_page  passes the wait on
    ~ batch_with  several commands may fail
~ tools/web/browser-core/src/profile.rs  rest keeps the later end
~ tools/web/web-mcp/tests/bin/fake_agent_browser.rs  answers the new wait and title; serves a check that clears and one that doesn't
~ tools/web/web-mcp/tests/search.rs  log fields, rests by kind, Brave not by default, checked result pages
~ tools/web/web-mcp/tests/fetch.rs  waiting, not cleared, 200 check pages, passed hosts
~ tools/web/web-mcp/tests/browser.rs  the near-empty re-render sends the new batch
~ tools/web/web-mcp/tests/mcp.rs  the browser description stays under its cap
~ tools/web/web-mcp/tests/fixtures/search/brave-blocked.html  real check markup instead of the made-up one
~ tools/web/web-mcp/tests/fixtures/search/google-none.html  About 0 results instead of the dead text
+ tools/web/web-mcp/tests/fixtures/engines/brave-proof-of-work.html  trimmed real Brave check, query removed
+ tools/web/web-mcp/tests/fixtures/engines/google-interstitial.html  trimmed real Verifying page
+ tools/web/web-mcp/tests/fixtures/engines/google-403.html  real 403 page, query removed
+ tools/web/web-mcp/tests/fixtures/engines/google-none.html  trimmed real zero-result page
+ tools/web/web-mcp/tests/fixtures/engines/semanticscholar-none.html  trimmed real No Papers Found
+ tools/web/web-mcp/tests/fixtures/engines/duckduckgo-home.html  trimmed home page with its search box
~ docs/components/web-mcp.md  rests by kind, bot checks in fetch and search, log fields, default engines
~ docs/components/browser-core.md  the waiting render and the later-end rest
~ plugins/shared/web-mcp/README.md  default engines, rests, bot checks, log fields
~ plugins/shared/web-mcp/plugin.json  default engines in the description
~ docs/features/web-mcp-bot-detection/scripts/blocks.mjs  reads old and new log lines
~ GLOSSARY.md  Bot check, Rest; Typed search for DuckDuckGo's new tab
~ docs/adr/0020-search-pages-wait-out-bot-checks-in-the-browser.md  already written; committed with Task 7
tools/web/web-mcp/src/fetch.rs uses tools/web/web-mcp/src/bot_check.rs
tools/web/web-mcp/src/search.rs uses tools/web/web-mcp/src/fetch.rs
```

### Seams

- Engine block kind (what an engine's bot check looks like): resolved in `engines/*.rs` (READY and parse, returning a
  `Block`); never seen by `search.rs` beyond the `Block` variant, `fetch.rs`, `tools.rs` or browser-core.
- Rest length: resolved in `search.rs` from the `Block` kind, stored through browser-core's `rest`, which keeps the later
  end; never seen by `engines/*.rs`, `fetch.rs` or `tools.rs`.
- Generic bot-check recognition (titles, `_cf_chl_opt`, `cf-mitigated`, Anubis): resolved in `bot_check.rs`; never seen
  by `engines/*.rs`, browser-core or `guard.rs`.
- May use the browser: resolved in `GetOpts`, set by `tools.rs` for `fetch` and by `search.rs` for its pages (recognised
  checks only, at most two); never seen by browser-core or `extract.rs`.
- Passed hosts and one check wait per host: resolved in `fetch.rs` with the set and the locks in `Ctx`; never seen by
  `search.rs`, `tools.rs` or browser-core.
- Waiting for a check to clear: the expression is `bot_check.rs`'s, the waiting is browser-core's `render_read`;
  browser-core never learns what a bot check is.

### Decisions

- **D1** Which markers recognise the engines' bot checks? → Brave `.captcha-wrapper`; Google a `body title` of "Verifying
  your request" and a first `p` starting "403. That's an error"; each matches all archived pages of its kind and none
  else (6,074 pages); the made-up Brave fixture is replaced by trimmed real pages.
- **D2** Does READY wait out the Verifying page or Brave's check? → No: both need a click (Google's Continue after 10 s,
  Brave's Verify), so READY ends the wait early on all three pages.
- **D3** How long does each kind rest? → Google Verifying 1 min, Brave check 10 min, CAPTCHA 30 min, Google 403 2 h,
  consent met again 30 min, each fixed; a shorter rest never cuts a running longer one short (`rest` keeps the later
  end); no doubling (user's choice in plan review: no data supports it; the log's `block` and `until` fields show
  whether blocks come back right after a rest). The `rest` file stays one timestamp, so an older web-mcp still reads it.
- **D4** Which pages count as empty? → Google `#result-stats` starting "About 0 results" (replaces "did not match any
  documents", 0 of 138 pages); Semantic Scholar `[data-test-id="no-papers-found"]`.
- **D5** Which engines type from the home page on a new tab? → DuckDuckGo only: its CAPTCHAs came after idle on new
  tabs, and Google and Bing show no typed-vs-URL difference while their home page would push 13–27 % of runs past 10 s.
- **D6** A minimum gap per engine? → Dropped (user's choice): no measured effect; the log's 10-minute volume can show
  whether a per-engine budget is needed later.
- **D7** How does `fetch` recognise a bot check? → `cf-mitigated: challenge` on a 403/503 (read before the 429/503
  retry), `window._cf_chl_opt` assigned inside a `<script>`, and known titles ("Just a moment...", "Making sure you're
  not a bot!", "Checking your browser", "Verifying your browser") or "Verify you are human" on short pages only; widget
  scripts (Turnstile, reCAPTCHA, `challenge-platform`) are not markers, they sit on ordinary pages.
- **D8** How does the browser wait? → Two `wait --fn` commands in one batch that share fetch's 15 s (7.5 s each, under
  agent-browser's 8 s default action timeout, the longest wait measured so far), then `get title`, the body and the URL;
  no reload, no click; a batch that times out with a wait in it counts as not cleared. agent-browser's `wait --fn` evaluates the
  expression every 100 ms in whatever document the page holds but stops at the first failed evaluate (its source, read
  at v0.43.0 and v0.45.0), so the second wait carries on after a reload that broke the first. Whether a check cleared
  is decided from what was read (title and body), not from the wait's success. No spike; Task 4 checks one live
  Cloudflare page by hand.
- **D9** How does a pass carry over? → The cookie stays in the window's profile slot (a session in another slot doesn't
  have it); `fetch` remembers a host only after a plain answer it recognised as a bot check cleared in the browser, and for the process sends
  its later HTML fetches (no `images`, no `.pdf`, `.json` or `.md` path) straight to the browser; a host whose browser
  load fails, is refused or reads empty is forgotten and gets the plain request at once.
- **D10** May a search's page fetches use the browser? → Yes, for recognised checks only, at most two a search, about 8 s,
  both private-address checks kept; the rebind risk is accepted in ADR 0020 (user's choice).
- **D11** What happens to Brave? → It leaves the default engines and runs only when a search names it; decoding its
  `/go/v1` links is a non-goal (user's choice).
- **D12** What does the block log carry? → `block` (kind or null), `until` on lines that started a rest, `tab` (new or
  open, from browser-core), `load` (typed, fallback, url), `pid`, and `typed` kept beside `load` so older web-mcp
  lines and today's readers still agree. `fetch` and a search's page fetches add a line per recognised check with
  `"outcome": "check"`, the host only, `cleared` and `ms`: `fetch` writes them for its own calls, `search` for every
  checked page, tried or not. Outcome strings keep their meaning.
- **D13** A built-in randomised trial of typing vs a fresh tab? → No: no option nobody sets; the new `tab` and `load`
  fields measure it over about three weeks of DuckDuckGo new tabs.
- **D14** How does the `browser` tool help with a bot check? → One sentence in its description (user's choice in plan
  review); no per-reply note, no extra browser command.
- **D15** How does the browser read decide a check cleared, and is the spike still needed? → From the read: the title
  (`get title`, as the body read has no `<head>`) and the body checked against the bot-check list; the wait's success is
  only reported. The spike is dropped (D8).
- **D16** How do two fetches of one checked host avoid waiting in two tabs at once? → A per-host lock in `Ctx` held
  through the browser wait; the second caller checks the passed hosts again once it holds the lock and loads the page
  directly when the first passed. The host slot (4 per host) can't do this. `UseBrowser::Only` (search's mode) is one
  browser load under this lock, behind both private-address checks, with no plain request and no fallback.
- **D17** What shape do block-log lines take so old and new readers and writers agree, and which checks get a line? →
  As D12; `scripts/blocks.mjs` reads both shapes and skips check lines in engine counts; a passed host's browser load
  writes a line only when it is still a check (`cleared: false`); one `Ctx::log_check` builds every check line.
- **D18** Does DuckDuckGo's home-page typing ship, and on what evidence? → It ships only after a live measurement in
  its task: 5 first searches with Google and Bing starting at the same time, at least 4 typed within the deadline;
  below that bar the task is dropped and the `tab`/`load` fields keep measuring. The box wait gets a 3 s timeout.
- **D19** Which names change after the naming review? → `Block::Interstitial` (Google's Verifying page),
  `Block::ProofOfWork` (Brave's), `Block::Refused` (Google's 403); `UseBrowser::{Never, OnRefusal, Only}` in
  `GetOpts.use_browser`; `bot_check.rs` with `is_page`, `is_title`, `is_short`, `is_cf_challenge`, `TITLES`, `CLEARED`; `Rendered.wait_held`;
  `Browser::has_tab`; `Ctx::append_block_log`, `Ctx::log_check`, `Ctx::passed_hosts`, `Ctx::check_locks`; `Engine::home`,
  `duckduckgo::{HOME, HOME_BOX}`; `MAX_CHECKED_PAGES`, `SHORT_PAGE_CHARS`.

## Global Constraints

- Engine block kind (what an engine's bot check looks like): resolved in `engines/*.rs` (READY and parse, returning a
  `Block`); never seen by `search.rs` beyond the `Block` variant, `fetch.rs`, `tools.rs` or browser-core.
- Rest length: resolved in `search.rs` from the `Block` kind, stored through browser-core's `rest`, which keeps the later
  end; never seen by `engines/*.rs`, `fetch.rs` or `tools.rs`.
- Generic bot-check recognition (titles, `_cf_chl_opt`, `cf-mitigated`, Anubis): resolved in `bot_check.rs`; never seen
  by `engines/*.rs`, browser-core or `guard.rs`.
- May use the browser: resolved in `GetOpts`, set by `tools.rs` for `fetch` and by `search.rs` for its pages (recognised
  checks only, at most two); never seen by browser-core or `extract.rs`.
- Passed hosts and one check wait per host: resolved in `fetch.rs` with the set and the locks in `Ctx`; never seen by
  `search.rs`, `tools.rs` or browser-core.
- Waiting for a check to clear: the expression is `bot_check.rs`'s, the waiting is browser-core's `render_read`;
  browser-core never learns what a bot check is.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack pack: rust-skills `rust-best-practices`.
- Two pull requests: PR 1 is Tasks 1–3 (engines, rests, log fields); PR 2 is Tasks 4–8 and starts from `main` after PR 1
  merges.
- Every item a task adds has a caller in that task's non-test code: the per-commit clippy gate denies dead code.
- ADR 0009 stands: no user-agent change, no `navigator` override, no hidden CDP, no click, solve or reload of a check;
  `profile.rs`'s owner config and `ATTACHED_TIMEOUT` stay as they are.
- The `rest` file stays one RFC 3339 timestamp and nothing else, so an older web-mcp keeps reading it.
- Every `wait --fn` expression starts `!!(` and does not end in `;` (agent-browser never finishes such a wait).
- No query, path or URL goes into `blocks.jsonl`: engine lines name the engine, check lines the host only; one
  append-mode `write_all` per line.
- Rests: Google "Verifying your request" 1 min, Brave's check 10 min, CAPTCHA 30 min, a consent page met again 30 min,
  Google's 403 page 2 h; fixed, no doubling.
- `fetch` gives a check up to 15 s in the browser, split over two waits of 7.5 s; a search tries at most 2 of its pages
  in the browser, within 8 s (two waits of 3 s).
- Rust checks from the repository root before each commit: `cargo build --locked -p web-mcp --bin fake-agent-browser`,
  the task's tests, then `cargo clippy --workspace --all-targets --locked -- -D warnings` and
  `cargo fmt --all -- --check`.
- `docs/features/web-mcp-bot-detection/scripts/calls.jsonl` holds past queries and URLs: never stage or commit it.
- `docs/adr/0020-search-pages-wait-out-bot-checks-in-the-browser.md` and the `GLOSSARY.md` entries (Bot check, Rest,
  Typed search) are already written in the worktree: Task 2 commits Rest, Task 5 Bot check, Task 8 the Typed search
  sentence (only if Task 8 ships; otherwise it is reverted), Task 7 the ADR. Stage files by explicit path; for
  `GLOSSARY.md` save `git diff GLOSSARY.md` to a scratch patch, cut it to the task's entry and stage that with
  `git apply --cached`.
- Fixtures cut from archived pages keep the markers and at most a few KB around them, with every query, search term
  and cookie value removed. Find them with `rg -l --no-ignore --hidden -g '**/.web/**/raw.html' '<marker>' ~/projects`
  (engine result pages are kept as `raw.html` by `search::keep_page`).

## Review Focus

- A long, ordinary page whose `<title>` is "Just a moment..." or whose text quotes `window._cf_chl_opt={`: it is the
  page, not a check, in the plain path and in the browser path (Task 5's tests).
- Two web-mcp processes resting one engine at once, a 2 h rest and a 1 min one, in either order: the 2 h rest stands
  (Task 2's tests).
- A check that clears onto a private-network address: the cleared page is dropped as today's private landings are, for
  `fetch` and for a search's page (Task 5's and Task 7's tests).
- Two `fetch` calls for one checked host at once: one browser tab waits at a time, and the second goes straight to the
  browser once the first passed (Task 6's test).
- A results page whose snippet quotes "Verifying your request" or "No Papers Found": rows still win and the engine
  doesn't rest (Task 1's tests).

## Test seams

- `Engine::parse(html, page) -> Parsed` and `Engine::ready_js()` (unit tests in `engines/*.rs` over trimmed real pages):
  catch a marker that misses or over-matches a captured page; miss markup the engines change later.
- `bot_check::is_page`, `is_title`, `is_short`, `is_cf_challenge` and `bot_check::CLEARED` (unit tests in
  `bot_check.rs`): catch false positives on ordinary pages and a malformed wait expression; miss checks whose markup
  isn't in the list.
- `search::rest_length(block) -> Duration` (unit test in `search.rs`): catches a wrong length per kind.
- `Profiles::rest` and `Profiles::resting` (unit tests in `profile.rs`): catch the file format an older web-mcp reads and
  the later end winning; miss truly simultaneous writers.
- `Browser::rendered_page` with a `Wait`, over the fake agent-browser (browser-core tests): catch the batch's commands,
  the waits' timeouts, the title read and `wait_held`; miss how a real `wait --fn` behaves across a check's reload (one
  live check by hand in Task 4).
- The MCP server over stdio with the fake agent-browser and a fixture HTTP server (`tests/search.rs`, `tests/fetch.rs`):
  catch the wiring, replies, rest files, cache and `blocks.jsonl` lines; miss real Chrome, real sites and real timing.

### Task 1: Engines recognise their bot checks and empty pages; Brave only when named

**Does:** Teaches the engine parsers the pages they missed (Brave's proof-of-work check, Google's "Verifying your
request" and 403 pages, Google's "About 0 results", Semantic Scholar's "No Papers Found") and takes Brave out of the
engines a search runs by default.
**Delivers:** R1, R2, R7, R9
**Depends on:** none
**Adds:** `Block::Interstitial`, `Block::ProofOfWork`, `Block::Refused`; fixtures `brave-proof-of-work.html`,
`google-interstitial.html`, `google-403.html`, `google-none.html`, `semanticscholar-none.html`
**Size:** ~300

**Files:**

- Modify: `tools/web/web-mcp/src/engines/mod.rs`
- Modify: `tools/web/web-mcp/src/engines/brave.rs`
- Modify: `tools/web/web-mcp/src/engines/google.rs`
- Modify: `tools/web/web-mcp/src/engines/semanticscholar.rs`
- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/src/tools.rs`
- Create: `tools/web/web-mcp/tests/fixtures/engines/brave-proof-of-work.html`
- Create: `tools/web/web-mcp/tests/fixtures/engines/google-interstitial.html`
- Create: `tools/web/web-mcp/tests/fixtures/engines/google-403.html`
- Create: `tools/web/web-mcp/tests/fixtures/engines/google-none.html`
- Create: `tools/web/web-mcp/tests/fixtures/engines/semanticscholar-none.html`
- Modify: `tools/web/web-mcp/tests/fixtures/search/brave-blocked.html`
- Modify: `tools/web/web-mcp/tests/fixtures/search/google-none.html`
- Modify: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `plugins/shared/web-mcp/plugin.json`

```files
~ tools/web/web-mcp/src/engines/mod.rs
    ~ Block  Interstitial, ProofOfWork, Refused
~ tools/web/web-mcp/src/engines/brave.rs
    ~ READY  .captcha-wrapper
    ~ parse  .captcha-wrapper is Block::ProofOfWork
~ tools/web/web-mcp/src/engines/google.rs
    ~ READY  Verifying title, 403 paragraph, About 0 results
    ~ parse  Interstitial, Refused, About 0 results
~ tools/web/web-mcp/src/engines/semanticscholar.rs
    ~ READY  no-papers-found
    ~ parse  no-papers-found is empty
~ tools/web/web-mcp/src/search.rs
    ~ WEB  Google, Bing, DuckDuckGo
    ~ run_engine  new kinds rest 30 min until Task 2, reported as blocked
~ tools/web/web-mcp/src/tools.rs
    ~ search  description names the default engines
```

**Interfaces:**

- Produces: `Block::{Captcha, Consent, Interstitial, ProofOfWork, Refused}`.

- [ ] **Step 1: Cut the fixtures** from archived pages (sessions.md): a Brave page with `.captcha-wrapper`, a Google
      "Verifying your request" page, a Google "403. That's an error" page, a Google page whose `#result-stats` starts "About 0
      results", and a Semantic Scholar page with `[data-test-id="no-papers-found"]`, each as `get html body` returned it,
      trimmed and with the query removed. Replace the made-up `#captcha` in `tests/fixtures/search/brave-blocked.html` with
      the real `.captcha-wrapper` markup and "did not match any documents" in `tests/fixtures/search/google-none.html` with
      the "About 0 results" markup.
- [ ] **Step 2: Write the failing tests:**
  - brave.rs `brave_proof_of_work_is_a_block`: `brave-proof-of-work.html` parses to `Parsed::Blocked(Block::ProofOfWork)`;
    remove `brave_captcha_is_a_block` (its `#captcha` marker never appeared in 745 archived pages).
  - google.rs `google_interstitial_is_a_block` → `Blocked(Block::Interstitial)`; `google_403_is_a_block` →
    `Blocked(Block::Refused)`; un-ignore the existing `google_no_results_is_empty` (it reads `google-none.html`, which
    now exists) and have it expect `Results(vec![])`; `google_rows_win_over_a_quoted_marker`: a
    results page whose snippet contains "Verifying your request" and "About 0 results" still parses as results.
  - semanticscholar.rs `no_papers_found_is_empty` → `Results(vec![])`.
  - mod.rs `ready_ends_on_every_new_marker`: for each new fixture, its engine's `ready_js()` names the marker the parser
    reads (`.captcha-wrapper`; `Verifying your request`; `403. That's an error`; `About 0 results`; `no-papers-found`),
    and Google's no longer names "did not match any documents".
  - tests/search.rs: `search_fuses_all_four_engines` becomes `search_runs_three_web_engines_by_default` (no Brave batch;
    Google, Bing and DuckDuckGo answer); `brave_runs_when_named`: `engines: "brave"` opens Brave, and its check page
    (marker `blocked`) rests Brave and the reply says `brave: blocked`.
  - Update the tests that assume Brave runs by default: every "Source: google, bing, duckduckgo, brave" assertion, the
    `ENGINES` constant, the `[bing, brave, duckduckgo, google]` order, the three `blocks(&mcp).len() == 8` counts (now 6)
    and `all_blocked_names_each_reason` (`brave: blocked`). Move the private-address result test to DuckDuckGo and the
    slow-engine timeout test to Bing; keep "Brave has no no-results page" with `engines: "brave"`.
- [ ] **Step 3:** `cargo test -p web-mcp --locked engines::` and `cargo test -p web-mcp --locked --test search` fail on the
      new tests.
- [ ] **Step 4: Implement.** Markers per D1 and D4. The READY expressions end on the same markers. `verdict` keeps rows
      first. In `run_engine`, the three new kinds take today's rest with `Outcome::Blocked`; `WEB` drops Brave. Update the
      `search` tool's description, `plugin.json`'s description and the README (lines 6, 9, 63 and 77 name Brave or four
      engines) and `docs/components/web-mcp.md` where they list the default engines.
- [ ] **Step 5:** The Step 3 commands pass.
- [ ] **Step 6:** Commit.

### Task 2: Rests by kind

**Does:** Makes each kind of block rest its engine for its own fixed length, and keeps a longer rest when another
web-mcp meets a shorter block on the same engine.
**Delivers:** R1, R2, R3
**Depends on:** Task 1
**Adds:** `search::rest_length`
**Size:** ~90

**Files:**

- Modify: `tools/web/browser-core/src/profile.rs`
- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/components/browser-core.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `GLOSSARY.md`

```files
~ tools/web/browser-core/src/profile.rs
    ~ rest  keeps the later of the running rest and the new one
~ tools/web/web-mcp/src/search.rs
    - REST
    + rest_length  the kind's fixed length
    ~ run_engine  rests by kind
```

**Interfaces:**

- Consumes: `Block` and its kinds (Task 1).
- Produces: `fn rest_length(b: Block) -> Duration` in `search.rs`; `Profiles::rest(&self, name: &str, until: Timestamp)`
  unchanged in signature, now keeping the later end.

- [ ] **Step 1: Write the failing tests:**
  - profile.rs `rest_keeps_the_later_end`: after `rest(name, now + 2 h)` then `rest(name, now + 1 min)`, `resting` reads
    `now + 2 h`; after `rest(name, now + 1 min)` then `rest(name, now + 2 h)`, it reads `now + 2 h`; an ended rest is
    replaced; the `rest` file holds exactly one timestamp.
  - search.rs `rests_by_kind`: `rest_length` is 1 min (`Interstitial`), 10 min (`ProofOfWork`), 30 min (`Captcha`,
    `Consent`), 2 h (`Refused`).
  - tests/search.rs `interstitial_rests_a_minute`: a Google Verifying page leaves `google/rest` 50 to 70 s ahead.
- [ ] **Step 2:** `cargo test -p browser-core --locked profile::`, `cargo test -p web-mcp --locked rests_by_kind` and
      `cargo test -p web-mcp --locked --test search interstitial` fail.
- [ ] **Step 3: Implement.** `rest` reads the running rest and writes only when the new end is later or the old one has
      ended (an unreadable file counts as ended). `run_engine` calls `profiles.rest(name, now + rest_length(b))`. Remove
      `REST`. Document the later-end rule in `docs/components/browser-core.md`, the lengths in `docs/components/web-mcp.md`
      (the outcome table's "rests 30 minutes") and the README (line 108).
- [ ] **Step 4:** The Step 2 commands and `cargo test -p web-mcp --locked` pass.
- [ ] **Step 5:** Commit, with `GLOSSARY.md`'s Rest entry only (Bot check comes with Task 5, the Typed search sentence
      with Task 8).

### Task 3: Block-log lines that can judge the change

**Does:** Adds to each engine's `blocks.jsonl` line the kind of block, when a rest it started ends, whether the tab was
new, how the query was loaded and which web-mcp process ran it, keeps today's `typed` field, and moves the line's write
into one shared method. Ends PR 1.
**Delivers:** R10
**Depends on:** Task 2
**Adds:** `Ctx::append_block_log`; `Browser::has_tab`; `Load` and `Block::as_str` in web-mcp
**Size:** ~150

**Files:**

- Modify: `tools/web/web-mcp/src/main.rs`
- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/src/engines/mod.rs`
- Modify: `tools/web/browser-core/src/browser.rs`
- Modify: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/features/web-mcp-bot-detection/scripts/blocks.mjs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`

```files
~ tools/web/web-mcp/src/main.rs
    + Ctx::append_block_log  one append-mode line in blocks.jsonl
~ tools/web/web-mcp/src/engines/mod.rs
    + Block::as_str  the kind's log name
~ tools/web/browser-core/src/browser.rs
    + has_tab  whether this process has the key's tab open
~ tools/web/web-mcp/src/search.rs
    + Load  typed, fallback, url
    ~ run_engine  block, until, tab, load, pid; typed kept
```

**Interfaces:**

- Consumes: the rest end `run_engine` computes (Task 2).
- Produces: `impl Ctx { pub async fn append_block_log(&self, line: serde_json::Value) }` (no search folder: nothing
  written; a failed write is ignored); `Browser::has_tab(&self, key: &str) -> bool`; `Block::as_str(self) ->
&'static str` giving `"captcha"`, `"consent"`, `"interstitial"`, `"proof-of-work"`, `"refused"`; `enum Load { Typed,
Fallback, Url }` with `as_str` giving `"typed"`, `"fallback"`, `"url"`.

- [ ] **Step 1: Write the failing tests** in tests/search.rs:
  - `log_line_names_load_and_tab` (Google and Bing only, so Task 8 leaves it unchanged): a first search logs
    `"load": "url"`, `"typed": false`, `"tab": "new"`, `"block": null`, a numeric `"pid"` and no `"until"`; a second search with another query logs `"load": "typed"`, `"typed": true`,
    `"tab": "open"`.
  - `log_line_names_the_rest_it_started`: a Google CAPTCHA page logs `"block": "captcha"`, `"outcome": "captcha"` and an
    `"until"` equal to `google/rest`'s timestamp; the next search's `resting` line has no `"until"`.
  - `failed_typing_logs_fallback`: with Google's `.nobox` marker the second search logs `"load": "fallback"`,
    `"typed": true`.
  - `log_lines_hold_no_query`: no line contains the query or any part of a URL.
  - Update the tests that count a line's fields (`as_object().len() == 5`) to the new count.
- [ ] **Step 2:** `cargo test -p web-mcp --locked --test search log_` fails.
- [ ] **Step 3: Implement.** `tab` is read with `has_tab` before the run starts (`"new"` or `"open"`); `load` is `Typed`
      when the typed page was used, `Fallback` when typing was tried and the URL then loaded, else `Url`; `typed` stays true
      for both typed loads. The append moves unchanged from `run_engine` into `Ctx::append_block_log`. `blocks.mjs` reads
      `load` when present, else `typed`, and skips lines without `engine`. Document the fields in
      `docs/components/web-mcp.md` and the README's block-log paragraph.
- [ ] **Step 4:** `cargo test -p web-mcp --locked` passes.
- [ ] **Step 5:** Commit. PR 1 is Tasks 1–3.

### Task 4: A browser read that waits for a bot check to clear

**Does:** Starts PR 2: lets browser-core load a page in a fetch tab, wait with its own timeout until a given expression
is true, read the title too and report whether the wait held, and makes `fetch`'s existing browser retry wait for a bot
check to clear.
**Delivers:** R4
**Depends on:** Task 3
**Adds:** `browser_core::browser::Wait`, `browser_core::browser::Rendered`; `tools/web/web-mcp/src/bot_check.rs` with
`CLEARED`
**Size:** ~200

**Files:**

- Modify: `tools/web/browser-core/src/browser.rs`
- Create: `tools/web/web-mcp/src/bot_check.rs`
- Modify: `tools/web/web-mcp/src/main.rs`
- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/tests/bin/fake_agent_browser.rs`
- Modify: `tools/web/web-mcp/tests/fetch.rs`
- Modify: `tools/web/web-mcp/tests/browser.rs`
- Modify: `docs/components/browser-core.md`

```files
~ tools/web/browser-core/src/browser.rs
    + Wait  expression and its own timeout
    + Rendered  html, landed, status, title, wait_held
    ~ render_read  two waits, the title read, wait_held
    ~ rendered_page  takes a Wait, returns Rendered
    ~ batch_with  several indices may fail; each entry's success reported
~ tools/web/web-mcp/src/fetch.rs
    ~ browser_page  passes bot_check::CLEARED, returns Rendered
~ tools/web/web-mcp/tests/bin/fake_agent_browser.rs
    ~ batch  after a held wait, answers <seg>.cleared.html; get title answers <seg>.title
```

**Interfaces:**

- Produces: `pub struct Wait<'a> { pub js: &'a str, pub timeout: Duration }`;
  `pub struct Rendered { pub html: String, pub landed: Url, pub status: Option<u16>, pub title: String, pub wait_held:
bool }`; `Browser::rendered_page(&self, url: &Url, deadline: Duration, wait: Wait<'_>) -> Result<Rendered,
BrowserError>`; `bot_check::CLEARED: &str`; `const CHECK_WAIT: Duration` (15 s) in fetch.rs.

- [ ] **Step 1: Write the failing tests:**
  - bot_check.rs `cleared_is_a_wait_expression`: `CLEARED` starts `!!(\n  document.readyState !== 'loading' &&`, ends
    with `)`, has no trailing `;`, and names `_cf_chl_opt`, "Just a moment...", "Making sure you're not a bot!",
    "Checking your browser" and "Verifying your browser".
  - browser-core `waiting_render_reads_the_title_and_whether_the_wait_held` (over the fake, with the pages in the fake's
    `<state>` folder): the batch is `open`, `wait --fn <js> --timeout T`, `wait --fn <js> --timeout T`, `get title`,
    `get html body`, `get url`, `eval`; with a held wait, `wait_held` is true and `title` is the fake's; for a
    `wait-fail` URL the call is `Ok` with `wait_held` false; the tab is closed both times.
  - browser-core `waits_share_the_budget`: with a 15 s `Wait` and a 30 s deadline each `--timeout` is 7500; with an
    8 s deadline each is 3000 (the deadline less `READ_MARGIN`, halved); never below 100.
  - browser-core `render_keeps_todays_batch`: `render` and `rendered_html` still send `open`, `get html body`,
    `get url` only.
  - browser-core `timed_out_wait_is_not_held`: for a `wait-slow` URL the call returns within the deadline as `Ok` with
    `wait_held` false (the reads run after the waits time out), or, when the batch itself runs out, as
    `BrowserError::Timeout`, which `fetch` treats as not cleared.
  - tests/fetch.rs `browser_retry_waits_for_a_check`: a public 403 HTML page is retried in the browser with a batch that
    holds the `wait --fn` with `CLEARED`, and a `<seg>.cleared.html` page comes back as the content.
  - Update to the new batch: tests/browser.rs `app_shell_falls_back_to_browser` (the near-empty re-render now sends the
    two waits, `get title` and the status `eval`), and fetch.rs's unit test `fallback_landing_on_private_url_is_dropped`
    (`browser_page` returns `Rendered`).
- [ ] **Step 2:** `cargo test -p browser-core --locked waiting`, `cargo test -p web-mcp --locked bot_check::` and
      `cargo test -p web-mcp --locked --test fetch browser_retry` fail.
- [ ] **Step 3: Implement.** `Op::Batch`'s and `batch_with`'s one `may_fail` index becomes a slice of indices, and
      `batch_with` returns each entry's `success` beside its result. `render_read` takes an `Option<Wait>`; `render` and
      `rendered_html` pass `None` and keep today's batch. With a wait it puts the two waits after `open`, each with
      `--timeout` `max(100 ms, min(wait.timeout, deadline − READ_MARGIN) / 2)`, both waits and the status read may fail,
      `wait_held` is the last wait's success, and the tab is closed as fetch tabs are today.
      `bot_check.rs` (`mod bot_check;` in `main.rs`) holds `CLEARED`, a literal JS expression true
      once the document is parsed, `window._cf_chl_opt` is unset and `document.title` is no check title. `browser_page`
      calls `rendered_page(url, deadline, Wait { js: bot_check::CLEARED, timeout: CHECK_WAIT })` for the refusal retry and
      the near-empty re-render and returns `Rendered`. The fake answers `<seg>.cleared.html` for `get html body` after a held
      wait and `<seg>.title` (else the URL) for `get title`, reading both from `$FAKE_AB_PAGES` or its `<state>` folder.
      Document `Wait` in `docs/components/browser-core.md`.
- [ ] **Step 4: Check one live page by hand.** Build the server, start it with a scratch project folder, and `fetch` a
      URL whose plain request sessions.md records as a Cloudflare 403 (Stack Overflow) twice, a few minutes apart. Record in
      flow.md's Grounding (measured): the reply, the time, and from agent-browser's output whether the first wait failed and
      the second held, read from a temporary print of each batch entry's `success` and `error` (never committed). If
      neither run reaches the real page, record that and stop for the user.
- [ ] **Step 5:** `cargo test -p browser-core --locked` and `cargo test -p web-mcp --locked` pass.
- [ ] **Step 6:** Commit.

### Task 5: `fetch` recognises a bot check and never returns one

**Does:** Makes `fetch` recognise a bot check in a refusal or a 200 page, give it up to 15 s in the browser, return the
real page or say the check didn't clear, never return or cache a check page, and lets search's pages be fetched with
the browser off by name; tells agents in the `browser` tool's description how to treat a check.
**Delivers:** R4, R11
**Depends on:** Task 4
**Adds:** `UseBrowser::{Never, OnRefusal}` replacing `GetOpts::browser_fallback`; `FetchError::BotCheck`,
`FetchError::NotCleared`; `bot_check::TITLES`, `bot_check::is_title`, `bot_check::is_page`, `bot_check::is_cf_challenge`,
`bot_check::is_short`, `bot_check::SHORT_PAGE_CHARS`
**Size:** ~300

**Files:**

- Modify: `tools/web/web-mcp/src/bot_check.rs`
- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/src/tools.rs`
- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/src/lookup/wayback.rs`
- Modify: `tools/web/web-mcp/tests/fetch.rs`
- Modify: `tools/web/web-mcp/tests/mcp.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `GLOSSARY.md`

```files
~ tools/web/web-mcp/src/bot_check.rs
    + TITLES  the check titles CLEARED names
    + is_title  a check title
    + is_page  a short check page, or _cf_chl_opt assigned in a script
    + is_cf_challenge  cf-mitigated: challenge
    + SHORT_PAGE_CHARS  2,000
    + is_short  under SHORT_PAGE_CHARS of text
~ tools/web/web-mcp/src/fetch.rs
    ~ GetOpts  use_browser: UseBrowser
    + UseBrowser  Never, OnRefusal
    ~ FetchError  BotCheck, NotCleared
    ~ Inflight  key holds the browser mode
    ~ get  OnRefusal goes to the browser on a refusal or a check
    ~ download  cf-mitigated challenge is BotCheck, before the 429/503 retry
    ~ run  a 200 check page is BotCheck, not archived; a re-render still a check keeps the plain page
    ~ blocked_in_browser  takes the plain status if any; a read that is still a check, or a timed-out wait, is NotCleared
~ tools/web/web-mcp/src/tools.rs
    ~ fetch  UseBrowser::OnRefusal; description says it waits for bot checks
    ~ browser  description says how to treat a bot check
~ tools/web/web-mcp/src/search.rs
    ~ web  pages use UseBrowser::Never
~ tools/web/web-mcp/src/lookup/wayback.rs
    ~ get  UseBrowser::Never
```

**Interfaces:**

- Consumes: `Rendered`, `CHECK_WAIT`, `bot_check::CLEARED` (Task 4).
- Produces: `pub enum UseBrowser { Never, OnRefusal }` (`GetOpts`'s default is `Never`); `GetOpts.use_browser`;
  `Inflight = Mutex<HashMap<(Url, bool, UseBrowser), Flight>>`; `FetchError::BotCheck(String)` (host; "{host} answered
  with a bot check") and `FetchError::NotCleared(String)` (host; "{host}'s bot check didn't clear in the browser within
  15 s"); `bot_check::is_title(title: &str) -> bool`; `bot_check::is_page(html: &str) -> bool`;
  `bot_check::is_short(html: &str) -> bool`; `blocked_in_browser(ctx, url, plain: Option<u16>, until)`; `bot_check::is_cf_challenge(headers: &HeaderMap) -> bool`.

- [ ] **Step 1: Write the failing tests:**
  - bot_check.rs `titles_are_checks`: `is_title` is true for each entry of `TITLES` ("Just a moment...", "Making sure
    you're not a bot!", "Checking your browser", "Verifying your browser"; surrounding whitespace ignored), false for
    "Stack Overflow", "Just a moment... with Rust" and ""; `cleared_names_every_title`: `CLEARED` contains each entry.
  - bot_check.rs `cf_chl_opt_in_a_script_is_a_check`: `is_page` is true for a page with `window._cf_chl_opt={` inside a
    `<script>`, whatever its title; `quoted_cf_chl_opt_is_not`: a 5,000-character article whose text quotes it is not.
  - bot_check.rs `short_check_title_is_a_check` and `long_page_with_a_check_title_is_not` (under 2,000 and over 3,000
    characters of text); `verify_you_are_human_only_on_short_pages`; `widget_scripts_are_not_checks` (Turnstile,
    reCAPTCHA, `/cdn-cgi/challenge-platform/` with an ordinary title).
  - bot_check.rs `cf_mitigated_challenge`: `is_cf_challenge` is true for `cf-mitigated: challenge` (any case), false
    without it and for `cf-mitigated: block`.
  - tests/fetch.rs `cf_challenge_waits_and_returns_the_page`: a public 403 with `cf-mitigated: challenge` and a
    `guarded.cleared.html` page → the reply holds the cleared text and the plain URL was hit once.
  - `cf_challenge_503_is_not_retried_plainly`: the same with 503 → the plain URL was hit once, with no `Retry-After` sleep.
  - `check_that_does_not_clear_says_so`: the same at `/wait-fail` with a `.title` of "Just a moment..." → an error naming
    the host and "bot check didn't clear", with no check-page text in the reply; at `/wait-slow` the same error comes
    back within 18 s.
  - `long_page_with_a_check_title_reads_in_the_browser`: a browser read titled "Just a moment..." with over 3,000
    characters of text is the page, not `NotCleared`.
  - `check_page_with_200_is_waited_out_and_not_cached`: a 200 Anubis page ("Making sure you're not a bot!", short) →
    browser opened, the reply holds the cleared page with the note "(The page was a bot check; this is the browser's
    rendering after it cleared.)", and a second fetch opens the browser again (nothing served from the archive).
  - `rerender_that_is_still_a_check_is_not_returned`: a near-empty 200 page whose browser rendering stays a check
    (`wait-fail`, check title) → the plain page and its note come back, and nothing from the rendering is archived.
  - `check_that_clears_onto_a_private_address_is_dropped`: `<seg>.landed` names `http://127.0.0.1/…` → an error naming
    the private host, nothing archived as the page.
  - tests/mcp.rs `lists_five_tools` stays under its 1,200-byte cap per tool with the new `browser` sentence.
  - Keep `rate_limited_page_is_not_retried_in_the_browser`, `blocked_private_page_is_not_retried`,
    `json_refusal_is_not_loaded_in_the_browser` and `browser_rendering_of_a_blocked_page_is_not_cached` passing unchanged;
    rewrite fetch.rs's unit test `no_fallback_without_allow_private` with `UseBrowser::Never`.
- [ ] **Step 2:** `cargo test -p web-mcp --locked bot_check::` and `cargo test -p web-mcp --locked --test fetch` fail on
      the new tests.
- [ ] **Step 3: Implement.** `SHORT_PAGE_CHARS = 2_000` characters of whitespace-collapsed body text. `is_page`: true
      when a `<script>` element assigns `_cf_chl_opt`, or the page is short and its `<title>` (head or body) passes
      `is_title` or its text holds "Verify you are human". `download`: a 403 or 503 whose headers pass `is_cf_challenge` is
      `BotCheck`, checked before the 429/503 retry. `run`: an HTML body passing `is_page` is `BotCheck` before extraction or
      archiving; a near-empty re-render whose read passes `is_page`, or `is_title(title)` while `is_short` holds, keeps the plain
      page with a note and
      is not archived. `get`: under `OnRefusal`, a 403/503 HTML status or `BotCheck` goes to `blocked_in_browser`; under
      `Never`, the error stands. `blocked_in_browser` takes the plain request's status when there was one (`None` for a 200 check page),
      wording its note for each case; a read whose body passes `is_page`, or whose title passes `is_title` while `is_short`
      holds, is `NotCleared`, whatever `wait_held` says, and so is a `BrowserError::Timeout` from the waiting render; the private-landing checks stay before the load and on the landing.
      `wants_fallback` becomes `opts.use_browser == OnRefusal && opts.allow_private && near_empty(page)`. `tools.rs`' `fetch`
      sets `OnRefusal` with `allow_private: true`; search's pages and wayback set `Never`. A private host's page is never checked (today's
      behaviour). The `browser` tool's description gains: "A 'Just a moment...' page is a bot check: wait, snapshot again,
      don't reload." Update the `fetch` description, the README (lines 16–17) and
      `docs/components/web-mcp.md`; commit `GLOSSARY.md`'s Bot check entry.
- [ ] **Step 4:** `cargo test -p web-mcp --locked` passes.
- [ ] **Step 5:** Commit.

### Task 6: Passed checks carry over, one wait per host, each check logged

**Does:** Remembers, for the life of the process, the hosts whose recognised check cleared in the browser so their later HTML
fetches go to the browser first, lets one fetch per host wait on a check at a time, falls back to the plain request when such a
browser load fails, and writes one block-log line per check met.
**Delivers:** R5, R10
**Depends on:** Task 5
**Adds:** `Ctx::passed_hosts`, `Ctx::check_locks`, `Ctx::log_check`
**Size:** ~170

**Files:**

- Modify: `tools/web/web-mcp/src/main.rs`
- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/tests/fetch.rs`
- Modify: `tools/web/web-mcp/tests/bin/fake_agent_browser.rs`
- Modify: `docs/components/web-mcp.md`

```files
~ tools/web/web-mcp/src/main.rs
    ~ Ctx  passed_hosts, check_locks
    + Ctx::log_check  one check line: host, cleared, ms
~ tools/web/web-mcp/tests/bin/fake_agent_browser.rs
    ~ batch  <seg>.waitms: a held wait sleeps, logging its start and end
~ tools/web/web-mcp/src/fetch.rs
    ~ get  a passed host's HTML fetch under OnRefusal goes to the browser first, falling back once to Never
    ~ blocked_in_browser  holds the host's check lock; remembers or forgets the host; logs the check
```

**Interfaces:**

- Consumes: `Ctx::append_block_log` (Task 3); `UseBrowser`, `FetchError::{BotCheck, NotCleared}` (Task 5).
- Produces: `pub passed_hosts: std::sync::Mutex<HashSet<String>>` and
  `pub check_locks: std::sync::Mutex<HashMap<String, Arc<tokio::sync::Mutex<()>>>>` in `Ctx`;
  `impl Ctx { pub async fn log_check(&self, host: &str, cleared: bool, ms: u64) }` (through `append_block_log`).

- [ ] **Step 1: Write the failing tests** in tests/fetch.rs:
  - `passed_host_goes_to_the_browser_first`: after a `cf-mitigated` check on `/guarded` clears, a fetch of `/other` on the
    same host opens the browser and the server sees no request for `/other`; a `.pdf` URL and an `images: true` fetch on
    that host make the plain request as today.
  - `plain_refusal_rescue_does_not_mark_the_host`: a plain 403 without a check marker that the browser rescues leaves the
    next fetch making a plain request (`browser_rendering_of_a_blocked_page_is_not_cached` keeps its 2 hits).
  - `passed_host_falls_back_when_the_browser_fails`: after a pass, a browser load that reads empty, or answers HTTP 403
    (`.status` file), forgets the host and makes the plain request at once, returning what that returns.
  - `two_fetches_of_one_checked_host_wait_one_at_a_time`: with `<seg>.waitms` of 1500 on both checked paths, two
    concurrent fetches' wait start and end lines in the fake's log do not overlap, and the second makes no plain request
    once the first passed.
  - `check_is_logged_by_host_only`: after a check fetch, `blocks.jsonl` has one line with `"outcome": "check"`, `"host"`,
    `"cleared": true`, `"ms"`, `"pid"`, `"at"`, no `"engine"`, and no path or query text; a passed host's browser load
    that met no check writes no line.
- [ ] **Step 2:** `cargo test -p web-mcp --locked --test fetch` fails on the new tests.
- [ ] **Step 3: Implement.** `get` under `OnRefusal`, for a host in `passed_hosts` and a fetch with no `images` and no
      `.pdf`, `.json` or `.md` path, loads the browser first; when that load fails, reads near-empty, is refused (400 or more)
      or is `NotCleared`, it removes the host and runs the plain path at once with `UseBrowser::Never` (no second browser
      wait inside one fetch). `blocked_in_browser` takes the host's lock from `check_locks` before the browser load and
      holds it through the wait, then checks `passed_hosts` again (a host passed meanwhile loads without waiting). It inserts
      the host only when the plain answer was `BotCheck` and the browser's read cleared (a read that cleared looks like any
      page, so a browser-first load can't tell it met a check). `fetch` writes `log_check` when the plain answer was
      `BotCheck` (cleared true or false) or a passed host's browser load was `NotCleared` (false).
      The fake's `<seg>.waitms` makes a held wait sleep that long and log `wait-start` and `wait-end` lines with
      wall-clock milliseconds. Add the two fields to fetch.rs's `test_ctx_with`. Document both in
      `docs/components/web-mcp.md`, with R5's per-profile-slot limit.
- [ ] **Step 4:** `cargo test -p web-mcp --locked` passes.
- [ ] **Step 5:** Commit.

### Task 7: A search's own pages get past bot checks

**Does:** Lets a search take up to two of its result pages that met a recognised bot check through the browser within
about 8 more seconds, keeping both private-address checks, names the pages it lost to a check, and logs every checked page.
**Delivers:** R6, R10
**Depends on:** Task 6
**Adds:** `MAX_CHECKED_PAGES`, `CHECK_PAGE_WAIT` in `search.rs`; `UseBrowser::Only`
**Size:** ~140

**Files:**

- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/adr/0020-search-pages-wait-out-bot-checks-in-the-browser.md`

```files
~ tools/web/web-mcp/src/search.rs
    + MAX_CHECKED_PAGES  2
    + CHECK_PAGE_WAIT  8 s
    ~ web  second pass in the browser; bot-check note; every checked page logged
~ tools/web/web-mcp/src/fetch.rs
    ~ UseBrowser  Only: one browser load, no plain request, no fallback
```

**Interfaces:**

- Consumes: `fetch::get`, `FetchError::{BotCheck, NotCleared, Blocked}` (Task 5); `Ctx::check_locks`,
  `Ctx::passed_hosts`, `Ctx::log_check` (Task 6).
- Produces: `UseBrowser::Only`: one browser load under the host's check lock, behind both private-address checks, with
  no plain request and no plain fallback, a private landing as `FetchError::Blocked(host)`, and no check line of its
  own (search logs).

- [ ] **Step 1: Write the failing tests** in tests/search.rs:
  - `result_page_behind_a_check_is_read_in_the_browser`: one fused result answers 403 with `cf-mitigated: challenge` and
    has a `.cleared.html` page → its passages are in the reply, the browser opened it once, and `blocks.jsonl` has a
    check line for its host with `"cleared": true`.
  - `third_checked_page_is_not_tried`: three checked results → the browser opens two, the reply's note "Not fetched, a
    bot check:" names the third, and `blocks.jsonl` has a check line with `"cleared": false` for it.
  - `checked_page_that_does_not_clear_is_named`: a `wait-fail` result is named in that note; with a `wait-slow` result
    instead, the search returns within 15 s, names it, and each of the fake's waits got a `--timeout` of at most 3000.
  - `checked_page_landing_private_is_refused`: a checked result whose browser landing is `127.0.0.1` → named in the
    "Refused (private address)" note with no "fetch tool" hint, and nothing from it in the passages.
  - `two_checked_pages_on_one_host`: both are tried one after the other under the host's lock; the second loads without
    a wait once the first passed, or is named in the bot-check note when the 8 s run out.
- [ ] **Step 2:** `cargo test -p web-mcp --locked --test search` fails on the new tests.
- [ ] **Step 3: Implement.** After the existing page wait, the first `MAX_CHECKED_PAGES` results whose answer was
      `BotCheck` run together through `fetch::get` with `UseBrowser::Only` and `CHECK_PAGE_WAIT` as the fetch's own
      deadline; a page that returns joins the passages; `Blocked` goes to the existing private-address note; the rest
      (`NotCleared`, timed out, or beyond the two) go in the bot-check note. Search writes `log_check` for every checked page:
      `cleared` true for a page that returned, false otherwise (untried pages with `ms` 0). Correct the
      README (line 164: the browser fallback now also runs for a search's checked pages, as ADR 0020 says) and document it in
      `docs/components/web-mcp.md`; commit ADR 0020 with it.
- [ ] **Step 4:** `cargo test -p web-mcp --locked` passes.
- [ ] **Step 5:** Commit.

### Task 8: DuckDuckGo types from its home page on a new tab, if measured to work

**Does:** Measures, then (if it passes) makes a DuckDuckGo search with no results open in this web-mcp (a new tab, or
after a failed run) open DuckDuckGo's home page and type the query, as a person would, instead of loading a results
address.
**Delivers:** R8
**Depends on:** Task 3
**Adds:** `Engine::home`; `duckduckgo::HOME`, `duckduckgo::HOME_BOX`; `search::plain_query`; fixture `duckduckgo-home.html`
**Size:** ~130

**Files:**

- Modify: `tools/web/web-mcp/src/engines/mod.rs`
- Modify: `tools/web/web-mcp/src/engines/duckduckgo.rs`
- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/tests/bin/fake_agent_browser.rs`
- Create: `tools/web/web-mcp/tests/fixtures/engines/duckduckgo-home.html`
- Modify: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `GLOSSARY.md`

```files
~ tools/web/web-mcp/src/engines/mod.rs
    + Engine::home  home page and its search box
~ tools/web/web-mcp/src/engines/duckduckgo.rs
    + HOME  https://duckduckgo.com/?kl=us-en
    + HOME_BOX  the home page's search box
~ tools/web/web-mcp/src/search.rs
    ~ run_engine  home-page typing with no results open
    ~ typing  optional home page: open, wait for the box with a 3 s timeout
    ~ typed_page  takes the home page
    + plain_query  types' plain-text rule, shared by both branches
~ tools/web/web-mcp/tests/bin/fake_agent_browser.rs
    ~ batch  an open with a click is a typing batch on the opened page; Enter adds q when missing
```

**Interfaces:**

- Consumes: `Load` (Task 3): home-page typing logs `"load": "typed"` and, when it fails and the URL loads,
  `"fallback"`.
- Produces: `Engine::home(self) -> Option<(Url, &'static str)>` (`Some` for DuckDuckGo only).

- [ ] **Step 1: Measure first.** In a scratchpad build with the home-page path written but not committed, run 5 first
      searches (a new web-mcp each time, Google, Bing and DuckDuckGo at once) against the real engines. Record in flow.md's
      Grounding (measured), per run: typed or fallback, DuckDuckGo's total ms, and whether the results page was a new
      document. Bar: at least 4 of 5 typed within `ENGINE_DEADLINE`. Below it, discard the change, revert `GLOSSARY.md`'s Typed search
      sentence, record the numbers, mark R8 deferred in flow.md and skip the rest of this task.
- [ ] **Step 2:** Capture DuckDuckGo's home page body, trim it to the search form and save it as `duckduckgo-home.html`;
      pick `HOME_BOX` as the selector matching its one query input.
- [ ] **Step 3: Write the failing tests:**
  - mod.rs `home_box_matches_one_element`: `HOME_BOX` matches exactly one element in `duckduckgo-home.html`; only
    DuckDuckGo has a home page.
  - search.rs `home_typing_opens_then_waits_for_the_box`: `typing(box, "a b", Some(home))` starts `open <home>`,
    `wait <box> --timeout 3000`, `eval performance.timeOrigin`, then today's click and keys.
  - tests/search.rs `new_duckduckgo_tab_types_from_the_home_page`: the first DuckDuckGo search's batch opens
    `duckduckgo.com/?kl=us-en`, types the query and logs `"load": "typed"`, `"tab": "new"`; Google's first search still
    loads its URL.
  - `since_search_skips_the_home_page`: with `since`, DuckDuckGo loads its URL.
  - `failed_home_typing_falls_back_to_the_url`: with DuckDuckGo's `.nobox` marker (the fake's box wait runs out its
    `--timeout`), the search loads the URL within `ENGINE_DEADLINE` and logs `"fallback"`.
  - Update for DuckDuckGo's new first search: `engine_tab_stays_between_searches` (DuckDuckGo's batch count and first
    batch), `same_query_loads_the_url`, `since_search_loads_the_url`, `odd_query_loads_the_url` (`any_click` counts other
    engines) and `each_engine_logs_one_line` (DuckDuckGo's first line is `"typed": true`).
- [ ] **Step 4:** `cargo test -p web-mcp --locked home` and `cargo test -p web-mcp --locked --test search` fail.
- [ ] **Step 5: Implement.** `run_engine` takes the home-page branch when `prev` is `None`, the engine has a home page,
      there is no `since` and the query passes `types`' plain-text rule; `typed_page` reads the time origin from the eval's
      position. The fake treats a batch with an `open` and a `click` as a typing batch on the opened URL, adds `q` at Enter when
      the URL has none (`with_q` replaces only today), and lets `.nobox` run out a box wait's `--timeout`. Split `types`'
      plain-text rule into `fn plain_query(query: &str) -> bool`, which both branches use. Commit `GLOSSARY.md`'s Typed
      search sentence here; on the Step 1 drop path, revert it instead. Document it in `docs/components/web-mcp.md` beside typed search and in the README
      (lines 63–64).
- [ ] **Step 6:** The Step 4 commands pass.
- [ ] **Step 7:** Commit.
