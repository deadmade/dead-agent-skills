---
flow: feature
phase: done
now: 'Done: PR handed over for web-mcp-follow-ups.'
---

# web-mcp follow-ups: flow

## Request

The user's own words, for the whole batch: "Hey, could we please tacke all the parking lot stuff we havent done yet?"

This run's part, cut by the supervisor: the 8 items in [items.md](items.md), all of them, and nothing that is not in it
("do the parked follow-ups of web-mcp's fetch, search, paper search and browser, and of browser-core").

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

## Artifacts

- Prior art: [prior-art.md](prior-art.md)
- Items: [items.md](items.md)
- Captured result page: [semanticscholar.html](../../../tools/web/web-mcp/tests/fixtures/engines/semanticscholar.html)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none new; the plan changes the numbers in ADR 0021
- Glossary: no new term

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2026-12-24 (User). Reopened 2026-12-24: **Files** gains two test-support files (`tests/common/mod.rs`, `tests/bin/fake_agent_browser.rs`), D9 to D11 are new, and `blocked_in_browser` joins **Files**; and flow.md itself. Approved again: 2026-12-24 (User)
- Gate 2, plan approved: 2026-12-24, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2026-12-24, by the supervisor (review-code/findings), picks 1, 2, 3, 4, 6, 7
- Gate 4, decisions approved: 2026-12-24, by the supervisor (decide/decisions, decide/parking-lot)
- Gate 5, pull request approved: 2026-12-24, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

None.

## Grounding

Read by the running session itself, not by a `how` agent. Base: origin/main at 79cf1918. Baseline: 415 tests of
browser-core and web-mcp pass under nextest, 1 skipped (measured).

- hv-1 (measured 2026-12-24, 7 DOIs, curl with fetch's header): 5 answer 406, all from `api.crossref.org/…/transform`:
  doi.org itself redirects there because Markdown is asked for. DataCite's two (arXiv, Zenodo) answer 200. With
  `text/html, */*;q=0.8` none answers 406. So the second request must start at the first URL again, not at the hop that
  said 406.
- hv-2: confirmed in the code (`fetch.rs:269`, `:618`): both limits are 30 s.
- hv-3 (measured, this machine's block log, 2026-12-21 to 12-24): about 225 searches; 137 bot checks, 106 cleared: 102
  in under 8 s, 3 between 8 and 10 s, 1 in 10.5 s. 4 were cut off at the search's 8 s. 16 were never tried, being
  beyond the two pages a search loads.
- hv-4 (measured, 5 starts each): the window opens in 1.1 to 1.5 s with a new folder (extension download included) and
  0.9 to 1.0 s with a known one, on this machine only. The extension's download may take up to 20 s.
- hv-5: there is a third silent way, not in the item: when a search notices first that Chrome came back, the next
  `browser` call goes straight to a new empty tab, with no failed call in between (`browser.rs:394`, inferred; that a
  session without a tab answers a snapshot with an empty page and success is measured).
- hv-6: Semantic Scholar no longer blocks us: 53 of the block log's 71 runs answered `ok`, 16 `empty`, 2 `timeout`. A
  real page is captured. It shows a fault: a row has either an abstract (`.cl-paper-abstract`, 6 of 10 rows) or a
  "TLDR" summary (`.tldr-abstract-replacement`, 4 of 10; on another query 10 of 10), and the parser reads only the first,
  so those papers come without any text. No row carries `data-test-id="search-result"`; `.cl-paper-row` matches.
- hr-15, tt-15 (measured): the tests as threads of one process (`cargo test`, which `mutate:rust` uses) fail in some
  runs, once with `ExecutableFileBusy`, "Text file busy": the cause is confirmed. Plain threads: 8 of 300 runs failed; nextest: 0 of 60.
- Closing a tab whose page hangs takes 5 s, its whole limit (3 of 3, measured with the released 0.7.0).

## Prior art

Five topics, one to three approaches each. Source check: 33 confirmed / 2 not supported / 0 couldn't open; the
unsupported claims are corrected in the report. What it settles here: retry a 406 with another Accept header; bound the
wait for a browser start and let the next call join it (chrome-devtools-mcp); say when a tab was replaced
(agent-browser, chrome-devtools-mcp).

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

### Checks (2026-12-24, commit fa631e0b, only the run's folder untracked)

- `npm test`: green. Repository checks and the build; Node 654 passed, 3 skipped (Windows only, or tested elsewhere);
  Rust 873 passed, 0 skipped.
- `npm run typecheck`, clippy with `-D warnings`, `cargo fmt --check`, treefmt on the changed files: green.
- `npm run check:harnesses`: green for Codex and Antigravity; opencode skipped, it isn't on PATH.

### Checks after the review's fixes (2026-12-24)

- Commit bdaafb09: `npm test` green (Node 654 passed, 3 skipped; Rust 874 passed, 0 skipped), `npm run typecheck` and
  clippy green; `npm run check:harnesses` green for Codex, Antigravity and opencode (from nixpkgs);
  `cargo deny check` and `npm run scan-skills` green.

## Options

### How long a search waits for a bot check

Picked: 12 seconds (User, 2026-12-24)

- 12 seconds (recommended): covers every check that cleared so far; only searches that are still waiting get slower.
- 8 seconds, and the page goes on loading behind it: no search gets slower, but this one still misses the page.
- Leave it at 8 seconds: the smallest; loses about 4 pages in three days here.

### What the browser tool does when its page is gone

Picked: run the command on the new empty tab and say so in a note (User, 2026-12-24)

- Run it and say so (recommended): what the parked idea asked for.
- Refuse with an error: harder to overlook, but calls that succeed today would fail.

### The other items

One sensible way each, shown to the user on 2026-12-24 with the reason; no choice was asked for. They stand as "my call"
in plan.md's **Decisions** and go to Gate 1 with it.

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

### Plan review round 1 (2026-12-24)

Four fresh reviewers: Correctness (fable), Fit (opus), Simpler (sonnet), Naming (sonnet). None blocking, none dropped.

Should-fix:

- **F1** (Correctness 1 and 2, Fit 2), Task 5: the rule for "this session had a page" is wrong both ways. Page lost, then an
  `open` that fails, then a `snapshot`: no note. A session that only ever looked at its empty tab: a false note.
  Verified in `browser.rs:406-438` (`rebound` lives for one call). Recommended: only an `open` makes a page; its loss is
  remembered until a reply has said it or a page opens.
- **F2** (Fit 1), Task 2: the browser load keeps one of its site's four request slots (`fetch.rs:616`, `limits.rs:10`)
  while its tab closes. With four hanging fetches of one site the plain requests wait up to 5 s for a slot. The
  Correctness reviewer had looked at one fetch and found nothing. Verified in the code. Recommended: put the limit
  around the browser load alone, so the slot is free when the limit ends.
- **F3** (Naming 1 to 3), Tasks 5 and 7: `Answer` is already two other things in web-mcp, `pages` holds no pages,
  `startable` sounds like a yes/no question. Recommended: rename.

Consider:

- **F4** (Correctness 3 and 4): three tests prove less than they say (Google Scholar's name inside "semanticscholar", the
  tab's close in the background, the 15 s wait of a site that passed). Recommended: tighten them.
- **F5** (Fit 3): the README's "with its abstract", two passages in `findings.md` and flow.md's link to the capture become
  untrue. Recommended: add them to Task 6.
- **F6** (Fit 4): a browser start that eats the 20 s is logged as a check that didn't clear. Recommended: accept, as a
  hanging page is logged that way today, and say it in `web-mcp.md`.
- **F7** (Naming 4 to 8): "gone" and "lost" for one event, "row" and "summary" against the glossary. Recommended: follow it.
- **F8** (Simpler 1 to 4): a flag to ask for instead of a new answer type; nextest for the mutation run instead of a test
  helper; leave the second Semantic Scholar fixture alone; two slow tests (27 s, 13 s). Recommended: leave all four. The
  flag would be a second call every caller can forget (D8); plain `cargo test` would keep failing (D7); the fixture is
  what tests that OpenAlex's abstract wins; the slow tests prove limits the spec states in seconds.

Decided (User, 2026-12-24): fix F1 to F3 and the small ones F4, F5, F7; F6 is accepted and documented; F8 stays undone.

Changed: Tasks 2, 4, 5, 6 and 7, D8, D10, D11, the Files list (`blocked_in_browser`, `attached`) and the Review Focus.

Fix check (one fresh agent, opus): F1 PASS, F2 PASS, F3 PASS. It raised five small problems in the edits, all worked in
by this session and not checked again: the note no longer calls the tab empty, only a browser-first load moves on before
its tab closes, two more test cases, what the failing test shows, and a screenshot that can't be archived keeps the note.

### Notes for the build (from the supervisor's Gate 2 answer, 2026-12-24)

Minor, no condition of the approval; the supervisor's readers confirmed them, this session did not check them again. For
the build's agents and the final review. Where one makes a step impossible as written, the deviation rules apply.

1. Task 5, Step 1: `gone_tab_falls_back_to_the_url` (`tests/search.rs:607-621`) has no reply text in hand, because
   `all_answer` (`:90-98`) returns nothing. R5's "nothing appears" is asserted for a search only, not for `rows` and
   `fetch`.
2. Task 2: no assertion pins R2's split of 20 s and 10 s; a reserve of 8 s passes both tests.
3. Task 6: a `parse` that keeps the pill's label gives "TLDR: TLDRThis poster …" and passes, unless the hand-written
   fixture of Step 5 gets the pill too.
4. Expected failures that read differently: Task 1, `a_second_406_is_the_answer` fails on the hit count (1, not 2), not
   with HTTP 406; Task 3, the test stops at `events.len() >= 4` with 3 events, before the cleared count.
5. Task 5, Step 4 promises the note on a screenshot that can't be shown, read or archived; no test reaches those paths
   (`tools.rs:301-303`, `:306-314`, `:325-329`), and the fake always writes a valid picture.
6. Task 7, Step 4: at 8 failures in 300 runs, 100 clean runs happen on an unfixed build about 1 time in 15, and the
   loop is the only check that `exe` and `helium_gets_a_wrapper` call the helper. The 100 are the spec's number.
7. D9 says "Nobody" waits for a hanging tab; Task 2, Step 4 and the Files list let only a browser-first load move on.
8. Task 5, Step 3: an `open` that fails makes the entry `Some` when no page is gone, and `None` after a loss. After the
   note the entry is removed although that `open` may have loaded, so a later loss of that tab is never said. The spec
   says "a session that never had a page"; a first `open` that failed counts as one (D10, approved by the user as "from
   its first attempt to open one").
9. Task 6 cuts "Expand" off an abstract, while the spec says the abstract is the text "as today". Item 6 covers it.
10. The Files list says "the eight ideas"; `docs/history.md` holds seven rows. Item 8's source line,
    `docs/features/faster-tests/flow.md:249`, stays worded as an open follow-up.
11. F7's words left in the plan: "rows" (Files), "short summary" (D6), "loss" (D10 and Task 5). The spec was not touched.
12. The plan names no `npm run check:harnesses`, which AGENTS.md asks for after changing a server, and has no section
    after Task 7.

## Tasks

- Task 1: base 819e28c963c95783ea33f1b41818fb5ab24a3090, files clean
- Task 2: base 39311deb568c8370a1cd0b393fecd35606114254, files clean
- Task 3: base 669436a08a33750fb1e6910dac5fb347ab25b23e, files clean
- Task 4: base 70e0fe60852c80248b0bb982cf5e773ac5fadbf6, files clean, size 173 of ~80
- Task 5: base 3b4902bf37ab577559ca0d66b27bc71ded4a33f3, files clean
- Task 6: base 3d40a899cf89aed0e267136620c3c8bad9a1da4c, files clean
- Task 7: base 32247ec18b313ce528aa85587c9945f648d5697a, files clean
- Fix 1: base 516602d70765c50da63fff468b71f229aa6be492, files clean
- Fix 2: base 516602d70765c50da63fff468b71f229aa6be492, files clean
- Fix 3: base 516602d70765c50da63fff468b71f229aa6be492, files clean
- Fix 4: base 516602d70765c50da63fff468b71f229aa6be492, files clean
- Fix 6: base 516602d70765c50da63fff468b71f229aa6be492, files clean
- Fix 7: base 516602d70765c50da63fff468b71f229aa6be492, files clean

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-24, Task 1: `a_second_406_is_the_answer` is expected to fail on the hit count (1, not 2) — note 4 — nothing. Confirmed.
- 2026-12-24, Task 2: the 20 s / 10 s split gets no assertion of its own — a tighter time limit would make the test flaky, and the constant states it — a changed constant is only seen in review. Confirmed.
- 2026-12-24, Task 3: the test is expected to fail at 3 events instead of 4 — note 4 — nothing. Confirmed.
- 2026-12-24, Task 5: `gone_tab_falls_back_to_the_url` reads the search's reply itself; R5's "nothing appears" is asserted for a search only — a batch never gets an entry, for `rows` and `fetch` alike — a later change there goes unseen. Confirmed.
- 2026-12-24, Task 5: no test for a screenshot that can't be shown, read or archived — the stand-in always writes a valid picture — a note missing there goes unseen. Confirmed.
- 2026-12-24, Task 6: the hand-written fixture gets the page's "TLDR" pill, and the captured page's test also refuses `TLDR: TLDR` — note 3 — nothing. Confirmed.
- 2026-12-24, Task 4: twice its size is accepted — the shared start and its test were added by the user's decision — nothing. Confirmed.
- 2026-12-24, final review: its fixes went to one agent and were checked by another; every deferred minor it said to leave stays under Parking lot — none is serious — see each line. Confirmed.

## Parking lot

- `tools/web/web-mcp/src/search.rs`: a plain web search waits for the window's start without a limit too (up to 60 s a
  call); only the paper search is on the list. → follow-up
- `tools/web/web-mcp/src/search.rs`: `MAX_CHECKED_PAGES` is 2; 16 pages were skipped for it on this machine in three days. → follow-up

- Seen once while measuring (released 0.7.0): after `rows` calls whose pages hung, the next `rows` call failed with "CDP
  connection failed". Not looked into. → follow-up

- `tools/web/web-mcp/tests/fetch.rs`: no test for a 406 first and a 429 after it (deferred minor, Task 1) → follow-up
- `tools/web/web-mcp/src/fetch.rs`: when the window starts slowly, the load left behind opens the page after the fetch has moved on, outside the site's four slots (deferred minor, Task 2) → follow-up
- `tools/web/browser-core/src/browser.rs`: `close` forgets the session before its tab is closed, so a server that exits during a background close may leave that session's agent-browser running; read, not reproduced (deferred minor, Task 2) → follow-up
- `tools/web/web-mcp/tests/search.rs`: a cryptic comment and a doubled assertion in `two_checked_pages_on_one_host` (deferred minor, Task 3) → follow-up
- `tools/web/browser-core/src/browser.rs`: a server that exits during a window start may leave a daemon behind; read, not reproduced (deferred minor, Task 4) → follow-up
- `tools/web/browser-core/src/browser.rs`: two calls on one session at once can give a false or misplaced "page gone" note; setting the entry to `None` where the lost tab is found would fix it; read, not reproduced (deferred minor, Task 5) → follow-up
- `tools/web/web-mcp/src/tools.rs`: the note says "this ran in a new tab" also when opening that tab failed (deferred minor, Task 5) → follow-up
- `tools/web/web-mcp/tests/browser.rs`: no test for a failing `tab new` or for an error before the first try (deferred minor, Task 5) → follow-up
- `docs/features/faster-tests/flow.md`: line 249 still lists the "Text file busy" note as open; Task 7 closed it. → follow-up

- `tools/web/browser-core/src/browser.rs:876`: a `close` cut off at 5 s leaves its session in no list, so shutdown doesn't try again; whether its agent-browser process then stays until its idle timeout is inferred. Older than this branch (review finding 5; for the pull request and a follow-up). → follow-up
- `tools/web/web-mcp/src/papers.rs:645`: the shared start could be one value instead of two; not confirmed as a defect (review finding 8; for the pull request). → follow-up

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### Task 4: abandoned window starts pile up when the browser hangs

Status: decided 2026-12-24 (User): option 1, paper searches share one running start; plan.md, D12 and Task 4, Step 3 say so. Confirmed 2026-12-24

What: each paper search starts the window in a background task of its own (plan.md, Task 4, Step 3). When the start hangs
or fails, the tasks queue up, and each tries again for up to 60 s although its search has long answered. The task's
reviewer measured it with the stand-in browser and starts that hang: after three paper searches, a `browser` call took
210 s. Before the change it would have waited about 60 s (inferred).

Why the plan doesn't hold: D4 only thought of a start that succeeds, which the next search joins.

Options:

1. Paper searches share one running start, kept in a private value in `papers.rs`: a search joins it while it runs and
   starts a new one only when none does. One more test. No other file. (recommended)
2. browser-core shares it for every caller: a start that fails answers everyone who waited for it. Also helps plain
   searches, but changes `window.rs`, which no task lists, and what the other tools do.
3. Leave it and say it in `web-mcp.md`.

### Task 4: its new test takes 73 seconds

Status: decided 2026-12-24 (User): option 1; plan.md, Task 4 lists the file and the variable. Confirmed 2026-12-24

What: `hanging_window_start_is_shared` waits out agent-browser's real 60 s limit, so the two crates' tests take 76 s
instead of 33 s (measured), and each mutant of `npm run mutate:rust` pays it too.

Why the plan doesn't hold: the plan asked for "a start that hangs". A start that fails after a few seconds shows the same
pile-up, but the stand-in browser can't do that yet, and `tests/bin/fake_agent_browser.rs` isn't on Task 4's list.

Options:

1. The stand-in gets a test variable that makes the window's start fail after its delay; the test then takes about 25 s
   (estimate) and runs beside the 27 s test of Task 2. (recommended)
2. Leave it at 73 s.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                             | plan task | file:line                                                                                            | test                                                                                                                                                         |
| ------------------------------------------------ | --------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G1, R1: DOI links open                           | 1         | `tools/web/web-mcp/src/fetch.rs` (`download`, `ACCEPT_HTML`)                                         | `a_406_is_asked_again_from_the_first_url_as_html`, `a_second_406_is_the_answer`, `a_429_and_a_406_are_each_retried_once`, `markdown_response_passed_through` |
| G2, R2: 10 s stay for the plain request          | 2         | `tools/web/web-mcp/src/fetch.rs` (`get`, `blocked_in_browser`, `PLAIN_RESERVE`)                      | `passed_host_keeps_time_for_the_plain_request`, `passed_host_waits_for_a_check_that_shows_again`                                                             |
| G2, R4: a paper search waits 10 s for the window | 4         | `tools/web/web-mcp/src/papers.rs` (`open_window`, `WINDOW_WAIT`)                                     | `slow_window_start_still_answers_from_apis`, `failed_window_start_is_shared`                                                                                 |
| G3, R3: a search waits 12 s for a check          | 3         | `tools/web/web-mcp/src/search.rs` (`CHECK_PAGE_WAIT`)                                                | `two_checked_pages_on_one_host`, `checked_page_that_does_not_clear_is_named`                                                                                 |
| G4, R5: the agent learns that its page is gone   | 5         | `tools/web/browser-core/src/browser.rs` (`attached`), `tools/web/web-mcp/src/tools.rs` (`PAGE_GONE`) | `a_gone_page_*`, `a_restarted_browser_is_said_too`, `nothing_gone_is_not_said`, `gone_tab_falls_back_to_the_url`                                             |
| G5, R6: Semantic Scholar's text, on a real page  | 6         | `tools/web/web-mcp/src/engines/semanticscholar.rs` (`abstract_or_tldr`)                              | `semanticscholar_parses_fixture`, `papers_merge_scholar_with_openalex_by_title`                                                                              |
| G6, R7: no random failures                       | 7         | `tools/web/browser-core/src/profile.rs` (`wait_until_startable`)                                     | `a_program_still_open_for_writing_is_waited_for`; the library's tests 300 times as threads: 0 failures (8 of 300 before)                                     |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: 2 to fix before merge

Report: [docs/audits/2026-12-24-review-web-mcp-follow-ups.md](../../audits/2026-12-24-review-web-mcp-follow-ups.md).
Fixed: 1, 2, 3, 4, 6, 7 (commits 4d4d93db, bdaafb09); one fresh agent checked each: PASS. Not fixed, for the pull request: 5 and
8 (see Parking lot).

Claims it left unchecked: the block log's 106/102/11 s and the window's 0.9 to 1.5 s (both measured by this run's design
session, see Grounding), and the date in the captures table's new row. No every-claim pass, by the supervisor
(review-code/extra-passes), 2026-12-24.

## Learned

<!-- What /learn kept, and where. -->

- [A test that starts a program it has just written fails with "Text file busy"](../../solutions/a-just-written-program-fails-with-text-file-busy.md)
- `AGENTS.md`, Checks: how to run the harness check with opencode when it isn't on PATH. This run first recorded it as
  skipped, although nixpkgs has it.

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: yes; clean: yes. By Decide's rules, 2026-12-24.
