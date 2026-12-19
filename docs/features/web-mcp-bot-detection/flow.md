---
flow: feature
phase: done
now: 'Done: PRs handed over for web-mcp-bot-detection.'
---

# web-mcp looks less like a bot: flow

## Request

Hey, could you pls analyze the past sessions on this compuer how the web-mcp perofmend and how we could improve to not look like a bot

## Artifacts

- Prior art: [prior-art.md](prior-art.md)
- Session analysis: [sessions.md](sessions.md) (scripts in `scripts/`; `scripts/calls.jsonl` holds past queries and
  URLs: never commit it)
- Worktree: `.worktrees/web-mcp-bot-detection`, branch `web-mcp-bot-detection` from origin/main 52449a74

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (Design section and tasks 1-11)
- ADRs: [0021 search pages wait out bot checks in the browser](../../adr/0021-search-pages-wait-out-bot-checks-in-the-browser.md)
  (number checked free on origin/main 2026-12-14; check again at commit)
- Glossary: `GLOSSARY.md` web-mcp section: Bot check, Rest (new); Typed search (DuckDuckGo's new tab)
- Grill grounding: workflow wf_985176f1-a9c (4 agents: fetch path, search policy, detection, log); scripts in the
  session scratchpad `grill/`

## Gates

- Gate 1, spec and Design section approved: 2026-12-14. Reopened 2026-12-14: writing the tasks added lookup/wayback.rs, tests/browser.rs, the DuckDuckGo front-page fixture and the spike script to the Files and wiring map; approved again 2026-12-14. Reopened 2026-12-14: plan review round 1 changed R3 (fixed rests, no doubling), R5 (per profile slot), R11 (tool description) and D3, D8, D9, D12, D14, D15-D19 (Files, Seams, wiring map); plan review round 2 changed D8, D9, D12, D16, D17, D19 and spec R8 wording; approved again 2026-12-14
- Gate 2, plan approved: 2026-12-14, execution: subagent-driven
- Gate 3, review-code: report (docs/audits/2026-12-19-review-web-mcp-bot-detection.md): 2026-12-19
- Gate 4, decide: 2026-12-19

## Skipped

- /review-code every-claim docs pass: not run (the docs lens checked the docs the diff changed; timing claims rest on
  the live measurements under Grounding). Accepted by the user 2026-12-19.
- A second fix check after /review-code's follow-up fixes: not run (Rulings, 2026-12-19, fix check). Accepted by the user 2026-12-19.

## Grounding

- Codebase walkthrough (Explore agent, origin/main): two outbound surfaces. One headed Chromium window per web-mcp
  process (owner config `browser-core/src/profile.rs:188`: `--lang=en-US`, AutomationControlled off, no UA override,
  one cookie extension, persistent profile slot), every engine a tab attached over CDP; and a plain reqwest client with
  UA `web-mcp/<version>` (`web-mcp/src/fetch.rs:125`), no cookies, rustls TLS.
- `search` warms the window, then runs all engines at once (`search.rs:622`); each waits up to 60 s for its turn
  (`:217`), has 10 s (`ENGINE_DEADLINE`), and types the query (one `press` per key, no delay) only when its tab already
  holds another query's results, else loads the result URL (`:234`, `types` at `:486`). A recognised block rests the
  engine 30 min machine-wide (`:298`); unrecognised, timeout and busy don't rest. No pacing between searches.
- Up to 5 profile slots, so up to 5 windows from parallel sessions on one IP; they share only rests and `blocks.jsonl`.
- ADR 0004 and 0009 forbid faking the UA, overriding `navigator` or hiding CDP; they allow normal settings, pacing and
  backing off.
- Brave's block markers are `#captcha, form[action*="captcha"]` (`engines/brave.rs:54`); an archived Brave page is a
  JS "Verifying you're not a bot" page at `/captcha` (verified by reading one; the workflow checks the rest).
- Session analysis verified by a 7-agent workflow (wf_c153b224-28e): the first pass was wrong on Brave (half the
  "blocks" are a parser bug), Google's unrecognised pages (zero-result pages and undetected soft/hard blocks, not a new
  layout), the timeout cause (a fixed `;` bug, 0 since 11-25), "no browser" (a NixOS outage) and the ADR 0009 credit.
  [sessions.md](sessions.md) now holds the verified numbers. Main finding: web-mcp misses Brave's and Google's block
  pages, so it never rests those engines and keeps querying them.
- Glossary terms in play: Engine, Search profile, Automation flag, Typed search. ADRs: 0004, 0007, 0009, 0017.
- Task 4's live check (measured 2026-12-14, 18:18 and 18:23 UTC; agent-browser 0.45.0, Chromium 159, headed, fresh
  profile slot): `fetch` of a Stack Overflow question whose plain request is 403 `cf-mitigated: challenge` returned the
  real page both times, 16.0 s (cold window) and 8.6 s. Run 1: wait 1 held, wait 2 timed out at 7.5 s. Run 2: wait 1
  held, wait 2 ended at once with `success: true, result: false`. `open` returns while the challenge still shows; about
  12 s later the tab holds the real page, whose script sets `window._cf_chl_opt` again, so `CLEARED` is false there
  (also on dl.acm.org). D8's expectation (first wait fails, second holds) did not occur.
- Task 8's live measurement (measured 2026-12-19, 11:45-11:52 UTC; agent-browser 0.45.0, Chromium 159, headed, fresh
  scratch profile slot; 5 first searches, a new web-mcp each, Google, Bing and DuckDuckGo together, neutral programming
  queries): DuckDuckGo typed from its home page in 4 of 5 (3994-5661 ms, each a new results document, no check seen) —
  D18's bar met. Run 2: the typing batch (open, box wait, raise, 43 keys) used its whole 8 s, so no URL load fitted and
  DuckDuckGo timed out. The raise before typing took 1.8-3.0 s in runs 3-5. Bing answered "empty" in 3 of 5.

## Prior art

[prior-art.md](prior-art.md). Source check (two fresh checkers): 48 confirmed, 0 not supported, 0 couldn't open; 1
inference didn't follow and 6 claims cited nothing, all relabelled in the report. Four approaches: hide the automation (patchright, rebrowser,
nodriver, Camoucat: all spoof or hide CDP, ruled out by ADR 0009); be a long-lived real browser user (persistent
headed profile: Crawl4AI managed browsers, Playwright MCP; closest to today); pace, classify, suspend (SearXNG's
per-block-class suspensions and block markers, Scrapy AutoThrottle); rent it (Browser Use Cloud: ruled out). Notable:
DDG's challenge comes as HTTP 200/202 with `anomaly-modal`; SearXNG rests DDG 0 s on it, Google 7 d on reCAPTCHA;
Google's robots.txt disallows `/search`, so some flagging is by design.

## Findings

- 2026-12-14, Task 3: browser-core's `profile::tests::helium_gets_a_wrapper` failed once in a full parallel run and
  passed alone and on rerun (`profile.rs:966` unwraps the spawn of a script written just before: likely Linux "text
  file busy"). Not touched by this branch; not yet compared with the base commit.
- 2026-12-19, /review-code fixes: browser-core's `browser_order_is_env_then_newest_cft_then_helium_then_chromium`
  (`profile.rs:888`, unchanged by this branch) failed once in a full run, then passed 6 of 6 alone and in `npm test`;
  same likely cause.

## Options

### Goal

Picked: being treated as a normal user generally (search, fetch, the browser tool, shops), not only better search
results (the user's answer, 2026-12-14).

### Grill (2026-12-14)

Picked by the user: rests per kind with doubling on repeat (D3); no gap between queries (D6); search pages may use the
browser for recognised checks (D10, ADR 0020); Brave out of the default engines (D11). The other decisions (D1, D2, D4,
D5, D7-D9, D12-D14) were settled from the grounding and shown to the user before the questions. Spec changes from the
grill: R8 (gap) dropped to a non-goal, R12 (Brave's links) replaced by "Brave only when named", DuckDuckGo-only typing
on new tabs, Verifying page rests 1 min.

### Approach

Picked: B, recognise blocks and back off, plus behave like one patient person in one browser (2026-12-14).

- A, recognise blocks and back off (SearXNG's model): smallest that works; fixes search only. Rejected: leaves fetch
  and the browser tool refused.
- B (picked, recommended): A plus Cloudflare-challenged pages through the browser with a wait to clear, the pass cookie
  kept in the profile, typed queries on new engine tabs, a machine-wide gap per engine. Stays inside ADR 0004/0009.
- C, B plus asking the user to solve checks that won't clear: rejected for now (interrupts); revisit if B's logs show
  checks that never clear.
- D, disguise (patchright, rebrowser, faked UA, proxies): rejected; reverses ADR 0009, fragile, and the UA measured as
  irrelevant to Cloudflare's refusals (9/9).

## Plan review

### Plan review round 1 (2026-12-14, workflow wf_0c306cd6-95d)

Reviewers: Correctness (opus), Fit (fable, pstack blast-radius), Simpler (sonnet, ponytail-review), Naming (opus,
naming.md). No blocking finding. 48 findings merged into 24; none dropped. Spot-checked against the code: PER_HOST 4,
single `may_fail`, the 429/503 retry before the status check, `plugin.json`'s Brave, README:164 (all held).

User's decisions (one answer each):

- Apply all 16 clear fixes (A host lock, B Task 2 folded into first users, C spike dropped and "cleared" read from the
  page, D later rest end wins, E `cf-mitigated` before the retry, F browser mode in the in-flight key, G `may_fail`
  slice, H docs and `plugin.json`, I `typed` kept and `"outcome": "check"`, J untried pages logged and no phantom
  check lines, K re-render still a check is not returned, L 8 s as the fetch's deadline, M `_cf_chl_opt` only in a
  script, N passed host falls back to the plain request, P Brave tests listed, U `CLEARED` literal) and all renames
  (D19).
- DuckDuckGo home-page typing: keep, measured first (D18).
- Two PRs; fixed rests, no doubling (D3); R11 as a description sentence (D14); R5 per profile slot (spec).
- Not taken: Simpler's "drop NotCleared" (Task 7 matches it); "defer R8" (measured instead).

What changed: 11 tasks became 8 (old 1 and 2 removed, 11 folded into 5); spec R3, R5, R11; Design D3, D8, D9, D12,
D14 and D15-D19, Files, Seams and wiring map; GLOSSARY Rest and Typed search wording. Gate 1 reopened for these.

### Fix check and plan review round 2 (2026-12-14, workflow wf_b580533f-153)

Fix check of round 1: 26 of 27 pass; [44] failed (a search's pages tried in the browser were never logged). Fresh eyes
A (fable, 8 findings) and B (sonnet, 14), none blocking, merged into 12 fixes. User's decision: apply all.

1. The two waits share `CHECK_WAIT` (7.5 s each, under agent-browser's 8 s default), floor 100 ms; a timed-out waiting
   render is not cleared; a `wait-slow` test returns "didn't clear" within 18 s.
2. `Ctx::log_check` writes every check line; `search` logs every checked page (cleared true/false), `Only` never logs.
3. `Only` is search's mode: one browser load under the host lock, behind both private checks, no plain request or
   fallback, a private landing as `Blocked`. Passed hosts are an `OnRefusal` path for HTML fetches only (no `images`,
   `.pdf`, `.json`, `.md`) that falls back to plain at once; `blocked_in_browser` takes the plain status if any.
4. A host is marked passed only after a recognised check cleared.
5. The `browser` description sentence shortened to ~80 characters; `tests/mcp.rs` runs in Task 5.
6. Broken existing tests listed in Tasks 4, 5, 6 and 8; plain `render`/`rendered_html` keep today's batch.
7. The fake's `<seg>.waitms` knob for the per-host lock test.
8. Task 8: the fake adds `q` when missing; `search::plain_query` split out.
9. Browser-path `NotCleared` = `is_page(body) || (is_title(title) && is_short(body))`, with tests.
10. Glossary commits split: Rest (Task 2), Bot check (Task 5), Typed search sentence (Task 8, reverted if dropped).
11. Fixture search named (`rg ... raw.html`); the ignored `google_no_results_is_empty` un-ignored instead of a new test.
12. `scripts/calls.jsonl` added to `.git/info/exclude` (checked with `git check-ignore`).

What changed: plan D8, D9, D12, D16, D17, D19, Global Constraints, Review Focus, Tasks 1-8 (~1470 lines, 69 files);
spec R8 "front page" → "home page" (wording only).

Fix check (workflow wf_4dc43f66-3ed, one agent): 10 of 12 pass. Fix 9 missed the near-empty re-render and fix 10 the
Task 8 drop path and how to stage one glossary entry; both corrected. New findings applied: `UseBrowser::Only` moved to
Task 7, its first caller (it was dead code in Task 6, which clippy fails); only a plain `BotCheck` marks a host or logs
`cleared: true` (a browser read that cleared can't be told from a page); a passed host's fallback runs with `Never`;
Task 7's wait bound 3000; `SHORT_PAGE_CHARS`, `is_short`, `TITLES` and `plain_query` added to their Adds, files
blocks and D19; the fake's clock is wall-clock ms.

## Tasks

Branch fast-forwarded to origin/main 596e8230 (user's choice, 2026-12-14). Rebased onto origin/main bb26fbfc (user's choice,
2026-12-19), no conflicts; tests and clippy green after; the old-to-new SHA map is in the SDD ledger. PR 1's head is now
f57794bc. Baseline `cargo test --locked -p web-mcp -p
browser-core` green (3 ignored). SDD ledger: `.superpowers/sdd/plan/progress.md` (git-ignored).

- Task 1: base 8663549cc85d57e159a06ca1a42aa7289dfb5fa6; untracked at start: docs/adr/0020-search-pages-wait-out-bot-checks-in-the-browser.md, docs/features/web-mcp-bot-detection/* — 899e1d2b, files clean (17 of 17 listed; size 347 of ~300); review approved
- Task 2: base 630ea0071909be027b79c8c0012fbf87c448d90d; untracked at start: as Task 1 — 8400b19b, files clean (7 of 7;
  size 100 of ~90; adds `rest_length` only); review approved
- Task 3: base 8a17ea8f515b7fc05772775b06fc3b5157b5754a; untracked at start: as Task 1 — 7bac8b18, files clean (7 of 8
  committed; `scripts/blocks.mjs` changed, left for the run folder's commit; size 233 of ~150; adds as listed); review
  approved. PR 1's scope ends at 7bac8b18.
- Task 4: base f7e37117783b604684950e6a564d4ac76a00fece; untracked at start: as Task 1 — 663bc02c, deviation (size 499
  of ~200); files clean (8 of 8); adds as listed; fix 2e1e81ca for the decided deviations; review approved (workflow
  wf_059472ca-a04: three lenses, opus verifiers; 6 minors, 1 refuted)
- Task 5: base c3eeb3e964f7eee4eab51d7525cc3d546e06a2f6; untracked at start: as Task 1 — c1732d80, deviation (size 635
  of ~300); files clean (10 of 10, GLOSSARY Bot check only); adds as listed. Review (workflow wf_7d4735f1-b60): 2
  important (C1 data scripts quoting `_cf_chl_opt`, C2 private re-render checked), fix round 1 d7920a10 addressed both (opus
  re-review); review approved
- Task 6: base 6fb2baf43009a4b11930ebdec3c43bbdfca663d2; untracked at start: as Task 1 — 2ce2241d, deviation (size 405
  of ~170); files clean (5 of 5); adds as listed. Review: workflow wf_b07240a6-6dd: 1 important (F1, the
  Review Focus test can't catch a lost post-lock re-check); fix round 1 3290d1a9 addressed it
  (re-review); review approved
- Task 7: base 1728499d58aed23c16cd3c31b734e8267a58f9c6; untracked at start: as Task 1 — 174b0e5f, deviation (size 449
  of ~140, 29 of them the pre-written ADR); files clean (6 of 6, ADR 0020 committed); adds as listed. Review approved
  (workflow wf_0e976094-db0: 0 important, 4 refuted)
- Task 8: base 2b5f693170b8b06d94e542f975fd5d815b3c407a; untracked at start: as Task 1 — 7b170bb5 (shipped: 4 of 5
  typed), deviation (size 286 of ~130); files clean (9 of 9, GLOSSARY Typed search); adds as listed. Review
  (workflow wf_6043d236-bcf): 1 important (a run-out home typing can't fall back), decided A; fix round 1 e51c5fde
  addressed it (`URL_RESERVE` 4 s, run-out test red on the old code; opus re-review); review approved
- Final whole-branch review (opus): ready with fixes — 1 important (ADR 0020 clashed with main's new bpmn ADR 0020),
  7 minors to fix before merge (stale docs, the `tab` read before the queue); one fix wave 971a9b97 (ADR now 0021);
  scoped re-review: all addressed, no new breakage (nits: four touched prose lines over 120 columns)
- Fix 1-9 (/review-code picks, Gate 3): base 971a9b97; untracked at start: docs/features/web-mcp-bot-detection/*, docs/audits/2026-12-19-review-web-mcp-bot-detection.md

## Rulings

- 2026-12-14, pre-flight: all 8 tasks are built on this one branch; at Close the branch is split into the plan's two
  PRs (PR 1 = Task 3's head, PR 2 = the rest, rebased once PR 1 merges) — pushing and merging are the user's, and
  stopping mid-run for a merge would park the build — one rebase of Tasks 4-8 if wrong. Confirmed 2026-12-19.
- 2026-12-14, pre-flight: the live checks (Task 4 Step 4, Task 8 Step 1) run on this machine; if the browser can't
  start here, they stop for the user as the plan says — none if wrong. Confirmed 2026-12-19.
- 2026-12-14, Task 1: the READY test asserts `403\. That.s an error` instead of the plan's literal — Google's real 403
  page spells `’`, and READY matches either — a test string if wrong. Confirmed 2026-12-19.
- 2026-12-14, Task 1: Semantic Scholar's guessed no-result text checks were replaced by `[data-test-id="no-papers-found"]`
  only — D4 names that marker and the old text matched no captured page — a missed empty page reads as unrecognised, as
  before. Confirmed 2026-12-19.
- 2026-12-14, Task 1: review minors deferred to the final review (stale "four engines" comment in browser-core
  `browser.rs:172`, untrimmed Verifying title in Google's READY, one test that exercises one marker of three, a doc
  paragraph join) — none blocks; the final fix wave can take them. Confirmed 2026-12-19.
- 2026-12-14, Task 2: review minors deferred to the final review (`Profiles::rest`'s read-then-write has no `shortcut:`
  comment though the docs name the limit; no test of `rest` over an unreadable file) — none blocks. Confirmed 2026-12-19.
- 2026-12-14, Task 3: `blocks.mjs` is changed but not committed with the task; it goes in with the run folder — the run
  folder is committed whole at Decide — none if wrong. Confirmed 2026-12-19.
- 2026-12-14, Task 3: review minors deferred to the final review: `tab` is read before the engine's queue, so two
  concurrent first searches in one process can log `tab: "new"` with `load: "typed"` (a re-read once the turn is won
  fixes it; it matters for Task 8's measurement); `load: "url"` on resting, busy and timed-out lines and `blocks.mjs`
  counting busy as url; a logged `until` can be shorter than a longer rest already running; the log tests assert only
  the captcha kind; `has_tab` clones `Live` — none breaks the brief. Confirmed 2026-12-19.
- 2026-12-14, Task 4: review minors deferred to the final review: no test pins `wait_held`'s `result != false` (the fake
  needs a knob); the fake's 174-column doc line, repeated segment parsing and eager canned-file reads; the two-wait
  assertion block repeated in `tests/fetch.rs` and `tests/browser.rs` — none breaks the brief. Confirmed 2026-12-19.
- 2026-12-14, Task 5: review minors deferred to the final review: the near-empty plain shell is still cached when its
  rendering was a check; a browser Timeout reads "within 15 s" even with less left or no check recognised (wording
  plan-mandated); the HTML is parsed 2-3 times per check; `web-mcp.md` says recognition is "for fetch only"; the
  glossary's Bot check entry says web-mcp waits for engine checks it rests instead; missing tests (a held wait with a
  check read, Timeout to NotCleared, the private guards); no `shortcut:` comment on the script marker; a duplicated
  read-check-extract block; `shown_text` mutates its input; test-helper nits — none breaks the brief. Confirmed 2026-12-19.
- 2026-12-19, Task 6: review minors deferred to the final review: the plain fallback after a browser-first timeout gets
  almost no time left (D9's "at once" fails on that path); a passed host's loads drop the lock yet can still wait on an
  expired cookie's check in parallel tabs; browser-first excludes non-HTML by extension only, and the check lock also
  serialises plain-403 rescues (both plan-mandated); the in-flight key lacks `images`; the README doesn't mention
  browser-first loads or check lines; a check line's `ms` includes the lock wait; a private `Sent` enum replaced
  `plain: Option<u16>`; missing tests (the `Never` fallback, `cleared: false` from a plain check, no line for a plain
  403); a placeholder error text in `Sent::Passed` — none breaks the brief. Confirmed 2026-12-19.
- 2026-12-19, Task 7: carries Task 6's README minor (silent on browser-first loads and check lines), since Task 7
  already edits the README — a few README lines if wrong. Confirmed 2026-12-19.
- 2026-12-19, Task 7: a search's checked page that clears in the browser marks its host passed, so a later `fetch` of
  that host goes browser-first — D9 remembers a host after a plain answer recognised as a check clears in the browser,
  which a search page's load is, and the plan's `two_checked_pages_on_one_host` needs it — a user's fetch skips the
  plain request for that host for the process's life. Confirmed 2026-12-19.
- 2026-12-19, Task 7: review minors deferred to the final review: the outer 8 s timeout equals the fetch's own deadline,
  so a page that clears late can be reported not cleared while its background load still archives it and marks the
  host; `Only` never forgets a stale pass; `docs/components/web-mcp.md:70` still says the browser retry is for `fetch`
  only; `Ctx::log_check`'s doc names only `fetch` (`main.rs` not on the task's list); no test that `Only` makes no plain
  request; duplicated test helpers; one timing test with ~2 s slack — none breaks the brief. Confirmed 2026-12-19.
- 2026-12-14, Task 5 fix round: re-review minors deferred: the string tracker ignores comments, regex literals and
  nested template literals (unreachable on Cloudflare's page, which the title check also catches) — none blocks. Confirmed 2026-12-19.
- 2026-12-19, Task 8: review minors deferred to the final review: the home open and box wait run under the window-wide
  front lock, so other engines' follow-up typing waits behind it (plan-mandated); R8's "after a failed run" half isn't
  pinned by a test; a run-out typing logged `load: url` (the reserve now makes it `fallback`); a run-out fallback's ready
  wait gets about 2 s; a late wrong landing after typing still times out; README "the 4 s left"; one unwrapped line; the
  6 s cap rests on 4 timed live batches — none breaks the brief. Confirmed 2026-12-19.
- 2026-12-19, final review: the fix wave counts as no deviation — the ADR renumber is forced by main's new 0020, the rest
  are doc corrections and a private reorder of the `tab` read — one small commit to revert if wrong. Confirmed 2026-12-19.
- 2026-12-19, final review: the `tab` re-read ships without a regression test — the test seams can't force the race, and
  a concurrent test passed on the old code 7 of 7 — the log's `tab` field could regress unnoticed. Confirmed 2026-12-19.
- 2026-12-19, final review: every other deferred minor is left (the final reviewer triaged each with a reason) — each is
  cosmetic, plan-mandated, user-decided, rare, or already fixed on the branch. Confirmed 2026-12-19.
- 2026-12-14, Task 4 on: each task review runs as a workflow (spec, correctness and tests lenses, each finding checked
  by an opus verifier), since ultracode is on — more review cost, no change to what gates a task. Confirmed 2026-12-19.

- 2026-12-19, /review-code Fix 9: callers learn a check cleared through a new crate-private `FetchError::AfterCheck`,
  not a public interface — the crate is a binary — none if wrong. Confirmed 2026-12-19.
- 2026-12-19, /review-code Fix 8: a failed `Only` load whose browser note starts with "(" is listed without a second pair
  of parentheses — a format detail — none if wrong. Confirmed 2026-12-19.
- 2026-12-19, /review-code fix check: its follow-up fixes (a 403 or 503 after a check no longer counts as cleared, the
  `Passed` placeholder text, the ADR 0021 wording, the third unlogged check in the docs) came after the fix check and
  were checked by their own failing test and the full suite, not a second fix-check agent — a slip would go unseen until
  the PR review. Confirmed 2026-12-19.

## Parking lot

- `tools/web/browser-core/src/profile.rs`: two tests that write and start fake binaries flake under a full parallel run
  (`helium_gets_a_wrapper`, `browser_order_is_env_then_newest_cft_then_helium_then_chromium`); not measured on the base. Pick: drop (2026-12-19).
- `docs/features/web-mcp-bot-detection/plan.md` still names ADR 0020 (renumbered 0021); left as approved. Pick: drop (2026-12-19).
- /learn, a check: `scripts/check-repo.mjs` fails when two `docs/adr/` files share a number. It must fail on this
  branch merged with main before 971a9b97 (two 0020s: bpmn and search pages), which merged cleanly and was caught only
  by the final review. Pick: follow-up (2026-12-19).
- /learn, a check: browser-core's profile tests that write a fake browser and start it at once wait for the write to
  close (or retry ETXTBSY), so a full parallel run can't fail on them; it must fail first by forcing the race. Pick: follow-up (2026-12-19).
- /learn, a conductor fix (through `writing-skills`): the plan's `**Size:** ~N` lines under-count the tests a task
  asks for: 5 of this run's 8 tasks went over twice N, each a deviation stop that the user accepted unchanged. Pick: follow-up (2026-12-19).
- doi.org answers 406 to web-mcp's `text/markdown` Accept (34 in the sessions): a separate bug, a non-goal here. Pick: follow-up (2026-12-19).
- Brave's `/go/v1/<token>` result links answer 200 "Check this link" with no redirect: decoding them costs one Brave request each (D11). Pick: drop (2026-12-19).
- `scripts/engines.mjs` misreads replies with a "(searched …)" suffix (regex): fix before reusing it. Pick: drop (2026-12-19).
- R5's cookie carry-over rests on the window's persistent profile (already true); no task tests it across sessions. Pick: drop (2026-12-19).
- Bing answered "empty" in 3 of 5 runs of Task 8's live check (2026-12-19): unrelated to this branch; watch its `block`
  lines. Pick: follow-up (2026-12-19).
- G4 (final review): a search's checked page waits 3 s per wait (8 s together), but Cloudflare cleared in about 12 s
  after `open` in Task 4's live check, so a search's first try at an unpassed Cloudflare host will often not clear. The
  spec set the budget; read the `check` lines' `cleared` rate after merge. Pick: follow-up (2026-12-19).
- Two recognised checks get no `check` line (final review): a search page whose `BotCheck` arrives after `PAGE_WAIT`,
  and a passed host's failed browser-first load whose `Never` fallback meets a check (R10, D12 want one). Pick: follow-up (2026-12-19).
- The passed-host browser-first load can leave the plain fallback almost no time (Task 6 C1): cap its deadline. Pick: follow-up (2026-12-19).
- `lookup wayback` of a captured Cloudflare page now errors naming web.archive.org (final review, inferred). Pick: follow-up (2026-12-19).

## Deviations

### Task 4: `CLEARED`'s `!window._cf_chl_opt` never holds on a cleared Cloudflare page

Status: decided 2026-12-14: A, drop the clause; `CLEARED` = parsed and title not a check title.

Measured in Task 4's live check (Stack Overflow, twice; dl.acm.org probed): after the challenge clears, the real page's
own late script sets `window._cf_chl_opt` again (an object with obfuscated keys), so `CLEARED` stays false on the real
page and the second wait always runs out its 7.5 s. The reply was right both times (the read decides, not the wait):
16.0 s cold, 8.6 s warm. The cleared page's body HTML holds no `_cf_chl_opt` (checked in both archived pages), so
Task 5's `is_page` script marker is unaffected. The plan (D8, D15, Task 4's test) puts `_cf_chl_opt` in `CLEARED`.

- A (recommended): drop the `!window._cf_chl_opt` clause; `CLEARED` = parsed and title not a check title (the challenge
  page's title was "Just a moment...", measured). Task 4's test stops requiring `_cf_chl_opt`. Saves up to 7.5 s per
  checked fetch, and in Task 7 up to 3 s per checked search page.
- B: keep the plan; every cleared Cloudflare fetch waits its full second wait.

### Task 4: `wait_held` is true for a wait whose expression didn't hold

Status: decided 2026-12-14: A, `wait_held` = success and a result that isn't `false`.

agent-browser 0.45.0 answered a `wait --fn` with `success: true, result: false` (measured, run 2). The plan defines
`wait_held` as the last wait's `success`. Nothing decides on `wait_held` (D15: reported only).

- A (recommended): `wait_held` = success and a result that isn't `false`; one line, its test unchanged.
- B: keep the plan's meaning; the field's doc already says what it doesn't tell.

### Task 4: size 499 of ~200

Status: decided 2026-12-14: A, accepted.

+404 −95, over twice the plan's ~200; about 230 lines are tests, the fake and docs; `batch_with` now returns each
entry whole. All 8 files are on the Files list; no Adds beyond `Wait`, `Rendered`, `CLEARED`, `CHECK_WAIT`.

- A (recommended): accept; the task review checks it for padding.
- B: ask the review to cut it down.

### Task 5: size 635 of ~300

Status: decided 2026-12-14: A, accepted.

### Task 6: size 405 of ~170

Status: decided 2026-12-19: A, accepted.

### Task 8: a home-page typing that runs out of time can't fall back to the URL

Status: decided 2026-12-19: A, keep about 4 s in reserve for the URL load, add the run-out test, correct the docs.

Review (workflow wf_6043d236-bcf, three findings confirmed by opus verifiers): the home-page batch (raise 1.8-3 s
measured, open, 3 s box wait, keys) gets the follow-up's whole budget, `until = deadline - READ_MARGIN` (8 s), so when
it runs out, `run_engine` has under `READ_MARGIN` left and skips DuckDuckGo as timed out (live run 2). Before Task 8 a
new DuckDuckGo tab loaded its URL with the full 10 s. A failed run keeps no results open, so the next search takes the
home path again: a systematic home-page problem now loses DuckDuckGo on every search. The plan bounds only the box wait
(D18). The commit message, `HOME_BOX_WAIT`'s doc and a README sentence claim the URL fallback always fits, and the
test only covers a missing box (`.nobox`), not a batch that runs to its `until`.

- A (recommended): give the home batch its own earlier `until` that keeps a URL load in reserve (about 4 s, the
  measured URL load), so a slow typing falls back instead of losing the engine; add a test of a first DuckDuckGo search
  whose typing runs to its `until` (falls back, logs `fallback`); correct the overclaiming doc lines. Cost: a slow typing
  that would have finished between ~6 and 8 s loads the URL instead (still results; the live typed runs took 4.0-5.7 s
  in all, about 3-4 s of which is the batch).
- B: accept the loss as measured (1 of 5); only correct the overclaiming docs and add the test pinning the timeout
  shape.
- C: drop home-page typing (revert Task 8 and the Typed search sentence), R8 deferred; the `tab`/`load` fields keep
  measuring.

### Task 8: size 286 of ~130

Status: decided 2026-12-19: A, accepted.

+237 −49 in 7b170bb5, over twice the plan's ~130 by changed lines (added alone, 237, is under 260): about 67 lines
code, 151 tests and the fake (incl. three batch-count tests the change broke that the plan didn't list), 18 docs.
Reviewers: not padding.

- A (recommended): accept.
- B: have a fix round cut it.

### Task 7: size 449 of ~140

Status: decided 2026-12-19: A, accepted.

+409 −40 in 174b0e5f, over twice the plan's ~140: about 100 lines code, 29 the ADR written during planning, about 50
docs (incl. the README carry-over for Task 6), 236 the five tests the brief names. All 6 files are on the Files list.

- A (recommended): accept, if the review finds no padding.
- B: have a fix round cut it toward ~140.

+367 −38 in 2ce2241d, over twice the plan's ~170: about 130 lines code, 19 docs, the rest tests and the fake
agent-browser's `waitms` knob. All 5 files are on the Files list.

- A (recommended): accept, if the review finds no padding.
- B: have a fix round cut it toward ~170.

+554 −81 in c1732d80, over twice the plan's ~300 (before fix round 1). Three independent reviewers judged it not
padding: about 330 lines are the 16 tests the brief names, about 38 docs, about 270 production code with comments.
All 10 files are on the Files list; no Adds beyond the listed ones.

- A (recommended): accept; the plan under-estimated the tests it asked for.
- B: have a fix round cut it toward ~300.

## Walkthrough

| goal                                             | plan task | file:line                                                                               | test                                                                                                                       |
| ------------------------------------------------ | --------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| R1 Brave's check is a block, Brave rests         | 1, 2      | `tools/web/web-mcp/src/engines/brave.rs:58`                                             | `brave_proof_of_work_is_a_block`                                                                                           |
| R2 Google's Verifying and 403 pages are blocks   | 1         | `tools/web/web-mcp/src/engines/google.rs:86`                                            | `google_403_is_a_block`, `interstitial_rests_a_minute`                                                                     |
| R3 rest by kind, on every web-mcp                | 2         | `tools/web/web-mcp/src/search.rs:545`, `tools/web/browser-core/src/profile.rs:343`      | `rests_by_kind`, `rest_keeps_the_later_end`                                                                                |
| R4 `fetch` gets through a check or says so       | 4, 5      | `tools/web/web-mcp/src/fetch.rs:673`, `tools/web/web-mcp/src/bot_check.rs:34`           | `browser_retry_waits_for_a_check`, `check_that_does_not_clear_says_so`, `check_page_with_200_is_waited_out_and_not_cached` |
| R5 a passed check carries over                   | 6         | `tools/web/web-mcp/src/fetch.rs:509` (the cookie: the window's persistent profile)      | `passed_host_goes_to_the_browser_first` (in one process; across sessions untested, Parking lot)                            |
| R6 a search's pages get past checks              | 7         | `tools/web/web-mcp/src/search.rs:817`                                                   | `result_page_behind_a_check_is_read_in_the_browser`, `third_checked_page_is_not_tried`, `two_checked_pages_on_one_host`    |
| R7 Brave only when named                         | 1         | `tools/web/web-mcp/src/search.rs:56`                                                    | `brave_runs_when_named`                                                                                                    |
| R8 a new DuckDuckGo tab types from the home page | 8         | `tools/web/web-mcp/src/search.rs:570`, `tools/web/web-mcp/src/engines/duckduckgo.rs:21` | `new_duckduckgo_tab_types_from_the_home_page`, `slow_home_typing_keeps_time_for_the_url`                                   |
| R9 empty pages recognised at once                | 1         | `tools/web/web-mcp/src/engines/semanticscholar.rs:14`, `google.rs`                      | `google_no_results_is_empty`, `no_papers_found_is_empty`                                                                   |
| R10 the block log can judge the change           | 3, 6, 7   | `tools/web/web-mcp/src/search.rs:396`, `tools/web/web-mcp/src/main.rs:54`               | `log_line_names_load_and_tab`, `check_is_logged_by_host_only`                                                              |
| R11 the `browser` tool names bot checks          | 5         | `tools/web/web-mcp/src/tools.rs:442`                                                    | none (a description sentence)                                                                                              |

## Review

Verdict: 6 to fix before merge (`docs/audits/2026-12-19-review-web-mcp-bot-detection.md`; lenses wf_dd5c272f-07d,
57 candidates: 24 confirmed, 6 plausible, 21 settled by a recorded decision, 3 dropped). Picked 1-9 at Gate 3; all
fixed: #1 as an accepted risk in ADR 0021, web-mcp.md and spec R6 (the browser sends a search result's redirect and
script requests, LAN ones included, before the landing check); docs #2, #5, #6; `Sent` renamed `Reason`; `walls.mjs`
renamed `bot-checks.mjs`; #7-9 in fetch.rs and search.rs with three failing-first tests, plus a fourth for the fix
check's 403/503 finding. Fix check (fresh opus): all fixed but #5 partial and one new low problem, both then fixed.
#10-30 left (worth doing, not picked).

## Learned

- AGENTS.md, Checks: browser-core's profile tests that start a fake browser can fail once in a full run; rerun
  before chasing (the flake hit three times in this run).
- Parked for Decide: a check for duplicate ADR numbers, a fix for the profile-test race, a fix to the plan's Size lines.

## Run verdict

Worked as a whole: yes; clean: no (/review-code Fix 5 was partial at its fix check, and Fix 9 added a problem the fix
check found; both fixed in a second pass). By Decide's rules, 2026-12-19.
