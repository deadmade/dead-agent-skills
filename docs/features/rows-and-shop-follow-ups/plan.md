# Rows and shop follow-ups: plan

<!-- glance -->

```
Plan: Rows and shop follow-ups: plan · 6 tasks · ~845 lines · 31 files
 1  [1 Wait until the page has…]
 2  [2 Look the address up bef… ←1]  [3 Keep prices and words w… ←1]
 3  [4 Keep one list in one gr… ←1,3]
 4  [5 Items before sections o… ←4]
 5  [6 Two more shops and the … ←1,2,3,4,5]

#  does                                                          files  adds                            size
1  `rows` waits until a page has stopped changing before it re…  9      the constants `SETTLED`, `SET…  ~140
2  `rows` decides before the load whether you asked for a priv…  6      the function `fetch::resolves…  ~75
3  A long row loses its middle instead of its end, and a word …  3      the functions `shorten` and `…  ~200
4  Items with an extra class, such as promoted ads, stay in th…  5      nothing new                     ~130
5  On a page without links, `rows` returns the cards and not t…  2      nothing new                     ~180
6  The shop skill covers Galaxus and idealo, tells how a price…  6      nothing new                     ~120
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                   | what                                                                                             | req        |
| --------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------- |
| entry point     | `tools/web/web-mcp/src/tools.rs:443`                    | the `rows` tool: same arguments; its description says that it waits for the list                 | R1         |
| module touched  | `tools/web/web-mcp/src/rows.rs:65`                      | `run`: looks the address up before the load, loads with a wait, notes a page that never settled  | R1, R7     |
| module touched  | `tools/web/web-mcp/src/rows.rs:244`                     | `group`: a long row loses its middle, not its end                                                | R2         |
| module touched  | `tools/web/web-mcp/src/rows.rs:301`                     | `push_words` and `text_of`: no space where only bold or italic markup splits a word              | R5         |
| module touched  | `tools/web/web-mcp/src/rows.rs:347`                     | `candidates`: each child goes with its most common class among its neighbours                    | R3         |
| module touched  | `tools/web/web-mcp/src/rows.rs:392`                     | `drop_wrapped`: without links, a wrapper goes when most of its items each hold a longer list     | R6         |
| module touched  | `tools/web/web-mcp/src/fetch.rs:771`                    | `private_landing`: its lookup also tells "not found" from "private"                              | R7         |
| call site       | `tools/web/web-mcp/src/bot_check.rs:8`                  | `CLEARED`, the four known check titles: `rows` waits on it too, as `fetch` does                  | R1         |
| call site       | `tools/web/browser-core/src/browser.rs:951`             | `rendered_page`: `rows` becomes its second caller                                                | R1         |
| module touched  | `tools/web/browser-core/src/browser.rs:935`             | `rendered_html` loses its only caller and goes                                                   | R1         |
| module touched  | `tools/web/web-mcp/tests/bin/fake_agent_browser.rs:213` | the fake already changes a page after a wait; the `rows` tests start using it                    | R1         |
| module touched  | `plugins/opt-in/shop/skills/shop/SKILL.md:25`           | the robots.txt rules, two new recipes, the price timeline, why eBay and Amazon have none         | R4, R8, R9 |
| must not change | `tools/web/web-mcp/src/fetch.rs:757`                    | the landing check of `fetch` and of a search: a failed lookup still counts as private there      | R7         |
| must not change | `tools/web/browser-core/src/browser.rs:831`             | `render_read`, which the search engines use too: two half waits, then one read                   | R1         |
| must not change | `tools/web/web-mcp/src/rows.rs:26`                      | `VISITS`: the bound that keeps a hostile page cheap                                              | R3, R6     |
| must not change | `tools/web/web-mcp/tests/rows.rs:231`                   | a public address that lands on a private one is refused, a private one that is asked for is read | R7         |

### Flow

One `rows` call. The new steps are the lookup before the load, the wait and the note.

```flow
you     @1,1  Agent | calls rows                     {stage 1}
look    @2,1  Look up the address | before the load  {new, stage 1}
open    @3,1  Open the page | in its own tab         {stage 2}
wait    @4,1  Wait until settled | at most 8 s       {key, new, stage 2}
land    @4,2  Private landing? | against the first lookup {stage 3}
refuse  @4,3  Refused | nothing saved                {stage 3}
find    @3,2  Find the groups | share a class, items before sections {key, stage 4}
print   @2,2  Print the rows | start … end           {key, stage 4}
reply   @1,2  Rows | with a note if not settled      {stage 4}
you -> look             {hot, stage 1}
look -> open            {hot, stage 2}
open -> wait            {hot, stage 2}
wait -> land            {hot, stage 3}
land -> refuse: yes     {stage 3}
land -> find: no        {hot, stage 4}
find -> print           {hot, stage 4}
print -> reply          {hot, stage 4}
stage 1: The address is looked up once, before anything loads.
stage 2: The page loads, and rows waits until it stops changing.
stage 3: A page that landed on a private address is refused.
stage 4: The list is found as one group and printed with whole prices.
```

### Files

```files
~ tools/web/web-mcp/src/rows.rs  all five fixes and the shorter middle
    ~ run  looks up first, waits, adds the note
    ~ group  cuts the middle of a long row
    ~ push_words  leaves out the space inside a split word
    ~ text_of  knows which markup lies between two texts
    ~ candidates  puts each item with its most common class
    ~ drop_wrapped  items before sections without links
~ tools/web/web-mcp/src/fetch.rs  the lookup tells "not found" from "private"
    ~ private_landing  same answer as today, built on the new lookup
~ tools/web/web-mcp/src/tools.rs  the tool's description names the wait
~ tools/web/web-mcp/src/bot_check.rs  its first comment names rows as well
~ tools/web/browser-core/src/browser.rs  the load without a wait goes
    - rendered_html  nothing calls it any more
~ tools/web/web-mcp/tests/rows.rs  late list, note, refusal
~ tools/web/web-mcp/tests/bin/fake_agent_browser.rs  only if a test needs more than it has
~ tools/web/web-mcp/tests/fixtures/rows/README.md  the filter groups count 10 instead of 9
~ plugins/shared/web-mcp/README.md  what rows does now
~ plugins/opt-in/shop/skills/shop/SKILL.md  recipes, timeline, rules
~ plugins/opt-in/shop/plugin.json  names the four shops
~ README.md  names the four shops
~ docs/components/web-mcp.md  the wait, the lookup and the grouping
~ docs/components/browser-core.md  who waits for what
~ docs/history.md  four ideas done
~ GLOSSARY.md  Group, Row, Recipe and Bot check stay true, Settled page is new
~ AGENTS.md  the shop line names the browser tool too
+ docs/adr/0029-rows-reads-a-failed-lookup-as-unknown.md  why a failed lookup means something else than in fetch
tools/web/web-mcp/src/rows.rs uses tools/web/browser-core/src/browser.rs
tools/web/web-mcp/src/rows.rs uses tools/web/web-mcp/src/fetch.rs
tools/web/web-mcp/src/rows.rs uses tools/web/web-mcp/src/bot_check.rs
```

### Seams

- When a page counts as settled: resolved in `rows.rs`, handed over as a `Wait`; never seen by browser-core, `tools.rs`.
- Whether the asked address is private: resolved once in `rows::run`; never seen by browser-core, `find_groups`,
  `render`.
- Shop knowledge: resolved in the `shop` skill; never seen by web-mcp.

### Decisions

- **D1** How are the five problems fixed? → All inside `rows`, with no new argument (the user, 2027-01-01).
- **D2** Which shops get a recipe? → Galaxus and idealo; the skill says why eBay and Amazon have none (the user).
- **D3** What happens to a long row? → Its middle is cut out; start and end stay (the user).
- **D4** What does the Geizhals recipe use? → Filters yes, `promode=` no; web-mcp is the user's browser and not
  Anthropic's crawler (the user).
- **D5** When is a page settled? → When neither its number of elements nor the length of its text has changed for 1.5 s,
  at least 2.5 s have passed since its load event, it shows at least 200 characters, and its title is none of the four
  check titles `fetch` knows; at most 8 s (the user, after the plan review). My calls inside it: the title list is
  `bot_check::CLEARED` itself, without `fetch`'s limit on the page's length, so a real page with exactly such a title
  takes 8 s and gets the note. The 8 s are two waits of 4 s: behind a check page that reloads, the real page has about
  1.5 s to load, or it gets the note too. A list that comes later on a page that is otherwise still is missed unnoticed.
- **D6** What if it never settles? → `rows` reads it anyway and adds a note, since a page with a ticking clock is still
  readable (my call).
- **D7** Which neighbours are one list? → Each item goes with its most common class among the neighbours of the same
  element; items without a class join the largest list (the user, after the plan review). My call: of equally common
  classes, the alphabetically first counts, never the order in the page. Known limit: items whose only class is rare
  stay apart from a majority that shares another class.
- **D8** Which markup doesn't split a word? → `b`, `i`, `em`, `strong`, `u`, `mark`, when neither side has whitespace
  and the text doesn't leave one such element and enter the next. Not `span`, `a`, `s`, `del`, `small`, `sup`, `sub` (my
  call).
- **D9** Who wins on a page without links? → The outer group goes only when most of its items each hold a longer list;
  table cells never win over their rows (the user, after the plan review). A group of table rows is never dropped for
  what its cells hold, or cells would win once most rows hold a longer list (the user, after the fix check). My calls:
  "most" is more than half, "longer" is more items than the outer group has. Known limits: 6 cards that each hold 8
  lines still come back as lines, 8 rows made of `div`s with 9 cells each as cells, and a table that only lays out card
  lists as its rows; `item` helps.
- **D10** What does a failed lookup mean? → Unknown: a landing that is clearly private is refused, and one that can't be
  looked up either is read, so a machine behind a proxy works as today (my call).
- **D11** How does an agent get the price history? → With the `browser` tool on Geizhals' product page; `rows` doesn't
  change for it (my call, no other way was sensible).

## Global Constraints

- When a page counts as settled: resolved in `rows.rs`, handed over as a `Wait`; never seen by browser-core, `tools.rs`.
- Whether the asked address is private: resolved once in `rows::run`; never seen by browser-core, `find_groups`,
  `render`.
- Shop knowledge: resolved in the `shop` skill; never seen by web-mcp.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Values from the spec: 1.5 s quiet, at least 2.5 s after the load, 8 s at most, 200 characters of page text; a row of
  at most 200 characters with " … " in the middle; item text read up to 400 characters.
- Stack skill: `rust-skills:rust-best-practices`.
- stdout is the MCP channel: no `println!`. CPU work on a page stays on the blocking pool, as in `run` today.
- Every loop over page content is charged to `VISITS` or is linear in the page's size. One exception, as today: the walk
  up the ancestors in `drop_wrapped` (Task 5).
- One build or test run at a time, in this checkout's own `target/`. From the repository root, the Rust tests and what
  runs before each commit as well:

  ```bash
  nix develop -c cargo nextest run -p web-mcp -p browser-core
  nix develop -c cargo clippy --workspace --all-targets --locked -- -D warnings
  nix develop -c treefmt <changed files>
  ```

- Commit messages are one sentence, with no co-author lines; stage by path.
- Live pages: one load at a time, never an address the shop's robots.txt forbids. Of eBay and Amazon only the
  robots.txt, with `fetch`; no page of theirs.
- The tasks run in number order, one at a time, also where the glance shows several in one row: Tasks 1 to 5 all change
  `rows.rs`.

## Test seams

- `rows::find_groups(html, base, item)`: catches wrong groups, order, links and row text on any HTML. Misses the
  browser, the wait and the reply's frame.
- The `rows` tool over stdio with the fake agent-browser (`tests/rows.rs`): catches the commands sent, the note, the
  refusal and the reply. Misses whether the page expression works in Chrome.
- `shorten` and `text_of` directly, for two cases `find_groups` can't show one by one: a short text that was not read to
  its end, and a budget that runs out inside an item. Misses how `group` uses them.
- A live call of the built server (by hand, Tasks 1 and 6): catches the expression and real shop pages. Not repeatable.
- Shown by no test and no step: the rule on check titles in Chrome, the times of R1's second example and the 200
  characters. Only the planning run in Chrome on local pages showed them (2027-01-01); the tests only assert that the
  expression holds these values.

## Review Focus

- A page that is small but finished (a dev page with a short table): answered after 8 s, with the note. Task 1.
- A hostile page where every element has its own class: grouping stays linear. Task 4.
- A table without links, and one card with a longer list than there are cards: the rows and the cards stay. Task 5.
- A hostile page without links that nests many lists deeply: `drop_wrapped` walks groups times depth and isn't charged
  to `VISITS`. Task 5.
- A long first word or a long address as the whole text: the row is still cut at 200 characters. Task 3.
- A hidden element between two texts (`12<script></script>99`, or one before a bold price): a space stays, as before
  this change, also inside a word. Task 3.
- An item whose text was read only up to the cap: the row ends with "…", so a cut price never looks whole. Task 3.

### Task 1: Wait until the page has settled

**Does:** `rows` waits until a page has stopped changing before it reads it, so lists that load late are complete.
**Delivers:** R1
**Depends on:** none
**Adds:** the constants `SETTLED`, `SETTLE_WAIT` and `UNSETTLED` in `rows.rs`, the glossary entry Settled page; removes `Browser::rendered_html`
**Size:** ~140

**Files:**

- Modify: `tools/web/web-mcp/src/rows.rs`
- Modify: `tools/web/web-mcp/src/tools.rs`
- Modify: `tools/web/web-mcp/src/bot_check.rs`
- Modify: `tools/web/browser-core/src/browser.rs`
- Modify: `tools/web/web-mcp/tests/rows.rs`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/browser-core.md`
- Modify: `GLOSSARY.md`

**Interfaces:**

- Consumes: `Browser::rendered_page(url, deadline, Wait { js, timeout }) -> Result<Rendered, BrowserError>`, with
  `Rendered { html, landed, wait_held, .. }`. Its two half waits make a page that reloads itself (a bot check) work.
- Produces: in `run`, `landed` and `html` as before, and a `notes: &str` handed to both `guard::reply` calls.

- [ ] **Step 1: Write the failing tests** in `tests/rows.rs`. The fake answers `<page>.cleared.html` once a wait held,
      and fails a wait on an address with `wait-fail`. It needs no change: no test of this plan needs more than it has.

```rust
#[test]
fn rows_reads_a_list_that_loads_late() {
    let (mut mcp, _) = start(&[
        ("late.html", page("Late", "<h1>Loading</h1>")),
        ("late.cleared.html", two_groups()),
    ]);
    let r = mcp.call("rows", json!({"url": url("late")}));
    let t = text(&r);
    assert!(guarded(t).0.starts_with("Group 1: 8 items"), "{t}");
    assert_eq!(guarded(t).1, "", "{t}");
}

#[test]
fn rows_says_when_the_page_never_settled() {
    let (mut mcp, _) = start(&[("wait-fail-ads.html", two_groups())]);
    let r = mcp.call("rows", json!({"url": url("wait-fail-ads")}));
    assert!(!is_error(&r), "{r}");
    let (body, after) = guarded(text(&r));
    assert!(body.starts_with("Group 1: 8 items"), "{r}");
    assert!(after.contains("may be incomplete"), "{r}");
}

#[test]
fn rows_says_so_too_when_an_unsettled_page_has_no_group() {
    let (mut mcp, _) = start(&[("wait-fail-few.html", page("Few", "<h1>Few</h1>"))]);
    let r = mcp.call("rows", json!({"url": url("wait-fail-few")}));
    let (body, after) = guarded(text(&r));
    assert!(body.contains("No repeating group found"), "{r}");
    assert!(after.contains("may be incomplete"), "{r}");
}
```

- [ ] **Step 2: Change the batch assertion** of `rows_returns_numbered_groups_and_archives_the_page`: one batch whose
      commands are, by their first two words, `open <url>`, `wait --fn`, `wait --fn`, `get title`, `get html`,
      `get url`, `eval …`, and whose two waits have `--timeout` `"4000"` and an expression that contains `__rowsSeen`,
      `Just a moment...`, `loadEventEnd`, `>= 2500`, `>= 1500` and `>= 200`, and ends in `)`, never in `;`
      (agent-browser never finishes such a wait). The fake doesn't run the expression, and the test can't import
      `CLEARED` from a binary crate, so without these literals a missing check-title rule or a mistyped number would
      pass.
- [ ] **Step 3: Run** `nix develop -c cargo nextest run -p web-mcp -p browser-core -E 'test(rows_)'`. Expected: the four
      tests above fail, the others pass.
- [ ] **Step 4: Implement in `rows.rs`.** `run` calls `rendered_page` with `Wait { js, timeout: SETTLE_WAIT }`, `js`
      being `format!("{} && {SETTLED}", bot_check::CLEARED)`. `SETTLE_WAIT` is 8 s. `UNSETTLED` is the note "(The page
      had not settled when it was read, so this list may be incomplete.)", passed as `notes` of both replies when
      `wait_held` is false. Both no-group hints keep their words. This expression was run in Chrome on 2027-01-01 with
      lists at 1, 2 and 3 s, replaced text and a reloading check page:

```rust
const SETTLED: &str = r"(() => {
  const w = window, t = performance.now(), b = document.body;
  const load = performance.getEntriesByType('navigation')[0]?.loadEventEnd;
  const seen = b ? b.getElementsByTagName('*').length + ':' + b.textContent.length : '';
  if (w.__rowsSeen !== seen) { w.__rowsSeen = seen; w.__rowsSince = t; return false; }
  return load > 0 && t - load >= 2500 && t - w.__rowsSince >= 1500 && b.innerText.trim().length >= 200;
})()";
```

- [ ] **Step 5: Remove `rendered_html`** from `browser.rs`, and its call from the test `render_keeps_todays_batch`. The
      direct `render` call stays, and the assertion now expects one batch, `[today]`, not two; rename the test
      `render_without_a_wait_only_opens_and_reads`. Fix the doc comments that name `rendered_html`.
- [ ] **Step 6: Say it in the documents.** The first comment of `bot_check.rs` names `rows` beside `fetch`, and so does
      the sentence under "Bot checks" in `web-mcp.md` that says it works "for `fetch.rs` only": `rows` uses `CLEARED`,
      not the other signs. The tool's description in `tools.rs` gains "It waits until the page stops changing, at most 8
      s.". In the README's `rows` bullet the sentence with the "two hints: try `item`, or the page may still be loading"
      stays word for word (the user's decision); the bullet also says when a page counts as settled, what the note
      means, that `rows` neither scrolls nor turns pages, and that a list later than about 2.5 s on a still page is
      missed; "It does not detect bot walls" stays, with the addition that it waits while a page has one of four known
      check titles. `web-mcp.md` gets D5's rule, numbers and limits. `browser-core.md` lines 8, 29 and 58 lose
      `rendered_html`. `GLOSSARY.md`: a new entry **Settled page**, and **Bot check** says that `rows` waits for one to
      clear as well.
- [ ] **Step 7: Run** the command of step 3, then the whole Rust test run. Expected: all pass.
- [ ] **Step 8: Check it live.** Build with `nix develop -c cargo build -p web-mcp`. Call the built server's `rows` over
      stdio from a throwaway script outside the repository, with `WEB_MCP_AGENT_BROWSER` set to the agent-browser of the
      installed web-mcp plugin (`libexec/`), once on `https://www.galaxus.de/de/s1/producttype/notebook-6` and once on
      `https://www.idealo.de/preisvergleich/ProductCategory/3832.html`. Expected: product rows on both, and no note
      unless a check page was met. Write into flow.md, per call, the seconds it took, whether the note came and whether
      a check page was met. When none was met, R1's fourth line counts as "not shown live", not as passed. Two things
      are a stop, not a reason to change the numbers: missing products, and the note without a check page, since a page
      that never stops changing would cost 8 s on every call.
- [ ] **Step 9: Commit** `feat(web-mcp): rows waits for a list that loads late`.

### Task 2: Look the address up before the page loads

**Does:** `rows` decides before the load whether you asked for a private address, so a later or failed lookup can't skip the check.
**Delivers:** R7
**Depends on:** Task 1
**Adds:** the function `fetch::resolves_private` and ADR 0029
**Size:** ~75

**Files:**

- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/src/rows.rs`
- Modify: `tools/web/web-mcp/tests/rows.rs`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/components/web-mcp.md`
- Create: `docs/adr/0029-rows-reads-a-failed-lookup-as-unknown.md`

**Interfaces:**

- Produces: `pub(crate) async fn resolves_private(url: &Url) -> Option<bool>` in `fetch.rs`: `Some(true)` private by
  address or by any resolved address, `Some(false)` public, `None` when the lookup failed. `private_landing` becomes
  `resolves_private(url).await.unwrap_or(true)`: `fetch` and search keep today's answers.

- [ ] **Step 1: Write the tests** in `tests/rows.rs`.

```rust
#[test]
fn rows_refuses_a_private_landing_of_a_name_it_cannot_look_up() {
    let (mut mcp, _) = start(&[
        ("lost.html", two_groups()),
        ("lost.landed", "http://127.0.0.1/admin".into()),
    ]);
    let r = mcp.call("rows", json!({"url": "http://shop.invalid/lost"}));
    assert!(is_error(&r), "{r}");
    assert!(text(&r).contains("redirected to a non-public address"), "{r}");
}

#[test]
fn rows_reads_a_page_whose_name_only_the_browser_can_look_up() {
    let (mut mcp, _) = start(&[("ads.html", two_groups())]);
    let r = mcp.call("rows", json!({"url": "http://shop.invalid/ads"}));
    assert!(!is_error(&r), "{r}");
}

#[test]
fn rows_refuses_a_landing_it_cannot_look_up() {
    let (mut mcp, _) = start(&[
        ("x.html", two_groups()),
        ("x.landed", "http://shop.invalid/".into()),
    ]);
    let r = mcp.call("rows", json!({"url": url("x")}));
    assert!(is_error(&r), "{r}");
    assert!(text(&r).contains("redirected to a non-public address"), "{r}");
}
```

- [ ] **Step 2: Run** the `rows_` tests. Expected: the first new test fails (the page is read), the other two pass: they
      guard machines behind a proxy, and today's refusal of a public address that lands on an unknown name.
- [ ] **Step 3: Implement.** `run` awaits `resolves_private(url)` before it takes the host's slot. After the load it
      refuses when the pair (asked, landed) is `(Some(false), Some(true))`, `(Some(false), None)` or
      `(None, Some(true))`, with today's message. Every other pair is read.
- [ ] **Step 4: Run** the `rows_` tests and `test(private)`. Expected: pass, `rows_refuses_a_private_landing` and
      `rows_reads_a_private_address_it_is_asked_for` unchanged.
- [ ] **Step 5: Documents:** the README's security line on `rows` and `web-mcp.md` say that the lookup happens before
      the load, what a failed one means, and that a host that changes its address between the lookup and the load still
      has a small window. No test can show the order of the two lookups: the task's review reads it in `run`. Nor is
      there a test with a development name that points to a private address (R7's third example), only one with an
      address. The ADR (next free number: check it on origin/main) records only D10: why a failed lookup is "unknown" in
      `rows` and still "private" in `fetch` and search.
- [ ] **Step 6: Commit** `fix(web-mcp): rows looks up an address before it loads the page`.

### Task 3: Keep prices and words whole in a row

**Does:** A long row loses its middle instead of its end, and a word that bold or italic text splits stays one word.
**Delivers:** R2, R5
**Depends on:** Task 1
**Adds:** the functions `shorten` and `same_word` and the constant `IN_WORD` in `rows.rs`
**Size:** ~200

**Files:**

- Modify: `tools/web/web-mcp/src/rows.rs`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `GLOSSARY.md`

**Interfaces:**

- Produces: `text_of(node, budget) -> (String, bool)`, true when it stopped before the item's end, at the cap or because
  the budget ran out; a `Candidate`'s and `group`'s items carry both. `fn shorten(text: &str, unread: bool) -> String`,
  used by `group` in place of the cut at `ROW_CHARS`;
  `fn same_word(before: &NodeRef, after: &NodeRef, budget: &mut usize) -> bool`, used by `text_of`; `push_words` gets
  one more argument, `glue: bool`, which leaves out the space before its first word. `shorten` and `same_word` have one
  caller each and still are functions of their own: `shorten` is tested directly, and `same_word` is a rule of its own
  that the tests pin case by case. That is this plan's exception to "one caller gets no helper".

- [ ] **Step 1: Write the failing tests** in the `tests` module of `rows.rs`, through `find_groups`.

```rust
/// The first row's text of six `li`s that each hold `inside`.
fn row_text(inside: &str) -> String {
    groups(&format!("<ul>{}</ul>", format!("<li>{inside}</li>").repeat(6)))[0].rows[0].text.clone()
}

#[test]
fn a_long_row_keeps_its_start_and_its_end() {
    let text = row_text(&format!("Monitor X {} ab € 479,00", "spec ".repeat(50)));
    assert!(text.starts_with("Monitor X spec"), "{text}");
    assert!(text.contains(" … "), "{text}");
    assert!(text.ends_with("ab € 479,00"), "{text}");
    assert!(text.chars().count() <= 200, "{text}");
}

#[test]
fn a_row_whose_end_was_not_read_says_so() {
    let text = row_text(&format!("Monitor X {} ab € 479,00", "spec ".repeat(100)));
    assert!(text.ends_with(" …"), "{text}");
    assert!(text.chars().count() <= 200, "{text}");
}

#[test]
fn one_long_word_is_still_cut() {
    assert!(row_text(&"w".repeat(390)).chars().count() <= 200);
}

#[test]
fn an_item_of_400_characters_was_read_to_its_end() {
    let text = row_text(&format!("xx{}end", "word ".repeat(79)));
    assert!(text.ends_with("end"), "{text}");
}

#[test]
fn a_row_of_200_characters_is_not_cut() {
    let text = format!("{}end", "word ".repeat(39)) + "xx";
    assert_eq!(text.chars().count(), 200);
    assert_eq!(row_text(&text), text);
}

#[test]
fn formatting_does_not_split_a_word() {
    for (html, text) in [
        ("Mon<b>itor</b> with a stand", "Monitor with a stand"),
        ("<strong>Mon</strong>itor with a stand", "Monitor with a stand"),
        ("Mon<b><i>itor</i></b> with a stand", "Monitor with a stand"),
        ("price of 1<em>299</em> euros now", "price of 1299 euros now"),
    ] {
        assert_eq!(row_text(html), text, "{html}");
    }
}

#[test]
fn separate_fields_keep_their_space() {
    for (html, text) in [
        ("<span>Title of it</span><span>12,99</span>", "Title of it 12,99"),
        ("Title of it <s>899,99</s>799,99", "Title of it 899,99 799,99"),
        ("Title of the item 12<sup>99</sup>", "Title of the item 12 99"),
        ("<b>Title of the item</b><b>12,99</b>", "Title of the item 12,99"),
        ("Title of the item 12<script></script>99", "Title of the item 12 99"),
        ("Title of <b>the item</b> 12,99", "Title of the item 12,99"),
    ] {
        assert_eq!(row_text(html), text, "{html}");
    }
}
```

- [ ] **Step 2: Run** `nix develop -c cargo nextest run -p web-mcp -E 'test(rows::)'`. Expected: `a_long_row…`,
      `a_row_whose_end…`, `an_item_of_400…` and `formatting…` fail; the other three pass and guard. The tests of step 3
      do not compile before it, so they are added there.
- [ ] **Step 3: Implement `shorten`.** In this order:

  - First, when the text was not read to its end, drop the last, possibly half, word, unless it is longer than 40
    characters or the only one.
  - The room is `ROW_CHARS`, or 198 when the text was not read to its end. A text that fits the room stays.
  - A longer text that was not read to its end and whose last word was too long to drop becomes its start, 198 characters.
  - Every other longer text becomes its first 130 characters, " … " and its last 67 (65 when not read to its end).
  - Each cut goes back, or forward, to a space when one is within 40 characters, else it falls inside the word.
  - Last, when the text was not read to its end, append " …".

  So one long word that was read gets its mark in the middle, and one that wasn't gets it at the end. An item of exactly
  400 characters was read to its end. The `capped` test helper reads the text alone. Add the tests that need the new
  functions:

```rust
#[test]
fn text_says_when_the_budget_ended_it() {
    let doc = Document::from("<p>one <i>two</i> <i>three</i></p>");
    assert!(text_of(&doc.select("p").nodes()[0], &mut 3).1);
    assert!(!text_of(&doc.select("p").nodes()[0], &mut 1000).1);
}

#[test]
fn a_short_text_that_was_not_read_to_its_end_says_so() {
    assert_eq!(shorten("one two", true), "one …");
}

#[test]
fn one_unread_word_gets_one_mark() {
    let text = row_text(&"w".repeat(500));
    assert_eq!(text.matches('…').count(), 1, "{text}");
    assert!(text.ends_with('…') && text.chars().count() <= 200, "{text}");
}
```

- [ ] **Step 4: Implement `same_word`.** `IN_WORD` is `["b", "i", "em", "strong", "u", "mark"]`. `text_of` remembers the
      last text node that held a word and whether it ended in whitespace. Two text nodes are one word when neither side
      has whitespace and one of these holds: climbing from `after` through `IN_WORD` parents, always as the first child,
      reaches an element whose previous sibling is `before`; or climbing from `before` the same way, always as the last
      child, reaches one whose next sibling is `after`. At least one element must be climbed. Each step costs one visit
      of `budget`, so 3,000 nested `b`s stay cheap.
- [ ] **Step 5: Run** `nix develop -c cargo nextest run -p web-mcp -E 'test(rows)'`, which takes the unit tests and the
      stdio tests. Expected: all pass, the three captured pages' counts unchanged.
- [ ] **Step 6: README:** the `rows` bullet says "cut in the middle at about 200 characters, so a price at the end
      stays" and "`rows` ends a row with ' …' when it did not read the item to its end" (an item's own text can end in
      "…" too). `GLOSSARY.md`: **Row** says the same.
- [ ] **Step 7: Commit** `fix(web-mcp): rows keeps the end of a long row and words that formatting splits`.

### Task 4: Keep one list in one group

**Does:** Items with an extra class, such as promoted ads, stay in the list of their neighbours, in the page's order.
**Delivers:** R3
**Depends on:** Task 1, Task 3
**Adds:** nothing new
**Size:** ~130

**Files:**

- Modify: `tools/web/web-mcp/src/rows.rs`
- Modify: `tools/web/web-mcp/tests/fixtures/rows/README.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `GLOSSARY.md`

**Interfaces:**

- Produces: `candidates` as before, a `Candidate`'s `items` in document order, its `kind` the element and the class the
  group was formed on (`LI.ad`), or the element alone. `kind_of` stays for the matches of `item`.

- [ ] **Step 1: Write the tests** in the `tests` module.

```rust
#[test]
fn items_with_an_extra_class_stay_in_the_list() {
    let html = format!(
        "<ul>{}{}{}</ul>",
        items("li", "ad", 5),
        items("li", "a-top ad z", 4),
        items("li", "ad", 5)
    );
    let found = groups(&html);
    assert_eq!(found.len(), 1);
    assert_eq!(found[0].rows.len(), 14);
    assert!(found[0].rows[4].text.contains("number 4"));
    assert!(found[0].rows[5].text.contains("number 0"));
    assert!(found[0].rows[9].text.contains("number 0"));
    assert_eq!(found[0].kind, "LI.ad");
}

#[test]
fn the_label_names_the_class_the_items_share() {
    let html = format!("<ul>{}{}</ul>", items("li", "ad top", 4), items("li", "ad", 10));
    let found = groups(&html);
    assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (14, "LI.ad"));
}

#[test]
fn items_without_a_class_belong_to_their_neighbours() {
    let html = format!("<ul>{}{}</ul>", items("li", "", 8), items("li", "top", 3));
    assert_eq!(groups(&html)[0].rows.len(), 11);
}

#[test]
fn an_id_like_class_per_item_does_not_split_the_list() {
    let cards = many(8, |i| format!("<div class=\"a{i} card\">card number {i} with text</div>"));
    let found = groups(&format!("<section>{cards}</section>"));
    assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (8, "DIV.card"));
}

#[test]
fn neighbours_without_a_common_class_stay_apart() {
    let html = format!("<div>{}{}</div>", items("p", "one", 7), items("p", "two", 6));
    let sizes: Vec<usize> = groups(&html).iter().map(|g| g.rows.len()).collect();
    assert_eq!(sizes, [7, 6]);
}

#[test]
fn a_tie_of_classes_does_not_depend_on_their_order() {
    let list = |a: &str, b: &str, c: &str| {
        let html = [a, b, c].map(|class| items("li", class, 4)).concat();
        groups(&format!("<ul>{html}</ul>"))[0].rows.len()
    };
    assert_eq!(list("a b", "b c", "c a"), 8);
    assert_eq!(list("b a", "c b", "a c"), 8);
}

#[test]
fn ten_thousand_classes_take_no_time() {
    let cards = many(10_000, |i| format!("<p class=\"c{i}\">text number {i} that counts</p>"));
    let started = std::time::Instant::now();
    groups(&format!("<div>{cards}</div>"));
    assert!(started.elapsed() < std::time::Duration::from_secs(5));
}
```

- [ ] **Step 2: Run** the `rows::` tests. Expected: the first four and the tie test fail, the other two pass.
- [ ] **Step 3: Implement in `candidates`.** Per parent, two passes over the children that have enough text, both
      linear: first count, per element and class, how many children have that class (a class written twice counts once);
      then put each child under (element, its most common class), of equally common ones the alphabetically first. A
      child without a class goes under its element's most common class by the same rule, or under (element, no class)
      when no child of that element has one. The groups fill in document order, so nothing is sorted. Then apply
      `MIN_ITEMS`. The label is the pair the group was formed on, never its first item's classes: an agent copies it
      into `item`, and a promoted first item's label would match only the promoted ones.
- [ ] **Step 4: Run** `nix develop -c cargo nextest run -p web-mcp -E 'test(rows)'`. Expected: all pass, and group 1 of
      the captured pages is still 25, 30 and 43.
- [ ] **Step 5: Documents:** the fixtures README's filter groups (`details`, `div.filter-element`) now hold all 10
      elements; the README's `rows` bullet and `web-mcp.md` say D7's rule and its limits, and that a page giving
      unrelated neighbours the same class can get them mixed (then `item` helps). The README also says that the label
      names the class the items share, so it does not match the items without a class. `GLOSSARY.md`: **Group** is
      sibling elements that share a class, or have none.
- [ ] **Step 6: Commit** `fix(web-mcp): rows keeps items with an extra class in their list`.

### Task 5: Items before sections on a page without links

**Does:** On a page without links, `rows` returns the cards and not the sections around them.
**Delivers:** R6
**Depends on:** Task 4
**Adds:** nothing new
**Size:** ~180

**Files:**

- Modify: `tools/web/web-mcp/src/rows.rs`
- Modify: `plugins/shared/web-mcp/README.md`

**Interfaces:**

- Consumes: `Candidate { parent, items, score, .. }` from Task 4.
- Produces: `drop_wrapped(found: &mut Vec<Candidate>)`, same signature.

- [ ] **Step 1: Write the tests** in the `tests` module.

```rust
#[test]
fn without_links_the_items_win_over_their_sections() {
    let html = many(6, |_| format!("<section>{}</section>", items("div", "card", 50)));
    let sizes: Vec<usize> = groups(&format!("<main>{html}</main>")).iter().map(|g| g.rows.len()).collect();
    assert_eq!(sizes, [50, 50]);
}

#[test]
fn without_links_cards_win_over_the_lines_inside_them() {
    let html = many(30, |_| format!("<div class=\"card\"><ul>{}</ul></div>", items("li", "", 6)));
    assert_eq!(groups(&format!("<main>{html}</main>"))[0].rows.len(), 30);
}
```

```rust
#[test]
fn without_links_one_long_list_in_a_card_does_not_replace_the_cards() {
    let html = many(30, |i| {
        let lines = if i == 3 { items("li", "", 31) } else { String::new() };
        format!("<div class=\"card\">card number {i} with enough text<ul>{lines}</ul></div>")
    });
    assert_eq!(groups(&format!("<main>{html}</main>"))[0].rows.len(), 30);
}

#[test]
fn without_links_table_rows_win_over_their_cells() {
    let html = many(8, |_| format!("<tr>{}</tr>", items("td", "", 10)));
    let found = groups(&format!("<table>{html}</table>"));
    assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (8, "TR"));
}
```

```rust
#[test]
fn without_links_table_rows_stay_when_their_cells_hold_longer_lists() {
    let list = format!("<td><ul>{}</ul></td>", items("li", "", 9));
    let html = many(8, |_| format!("<tr>{}{list}</tr>", items("td", "", 9)));
    let found = groups(&format!("<table>{html}</table>"));
    assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (8, "TR"));
}
```

```rust
/// The sizes of the groups on a page that holds `inside`.
fn sizes(inside: &str) -> Vec<usize> {
    groups(&format!("<main>{inside}</main>")).iter().map(|g| g.rows.len()).collect()
}

#[test]
fn without_links_half_the_sections_are_not_most() {
    let html = many(6, |i| {
        format!("<section>{}</section>", items("div", "card", if i < 3 { 50 } else { 5 }))
    });
    assert_eq!(sizes(&html), [6]);
}

#[test]
fn without_links_a_list_as_long_as_the_sections_is_not_longer() {
    let html = many(6, |_| format!("<section>{}</section>", items("div", "card", 6)));
    assert_eq!(sizes(&html), [6]);
}

#[test]
fn without_links_cells_do_not_replace_the_sections_around_their_table() {
    let html = many(6, |_| {
        format!("<section><table><tr>{}</tr></table></section>", items("td", "", 10))
    });
    assert_eq!(sizes(&html), [6]);
}

#[test]
fn without_links_sections_go_for_lists_that_are_dropped_themselves() {
    let html = many(8, |_| {
        let cards = many(7, |i| {
            let lines = if i < 3 { items("li", "", 10) } else { String::new() };
            format!("<div class=\"card\">card number {i} with enough text<ul>{lines}</ul></div>")
        });
        format!("<section>{cards}</section>")
    });
    assert_eq!(sizes(&html), [7, 7]);
}
```

- [ ] **Step 2: Run** the `rows::` tests. Expected: the first fails with `[6]` and the last with `[8]`; the other seven
      pass and guard.
- [ ] **Step 3: Implement.** For a wrapping group and a group inside one of its items: when either has a score above 0,
      the wrapper wins with an equal or higher score, as today. When both scores are 0: first find the wrappers that go,
      those of which more than half the items each hold at least one group with more items than the wrapper, `td` and
      `th` groups not counted (that keeps today's result for sections around a table too; D9 itself speaks only of
      rows). A group of `tr` is never such a wrapper; inside a wrapper that stays it is dropped like any other. Then
      drop those wrappers, and every group inside a wrapper that stays. An item belongs to one group only, so a map from
      item to its group and one walk up the ancestors per group are enough; a set of (wrapper, item) keeps an item from
      counting twice. The lists that count include ones that are then dropped themselves, which the last test pins. The
      walk costs groups times depth and is not charged to `VISITS`. That is today's cost when no ancestor wraps the
      group; new is that nested lists without links are walked to the top, where today the walk stops at the first
      wrapper.
- [ ] **Step 4: Run** `nix develop -c cargo nextest run -p web-mcp -E 'test(rows)'`. Expected: all pass, the two
      `inner_group…` tests unchanged.
- [ ] **Step 5: README:** on a page without links the two largest lists come back, `item` gets the items of all
      sections, and D9's three known limits.
- [ ] **Step 6: Commit** `fix(web-mcp): rows returns the items and not their sections on a page without links`.

### Task 6: Two more shops and the price timeline

**Does:** The shop skill covers Galaxus and idealo, tells how a price moved over a year, and follows today's robots.txt rules.
**Delivers:** R4, R8, R9
**Depends on:** Task 1, Task 2, Task 3, Task 4, Task 5
**Adds:** nothing new
**Size:** ~120

**Files:**

- Modify: `plugins/opt-in/shop/skills/shop/SKILL.md`
- Modify: `plugins/opt-in/shop/plugin.json`
- Modify: `README.md`
- Modify: `docs/history.md`
- Modify: `GLOSSARY.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Load the pages** with the server built from this branch, as in Task 1 step 8: two Galaxus category pages
      and two idealo ones (not only monitors), a plain and a filtered Geizhals address without `promode=`, and one
      Kleinanzeigen search. Read the robots.txt of Galaxus, idealo, Geizhals, Kleinanzeigen, eBay and Amazon again with
      `fetch`; of eBay and Amazon nothing else. Write into flow.md, per page, what group 1 and 2 are, what a row holds,
      whether the price is whole, the seconds the call took and whether the note came. A shop whose pages don't give the
      products in group 1 or 2 is a stop: it gets no recipe without the user's word. So is a shop whose page carries the
      note although no check page was met.
- [ ] **Step 2: Find out how an agent gets a category address** in each new shop without the forbidden search: try
      web-mcp's `search` with the two queries below. Write into the recipe only what worked; else the recipe says to ask
      the user for the address.

  ```text
  site:galaxus.de/de/s1/producttype <product>
  site:idealo.de/preisvergleich/ProductCategory <product>
  ```

- [ ] **Step 3: Write the skill.** The facts below are from web-mcp 0.7.0; where step 1 found something else, write what
      step 1 found.
  - Galaxus: `https://www.galaxus.de/de/s1/producttype/<name>-<id>`; the products can come as two groups, and both
    count; a page shows part of the category, and the rest is behind a button that `rows` does not click.
  - idealo: `https://www.idealo.de/preisvergleich/ProductCategory/<id>.html`; group 2 is the filters; a row ends with
    the number of offers and "ab" the lowest price; its links lead to the product's offers.
  - Price timeline, on Geizhals: with the `browser` tool open the product page, click "Preisentwicklung öffnen", choose
    "1J", read the window's text (last price, one-year low, median, high), take a screenshot for the chart, close the
    session. Name the source and the date, as for every price. idealo's price charts are forbidden.
  - Rules: each shop's forbidden addresses as read, with the new date; Geizhals' `xf=` filters are forbidden only to
    Anthropic's crawler (`ClaudeBot`), and web-mcp is the user's own browser.
  - eBay and Amazon: why there is no recipe, and not to open them.
  - Geizhals' address loses `&promode=false` in both places, the example included.
  - "How `rows` works" and the Kleinanzeigen bullet on cut rows say what Tasks 1 to 5 changed; "Not covered yet" goes.
    The sentence "Try `item`, or the page may still be loading." stays word for word (the user's decision).
  - Three more places go stale: the intro ("for Kleinanzeigen and Geizhals"), the Galaxus rule ("has no recipe here",
    "load their tiles lazily"), and the Geizhals bullet on cut rows ("so most rows show no price", with its second call
    for the prices).
- [ ] **Step 4: Make the descriptions true:** the skill's `description`, `plugin.json` and README.md's shop row name
      Kleinanzeigen, Geizhals, Galaxus and idealo. Remove the three `rows` rows and the one `shop` row from "Ideas that
      still apply" in `docs/history.md`. `AGENTS.md`'s shop line names web-mcp's `browser` beside `rows`. `GLOSSARY.md`:
      **Recipe** covers category pages and the price timeline.
- [ ] **Step 5: Check.** `grep -rn "promode" plugins` prints only the rule that forbids it. Follow each recipe once as
      written, the price timeline included. Then run these, one after the other. Expected: all pass; the last one tries
      the packages in the other harnesses, because Task 1 changes a tool's description, and skips a harness that isn't
      on PATH:

  ```bash
  nix shell nixpkgs#pipx -c npm run scan-skills
  nix develop -c npm test
  npm run typecheck
  nix develop -c nix shell nixpkgs#opencode -c npm run check:harnesses
  ```

- [ ] **Step 6: Commit** `feat(shop): cover Galaxus, idealo and a product's price timeline`.
