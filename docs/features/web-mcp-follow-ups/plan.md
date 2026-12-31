# web-mcp follow-ups: plan

<!-- glance -->

```
Plan: web-mcp follow-ups: plan · 7 tasks · ~665 lines · 43 files
 1  [1 Ask a 406 again as a we…]  [3 Wait 12 seconds for a s…]  [4 A limit on the browser …]
     [5 Say when a browser sess…]  [6 Test Semantic Scholar o…]  [7 Let the browser library…]
 2  [2 Keep time for the plain… ←1]

#  does                                                          files  adds                            size
1  `fetch` opens links (many DOI links) whose server refuses o…  6      the constant `ACCEPT_HTML` in…  ~95
2  When `fetch` starts in the browser and that hangs, the plai…  5      the constant `PLAIN_RESERVE` …  ~110
3  A search waits up to 12 seconds instead of 8 for a result p…  6      nothing new                     ~30
4  A paper search answers without Google Scholar and Semantic …  6      the constant `WINDOW_WAIT` in…  ~80
5  When the page an agent was working on is gone, the `browser…  9      `browser_core::browser::Sessi…  ~210
6  The Semantic Scholar reader is tested on a page the site re…  8      the captured fixture `engines…  ~85
7  Two tests that start a small program they have just written…  3      the test helper `wait_until_s…  ~55
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                           | what                                                                                              | req    |
| --------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------ |
| entry point     | `tools/web/web-mcp/src/tools.rs:402`                            | the `fetch` tool: one 30 s limit for everything below it                                          | R1, R2 |
| entry point     | `tools/web/web-mcp/src/tools.rs:160`                            | `browse`, the `browser` tool: gets the note about a page that is gone                             | R5     |
| module touched  | `tools/web/web-mcp/src/fetch.rs:758`                            | `download`: a 406 to the Markdown request is asked again, from the first URL, as HTML             | R1     |
| module touched  | `tools/web/web-mcp/src/fetch.rs:269`                            | the browser-first load gets the limit less a reserve for the plain request                        | R2     |
| module touched  | `tools/web/web-mcp/src/search.rs:41`                            | `CHECK_PAGE_WAIT`, the most a search waits for its checked pages                                  | R3     |
| module touched  | `tools/web/web-mcp/src/papers.rs:663`                           | the window's start gets a limit; the start itself goes on in the background                       | R4     |
| module touched  | `tools/web/browser-core/src/browser.rs:403`                     | `attached`: knows when a session's page is gone, and says so in the answer of `run` and `batch`   | R5     |
| module touched  | `tools/web/web-mcp/src/engines/semanticscholar.rs:29`           | `parse`: also reads the TLDR of a result that has no abstract                                     | R6     |
| module touched  | `tools/web/browser-core/src/profile.rs:821`                     | the test helper `exe` and the wrapper's own start wait until the file can be started              | R7     |
| call site       | `tools/web/web-mcp/examples/botcheck.rs:98`                     | the only other caller of `run`: reads the new answer type                                         | R5     |
| call site       | `tools/web/web-mcp/src/fetch.rs:951`                            | `download_images` calls `send` too and keeps today's Accept header                                | R1     |
| must not change | `tools/web/web-mcp/src/fetch.rs:258`                            | `Only`, a search's browser load: it has no plain request after it, so no reserve                  | R2     |
| must not change | `tools/web/browser-core/src/browser.rs:603`                     | `batch_once`, `render` and `rendered_page` (engines, `rows`, `fetch` tabs): same answers, no note | R5     |
| must not change | `tools/web/web-mcp/src/search.rs:720`                           | a plain search's window start keeps today's behaviour (not in the list)                           | R4     |
| must not change | `tools/web/browser-core/src/profile.rs:465`                     | `starts`, the product's check of a browser: no retry there                                        | R7     |
| must not change | `tools/web/web-mcp/src/guard.rs`                                | the reply's form: web-mcp's own notes stand after the closing marker                              | R5     |
| new file        | `tools/web/web-mcp/tests/fixtures/engines/semanticscholar.html` | the captured result page                                                                          | R6     |

### Flow

One `fetch`, and where two of the changes sit in it.

```flow
you     @1,1  Agent | calls fetch           {stage 1}
known   @2,1  Host known? | passed a check earlier {stage 1}
first   @3,1  Browser first | at most 20 s  {key, stage 2}
plain   @3,2  Plain request | asks for Markdown {key, stage 3}
again   @4,2  Asked again | as HTML, after a 406 {new, stage 4}
page    @4,1  Page | saved and returned     {stage 2}
you -> known              {stage 1}
known -> first: yes       {hot, stage 2}
known -> plain: no        {stage 3}
first -> page             {hot, stage 2}
first -> plain: failed, 10 s left {new, stage 3}
plain -> again: 406       {new, stage 4}
again -> page             {new, stage 4}
stage 1: The agent asks for a page.
stage 2: A host whose bot check cleared earlier is loaded in the browser, which now stops after 20 s.
stage 3: When that load fails, 10 s are left for the plain request.
stage 4: A 406 is asked again from the first address, this time as HTML.
```

### Files

```files
~ tools/web/web-mcp/src/fetch.rs  406 retry, and the browser-first load's reserve
    ~ send  takes the Accept header
    ~ download  asks a 406 again as HTML
    ~ get  gives the browser-first load less than the whole limit
    ~ blocked_in_browser  a browser-first load moves on when its limit ends, without waiting for the tab to close
    ~ download_images  passes today's header
~ tools/web/web-mcp/src/search.rs  a longer wait for checked pages
    ~ CHECK_PAGE_WAIT  8 s to 12 s
~ tools/web/web-mcp/src/papers.rs  a limit on the window's start
    ~ engines  answers without the engines when the start takes too long
    ~ search  takes the shared context, so the start can go on by itself
~ tools/web/browser-core/src/browser.rs  says when a session's page is gone
    ~ attached  remembers which sessions opened a page, and notices a replaced tab
    ~ run  answers with the mark
    ~ batch  answers with the mark
    ~ close  forgets the session
~ tools/web/web-mcp/src/tools.rs  the note in the reply
    ~ browse  adds it
~ tools/web/web-mcp/examples/botcheck.rs  reads the new answer
    ~ check  takes the result out of it
~ tools/web/web-mcp/src/engines/semanticscholar.rs  reads a result's TLDR
    ~ parse  one more selector, and no button label
~ tools/web/browser-core/src/profile.rs  tests only: wait until a written program can start
    ~ exe  waits
~ tools/web/web-mcp/tests/fetch.rs  406 and reserve
~ tools/web/web-mcp/tests/search.rs  a check that clears after 8 s
~ tools/web/web-mcp/tests/papers.rs  a slow window start
~ tools/web/web-mcp/tests/browser.rs  the note
~ tools/web/web-mcp/tests/common/mod.rs  the test server remembers each request's Accept header
    ~ serve  records it
~ tools/web/web-mcp/tests/bin/fake_agent_browser.rs  a tab that takes long to close
    ~ main  waits before it closes a tab
+ tools/web/web-mcp/tests/fixtures/engines/semanticscholar.html  the captured page
~ tools/web/web-mcp/tests/fixtures/search/semanticscholar.html  rows as on the real page
~ docs/components/web-mcp.md  the new behaviour
~ docs/components/browser-core.md  the new answer type; the flaky-test note goes
~ docs/adr/0021-search-pages-wait-out-bot-checks-in-the-browser.md  the new limit
~ docs/features/web-mcp-search/findings.md  the result page is no longer unseen
~ docs/features/web-mcp-follow-ups/flow.md  the link to the capture follows it
~ docs/history.md  the eight ideas are done
~ plugins/shared/web-mcp/README.md  what users see
tools/web/web-mcp/src/tools.rs uses tools/web/browser-core/src/browser.rs
tools/web/web-mcp/examples/botcheck.rs uses tools/web/browser-core/src/browser.rs
tools/web/web-mcp/src/papers.rs uses tools/web/browser-core/src/browser.rs
tools/web/web-mcp/src/tools.rs uses tools/web/web-mcp/src/fetch.rs
```

### Seams

- the fetch's time limit: resolved in `get` (`fetch.rs`); never seen by `download`, `browser_page` and browser-core, which each get their own share
- whether a session's page is gone: resolved in browser-core's `attached`; never seen by the engines, `rows` and `fetch`
- what the agent is told about it: resolved in `browse` (`tools.rs`); never seen by browser-core

### Decisions

- **D1** How long may a search wait for result pages that show a bot check (8 s today)? → 12 s (the user, 2026-12-24)
- **D2** What does a `browser` call do when its session's page is gone? → It runs on the new empty tab and the reply ends with a note (the user, 2026-12-24)
- **D3** How much of a fetch's 30 s is kept for the plain request? → 10 s; the browser's 20 s still hold the 15 s wait for a check and 2 s of reading (my call)
- **D4** How long may a paper search wait for the window? → 10 s, over six times the slowest start measured here (1.5 s); the start goes on in the background, because the cookie extension's download alone may take 20 s and cutting it off would start it anew each time (my call)
- **D5** Where does the second request after a 406 start? → At the first URL, because doi.org's redirect itself depends on the Accept header (measured; my call)
- **D6** How is Semantic Scholar's short summary shown? → As the paper's text, starting with `TLDR:`, because it isn't the abstract (my call)
- **D7** Do the flaky tests need a fix although nextest runs each test in its own process? → Yes: `npm run mutate:rust` uses plain `cargo test`, where they fail (measured; my call)
- **D8** Is the page that is gone kept as state in the tool or told by the library? → `run` and `batch` answer with a mark beside their result, so no caller has to ask for it afterwards (my call)
- **D9** Who waits when a hanging tab takes long to close? → Nobody: the fetch goes on to its plain request and the tab closes in the background. Closing a hanging tab used up its 5 s limit in 3 of 3 tries (measured), which would have eaten half of the 10 s (my call)
- **D10** From when on does a `browser` session count as having a page, and when has the agent been told that it is gone? → From its first `open` on; the loss is remembered until a reply has said it or an `open` succeeds (the user, 2026-12-24)
- **D11** Does a tab that closes in the background keep one of its site's four request slots? → No: the limit is put around the browser load alone, so the slot is free when the limit ends (the user, 2026-12-24)
- **D12** What happens to the window starts of several paper searches when the browser hangs? → They share one: a search joins the start that is running and starts a new one only when none is (the user, 2026-12-24)

## Global Constraints

- the fetch's time limit: resolved in `get` (`fetch.rs`); never seen by `download`, `browser_page` and browser-core, which each get their own share
- whether a session's page is gone: resolved in browser-core's `attached`; never seen by the engines, `rows` and `fetch`
- what the agent is told about it: resolved in `browse` (`tools.rs`); never seen by browser-core
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Read `AGENTS.md`, `docs/components/web-mcp.md` and `docs/components/browser-core.md` before the first edit. Skill: rust-skills `rust-best-practices`.
- Only the eight items: a plain search's window start (`search.rs`, `ctx.browser.warm()`) and `MAX_CHECKED_PAGES` stay as they are.
- Run cargo inside `nix develop`, from the repository root, one test run at a time. The tests: `cargo nextest run --locked -p browser-core -p web-mcp`. Before each commit also `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all -- --check` and `treefmt` on the changed Markdown files.
- The tasks run one after the other: most of them edit `web-mcp.md`, the README or `history.md`.
- Commit messages are one sentence without co-author lines. Stage by name.
- web-mcp's own notes stand after the closing marker (`guard::reply`'s `notes`), and hold no text from a page.
- `docs/features/web-mcp-follow-ups/semanticscholar.html` is a capture: never reformat it.

## Test seams

- The MCP tools over stdio (`tests/*.rs` through `common::Mcp`), with the fake agent-browser and the local test server: catches what an agent sees, the requests sent and the time taken. Misses what the real agent-browser and real sites do.
- `Engine::parse` on a captured page (`engines/semanticscholar.rs`): catches a parser that doesn't fit the page of 2026-12-24. Misses a later change of the site.
- browser-core's own unit tests of `Profiles` (`profile.rs`): catches the flaky start. Misses Windows, where these tests don't run.

## Review Focus

- A server that answers 429 first and 406 after it: both second tries happen, each once (Task 1).
- Four fetches of one passed site whose tabs hang and take 5 s to close: every plain request still has its 10 s (Task 2).
- Two paper searches at once while the window opens slowly: both answer in time, and only one window is started (Task 4).
- A page that is gone and an `open` that fails after it: the next command still says that the page is gone (Task 5).
- A Semantic Scholar result with a TLDR for a paper that OpenAlex also has: the abstract stays OpenAlex's (Task 6).

### Task 1: Ask a 406 again as a web page

**Does:** `fetch` opens links (many DOI links) whose server refuses our request for Markdown.
**Delivers:** R1
**Depends on:** none
**Adds:** the constant `ACCEPT_HTML` in fetch.rs, `Fixture::accepts` in the tests
**Size:** ~95

**Files:**

- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/tests/common/mod.rs`
- Test: `tools/web/web-mcp/tests/fetch.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/history.md`

**Interfaces:**

- Produces: `async fn send(ctx: &Ctx, url: &Url, allow_private: bool, accept: &'static str) -> Result<(reqwest::Response, Url, bool, HostPermit), FetchError>`

- [ ] **Step 1:** In `common/mod.rs`, let `serve` keep each request's `Accept` header per path and add `pub fn accepts(&self, path: &str) -> Vec<String>` to `Fixture`: the values in request order, `""` for a request without one. Header names are compared without case.
- [ ] **Step 2: Write the failing tests** in `tests/fetch.rs`, with a `PUBLIC` fixture:

```rust
const MARKDOWN: &str = "text/markdown, text/html;q=0.9, */*;q=0.8";
const HTML: &str = "text/html, */*;q=0.8";

// a_406_is_asked_again_from_the_first_url_as_html
// "/doi": [redirect to "/transform", redirect to "/landing"]; "/transform": 406 text/plain; "/landing": long_html
assert!(!is_error(&r) && guarded(text(&r)).0.contains("Lorem ipsum"), "{r}");
assert_eq!(fx.accepts("/doi"), [MARKDOWN, HTML]);
assert_eq!((fx.hits("/transform"), fx.accepts("/landing")), (1, vec![HTML.to_owned()]));

// a_second_406_is_the_answer: "/never" always answers 406 text/plain
assert!(is_error(&r) && text(&r).contains("HTTP 406"), "{r}");
assert_eq!(fx.hits("/never"), 2);

// a_429_and_a_406_are_each_retried_once: "/both": [429 with Retry-After: 0, 406, long_html]
assert!(!is_error(&r), "{r}");
assert_eq!(fx.accepts("/both"), [MARKDOWN, MARKDOWN, HTML]);
```

and in `markdown_response_passed_through` add `assert_eq!(fx.hits("/notes"), 1);`.

- [ ] **Step 3:** Run `cargo nextest run --locked -p web-mcp a_406 a_second_406 a_429_and`. Expected: the three new tests FAIL with HTTP 406.
- [ ] **Step 4:** In `fetch.rs` add `const ACCEPT_HTML: &str = "text/html, */*;q=0.8";`. `send` takes `accept` and sends it on every hop. `download` starts with `ACCEPT_VALUE`; when the status is 406 and it asked with `ACCEPT_VALUE`, it drops the response and the permit, switches to `ACCEPT_HTML` and loops, which starts at `url` again. It keeps `ACCEPT_HTML` for a later 429 or 503 retry. `download_images` passes `ACCEPT_VALUE`. The comment says why it starts over: doi.org's own redirect depends on the header.
- [ ] **Step 5:** Run the whole test command. Expected: all pass.
- [ ] **Step 6:** Docs: in `web-mcp.md`'s fetch section say what a 406 does, that the second request starts at the first URL and why, and that a search's pages get it too. In the README's `fetch` entry add one sentence. In `docs/history.md` delete the ideas row "Fix `fetch` for DOI links".
- [ ] **Step 7:** Commit: `fix(web-mcp): ask again for a web page when a server answers 406 to the Markdown request`

### Task 2: Keep time for the plain request

**Does:** When `fetch` starts in the browser and that hangs, the plain request still gets its 10 seconds.
**Delivers:** R2
**Depends on:** Task 1
**Adds:** the constant `PLAIN_RESERVE` in fetch.rs, `$FAKE_AB_CLOSE_DELAY_MS` in the test browser
**Size:** ~110

**Files:**

- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/tests/bin/fake_agent_browser.rs`
- Test: `tools/web/web-mcp/tests/fetch.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/history.md`

- [ ] **Step 1:** In the fake, a `tab close` sleeps `$FAKE_AB_CLOSE_DELAY_MS` first, if set. Say so in the file's opening comment.
- [ ] **Step 2: Write the failing test** `passed_host_keeps_time_for_the_plain_request`. Set up a server as `passed_check` does, but with `FAKE_AB_CLOSE_DELAY_MS=4000` (give `passed_check`'s and `with_browser`'s start the extra variables as a parameter, or start it by hand). The fake hangs for 30 s on any address with `/slow`; the test server answers `/slow-1` to `/slow-4` with `long_html` after a delay of 7 s. All four are fetched together (`mcp.calls`), because a site has four request slots.

```rust
let started = Instant::now();
let all = mcp.calls(paths.iter().map(|p| ("fetch", json!({"url": fx.url(p)}))).collect());
// 20 s of browser and 7 s of plain answer; waiting for a tab to close too would pass the 30 s.
assert!(started.elapsed() < Duration::from_secs(30), "{:?}", started.elapsed());
for (p, r) in paths.iter().zip(&all) {
    assert!(!is_error(r) && guarded(text(r)).0.contains("Lorem ipsum"), "{p}: {r}");
    assert_eq!(fx.hits(p), 1);
}
// The tabs are closed all the same: `closes` counts the log's `tab close` calls of `web-mcp-fetch-` sessions.
assert_eq!(closes(&log) - closes_before, 4);
```

The fake logs a call before it sleeps, so the four closes are in the log when the replies come. `closes_before` is read after the setup's own fetch.

- [ ] **Step 3:** Also write `passed_host_waits_for_a_check_that_shows_again`: a passed site's `/wait-fail` page, whose browser batch must hold two `wait` commands with `--timeout` `7500`. It passes before the change too: it pins that the 20 s still hold the 15 s wait. Run both. Expected: the first FAILS (no reply within the 30 s, or "the download timed out"); the second passes.
- [ ] **Step 4:** In `fetch.rs` add `const PLAIN_RESERVE: Duration = Duration::from_secs(10);`. In `get`, the browser-first load (`Reason::Passed`) gets `now + deadline.saturating_sub(PLAIN_RESERVE)` as its `until`; `Only` and the loads after a refusal keep the whole `until`. `blocked_in_browser` takes `&Arc<Ctx>`. For `Reason::Passed` it runs `browser_page` alone in a `tokio::spawn`ed task that owns its `Arc`, address and `why`, and waits for it with `tokio::time::timeout(left, …)`. When `left` ends first it answers `FetchError::NotCleared(host(url))`, as a batch that ran out does today, and the request slot is dropped there; the task goes on and closes its tab. A panicked task is `net(e)`. The comment says why it is a task and not a plain timeout: a dropped load would never close its tab. The archiving stays outside the task, so a load that finishes late archives nothing. Every other reason waits for `browser_page` as today: no plain request follows it, and a page read just before the limit must not be lost to a slow close.
- [ ] **Step 5:** Run the whole test command. Expected: all pass, `passed_host_falls_back_when_the_browser_fails` and `check_that_does_not_clear_says_so` included.
- [ ] **Step 6:** Docs: in `web-mcp.md`'s "A pass carries over" paragraph add the 20 s and the 10 s, and that the tab closes in the background because closing a hanging tab used up its 5 s limit (measured 2026-12-24). Say too that a browser window that opens so slowly that the limit ends is logged as a check that didn't clear, like a hanging page. Name the new test variable in "Tests and variables". Delete the ideas row "Leave time for the plain request" in `docs/history.md`.
- [ ] **Step 7:** Commit: `fix(web-mcp): keep 10 s for the plain request when fetch starts in the browser`

### Task 3: Wait 12 seconds for a search's checked pages

**Does:** A search waits up to 12 seconds instead of 8 for a result page that shows a bot check.
**Delivers:** R3
**Depends on:** none
**Adds:** nothing new
**Size:** ~30

**Files:**

- Modify: `tools/web/web-mcp/src/search.rs`
- Test: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/adr/0021-search-pages-wait-out-bot-checks-in-the-browser.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/history.md`

- [ ] **Step 1: Change the tests first.** In `two_checked_pages_on_one_host` the slow case becomes `"4500"` (two waits of 4.5 s: the first page clears after 9 s, the second has no time left), its comment follows, and its branch also asserts `body.contains(AFTER_CHECK)`. In `checked_page_that_does_not_clear_is_named` the waits are `<= 5_000` and the whole search takes less than 20 s.
- [ ] **Step 2:** Run `cargo nextest run --locked -p web-mcp two_checked_pages checked_page_that_does_not`. Expected: `two_checked_pages_on_one_host` FAILS, 0 cleared instead of 1.
- [ ] **Step 3:** `CHECK_PAGE_WAIT` becomes `Duration::from_secs(12)`; its comment says two waits of 5 s within the browser's read margin.
- [ ] **Step 4:** Run the whole test command. Expected: all pass.
- [ ] **Step 5:** Docs: replace the 8 s and 3 s in `web-mcp.md`'s "A search's checked pages", and the "often too short" sentence with what the block log showed (2026-12-21 to 12-24: 106 cleared, 102 of them under 8 s, all under 11 s). README: "about 12 s at most". ADR 0021: "within about 12 s" in the decision, "up to about 12 s slower" in the consequences, and one sentence that it was 8 s until 2026-12-24, with that measurement. Delete the ideas row "Wait longer for Cloudflare during a search".
- [ ] **Step 6:** Commit: `feat(web-mcp): wait up to 12 s for a search's pages behind a bot check`

### Task 4: A limit on the browser window's start in a paper search

**Does:** A paper search answers without Google Scholar and Semantic Scholar when the browser window takes more than 10 seconds to open.
**Delivers:** R4
**Depends on:** none
**Adds:** the constant `WINDOW_WAIT` in papers.rs, `$FAKE_AB_OWNER_FAILS` in the test browser
**Size:** ~80

**Files:**

- Modify: `tools/web/web-mcp/src/papers.rs`
- Modify: `tools/web/web-mcp/tests/bin/fake_agent_browser.rs`
- Test: `tools/web/web-mcp/tests/papers.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/history.md`

**Interfaces:**

- Produces: `pub async fn search(ctx: &Arc<Ctx>, query: &str, f: &Filter, request: &RequestContext<RoleServer>) -> io::Result<PapersOutput>`; `tools.rs` passes `&self.ctx`, which is an `Arc<Ctx>` already, so it doesn't change.

- [ ] **Step 1: Write the failing test** `slow_window_start_still_answers_from_apis`, with `start_browser` and `FAKE_AB_OWNER_DELAY_MS=14000`. Two searches for "attention" go out together (`mcp.calls`), then a third follows.

```rust
assert!(started.elapsed() < Duration::from_secs(13), "{:?}", started.elapsed()); // the first two
for r in &both {
    let t = text(r);
    assert!(!is_error(r) && t.contains("## [1] Attention Is All You Need (2017)"), "{t}");
    assert!(t.contains("skipped: scholar: the browser window did not open within 10 s, semanticscholar: the browser window did not open within 10 s"), "{t}");
}
// The start went on: the third search joins it and finds the window open.
assert!(text(&third).starts_with("Source: OpenAlex + arXiv + Google Scholar + Semantic Scholar (searched "), "{third}");
let opens = logged(&pages.join("calls.jsonl")).iter().filter(|c| command_of(c) == "open about:blank").count();
assert_eq!(opens, 1);
```

- [ ] **Step 2:** Run it. Expected: FAIL on the 13 s.
- [ ] **Step 3:** In `papers.rs` add `const WINDOW_WAIT: Duration = Duration::from_secs(10);`, with a comment: a start took 0.9 to 1.5 s (measured 2026-12-24, one Linux machine, 10 starts). `search` and `engines` take `&Arc<Ctx>`. `engines` runs `warm` in a `tokio::spawn`ed task holding its own `Arc` and waits for it with `tokio::time::timeout`; the task goes on when the wait ends, because the first start may download the extension for up to 20 s and a start cut off would begin anew each time. A wait that ran out gives every engine the error `the browser window did not open within 10 s`; `warm`'s own error and a panicked task are errors as today. Paper searches share one running start (D12), kept in a private value in `papers.rs`: a search joins it while it runs and starts a new one only when none is running, so starts that hang or fail never queue up. Test `failed_window_start_is_shared`: three paper searches go out together while a start takes 12 s and then fails (`$FAKE_AB_OWNER_FAILS`); each answers within its 10 s, only one `open about:blank` is logged after the failure, and the next search starts a new one.
- [ ] **Step 4:** Run the whole test command. Expected: all pass.
- [ ] **Step 5:** Docs: one or two sentences each in `web-mcp.md` (the block log section says when no line is written: this is such a case) and the README's paper paragraph. Delete the ideas row "Put a time limit on opening the browser for a paper search".
- [ ] **Step 6:** Commit: `fix(web-mcp): answer a paper search without its browser engines when the window takes over 10 s to open`

### Task 5: Say when a browser session's page is gone

**Does:** When the page an agent was working on is gone, the `browser` tool's reply says so.
**Delivers:** R5
**Depends on:** none
**Adds:** `browser_core::browser::SessionAnswer`, the constant `PAGE_GONE` in tools.rs
**Size:** ~210

**Files:**

- Modify: `tools/web/browser-core/src/browser.rs`
- Modify: `tools/web/web-mcp/src/tools.rs`
- Modify: `tools/web/web-mcp/examples/botcheck.rs`
- Test: `tools/web/web-mcp/tests/browser.rs`
- Test: `tools/web/web-mcp/tests/search.rs`
- Modify: `docs/components/browser-core.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/history.md`

**Interfaces:**

- Produces, in `browser_core::browser`:

```rust
/// What a call in a session's tab answered.
pub struct SessionAnswer<T> {
    pub result: Result<T, BrowserError>,
    /// The session had opened a page and it is gone (its tab was closed, or Chrome came back): this call ran in
    /// a new tab. Set whether the call succeeded or not, once per loss, and never for an `open`.
    pub page_gone: bool,
}
pub async fn run(&self, key: &str, args: &[String]) -> SessionAnswer<Value>
pub async fn batch(&self, key: &str, commands: &[Vec<&str>]) -> SessionAnswer<Vec<Value>>
```

- [ ] **Step 1: Write the failing tests** in `tests/browser.rs`. The note is

```rust
const GONE: &str = "\n\n(This session's earlier page is gone: its tab was closed or the browser restarted, so this ran in a new tab. Open the page again.)";
```

`gone(mcp, "s")` stands for writing `<state>/web-mcp-<pid>-g1-s.gone`, as `gone_tab_is_rebound_once` does.

- `a_gone_page_is_said_once`: open, gone, snapshot → `guarded(text(&r)).1 == GONE`; a second snapshot → `""`; gone, snapshot → `""`, because the new tab never held a page.
- `a_gone_page_is_said_with_an_error_and_a_screenshot`: open, gone, `eval` of `throw 'boom'` → an error whose text ends with `GONE`; then open, gone, screenshot → its text ends with `GONE`.
- `a_gone_page_is_remembered_over_a_failed_open`: open, gone, open of an address with `fail` → an error without the note; snapshot → `GONE`; a second snapshot → `""`. In another session: a first open of an address with `fail`, gone, snapshot → `GONE`.
- `a_restarted_browser_is_said_too`: open; `<state>/chrome` = `2` and `<state>/dead-g1`; snapshot → `GONE`. Then the same in a second server, with a `search` for "zebra" between the restart and the snapshot, so the search notices first: snapshot → `GONE`, and the log has no `-g1-s` snapshot.
- `nothing_gone_is_not_said`: gone before the session's first snapshot → `""`; snapshot, gone, snapshot (never an `open`) → `""`; open, gone, open → `""`, and a snapshot after it → `""`; open, close, snapshot → `""`.
- In `tests/search.rs`, `gone_tab_falls_back_to_the_url` also asserts that its text does not contain `earlier page is gone`.
- [ ] **Step 2:** Run `cargo nextest run --locked -p web-mcp gone_page restarted_browser nothing_gone gone_tab`. Expected: the first four new tests FAIL, the note is missing.
- [ ] **Step 3:** In `browser.rs`, `Browser` gets a private `page_generation: Mutex<BTreeMap<String, Option<u32>>>`. A session key without an entry never opened a page; `Some(g)` is a page opened in generation `g`; `None` is a page that is gone and not yet told. `attached` returns `SessionAnswer<Value>`:
  - The page is gone when the key has an entry and that is `None`, or the tab was rebound in this call, or the generation the call last ran in differs from the entry's. The last covers a restart another call noticed, since that call already moved the window to the new generation.
  - An `Op::Run` whose first argument is `open` never sets `page_gone`. When it succeeds the entry becomes `Some` of the generation it ran in. When it fails, a page that is gone becomes `None`, and any other entry, also a missing one, becomes `Some` too: the page may have loaded although the call failed.
  - Any other command with the page gone sets `page_gone` and removes the entry, whether it succeeds or fails: the agent is told now, and the new tab holds no page.
  - A failing `tab new` goes through the same rules. An error before the first try (no window) leaves the entry as it is.
  - `close` removes the entry before anything else, also when it finds no session to close.
    `run` and `batch` pass the mark on; `render_read` uses only `result`, and `batch_once` is untouched. A search's and a fetch's loads are batches, so their keys never get an entry.
- [ ] **Step 4:** In `tools.rs`, `browse` passes `PAGE_GONE` (the sentence of `GONE` without the line breaks) as `guard::reply`'s `notes` when `page_gone` is set, for answers and for errors. A screenshot's text gets it as a paragraph at its end, also when the picture can't be shown, read or archived. `close` never has it. In `botcheck.rs`, `check` reads `.result`.
- [ ] **Step 5:** Run the whole test command and `cargo build --locked -p web-mcp --example botcheck`. Expected: all pass.
- [ ] **Step 6:** Docs: `browser-core.md` (public API: `SessionAnswer`; when the mark is set, and the three ways a page can be gone), `web-mcp.md` (the reply guard's list of web-mcp's own notes), the README's `browser` entry (one sentence, and "If you close the window, the next call opens a new one" gets the note too). Delete the ideas row "Tell the agent when a lost tab was replaced".
- [ ] **Step 7:** Commit: `feat(web-mcp): tell the agent when a browser session's page is gone`

### Task 6: Test Semantic Scholar on a real result page

**Does:** The Semantic Scholar reader is tested on a page the site really sent, and also reads papers that have only a TLDR.
**Delivers:** R6
**Depends on:** none
**Adds:** the captured fixture `engines/semanticscholar.html`
**Size:** ~85

**Files:**

- Create: `tools/web/web-mcp/tests/fixtures/engines/semanticscholar.html`
- Modify: `tools/web/web-mcp/src/engines/semanticscholar.rs`
- Modify: `tools/web/web-mcp/tests/fixtures/search/semanticscholar.html`
- Test: `tools/web/web-mcp/tests/papers.rs`
- Modify: `docs/features/web-mcp-search/findings.md`
- Modify: `docs/features/web-mcp-follow-ups/flow.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/history.md`

- [ ] **Step 1:** Move `docs/features/web-mcp-follow-ups/semanticscholar.html` to the new fixture, bytes unchanged. It was captured in web-mcp's own browser on 2026-12-24 for the query `medieval guild apprenticeship`, with the contents of scripts, styles, frames and icons emptied. 6 of its 10 results have an abstract, 4 a TLDR. In `flow.md` the **Artifacts** line links to the new place.
- [ ] **Step 2: Write the failing test.** `semanticscholar_parses_fixture` loses its `#[ignore]`, reads the page with `include_str!` like its neighbours (the `fixture` function goes), and says:

```rust
let found = assert_results(Engine::SemanticScholar.parse(PAGE, &page()), None);
assert_eq!(found.len(), 10);
assert!(found.iter().all(|f| f.url.path().starts_with("/paper/") && !f.snippet.is_empty()), "{found:?}");
assert!(found.iter().all(|f| !f.snippet.ends_with("Expand")), "{found:?}");
assert_eq!(found.iter().filter(|f| f.snippet.starts_with("TLDR: ")).count(), 4);
assert_eq!(found[0].title, "Clans, Guilds, and Markets: Apprenticeship Institutions and Growth in the Pre-Industrial Economy");
```

- [ ] **Step 3:** Run `cargo nextest run --locked -p web-mcp semanticscholar_parses`. Expected: FAIL, 4 results have no text and the abstracts end with "Expand".
- [ ] **Step 4:** In `parse`: the abstract is the text of `.cl-paper-abstract, [data-test-id="abstract-text"]` without the label of a `button` inside it (cut that button's text off its end). When it is empty, the text of `.tldr-abstract-replacement > span` is taken instead, as `TLDR: <text>`; the page's own "TLDR" pill and "Expand" button stand beside that span. The file's opening comment now names the capture and its date, and that no result in it carries `data-test-id="search-result"`.
- [ ] **Step 5:** Give the hand-written `fixtures/search/semanticscholar.html` the real page's markup (`div.cl-paper-row`, `a[data-test-id="title-link"] > h2.cl-paper-title`): its first result, the paper OpenAlex also has, and its second both have a `.tldr-abstract-replacement`. In `papers_merge_scholar_with_openalex_by_title` assert that the reply contains `TLDR: Another study.` once and no other `TLDR:`, because OpenAlex's abstract wins for the first.
- [ ] **Step 6:** Run the whole test command. Expected: all pass, none skipped.
- [ ] **Step 7:** Docs: in `findings.md` the "unverified (result page not seen)" row, the ready expression's "unverified" note and the "Not obtained" line for Semantic Scholar each say that a page was captured on 2026-12-24, and the fixtures table gets its line. Two passages there change with them: that the page "was never seen past the challenge", and that the parser's fixture test is ignored until a page is captured. In the README, "one record per paper with its abstract" also says that a paper may come with Semantic Scholar's `TLDR:` instead. Delete the ideas row "Test Semantic Scholar on a real result page".
- [ ] **Step 8:** Commit: `fix(web-mcp): read Semantic Scholar's TLDRs and test the reader on a real page`

### Task 7: Let the browser library's tests wait for their program

**Does:** Two tests that start a small program they have just written no longer fail at random.
**Delivers:** R7
**Depends on:** none
**Adds:** the test helper `wait_until_startable` in profile.rs
**Size:** ~55

**Files:**

- Modify: `tools/web/browser-core/src/profile.rs`
- Modify: `docs/components/browser-core.md`
- Modify: `docs/history.md`

- [ ] **Step 1: Write the failing test** `a_program_still_open_for_writing_is_waited_for`, unix only, in `profile::tests`: write a script with `exe`, open it for appending in the test, let a thread drop that handle after 200 ms, call `wait_until_startable(&path)`, then start the program with `std::process::Command` and unwrap: it must run. First with an empty `wait_until_startable`, to see the race.
- [ ] **Step 2:** Run `cargo nextest run --locked -p browser-core a_program_still`. Expected: FAIL, `ExecutableFileBusy`.
- [ ] **Step 3:** `#[cfg(unix)] fn wait_until_startable(path: &Path)` in the tests module: starts `<path> --version` and tries again every 10 ms while the error's kind is `ExecutableFileBusy`; after 5 s it panics with the path. Any other outcome returns: whether the program works is the test's business. `exe` calls it last. `helium_gets_a_wrapper` calls it on `r.chrome` before it starts that file, because the wrapper is written by `ready_with` and not by `exe`. Its comment says why one successful start is enough: only a process forked while the file was open for writing can hold it, and no new one can appear after that. `starts` and `write_if_changed` stay as they are.
- [ ] **Step 4:** Run the whole test command. Then run the library's test program 100 times as threads of one process, from `tools/web/browser-core`: `cargo test --locked -p browser-core --lib --no-run`, then that program in a loop. Expected: 0 failures (8 of 300 before, measured 2026-12-24).
- [ ] **Step 5:** Docs: delete the bullet about `helium_gets_a_wrapper` and `browser_order_is_env_then_newest_cft_then_helium_then_chromium` in `browser-core.md`, and the ideas row "Make two browser tests wait" in `docs/history.md`.
- [ ] **Step 6:** Commit: `test(browser-core): wait until a program the tests have just written can start`
