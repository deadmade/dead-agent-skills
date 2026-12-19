# web-mcp is treated as a normal user: spec

## Summary

Sites and search engines meet web-mcp as one patient person in one browser: it notices when a bot check stops it and
backs off for as long as that kind of check calls for, it waits out the checks a person's browser passes on its own,
and it never disguises what it is.

## Problem

web-mcp keeps querying engines that already block it, because it doesn't recognise their block pages. Since 11-28 it
hit Brave's bot check 377 times without once resting Brave, and it missed 16 of Google's soft and hard blocks the same
way ([sessions.md](sessions.md)). That is exactly what a bot does, and it makes the blocks worse.

Pages behind a bot check (Stack Overflow, ACM, manualslib and others behind Cloudflare; Anubis on smaller sites) come
back as refusals or, worse, as the check page itself: 37 archived pages that `fetch` returned were check pages, one of
them served from the cache. The plain request is refused whatever its user agent (9 of 9 measured), the browser retry
reads the page without waiting and rescues 15 of 35, and the pages a search fetches for its results never get a retry
(213 refusals in 1,532 searches, 59 of them Stack Overflow).

## Goals

- G1 No engine is asked again within its rest, and every block page kind found in the archives is logged as a block,
  not as unrecognised.
- G2 Searches that don't name Brave no longer ask it, while it answers nothing; a search that names it still runs it.
- G3 `fetch` returns the real page for more bot-checked sites than today's 15 of 35, and never returns or caches a bot
  check as the page.
- G4 A search loses fewer of its own result pages to bot checks than today (213 in 1,532 searches).
- G5 Whether the change worked can be read from the block log, without another transcript analysis.

## Non-goals

- Disguise: no faked user agent, no changed `navigator` values, no hidden automation connection, no proxies. ADR 0004
  and 0009 stand; the user agent measured as irrelevant to Cloudflare's refusals.
- Clicking, solving or reloading a bot check, or asking the user to solve one. Checks that need a click (Brave's,
  Google's "Verifying your request", displayspecifications) end as not cleared.
- A minimum gap between queries on one engine: short gaps measured no effect on blocks, and a gap long enough to cap
  10-minute volume would make searches fail as busy.
- Getting Brave's results back: its links are hidden behind per-result tokens that cost one Brave request each.
- Imitated mouse movement or scrolling, and changing the plain client's `web-mcp/` user agent.
- The doi.org 406s from web-mcp's Accept header: a separate bug.

## Requirements

### P0

- **R1** Brave's bot check is recognised as a block, and Brave rests.
  - Given Brave answers with its "Verifying you're not a bot" check, when a search that names Brave runs, then Brave is
    reported as blocked within about a second, and searches during its rest skip it as resting.
  - Given Brave answers with ordinary results, when the search runs, then Brave is not reported as blocked.
- **R2** Google's "Verifying your request" page and its "403. That's an error" page are recognised as blocks.
  - Given Google answers with either page, when the search runs, then Google is reported as blocked at once, without
    waiting out its time, and rests.
  - Given Google answered with "Verifying your request", when a search runs a minute later, then Google is asked again.
- **R3** A block rests the engine for as long as its kind calls for, on every web-mcp on the machine.
  - Given an engine showed a bot check, when any web-mcp on the machine searches during the rest, then the engine is
    skipped as resting and the reply says until when.
  - Given the rests are: Google "Verifying your request" 1 minute, Brave's check 10 minutes, a CAPTCHA 30 minutes,
    Google's 403 page 2 hours, when an engine shows one of these, then it rests that long.
  - Given an engine is resting, when another web-mcp meets a shorter kind of block on it, then the longer rest stands.
  - Given an older web-mcp runs on the same machine, when the new one starts a rest, then the older one honours it too.
- **R4** `fetch` gets through a bot check the way a person's browser does, or says it didn't.
  - Given a site answers the plain request with a bot check, when `fetch` is called, then the page is loaded in the
    browser and given up to 15 seconds to clear without a reload, and the reply holds the real page.
  - Given the check doesn't clear in that time, when `fetch` returns, then the reply says the site's bot check didn't
    clear, and holds no check page as content.
  - Given a site answers with a bot-check page and HTTP 200, when `fetch` or a search fetches it, then the check page is
    neither returned as the page nor cached.
- **R5** Passing a check once carries over to the next visit.
  - Given the browser passed a site's bot check, when `fetch` asks for that site again from the same web-mcp, then it
    goes to the browser directly and gets the page without a new refused plain request.
  - Given the browser passed a site's check, when a later session in the same browser profile slot loads that site
    within the check's cookie lifetime, then the browser keeps that cookie. A session in another of the machine's
    profile slots doesn't have it.
- **R6** A search's own result pages get past bot checks like `fetch` does.
  - Given a search's result page answers with a recognised bot check, when the search runs, then up to two such pages are
    tried in the browser within about 8 extra seconds, and a page that still doesn't clear is named in the reply as not
    fetched because of a bot check.
  - Given a result page's address turns into a private network address, when the browser would load it for a search, then
    it is refused, as today. A redirect or the page's script can still send requests to a private address before the
    browser's landing is checked; only the page is refused (accepted risk, ADR 0021, 2026-12-19).
- **R7** Brave runs only when a search names it.
  - Given a search that names no engines, when it runs, then Brave is not asked.
  - Given a search that names Brave, when it runs, then Brave is asked and rests on its check like any engine.

### P1

- **R8** A new DuckDuckGo tab searches like a person: it opens DuckDuckGo's home page and types the query.
  - Given DuckDuckGo's tab has no results open in this web-mcp (a new tab, or after a failed run), when a search without
    a date filter runs, then the query is typed into DuckDuckGo's home page, not loaded as a results address.
- **R9** Pages with no results are recognised as empty right away.
  - Given Google answers "About 0 results" or Semantic Scholar answers "No Papers Found", when the search runs, then the
    engine is reported as having no results within about a second, and doesn't rest.
- **R10** The block log says enough to judge the change.
  - Given any engine run, when it is logged, then the line names the kind of block (if any), when a rest it started ends,
    whether the tab was new, how the query was loaded (typed, typing tried then loaded, or loaded), and the web-mcp
    process.
  - Given `fetch` or a search's page fetch meets a recognised bot check, when it finishes, then the block log gets one
    line with the host (no path or query), whether the check cleared, and how long it took.

### P2

- **R11** The `browser` tool's description tells agents how to treat a bot check.
  - Given an agent reads the `browser` tool's description, then it says that a page titled like a known bot check
    ("Just a moment...", "Making sure you're not a bot!") is one, and to wait and take a snapshot again rather than
    reload it.
