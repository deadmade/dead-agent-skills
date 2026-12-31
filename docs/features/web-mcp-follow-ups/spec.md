# web-mcp follow-ups: spec

## Summary

web-mcp gets past eight known weak spots: DOI links open, a failed browser load leaves time for the plain request, a
search waits long enough for a bot check, a stuck browser no longer holds a paper search, a lost browser page is
announced, and Semantic Scholar's papers come with their text.

## Problem

An agent that uses web-mcp loses pages for reasons that have nothing to do with the page. Measured on 2026-12-24: 5 of 7
DOI links fail with HTTP 406 because `fetch` asks for Markdown; on this machine 4 of about 225 searches gave up on a bot
check at 8 seconds, while such checks took up to 10.5 seconds to clear; and in two Semantic Scholar searches 14 of 20
papers would have come back without their summary. Read in the code: a browser load can use up a fetch's whole 30
seconds, a stuck browser can hold a paper search for up to 60 seconds, and a `browser` call whose page was lost answers
with an empty page and no word about it. Two tests of the browser library sometimes fail for no real reason.

## Goals

- G1 A DOI link opens like any other page.
- G2 No single stuck browser step uses up the time of the sources that don't need it.
- G3 A search shows the pages whose bot check clears within 12 seconds.
- G4 An agent always learns that the page it was working on is gone.
- G5 Semantic Scholar's results are tested on a real page and carry the text the site shows.
- G6 The browser library's tests fail only for real faults.

## Non-goals

- A time limit on the window's start for a plain web search: it has the same weak spot, but it isn't on the list.
- More than two checked pages per search: 16 such pages were skipped on this machine in three days, but the user chose
  a longer wait, not more pages.
- Clicking or solving a bot check: web-mcp only waits for one.
- Asking for a web page first everywhere: sites that offer Markdown would no longer send it.
- Bringing a lost page back by itself: the agent decides whether to open it again.

## Requirements

### P0

- **R1** A `fetch` or a search's page load whose server answers 406 to the Markdown request gets the web page instead.
  - Given a link whose server answers 406 when asked for Markdown, when it is fetched, then it is asked for once more,
    from its first address, as a web page, and that page comes back.
  - Given a server that answers 406 both times, when it is fetched, then the call fails with HTTP 406 after two requests.
  - Given a server that answers with Markdown, when it is fetched, then the Markdown comes back after one request, as
    today.
  - Given a link whose Markdown request is redirected to another address that answers 406, when it is fetched, then the
    second request starts at the link itself, not at that other address.
- **R2** A `fetch` that starts in the browser keeps 10 of its 30 seconds for the plain request.
  - Given a site whose bot check cleared earlier and a page that hangs in the browser, when it is fetched, then the
    browser load ends after 20 seconds and the plain request's page comes back within the 30.
  - Given a site whose bot check cleared earlier and a check that shows again, when it is fetched, then the browser
    still waits up to 15 seconds for it.
- **R4** A paper search waits at most 10 seconds for the browser window.
  - Given a browser window that doesn't open within 10 seconds, when papers are searched, then OpenAlex's and arXiv's
    papers come back, and the reply names Google Scholar and Semantic Scholar as skipped because the window didn't open.
  - Given that the window opens after all, when papers are searched again, then Google Scholar and Semantic Scholar
    answer too.
- **R5** A `browser` call that finds its session's page gone says so.
  - Given a session with an open page whose tab was closed by hand, when a command other than `open` or `close` runs,
    then it runs on a new empty tab, and the reply ends with web-mcp's own note that the earlier page is gone and must be
    opened again.
  - Given a session with an open page and a browser that crashed and came back, when such a command runs, then the reply
    has the same note, also when a search noticed the crash first.
  - Given such a command that fails on the empty tab, when it answers, then the error has the note too.
  - Given a lost page, when `open` runs, then the page opens without a note.
  - Given a session that never had a page, or one that was closed, when a command runs, then there is no note.
  - Given a search, `rows` or `fetch` whose tab was lost, when it answers, then nothing about it appears.
- **R6** A Semantic Scholar result carries the text the site shows for it, checked on a real result page.
  - Given a paper with an abstract, when papers are searched, then its abstract is the text, as today.
  - Given a paper with only the site's short summary, when papers are searched, then that summary is the text and starts
    with `TLDR:`, without the site's button labels.
  - Given the captured real page, when the tests run, then its test runs too and finds a title, an address and a text in
    all ten rows.

### P1

- **R3** A search waits up to 12 seconds, not 8, for result pages that show a bot check.
  - Given a result page whose check clears after 9 seconds, when a search finds it, then its passages are in the answer.
  - Given a check that doesn't clear, when a search finds it, then the page is named under "Not fetched, a bot check"
    after at most 12 seconds.
  - Given a search that meets no bot check, when it runs, then it is as fast as today.

### P2

- **R7** The browser library's two tests that start a program they have just written no longer fail at random.
  - Given another part of the test run that still holds the new file open for writing, when the test starts the program,
    then it waits until that works.
  - Given the library's tests run 100 times as threads of one process, when they finish, then none has failed with
    "Text file busy".
  - Given the page about the browser library, when someone reads it, then it no longer says that these tests can fail.
