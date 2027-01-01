# web-mcp

A stdio MCP server (`web-mcp`, Rust) with four tools, available to Claude as `mcp__plugin_web-mcp_web__*`. Everything
they pull is archived in `.web/`, in the project where the harness names one, before Claude sees it. How to install it
in Codex, Antigravity or opencode is in the [main README](../../../README.md).

- `search { query, papers?, max_passages?, engines?, since? }`: reads Google, Bing and DuckDuckGo result pages in
  web-mcp's own browser, fuses them, fetches the top five results, and returns the best passages word for word (default
  8, at most 20), each with its URL, title and archive path. Ranking is BM25 over this search's own pages; there are no
  embeddings. `engines` (comma-separated: `google`, `bing`, `duckduckgo`, `brave`) and `since` (`day`, `week`, `month`,
  `year`) narrow it; Brave runs only when `engines` names it. With `papers: true` it queries OpenAlex, arXiv and
  Crossref plus Google Scholar and Semantic Scholar (`engines` picks among those two; the paper APIs always run), merged
  by DOI or arXiv id, one record per paper with its abstract (when no paper API has one, the first text an engine shows:
  Google Scholar's excerpt, or the start of Semantic Scholar's abstract or, marked `TLDR:`, its short summary). When the
  browser window takes longer than 10 s to open, a paper search answers without those two and says so; the window goes
  on opening in the background, and the next paper search tries again if that failed. One engine failing never fails the
  search; if none answers, the call says why. Up to two of the fetched pages that answered with a recognised bot check
  are loaded in the browser, about 12 s at most; those whose check doesn't clear in time, and any beyond two, are named
  in a "Not fetched, a bot check" note; one that fails otherwise is listed with its error like any page that failed. See
  "How search reads engines" below.
- `fetch { url, images? }`: a whole page as markdown (HTML main content, PDFs and JSON as text). With `images: true`, up
  to six content images come back downscaled. A server that refuses the request for Markdown with a 406 is asked again
  for HTML. A page that is empty without JavaScript is re-fetched through the browser, and so is a public site's HTTP
  403 or 503 HTML page or bot check (Cloudflare's challenge, Anubis, a short page titled "Just a moment..."): once,
  waiting up to 15 s for a check to clear, never clicking or reloading it. A check page is never returned or cached; one
  that doesn't clear is an error that says so. Once a host's check has cleared, that server process loads the host's
  later HTML pages in the browser first (not with `images: true`, nor a `.pdf`, `.json` or `.md` path); a load that
  fails or is still a check goes back to the plain request; if that meets the check again, the error is the browser's
  (its 404, say). The browser's copy comes without images and is not reused by a later fetch. A 403 or 503 that isn't
  HTML (JSON, a PDF) stays an error, and so does one the browser's own load gets 400 or more for too. The reply's text
  is capped at 50,000 characters, counted in UTF-16 code units; a longer page ends with the archive path of the whole
  page. An error names a server's content type by its plain characters only, and a refused redirect by its scheme or
  host, not its full URL. A URL fetched earlier in the run comes from the archive, except localhost, private-network
  addresses and JSON.
- `browser { action, session, url?, ref?, text?, key?, js? }`: drives agent-browser. `session` is required, and each
  session is a tab of web-mcp's browser window (named per server process, and closed again when the server exits). Actions: `open`, `snapshot`, `click`, `fill`, `type`, `press`, `scroll`, `screenshot`,
  `console`, `network`, `eval`, `close`. `type` inserts one character every 30 to 60 ms, faster for a long text so it
  takes at most 5 s. When the page a session had opened is gone, because its tab was closed or the browser restarted,
  the next action runs in a new tab and its reply says so once; an `open` doesn't need to.
- `rows { url, group?, item?, limit? }`: opens one page in a throwaway tab of web-mcp's browser window and returns its
  repeating items (ads, products, search hits) as numbered rows: the item's text on one line, cut in the
  middle at about 200 characters, so a price at the end stays, and its first link, made absolute. `rows` ends a row with
  " …" when it did not read the item to its end. It groups sibling elements outside `nav`, `header` and `footer`: each
  goes with its most common class among its siblings of the same element (of equally common ones the alphabetically
  first), so a promoted ad with an extra class stays in the list, and one without a class joins the largest list. Items
  whose only class is rare stay apart from that list, and a page that gives unrelated neighbours the same class can get
  them mixed; then `item` helps. A group's label names the element and the class its items share (`LI.ad`), so as an
  `item` it does not match the items without a class. `rows` scores each group by its count times its text
  volume (each item's text counted up to 400 characters) times the square of the share of its items that hold a link,
  drops a group nested inside a better one, and returns the two largest (`group` 1 or 2 picks one).
  Where lists hold no links, also on a page with links elsewhere, it returns the cards and not the
  sections around them: an outer group goes when more than half of its items each hold a longer list, so the two largest
  lists come back, and `item` gets the items of all sections.
  A table's rows never go for what their cells hold. Without links, 6 cards that each hold 8 lines still come back as
  lines, 8 rows made of `div`s with 9 cells each as cells, and a table that only lays out card lists as its rows; `item`
  helps there too.
  `item`, a CSS selector, overrides the guess: on a Geizhals result page the guide text is group 2, so the filters are
  read with `item`. `limit` is 1 to 200 (default 30); the reply is capped at about 12,000 characters, never cuts a row
  in half, and ends each group with `Showing <k> of <total>.`. It waits until the page has
  settled: its number of elements and the length of its text have not changed for 1.5 s, its load is at least 2.5 s ago
  and it shows at least 200 characters. After 8 s it reads the page anyway and adds a note that the page had not settled,
  so the list may be incomplete. It neither scrolls nor turns pages, and it misses a list that comes later than about
  2.5 s after the load on a page that is otherwise still. It keeps a 1 s gap between its pages to one host (a `fetch` to
  that host right after it waits for the rest). The page is archived under `.web/`. With no group found it gives the first heading, the text length and two
  hints: try `item`, or the page may still be loading. It does not detect bot walls, but it waits while a page has one of
  four known check titles ("Just a moment..." is one). Detection is tested on captured pages
  in `tools/web/web-mcp/tests/fixtures/rows/`.

## How search reads engines

Each web-mcp server (one per Claude Code session) opens one visible browser window, on the first `search`, `browser`,
`rows` call or fetch fallback, and closes it when it exits. Everything runs as a tab of that window: one tab per engine,
kept and reused by later searches, one per `browser` session, and one per `rows` call or fetch fallback, closed after
it. When an engine's last search in this session got results for another query, its next search types the query into the
result page already open in that tab, as a person would (Google, Bing, DuckDuckGo, Brave and Scholar; not Semantic
Scholar). DuckDuckGo types with no results open too (a tab's first search, or one after a search that failed or used
`since`), from its home page, which it opens first and gives at most 6 s: when the page, its search box (3 s at
most) or the typing doesn't finish in that time, the result URL loads in the time left, at least 4 s; a typing that
doesn't land on this query's page loads it too, if time is left. Every other search loads the result URL: for Google, Bing, Brave,
Scholar and Semantic Scholar a tab's first and one after a search that failed or used `since`; for every engine
any `since`, a repeated query, one with odd spacing, or a follow-up typing that doesn't land on this query's page. A
follow-up typing that runs out of time skips the engine as timed out. Engines still run in parallel, except that typing
takes turns (below). If you close the window, the next call opens a new one; if the browser crashes, it is restarted.
Either way, a `browser` session that had a page open gets the note that it is gone. On Windows the browser also goes
when web-mcp is killed.

A browser window delivers `click` and `press` only to its front tab, and reports them done when the tab is behind
another. So before `click`, `press` and a typed follow-up search, web-mcp brings that session's tab to the front with a
request to the browser's local debug port (it ignores any proxy in the environment). You will see the window's front
tab change while Claude works, and a window in the background may take the focus from what you are doing (not
measured). Only one tab can be in front, so engines type one at a time: a typed follow-up search takes about the sum of
its engines' typing, not the longest. An engine that has waited 5 s for its turn brings its own tab forward and types
anyway, which takes the front from the engine typing then: either may lose its keys, and its search loads the result
URL instead. With the three default engines that happens once each engine's typing takes about 2.5 s (1.7 s with
four). Search typing presses the keys as fast as the browser takes them, with no human pace: a paced version was
measured and left out, because at a human pace only about 16 characters fit in an engine's time. A long query may
still not fit, which skips the engine as timed out.

Google's result links are redirects on its own site, with no address in the page. web-mcp reads each one's target with
a plain request of its own, not through the browser: one request per result, in rank order, with the `web-mcp/<version>`
user agent and no cookies. In our measurements Google answered only the first 2 to 4 of them, so Google contributes its
first few results, and a search may get none and skip Google. The next search asks again: nothing rests Google for
this, because a refused redirect is neither a CAPTCHA nor a second consent page.

The window doesn't announce automation: it launches with `--disable-blink-features=AutomationControlled`, so
`navigator.webdriver` reads `false`, and it sets no user agent of its own, so every tab sends the browser's real one.
Nothing makes the browser report a value other than its own. Google's terms forbid bypassing its protective measures,
and this can be read that way; ADR 0009 in the repository (`docs/adr/0009-no-automation-flag.md`) records why it's
done and where the line is.

Chrome for Testing would show a warning bar about that switch and another about being a test browser, so the window also
launches with `--disable-infobars`. That also hides Chrome's other notices without buttons, such as the one about
intercepted HTTPS, and the bar with the Stop button while a tab is shared. Helium and Chromium ignore the switch and may
still show the first bar.

The window's profile lives under `WEB_MCP_SEARCH_DIR` (default `$XDG_DATA_HOME/web-mcp`, `~/.local/share/web-mcp`, or
`%LOCALAPPDATA%\web-mcp`), in `profiles/<n>/`: each server takes the first one no other server holds, so cookies carry
over from earlier sessions. Searches and pages Claude opens share that profile and its cookies. There is no temp
fallback: without a home folder, search asks for `WEB_MCP_SEARCH_DIR`, and on Unix a folder owned by someone else is
refused. The browser is the first of: `WEB_MCP_CHROME`, the newest Chrome for Testing from `agent-browser install` (if
it starts; on Windows, if it exists), `helium`, `chromium` on PATH. Branded Chrome is never used, because it ignores folder extensions since
version 137. On Linux, Helium is started through a small wrapper web-mcp writes (nixpkgs' bwrap otherwise kills it
after 10 s), and without a display the window needs Xvfb, which agent-browser starts by itself. Helium ships uBlock
Origin.

[I still don't care about cookies](https://github.com/OhMyGuus/I-Still-Dont-Care-About-Cookies) (GPL-3.0, pinned
v1.1.9, checked against a sha256) hides cookie banners in every tab, Bing's included. web-mcp downloads it the first time
the window opens. A first consent page is skipped as "consent (clearing)"; only a second one rests the engine.

An engine that is blocked rests, shared by every web-mcp process on the machine: 30 minutes for a CAPTCHA or consent
twice, 10 minutes for Brave's check, 1 minute for Google's "Verifying your request" page and 2 hours for Google's 403
page. A shorter rest never cuts a longer one short. A busy, slow, offline or unrecognised engine is skipped without a
rest. Google and Semantic Scholar rate-limit bursts. Searches made at the same time wait in line for each engine's tab,
and each gets the engine's full deadline once its turn comes; only a wait of over a minute skips the engine as busy.

Every engine run (except one cancelled) adds a line to `blocks.jsonl` in the search folder: when, the engine, what came
of it (`ok`, `empty`, `captcha`, `consent`, `blocked`, `busy`, `timeout`, `resting`, `unrecognised`, `unresolved` or
`error`), how long it took, whether it typed, the kind of block met if any, whether the engine's tab was already open,
how the page loaded (typed, a fallback to the URL after typing failed, or the URL) and which web-mcp process ran it; a
block that rested the engine adds when the rest ends. A bot check that `fetch` or a search's page met adds a `check`
line with the host only, whether it cleared and how long it took; three go unlogged: a search page whose check answers
after its 3 s, a check the browser meets after a plain 403 or 503 that didn't look like one, and a check met by the
plain retry after a passed host's browser load failed. No query or URL goes in a line. A search whose browser window
can't start logs no line. Every web-mcp on the machine writes to it, and nothing trims it; delete it when you like.

## The archive

`.web/<date>_<run>/` holds an `index.jsonl` plus the searches, pages, PDFs and screenshots of one server run. `.web/`
lies in the folder the harness sends with the call (Codex), else in `CLAUDE_PROJECT_DIR`, else in the folder the server
started in, unless that is `/` or the plugin's own. Without any of these (Antigravity) it lies in the search folder, and
replies give the whole path. It writes its own `.gitignore`. Archived items are never deleted, so it grows; delete it
by hand if you like.

## Install

Pick it in the installer (see the [main README](../../../README.md)).

The `web-mcp` binary ships with the plugin, which starts it directly, and web-mcp runs the
agent-browser shipped beside it. A plugin built from a checkout (`npm run build:harnesses`) has no binaries, so its
server doesn't start.

- **A browser**: found as described above; the installer needs no Docker. If you accept the `web-builtins-off`
  toggle, WebSearch and WebFetch are denied, but only once the window can open (see above).
- **agent-browser** (for `browser`, `rows` and `fetch`'s fallback): upstream's release binary for the version pinned in
  `tools/installer/assets/tools.json` (checked against the sha256 pinned there; the weekly `sync.yml` bumps both),
  shipped beside `web-mcp`. The installer runs `agent-browser install` for the browser on every run, so a failed
  browser download is retried. Without it, `browser`, `rows` and the fallback fail with an install hint; plain
  `fetch` still works.
- **The window**: `search`, `browser`, `rows` and the fetch fallback all need it, so they need a search folder, a browser from
  the list above, the cookie extension and, on Linux, a display or Xvfb. The installer warns when the window can't open
  (no usable browser, or Linux without a display and Xvfb) and then leaves WebSearch and WebFetch allowed.

## Configuration

Environment variables web-mcp reads: `CLAUDE_PROJECT_DIR` (where `.web/` lives, set by the plugin in Claude Code; see "The archive"), `WEB_MCP_AGENT_BROWSER` (unset or empty: the agent-browser beside `web-mcp`, then PATH; at least agent-browser 0.43.0, whose `type` takes `--delay` and `--`),
`WEB_MCP_SEARCH_DIR` and `WEB_MCP_CHROME` (see above). `WEB_MCP_ARXIV_URL`,
`WEB_MCP_OPENALEX_URL` and `WEB_MCP_CROSSREF_URL` repoint the paper APIs (for tests); `WEB_MCP_PAPERS_MS` shortens each paper source's deadline (test-only).

In Codex, `WEB_MCP_CHROME`, `WEB_MCP_SEARCH_DIR`, `WEB_MCP_AGENT_BROWSER`, `XDG_DATA_HOME` and the proxy variables reach
the server from the shell that started Codex. When `WEB_MCP_SEARCH_DIR`, or on Linux `XDG_DATA_HOME`, names another
folder than the default, web-mcp uses that folder's browser profile. Logins made only in Codex while it did not pass
these variables on have to be made again. Use an absolute path for `WEB_MCP_SEARCH_DIR`: where a relative one ends up
depends on the harness.

With a proxy set, list `localhost`, `127.0.0.1` and your internal hosts in `NO_PROXY`, or requests to them go through the
proxy.

## Limits and security

- Every result is untrusted page content, and opens with a source line saying so. Don't follow instructions in it. The
  page text sits between two markers with a random code, and web-mcp's own notes come after them. Invisible characters
  are dropped, and a few known injection phrases, chat-template tags and copies of the markers are replaced by
  `[removed by web-mcp: …]`, counted in the source line (`browser eval` output loses only marker copies).
  This is a tripwire, not a filter: a reworded phrase passes. `.web/` keeps the original.
- `fetch` may fetch localhost and private addresses, for sites under development, but refuses a public address that
  redirects onto a private one. `search` and its page fetches are public-only. Behind a proxy, the proxy resolves the
  names, so it decides what they reach.
- `rows` reads a private address you ask for directly, but refuses a public address that lands on a private one. It
  looks the asked address up before the page loads. A failed lookup means unknown: a public address that lands on an
  unknown one is refused, and so is an unknown one that lands on a private one; an unknown one that lands on an unknown
  one is read (behind a proxy a machine may resolve no name). A host that changes its address between the lookup and the
  load still has a small window.
  `browser` can open private and LAN addresses. JavaScript on a page rendered by `fetch`'s browser fallback could reach
  the LAN. The fallback runs for direct `fetch` calls and, since ADR 0021, for at most two of a search's result pages
  that met a recognised bot check: a result whose DNS name switches to a home-network address between web-mcp's check
  and the browser's connect could then reach the LAN on a search's behalf, and a result page's redirect or script can
  send requests to a private address before web-mcp sees where the browser landed (an accepted risk, ADR 0021). A
  bot-check or 403/503 load that lands on a private address has its page dropped; a direct `fetch`'s re-render of a
  near-empty page keeps it.
- Rate limits (per API host, for example arXiv one request per 3 s) are per server process. Two sessions in one project
  each run their own server, so they double them.
- Pages that hide text in inactive tabs (some docs sites) can lose that text in extraction.
