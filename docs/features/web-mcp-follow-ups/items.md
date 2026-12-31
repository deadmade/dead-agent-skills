# web-mcp-follow-ups: the parked items

The parked follow-ups of web-mcp's fetch, search, paper search and browser, and of browser-core.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. hv-1

- **What:** web-mcp's `fetch` fails on many DOI links (doi.org): it asks for Markdown first in its Accept header, and those servers then answer HTTP 406, which fetch reports as an error instead of asking again for HTML.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/web/web-mcp/src/fetch.rs:26 `const ACCEPT_VALUE: &str = "text/markdown, text/html;q=0.9, */*;q=0.8";`, sent on every hop at fetch.rs:837. fetch.rs:767-777: only 429/503 are retried, every other non-success status becomes `FetchError::Status`; fetch.rs:289-294: only a 403/503 HTML page goes on to the browser. `git grep 406` over tools/web/web-mcp/src, its tests, docs/components and docs/solutions finds no handling. fetch.rs last changed in 6000826d (2026-12-23) without touching this.
- **Files:** `tools/web/web-mcp/src/fetch.rs`, `tools/web/web-mcp/tests/fetch.rs`, `docs/components/web-mcp.md`, `plugins/shared/web-mcp/README.md`
- **Note:** Likely fix: on a 406, one more request without `text/markdown` (a browser-like Accept). The old note counted 34 such 406 answers in the sessions. Not tried live in this pass; the test can use the fake server answering 406 to the Markdown Accept. Keep the retry inside the same deadline and host limit.

## 2. hv-2

- **What:** When `fetch` loads a page in the browser first (a host whose bot check cleared earlier) and that load fails, it falls back to a plain request, but the browser load may already have used the whole 30 s limit, so the fallback gets no time and the fetch ends as a timeout.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/web/web-mcp/src/fetch.rs:254 `until = now + deadline`; :269 the browser-first load gets `until` whole; inside it :618-620 `left = until - now, min(ctx.browser.fallback_deadline)`. Both limits are 30 s: tools/web/web-mcp/src/tools.rs:33 `FETCH_DEADLINE = 30 s`, tools/web/browser-core/src/browser.rs:312 `fallback_deadline: Duration::from_secs(30)`. Then fetch.rs:286-287 `let left = until.saturating_duration_since(now); run(ctx, url, left, opts)` and :398 `tokio::time::timeout(deadline, download(..))` with whatever is left, possibly zero. docs/components/web-mcp.md:129-130 describes the fallback without any reserve.
- **Files:** `tools/web/web-mcp/src/fetch.rs`, `tools/web/web-mcp/tests/fetch.rs`, `docs/components/web-mcp.md`
- **Note:** Fix is a cap on the browser-first load (for example the deadline less a reserve for the plain request), as search.rs does with `URL_RESERVE`. Existing tests to extend: `passed_host_falls_back_when_the_browser_fails` (tests/fetch.rs:1024); the fake agent-browser has a `waitms` knob and `WEB_MCP_FALLBACK_MS` shortens the browser limit. The bot check wait alone is 15 s (`CHECK_WAIT`, fetch.rs:40).

## 3. hv-3

- **What:** During a `search`, a result page that shows a bot check is loaded in the browser and given at most 8 seconds. A Cloudflare check took about 12 seconds on a first visit, so such pages are often reported as 'not fetched'. The idea is to wait longer.
- **Source:** `docs/history.md`
- **Kind and size:** feature, small; **choice open**
- **Seen:** tools/web/web-mcp/src/search.rs:41 `const CHECK_PAGE_WAIT: Duration = Duration::from_secs(8);`, used as the fetch deadline and the wait at search.rs:845-846. docs/components/web-mcp.md:146-149 still says: 'CHECK_PAGE_WAIT (8 s) ... That is often too short for the first visit to a host: in a live run Cloudflare's check cleared about 12 s after the page was opened (2026-12-14).' docs/adr/0021-search-pages-wait-out-bot-checks-in-the-browser.md:11 and :33 fix 'about 8 s' and '6-8 s slower'.
- **Files:** `tools/web/web-mcp/src/search.rs`, `tools/web/web-mcp/tests/search.rs`, `docs/components/web-mcp.md`, `plugins/shared/web-mcp/README.md`, `docs/adr/0021-search-pages-wait-out-bot-checks-in-the-browser.md`
- **Note:** The open choice is how much slower a search may get: every search that meets a check waits up to the new limit. The old note said to read the block log first. This machine has one (~/.local/share/web-mcp/blocks.jsonl, 2026-12-21 to 12-23, read in this pass): 135 `check` lines, 104 cleared; of the cleared ones 99 took under 8 s and 5 took 8.2-12 s (those can only be `fetch` calls); 4 not-cleared lines stopped at about 8 s (a search's limit ran out) and 16 have `ms` 0 (not tried, mostly beyond the two pages a search loads). The log does not say whether a line came from `search` or `fetch`. So the gain from a longer wait looks small here; raising `MAX_CHECKED_PAGES` (2) would touch more lines. Each `wait --fn` gets (limit - READ_MARGIN)/2, so the two constants move together.

## 4. hv-4

- **What:** A paper search (`search` with `papers: true`) starts the browser window before its engines run, with no time limit on that start. A stuck browser call can hold the whole paper search for up to 60 seconds, although each paper source otherwise has 8 seconds.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/web/web-mcp/src/papers.rs:662-663 '// The window starts before the engines' deadline; the API sources don't wait for it.' then `match ctx.browser.warm().await {` with no timeout; the engines get `ctx.cfg.papers_deadline` only afterwards (:668). `warm` (tools/web/browser-core/src/browser.rs:339-341) calls the window owner, whose calls are bounded only by `CALL_TIMEOUT = 60 s` (browser.rs:53, :277-282); a first start makes several such calls (tools/web/browser-core/src/window.rs:82-101). `papers_deadline` is 8 s (tools/web/web-mcp/src/config.rs:43-45).
- **Files:** `tools/web/web-mcp/src/papers.rs`, `tools/web/web-mcp/tests/papers.rs`, `docs/components/web-mcp.md`
- **Note:** A cold start of the window (Chrome launch, extension download up to 20 s) is legitimately slow, so the limit must not be the 8 s papers deadline or every first paper search loses Scholar and Semantic Scholar; pick the number from a measured cold start. On a timeout the engines should answer as skipped (as the `Err(why)` branch at papers.rs:674 already does) and the API sources still answer. A plain search has the same unbounded `warm()` (search.rs:719-722); the row names only papers.

## 5. hv-5

- **What:** When a `browser` session's tab is gone (closed by hand, or Chrome died and came back), web-mcp silently opens a new empty tab and repeats the command. The agent gets an empty page with no word that its earlier page was lost.
- **Source:** `docs/history.md`
- **Kind and size:** feature, small
- **Seen:** tools/web/browser-core/src/browser.rs:424-429: `Err(BrowserError::TabGone(_)) if !rebound => { rebound = true; ... tab new ...}` then the loop retries and returns the plain answer; :430-436 does the same for a new Chrome generation. `attached` returns only `Result<Value, BrowserError>`, so nothing tells the caller. tools/web/web-mcp/tests/browser.rs:162-185 `gone_tab_is_rebound_once` asserts only the commands, no note. `grep -i 'lost|rebound|note'` in the `browse` handler of tools/web/web-mcp/src/tools.rs finds nothing.
- **Files:** `tools/web/browser-core/src/browser.rs`, `tools/web/web-mcp/src/tools.rs`, `tools/web/web-mcp/tests/browser.rs`, `docs/components/browser-core.md`, `plugins/shared/web-mcp/README.md`
- **Note:** Two silent paths need the note: the rebind after `tab_gone` and the retry under a new generation. Only `browser` sessions should say it: engine tabs, `rows` and fetch tabs also go through `attached` and must stay quiet. An `open` after a rebind loses nothing; `snapshot`, `click`, `fill` and `eval` do. The note is web-mcp's own text, so it belongs after the untrusted markers (guard.rs conventions).

## 6. hv-6

- **What:** The parser for Semantic Scholar's result page was written from the site's markup without ever seeing a real result page, because the site always showed its human check. Its test with a real captured page is still switched off. Capture a real result page, add it as a test file and switch the test on.
- **Source:** `docs/history.md`
- **Kind and size:** test, small
- **Seen:** tools/web/web-mcp/src/engines/semanticscholar.rs:1-3: 'no result page was captured … the row selectors come from the site's current markup and are unverified'. Lines 69-76: `#[ignore = "needs a result page captured off the VPN without a burst (R8)"]` on `semanticscholar_parses_fixture`, which reads `tests/fixtures/engines/semanticscholar.html` at run time (:59-67); that file does not exist (the folder holds only `semanticscholar-captcha.html`, `-captcha-noscript.html` and `-none.html`). docs/features/web-mcp-search/findings.md:169 'unverified (result page not seen)', :287, :341.
- **Files:** `tools/web/web-mcp/tests/fixtures/engines/semanticscholar.html`, `tools/web/web-mcp/src/engines/semanticscholar.rs`, `tools/web/web-mcp/tests/fixtures/search/semanticscholar.html`, `docs/features/web-mcp-search/findings.md`, `docs/components/web-mcp.md`
- **Note:** Files corrected: the first path is the new file the test expects; added `tests/fixtures/search/semanticscholar.html`, a hand-written stand-in built on the same guessed markup (`data-test-id="search-result"`, `.cl-paper-abstract`) that the fake browser serves to tests/search.rs and tests/papers.rs. If the real page differs, the parser, its `READY` expression (semanticscholar.rs:10-17), that stand-in and the markers named in docs/components/web-mcp.md:173-182 change too. The capture is the uncertain part: in October the site answered its human check on 10 of 10 requests on both networks (findings.md:195, 202), but a real no-results excerpt was obtained in December (`semanticscholar-none.html`, commit bedafb25). If the agent's browser meets the check again, the user has to pass it in the window or save the page by hand; that part then needs the user.

## 7. hr-15

- **What:** Two tests of the browser library write a small fake browser program and start it at once. When all tests run in parallel they sometimes fail, probably because the system still sees the file as open for writing ("text file busy"). The tests should wait or retry until the program can start.
- **Source:** `docs/history.md`
- **Kind and size:** test, small
- **Seen:** tools/web/browser-core/src/profile.rs:821-826 `exe` writes the script with `std::fs::write` and sets its mode, with no wait or retry; the tests at :839 (`browser_order_is_env_then_newest_cft_then_helium_then_chromium`) and :930 (`helium_gets_a_wrapper`) start it right after. `grep ETXTBSY|ExecutableFileBusy` over tools/web finds nothing. docs/components/browser-core.md:64-66 still tells people to live with it: "can fail once in a full parallel run (probably \"text file busy\"). Run `cargo nextest run -p browser-core` again before looking for a cause."
- **Files:** `tools/web/browser-core/src/profile.rs`, `docs/components/browser-core.md`
- **Note:** Measure first: the cause was never confirmed ("not measured on the base"), and since #275 `npm test` and CI run the Rust tests with nextest, one process per test, which removes the usual cause (another test forking while the file is open). `npm run mutate:rust` still uses plain `cargo test` (docs/components/mutation-testing.md:128), where the race can happen. The source asked that the fix first fail with the race forced. A retry belongs in the test helper, not in the product's browser start. Remove the note in browser-core.md when fixed. Needs `-p web-mcp` beside `-p browser-core` so the fake agent-browser is built.

## 8. tt-15

- **What:** The browser-core page warns that two profile tests can fail once in a parallel run (probably "text file busy"). Since the Rust tests run under nextest, one process per test, the warning may no longer be true: check and delete or keep it.
- **Source:** `docs/features/faster-tests/flow.md`
- **Kind and size:** measure, tiny
- **Seen:** docs/components/browser-core.md:64-66 still has the note ("can fail once in a full parallel run (probably \"text file busy\")"). The two tests are `#[tokio::test]` at tools/web/browser-core/src/profile.rs:838-839 and :929-930; nextest is the runner since 0ed0f0da (#275), scripts/test.mjs:73.
- **Files:** `docs/components/browser-core.md`
- **Note:** The line asks for "some weeks on main"; nextest has been on main for three days (2026-12-21). An agent can decide it sooner: search the CI logs of crates.yml for a failure of the two tests, or reason that with one process per test no other test can fork while the fake browser file is open for writing, and run the two tests many times (needs cargo and nextest). The same sentence also tells you to run `cargo nextest run -p browser-core` again; keep or drop it with the note.
