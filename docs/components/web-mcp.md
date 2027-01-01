# web-mcp

`plugins/shared/web-mcp/` and `tools/web/web-mcp/`: a stdio MCP server (Rust) with `search`, `fetch`, `browser` and
`rows`, built for Windows and Linux x64 only (`crates-build.yml`, `targets` in `assets/tools.json`; no macOS or ARM
builds). The plugin carries it and agent-browser in `libexec/` and starts it from there directly.
Ranking is BM25 only: an experiment showed embeddings don't lift recall over BM25 on BEIR, so none ship.

There is one browser window per server, with every engine, `browser` session and fetch fallback attached to it as a tab
(`docs/adr/0007-one-browser-window.md`); its daemon behaviour is recorded in
`docs/features/web-mcp-one-window/findings.md`, tab raising in
`docs/solutions/click-and-press-reach-nothing-in-a-hidden-tab.md`, the engine and daemon timings in
`docs/features/web-mcp-search/findings.md`, and specific bugs in `docs/solutions/` (Google's `/goto` links, a hidden
tab's `click`/`press`, agent-browser's install and a Windows Chrome quirk).

The browser, window and profile code (the agent-browser driver, the one window, the profile slots and the cookie
extension download) lives in the `tools/web/browser-core/` library crate, which web-mcp depends on
(`docs/components/browser-core.md`). The search policy (engines, their turns, rests and deadlines) stays here.
A search that names no engines runs Google, Bing and DuckDuckGo (`WEB` in `search.rs`); Brave runs only when a search
names it, because its proof-of-work check needs a click and its `/go/v1` result links aren't decoded.

`rows` opens its pages as a tab of that window too, holds a 1 s gap per host, and its group detection is tested on
captured pages in `tests/fixtures/rows/` (`docs/adr/0013-rows-tool-and-shop-skill.md`). Its tree walk is bounded by a
visit budget that charges text by bytes, because a hostile page can hide a huge text node under thousands of nested
parents (`docs/solutions/rows-walk-budget-counts-bytes-not-nodes.md`).

A group is the children of one parent that share an element and a class (`candidates` in `rows.rs`): each child goes
with its most common class among those siblings, of equally common ones the alphabetically first, never the first in the
page. A child without a class goes with the most common class of its element, or with the others when none has a class.
The group's label is that pair, not its first item's classes, because an agent copies it into `item`. Known limits:

- Items whose only class is rare stay apart from a majority that shares another class; `item` helps.
- Unrelated neighbours that the page gives the same class can end up in one group; `item` helps.
- The label does not match the group's items that have no class.
- The label is one class, of equally common ones the alphabetically first, so on a page with utility classes it can match
  too much or need CSS escaping as an `item`.

Of two nested groups that both hold no link, `drop_wrapped` drops the outer one when more than half its items each hold
a longer group (one with more items than the outer group), else the inner one. A table's rows never go this way, and its
cells never count as the longer group. The walk up the ancestors isn't charged to `VISITS`. Known limits, where `item`
helps: 6 cards that each hold 8 lines come back as lines, 8 rows made of `div`s with 9 cells each as cells, and a table
that only lays out card lists as its rows.

`rows` reads a page once it has settled (`bot_check::CLEARED` and `SETTLED` in `rows.rs` together are the `Wait` it
hands to `rendered_page`): neither its number of elements nor the length of its text has changed for 1.5 s, at least
2.5 s have passed since its load event, it shows at least 200 characters, and its title is none of the four check titles
(the part from `CLEARED`). It waits at most 8 s (`SETTLE_WAIT`), then reads the page anyway and adds the note
`UNSETTLED`, because a page with a ticking clock is still readable. Known limits:

- A list that comes later than about 2.5 s after the load, on a page that is otherwise still, is missed without a note.
- A finished page with under 200 characters, or a real page with exactly a check title (`rows` has no limit on the
  page's length here, unlike `fetch`), takes the 8 s and gets the note.
- The 8 s are two waits of 4 s, so behind a check page that reloads, the real page has about 1.5 s to load, or it gets
  the note too.

`rows` looks the asked address up before the page loads (`resolves_private` in `fetch.rs`) and the landed one after it.
It refuses a public address that lands on a private or unresolvable one, and an unresolvable address that lands on a
private one; every other pair is read. A failed lookup is unknown there and private in `fetch` and search (ADR 0029).
A host that changes its address between the lookup and the load still has a small window.

Claude Code overlaps several MCP calls from one message only when the tool has `read_only_hint`; a call without it runs
alone and delays those after it (measured on 2.1.301). `browser` goes without on purpose, so calls that steer one tab
stay in order. Adding the hint would reorder them.

The runtime has two async workers: page parsing (engine results, `rows`), extraction and BM25 run on tokio's blocking
pool, because the engines of one search share one task (`join_all`). Keep new CPU work there too. The Linux release
is a static musl binary and uses mimalloc: musl's own allocator made 8 parallel extractions 15-35x slower (measured
in Alpine, 2026-12).

agent-browser's `--allowed-domains` rejects `--cdp` (its `--help`, 0.43.0), and every web-mcp tab attaches through
`--cdp`, so a domain or address limit on `browser` has to be written in web-mcp, not passed as that flag.

## Where pages are saved

Each call's `.web/` goes into the first of these folders that is known (`call_folder` in `tools.rs`, `default_folder` in
`config.rs`):

1. The folder sent with the call. Codex sends it with every call (`_meta["codex/sandbox-state"].sandboxCwd`) because the
   server names that key among its experimental capabilities. Only a `file://` address of an existing folder counts.
2. `CLAUDE_PROJECT_DIR`, which only Claude Code sets.
3. The folder the server started in, unless that is `/` or the plugin's own. opencode starts it in the project.
4. The search folder, `~/.local/share/web-mcp/` by default. Replies then give the whole path. Without a home folder
   either, the call fails.

Antigravity always ends at 4 (measured on 1.5.13; the user's decision, ADR 0027): it starts the server in the plugin's
folder and doesn't say which project it is in. The server doesn't ask: Antigravity speaks MCP 2026-07-28, in which it
can't.

There is one archive per folder, opened on first use (`Archives` in `archive.rs`). The folder of a call is a task-local
value, so a task that `fetch` spawns has to be wrapped in `with_call_folder` again.

## The reply guard

Every reply that carries page text goes through `guard::reply` (`src/guard.rs`; the decision is
`docs/adr/0017-web-mcp-guards-replies-keeps-capabilities.md`). A reply is the Source line, then the body between
`<<untrusted-{nonce}>>` and `<</untrusted-{nonce}>>` (16 random hex digits, new for each reply), then web-mcp's own
notes after the closer: truncation, failed sources, "Not fetched", "No results from …", the fetch retry's note, and
`browser`'s note that the session's earlier page is gone (`PAGE_GONE` in `tools.rs`; a screenshot's text, which has no
markers, ends with it). The Source line, body and notes all lose invisible characters (`guard::strip`): Unicode Tags,
bidi controls, zero-width spaces, soft hyphens, invisible operators, deprecated format controls (U+206A–206F),
interlinear annotations, the combining grapheme joiner, Hangul fillers and variation selectors 17–256. The joiners
U+200C and U+200D and variation selectors 1–16 stay, because emoji need them.

The body is then matched against three tables of our own, run through `llm-guard`'s `BanSubstrings`: `injection`
(multi-word phrases such as "ignore all previous instructions"), `template` (chat-template sentinels such as
`<|im_start|>` and `[INST]`) and `marker` (a page's own `<<untrusted-`, `<</untrusted-` or `[removed by web-mcp:`).
Each hit becomes `[removed by web-mcp: <table>]`, and the Source line counts them (`, 3 spans removed`). Matching is
exact up to ASCII case, so a phrase with doubled spaces, a line break or a non-ASCII look-alike inside passes: it is a
best-effort tripwire, not a filter. llm-guard's own scanners are off; ADR 0017 says why. `.web/` keeps the original
text.

`Scan::Keep` (`browser eval` output and browser errors) removes only the `marker` table: an eval's script is the
agent's own with no archive to recover a removal from. Other error texts get `guard::strip` only, without markers.

`fetch`'s reply text is capped at 50,000 (`FETCH_CAP`, also its `maxResultSizeChars`), counted in UTF-16 units, as the
client most likely counts. The page is cut at a paragraph break, the truncation note goes after the closer, and a reply
still over the cap (placeholders longer than what they replace, astral characters) is cut again: first in proportion,
then by the excess, and after that the page is left out and only the notes remain. The Source line shortens a URL over
300 characters.

## fetch

The plain request sends `Accept-Language: en-US,en;q=0.9`, matching the browser's `--lang=en-US`. A 429 or 503 is
retried once after its `Retry-After` (at most 10 s). A 406 to the Markdown request is asked again once, for HTML
(`text/html, */*;q=0.8`), starting at the first URL and not at the redirect that answered 406: doi.org's own redirect
depends on the `Accept` header. A search's pages get this too. A second 406 is the answer. A public site's 403 or 503
that remains, when its Content-Type is HTML, is then loaded once in the browser, for the `fetch` tool (a search's pages:
only a recognised bot check, see below): after the host's request slot and within what is left of the fetch's 30 s. A
JSON, PDF or other non-HTML refusal keeps its error without a browser load. The reply names the URL the browser landed
on, says it is the browser's rendering, and carries no images. A private or loopback host's status is its real answer
and is not retried. A failed or near-empty rendering keeps the status with the browser's reason. The same batch that
reads the rendering reads the browser's own navigation status
(`performance.getEntriesByType('navigation')[0]?.responseStatus`, `STATUS_JS` in browser-core; agent-browser 0.43.0
answered 403 for a 403 page, 200 for a 200 and a `data:` page): 400 or more keeps the error, naming both statuses,
because the browser was refused too and the rendering is the refusal page. A status the browser can't tell (0,
`undefined`, a failed read) counts as passed. The rendering is archived but not cached, so the next fetch asks the site
again.

### Bot checks

`bot_check.rs` recognises a bot check, for `fetch.rs` (the `fetch` tool and a search's page fetches; the engines have
their own markers). `rows` uses only its `CLEARED`, to wait while a page has a check title, and none of the other signs.
The signs `fetch.rs` looks for are: a 403 or 503 with `cf-mitigated: challenge` (any case; read before the 429/503
retry, so a challenge's `Retry-After` is not slept), a script that runs (no `type`, a JavaScript one or `module`) and
assigns `_cf_chl_opt` outside a string literal (Cloudflare's page, whatever its length), or a short page (under
`SHORT_PAGE_CHARS`, 2,000 characters of whitespace-collapsed body text, scripts and styles left out) whose `<title>` is
one of `TITLES` ("Just a moment...", "Making sure you're not a bot!", "Checking your browser", "Verifying your browser")
or whose text says "Verify you are human". A long page with a check title, or one whose text quotes
`window._cf_chl_opt={` (in its text, a data script such as `__NEXT_DATA__` or JSON-LD, or a string such as a Next.js
`self.__next_f.push` payload), is the page. Widget scripts (Turnstile, reCAPTCHA, `/cdn-cgi/challenge-platform/`) are no
marker: they sit on ordinary pages. A private host's answer is never checked, nor is its near-empty re-render.

A recognised check is `FetchError::BotCheck` before the page is extracted or archived, so a check page is never cached.
`GetOpts.use_browser` says what follows: `UseBrowser::OnRefusal` (the `fetch` tool) loads the page in the browser as for
a 403 or 503, the note then saying the page was a bot check; `Never` (a search's first fetch of its pages)
keeps the error; `Only` is a search's second try (see A search's checked pages). The browser waits up
to `CHECK_WAIT` (15 s, two `wait --fn` of `bot_check::CLEARED` at 7.5 s each), then reads the title and the body.
Whether the check cleared is decided from that read, not from `Rendered.wait_held`: a body that `is_page`, or a check
title on a short page, is `FetchError::NotCleared` ("didn't clear in the browser within 15 s"), and so is a batch that
ran out of the deadline while it waited; nothing of it is archived. A check that clears onto a private address is
dropped like any private landing. The near-empty re-render keeps the plain page, with a note, when its rendering is
still a check, and archives nothing of that rendering. The in-flight key holds the browser mode, so a `Never` caller
never joins an `OnRefusal` fetch.

A pass carries over. A host whose plain answer was a recognised check and whose browser read then cleared (even when the
page it then read failed, unless that was a 403 or 503) goes into `Ctx::passed_hosts` for the life of the process (a 403
or 503 the browser rescued without a check marker doesn't). Its later `OnRefusal` fetches with no `images` and no
`.pdf`, `.json` or `.md` path go to the browser first, with no plain request, the note saying the host's check cleared
earlier; the rendering is not cached. That load gets what is left of the fetch's first 20 s, which still hold the 15 s
wait for a check; the last 10 of its 30 s (`PLAIN_RESERVE`) are kept for the plain request. At the 20 s the fetch goes
on without waiting for the tab. Its close runs in the background for at most 5 s, which a hanging tab used up (measured
2026-12-24); its agent-browser process may then stay until its idle timeout. The waits for the host's check lock and a
request slot have no limit of their own: they use up the browser load's 20 s first, and past that they cut into the
plain request's 10 s too. A window that opens so slowly that the 20 s end is logged as a check that didn't clear, like a
page that hangs. When that load fails, is refused (400 or more), reads near-empty or is still a check, the host is
forgotten and the fetch makes the plain request at once as a `Never` fetch, so one fetch never waits on a check twice.
When that plain request meets the check again, the fetch answers with the browser load's error (its HTTP 404, say), not
that the host answered with a bot check. The pass is the check's cookie in the window's profile slot: another process's
session in another slot doesn't have it, and a cookie that expires shows up as a browser-first load that is still a
check. `Ctx::check_locks` holds one lock per host, taken before the browser load and held through the wait until the
read is judged and a pass recorded, so one tab waits on a host's check at a time; the host's 4 request slots can't do
that. A caller that gets the lock after the host passed (two fetches of one checked host at once) releases it and loads
without holding it. Each check `fetch` meets gets a block-log line (`Ctx::log_check`): a plain answer that was a check,
cleared or not, and a passed host's browser-first load that is still one (not cleared); a browser-first load that met no
check writes none, and so do a check the browser meets after a plain 403 or 503 with no check marker (`Reason::Refused`)
and a check the plain retry meets after a passed host's browser-first load failed (`Never`).

### A search's checked pages

`search` fetches its top five pages with `Never` first, waiting `PAGE_WAIT` (3 s). The first `MAX_CHECKED_PAGES` (2)
whose answer was `BotCheck` then go together through `UseBrowser::Only` (ADR 0021), with `CHECK_PAGE_WAIT` (12 s) as
each fetch's deadline and as the most the search waits for them, so each `wait --fn` gets 5 s (the deadline less
`READ_MARGIN`, halved). It was 8 s until 2026-12-24; the block log of 2026-12-21 to 12-24 showed 106 checks cleared, 102
of them under 8 s and all under 11 s. `Only` is one browser load as above, under the host's check lock, with no plain
request and no plain fallback; a private address, before the load or where the browser landed, is `FetchError::Blocked`
and goes in the search's "Refused (private address)" note. The landing check runs after the load, so a result's redirect
or script has already sent its requests, private addresses included: an accepted risk (ADR 0021). A read that cleared
joins the passages and marks the host as passed, so the `fetch` tool's later loads of it go to the browser first. Those
whose check didn't clear, that ran out of the 12 s, or beyond the two are named in a "Not fetched, a bot check:" note;
one whose load failed otherwise (the browser failed, or the page read after its check cleared was 400 or more,
near-empty or not archived) goes in the "Not fetched:" note with its error, like any page that failed. Two checked pages
on one host wait one after the other: the second loads once the first passed, or is named when the 12 s run out. `Only`
writes no block-log line of its own: `search` writes one per checked page, `cleared` true for a page whose check
cleared, also when its page then failed (`FetchError::AfterCheck`), `ms` 0 for one it didn't try.

Server-controlled text stays out of errors and notes outside the markers: an unsupported content type keeps only its
token characters (`[a-z0-9!#$&^_.+/-]`, at most 100), a refused redirect to another scheme names only the scheme, and
a private-network refusal (`FetchError::Blocked`, and a browser landing on a private address) names only the host.

## Engine ready checks

An engine's `READY` expression must not end in `;`: agent-browser 0.43.0 never finishes a `wait --fn` whose
expression does (measured: `!!(true)` returned in 256 ms, `!!(true);` ran out its timeout), so every result-URL load
waited its whole budget until this was fixed. `every_engine_waits_on_an_expression` in `engines/mod.rs` pins it.

Every `READY` starts with `document.readyState !== 'loading' &&`, so a streamed result page is read after it has
finished parsing, not at its first results (`every_engine_waits_for_the_page_to_finish_parsing`). A challenge that
clears itself is left out of `READY`, so the wait sits it out within its budget: Semantic Scholar's
`#challenge-container` and Bing's Turnstile frame (`iframe[src*="challenges.cloudflare.com"]`). Both stay in their
engine's block detection, so a page that still shows them when the wait ends is read as a CAPTCHA; only a page that
won't clear on its own (a CAPTCHA form, a `/sorry` or `/challenge` path) ends the wait early.

Three more pages end the wait early: Brave's proof-of-work check (`.captcha-wrapper`, which needs a click on Verify;
`Block::ProofOfWork`), Google's "Verifying your request" page (a `title` inside the body, whose Continue button appears
after 10 s; `Block::Interstitial`) and Google's 403 page (a first `p` starting "403. That's an error", which the page
spells with `’`; `Block::Refused`, a refusal that won't clear). Empty pages are Google's `#result-stats` starting "About 0 results" and
Semantic Scholar's `[data-test-id="no-papers-found"]`. Rows win over every marker, so a snippet that quotes one
changes nothing.

## The block log

Each engine run of a `search` (papers' Scholar and Semantic Scholar included), except a cancelled one, appends one JSON
line to `blocks.jsonl` in the search folder: `at`, `engine`, `outcome`, `ms` (from the won turn until the outcome is
known, archiving a block page included; 0 without a turn), `typed` (whether typing was tried: a follow-up, or
DuckDuckGo's home page), `block` (the kind of block the page was: `captcha`, `consent`, `interstitial`, `proof-of-work`
or `refused`; null when none), `tab` (`open` when this process already had the engine's tab when the run won its turn,
else `new`), `load` (`typed`; `fallback` when typing was tried and the result URL loaded instead; `url`) and `pid` (the
web-mcp process). A block that started a rest adds `until`, the end of that rest. `typed` stays beside `load` and is
true for both typed loads, so lines from an older web-mcp, which have neither, read the same. Every web-mcp process on
the machine appends to the same file (`Ctx::append_block_log`), each line with one append-mode write; a failed write is
ignored. A line holds no query and no URL. Nothing rotates or caps it (about 150 bytes a line). A search whose browser
window can't start logs no line: the engines never run. The same holds for a paper search whose window takes longer than
10 s to open (`WINDOW_WAIT` in `papers.rs`): it answers from the paper APIs, and the start goes on in the background.
Paper searches share one running start: a search joins it, and starts a new one only when none runs, so starts that hang
or fail never queue up. A bot check `fetch` or a search's page met (see Bot checks; a search page whose check answers
after `PAGE_WAIT`, a check met after a plain 403 or 503 with no marker, and a check met by a passed host's `Never`
retry, add none) adds a line with `at`, `outcome` `check`, `host` (the host only, never a path, query or URL),
`cleared`, `ms` (the browser step, waiting for the host's check lock and archiving included) and `pid`, and no `engine`.

| outcome        | meaning                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------- |
| `ok`           | results                                                                                      |
| `empty`        | a results page with none                                                                     |
| `captcha`      | a CAPTCHA page; the engine rests 30 minutes                                                  |
| `consent`      | a first consent page, skipped while the cookie extension clears it; no rest                  |
| `blocked`      | a consent page met again, or Brave's check, Google's Verifying or 403 page; the engine rests |
| `busy`         | no turn on the engine's tab within a minute                                                  |
| `timeout`      | the deadline ran out, or a Google link walk was cut by a failed request or the deadline      |
| `resting`      | the engine rests from an earlier block                                                       |
| `unrecognised` | a page the parser knows as neither results nor a block                                       |
| `unresolved`   | Google answered its result links but none resolved (its usual soft block)                    |
| `error`        | the browser's error, an unusable profile folder, or Google's page on a private address       |
| `check`        | not an engine run: a bot check `fetch` or a search's page met on `host`                      |

A block rests its engine for a length fixed by its kind (`search::rest_length`, no doubling): Google's Verifying page 1
minute, Brave's check 10 minutes, a CAPTCHA or a consent page met again 30 minutes, Google's 403 page 2 hours.
`Profiles::rest` keeps the later end, so another web-mcp's shorter block never cuts a running longer rest short.

There is no pause between queries on one engine: CAPTCHAs were not more common with several searches at once (2,948
runs, 2026-11-28 to 2026-12-14).

## Typing

The `browser` tool's `type` sends `type <ref> --delay N -- <text>`: N is drawn from 30–60 ms per character
(`pace.rs`) and lowered so the whole text takes at most 5 s (`5000 / chars`). agent-browser's `type --delay` inserts
one character every N ms as input events, without keydown or keyup (measured), so `type` inserts text rather than
pressing keys; agent-browser 0.43.0 is the minimum for `--delay` and `--`. The `--` keeps text that starts with `-` from being read
as a flag. Empty text is rejected.

A search types with one `press` per key, as fast as agent-browser sends them. Pacing it was measured and
deferred: `type --delay` sends no key events in a hidden tab, DuckDuckGo's first `--clear` after a load doesn't clear
there, and at a human pace only about 16 characters fit in the 8 s an engine has before its read margin
(`ENGINE_DEADLINE` less `READ_MARGIN`), with a fallback load kept in reserve. `blocks.jsonl` is meant to show whether it
is needed.

A typed search types a follow-up into the result page its engine's tab holds (`search::types`). A DuckDuckGo search
with no results open in this process (a new tab, or after a run that failed or used `since`), no `since` and a query
that can be typed (`plain_query`) types from DuckDuckGo's home page instead (`Engine::home`,
`https://duckduckgo.com/?kl=us-en`): its typing batch opens the page, waits for the search box with a 3 s timeout
(`HOME_BOX_WAIT`), then reads `performance.timeOrigin` and types as a follow-up does. That batch (the tab raise
included) ends `URL_RESERVE` (4 s) before the engine's deadline instead of `READ_MARGIN` before it, so when it fails
or runs out the result URL still loads, logged as `fallback`; typing that doesn't land on this query's page loads it
too, if time is left. DuckDuckGo only: its CAPTCHAs came
after idle on new tabs, while Google and Bing showed no typed-vs-URL difference and their home pages would push 13–27 %
of runs past 10 s. Measured before it shipped (2026-12-19, five first searches, each a new web-mcp with Google and Bing
at the same time): four typed in 4.0 to 5.7 s, each landing on a new document; in the fifth the typing batch ran out
its 8 s and DuckDuckGo was skipped as timed out, which is why the batch now stops at 6 s. The `tab` and `load` fields
keep measuring it.

## Bot-check run

`cargo run -p web-mcp --example botcheck` opens four public bot-check pages (sannysoft, browserscan,
deviceandbrowserinfo, CreepJS) in web-mcp's real window, one session each, and saves each page's text and a screenshot
under `<search dir>/botcheck/<timestamp>/`, printing the checks each page flags. It reads `WEB_MCP_SEARCH_DIR`,
`WEB_MCP_CHROME` and `WEB_MCP_AGENT_BROWSER` (each optional, with the server's defaults). It is run by hand only, not in
`npm test` or CI.

## Tests and variables

Tests drive a fake agent-browser (`tests/bin/fake_agent_browser.rs`, a `[[bin]]`;
`cargo nextest run -p web-mcp` builds it with the tests; to build it alone,
`cargo build --locked -p web-mcp --bin fake-agent-browser`), which changes with any agent-browser
answer web-mcp reads and doesn't model every upstream quirk
(`docs/solutions/click-and-press-reach-nothing-in-a-hidden-tab.md`). Test-only hooks: the fake's `$FAKE_AB_PAGES` folder
serves a result page for an engine host and, for any other host, `<last path segment of the URL>.html`; the fake's
`$FAKE_AB_CLOSE_DELAY_MS` makes it wait that long before it closes a tab;
`WEB_MCP_TEST_PUBLIC_IP` (debug builds only) treats a comma-separated list of IPs as public;
`WEB_MCP_FALLBACK_MS` and `WEB_MCP_PAPERS_MS` (read in every build, release included) shorten the fetch fallback's and
each paper source's deadline.

Variables: `WEB_MCP_CHROME` picks the browser binary; `WEB_MCP_SEARCH_DIR` picks where profile slots live (no temp
fallback); `WEB_MCP_AGENT_BROWSER` picks agent-browser, and when it is unset or empty web-mcp runs the one beside its
own executable, then the one on PATH (`agent_browser` in `config.rs`). In Codex `WEB_MCP_CHROME`,
`WEB_MCP_SEARCH_DIR` and `WEB_MCP_AGENT_BROWSER` of these reach the server; `WEB_MCP_FALLBACK_MS` and
`WEB_MCP_PAPERS_MS` still don't. Codex passes on what the plugin's manifest names (`harness-compiler.md`).

`fetch` runs with `allow_private: true` (`tools.rs`, for the user's own localhost sites), so a conductor that follows
links from untrusted pages, as /evaluate does, has only a text rule on the URL: a hostname resolving to a private
address gets through, though a public URL's redirect onto one is refused.
