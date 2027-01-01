---
flow: feature
phase: done
now: 'Done: PR handed over for rows-and-shop-follow-ups.'
---

# Rows and shop follow-ups: flow

## Request

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The user's words for the whole batch: "Hey, could we please tacke all the parking lot stuff we havent done yet?"

This run's part, cut and worded by the supervisor: the 7 items in [items.md](items.md), all of them and nothing that is
not in it.

- The branch starts at `git merge-base origin/main HEAD`; the final review takes that as its base.
- Subagents are allowed. Nothing is pushed and no pull request is opened here: the supervisor does both.
- The machine is short of disk: one cargo build folder, never shared with another checkout.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: [0029](../../adr/0029-rows-reads-a-failed-lookup-as-unknown.md)
- Glossary: Group, Row, Settled page, Recipe and Bot check in [GLOSSARY.md](../../../GLOSSARY.md)

## Gates

- Gate 1, spec and Design section approved: 2027-01-01. Reopened 2027-01-01: the plan review found gaps in D5, D7 and D9; 2027-01-01. Reopened 2027-01-01: two rules of D9 contradicted each other for table rows; 2027-01-01. Reopened 2027-01-01: two review findings change R2's first example (a cut may fall inside a word when no space is within 40 characters) and the name of ADR 0029 in the Files list; 2027-01-01, by the user
- Gate 2, plan approved: 2027-01-01, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2027-01-01, by the user; how to fix them by the supervisor (review-code/findings)
- Gate 4, decisions approved: 2027-01-01, by the supervisor (decide/decisions, decide/parking-lot)
- Gate 5, pull request approved: 2027-01-01, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

- The Windows leg of the test jobs did not run before the pull request. Accepted by the user for this run, 2027-01-01 (decide/skipped-check): the pull request's own Windows check runs the tests before anything is merged, and a failure there goes back to this run.

## Grounding

Read in the code on 2027-01-01 (`rows.rs` is `tools/web/web-mcp/src/rows.rs`); "measured" is live, through web-mcp 0.7.0
on this machine, one or two loads per page.

- **The path of a call:** `tools.rs:443` → `rows.rs:65` `run` → `browser.rs:935` `rendered_html` (no wait) → landing check
  `rows.rs:92` → archive → `find_groups` (`rows.rs:176`) → `render`. Only `rows` calls `rendered_html`; `fetch` calls
  `rendered_page` (`browser.rs:951`), which can wait.
- **Item 1** holds as written (`rows.rs:92`, `fetch.rs:771`). A failed lookup counts as private, so it also skips the
  check.
- **Item 2** holds (`rows.rs:301`). Measured on the three captured and four live pages, joining where the source has no
  whitespace: across `b`, `i`, `em`, `strong` and the like only right joins ("Panelart,"); across `span` and `a` too, wrong
  ones ("EUR329,–", "Versand möglich42").
- **Item 3** holds, and on a live page: Galaxus' monitor page gives a group of 6 where 12 product tiles sit side by side
  (their state classes differ). Measured rules: first class only, and merging groups that share a class, both give 12,
  and keep all main lists (25, 30, 43, 33, 36). By tag alone merges unrelated blocks on Geizhals (61 `div`s).
- **Item 4** holds (`rows.rs:392`: 0 is not below 0).
- **Item 5** holds, and the cause is known. Galaxus' notebook page had 0 products when `rows` read it and 45 a few seconds
  later, without scrolling. The list is asked for 0.3 s after the load event and drawn about 1 s after it. Scrolling a
  full page added nothing on either Galaxus page; more products come by the button "Mehr anzeigen". The old "3 tiles"
  were probably the page's 3 forum entries, which are `article`s too (inferred).
- **Item 6**, robots.txt read 2027-01-01:
  - Galaxus: category pages allowed, search not. `rows` reads them once item 5 is done.
  - idealo: plain category pages allowed (`/preisvergleich/ProductCategory/<id>.html`); search, sorting and price charts
    not. The first load met an Akamai check page that cleared itself by a reload within about 2 s; `rows` read the check
    page ("no heading, 32 characters"). The second load gave the 36 products.
  - eBay: search (`/sch/`) is closed to all, and `ClaudeBot` and `anthropic-ai` are shut out of everything but help pages.
    Its header forbids automated access without permission. Not opened.
  - Amazon: `ClaudeBot`, `Claude-User` and `Claude-SearchBot` are shut out of everything. Not opened.
  - Geizhals, already a recipe: `promode=` is now forbidden to all, which the recipe's address uses, and `xf=` (its
    filters) to `ClaudeBot`. A plain `?cat=<slug>` address works: the site adds its own parameters.
- **Prices are cut off.** A row ends at 200 characters (`ROW_CHARS`, `rows.rs:27`). The whole price is in 0 of 36 idealo
  rows, 1 of 30 Geizhals rows and all 45 Galaxus rows; at 400 characters, which `rows` already collects, in all of them.
  A cut price can look whole ("ab € 35").
- **Cutting the middle instead of the end** (130 characters, " … ", the last 67) keeps every price on idealo (36 of 36) and
  Geizhals (30 of 30) at today's reply size; whole 400-character texts make 30 rows about 11,800 characters instead of
  9,000, close to the reply's limit of 12,000. Measured; link lengths estimated at 90.
- **Item 7:** Geizhals' product page has it. "Preisentwicklung öffnen" opens a window whose text names the last price, the
  one-year low, median and high (€ 255,20 / 369,00 / 469,00 on the tried monitor), and whose chart reads well on a
  screenshot. The `browser` tool does all of it; no Rust change. idealo's robots.txt forbids its price charts.

## Prior art

[prior-art.md](prior-art.md); source check: 27 confirmed / 2 not supported / 0 couldn't open. The two are removed and the
inferences it found too strong are reworded. What bears on the choice:

- Grouping: Maxun compares class sets (0.7 alike), MDR compares element trees. Neither fits as is: at 0.7 a `card` and a
  `card active` stay apart.
- Text: the HTML spec's innerText adds nothing between inline elements, so neighbouring `span`s are glued; Inscriptis pads
  `span`s by default for that reason.
- Waiting: agent-browser's `wait --fn` asks every 100 ms, so "unchanged for a while" is possible. Playwright and
  agent-browser advise against waiting for a quiet network.
- Private landing: a second lookup after the check is the known flaw (OWASP, Open WebUI). A full fix needs the server to
  fetch for the browser, or a proxy.

## Options

All four answered by the user on 2027-01-01: "pls apply your recomendations!" (relayed by the supervisor as `User:`). The
last two are not among the 7 items; by these answers they belong to this run.

### How `rows` is fixed

Picked: all five problems inside `rows`, with no new argument.

Rejected: the same with a wait the caller asks for (an agent that forgets it gets a wrong list unnoticed); the smallest
(only split words and sections; Galaxus stays unusable). Recommended: the picked one.

### Which shops get a recipe

Picked: Galaxus and idealo; the skill says why eBay and Amazon have none.

Rejected: only idealo; neither. Recommended: the picked one.

### Cut-off prices

Picked: a long row loses its middle.

Rejected: rows of 400 characters (replies about 30 percent larger); leave it. Recommended: the picked one.

### The Geizhals address

Picked: drop `promode=`, keep the filters.

Rejected: drop both; leave it. Recommended: the picked one.

### The open details (the grill's one round)

Asked together with Gate 1: D5 to D10 in plan.md, each with its recommended answer. `User:` approved all of them.

## Plan review

### Plan review round 1 (2027-01-01)

Correctness (opus; built Tasks 1 to 5 in a copy, 452 tests passed), fit (fable), simpler (sonnet), naming (sonnet). None
blocking, none dropped.

| #   | finding                                                                                                                                     | severity   | recommendation                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| 1   | Task 5: one card with a longer list inside, or a table, throws the real list away (run)                                                     | should-fix | the sections lose only when most of them hold a longer list; table cells never win. Changes D9 |
| 2   | `SETTLED` takes a still check page of over 200 characters for finished (run)                                                                | should-fix | also ask that the title is no known check title. Changes D5                                    |
| 3   | A list that comes 2 s after the load, or text that replaces placeholders, is missed without a note (run)                                    | should-fix | watch the text's length too, and wait at least 2.5 s after the load. Changes D5                |
| 4   | The plan's `SETTLED` block ends in the `;` it forbids (run)                                                                                 | should-fix | show it as the Rust constant, assert it in a test                                              |
| 5   | Grouping can be one pass: each item under its most common class; same two largest groups on all seven pages (run by the reviewer and by me) | consider   | take it. Changes D7                                                                            |
| 6   | "host" for a set of items means a web host here                                                                                             | should-fix | gone with 5                                                                                    |
| 7   | `GLOSSARY.md`: Group, Row and Recipe no longer true, "settled" missing                                                                      | should-fix | add the file to Tasks 1, 3, 4 and 6                                                            |
| 8   | A row cut short by the visit budget gets no "…"                                                                                             | consider   | `text_of` says whether it stopped early                                                        |
| 9   | The "still loading" hint stays after the wait                                                                                               | consider   | drop that half of both hints                                                                   |
| 10  | The live step may meet no check page                                                                                                        | consider   | write "not shown" then, not passed                                                             |
| 11  | `rows` and `fetch` differ on a failed lookup, and no ADR says so; AGENTS.md's shop line is too narrow                                       | consider   | a short ADR in Task 2, AGENTS.md in Task 6                                                     |
| 12  | A test would pin a batch nothing sends, as "today's"                                                                                        | consider   | drop the call, rename the test                                                                 |
| 13  | README: keep that `rows` names no bot walls                                                                                                 | consider   | keep it, add the wait                                                                          |
| 14  | Names: `looked_up_private`, test helper `row`, "price history"                                                                              | consider   | `resolves_private`, `row_text`, "price timeline"                                               |

**Decided 2027-01-01 (`User:` "Apply your recommended options"):** findings 1, 2, 3 and 5 as recommended, with the three new
rules; 4, 6, 7, 8 and 10 to 14 fixed in the plan; 9 not done, both hints stay. GLOSSARY.md, AGENTS.md and one ADR join the
Files list. The supervisor's open details are settled in D5, D7 and D9 as my calls. The branch moved onto 2e0e5e4e.

The new wait expression, run in Chrome on local pages: list at 1 s read after 2.8 s, at 2 s after 3.7 s, replaced text after
4.1 s; a list at 3 s on a still page missed; a nearly empty page not settled after 8 s; a check page that reloads after 3 s
read behind the reload.

**Fix check 1 (opus, built Tasks 1 to 5 again; 455 tests passed):** findings 2 to 14 PASS, 1 FAIL: cells still beat their
rows when most rows hold a longer list. New: N2 clippy on the `SETTLED` constant, N3 a wrong expectation in Task 3, N4 no
test for the budget, N5 two marks after one long word, N6 a stale comment in `bot_check.rs`; an old one on hidden elements.
All edited into the plan; "a group of table rows never goes" refines D9 and goes to the user with Gate 2.

**Re-check (sonnet, reading only):** six of seven edits PASS; the order inside `shorten` and "never goes" were ambiguous and
are written out now. Read by me against the tests.

**Decided 2027-01-01 (`User:` "Apply your recommended"):** table rows are never dropped for what their cells hold (D9). The
user also saw and approved with it: the comment in `bot_check.rs`; 8 s and the note for a real page with a check title;
about 1.5 s for the page behind a reloading check; grids of `div`s that come back as cells; and my own choices inside D5,
D7 and D9.

**With Gate 2** the supervisor sent 22 corrections from its own check of plan.md. All are in the tasks, Global Constraints,
Test seams and Review Focus; spec.md is unchanged, and of the Design section only D9's approved sentence changed. Where a
correction left a choice: the group label is formed from the shared class (Task 4), and the walk in `drop_wrapped` stays
uncharged and gets a Review Focus line (Task 5), since charging it could leave sections undropped on a page that has
already spent its visits. The new tests were not run and no other agent checked these edits.

Facts from that check for the build, none of them a design change:

- A load event later than about 5.5 s after the wait began can't settle within 8 s; a page without a load event, or a
  document without a body, runs to 8 s and gets the note.
- 8 `div` sections that each hold a table of 6 rows with a list of 10 per row give the 8 sections today and two groups of 6
  rows under D9. The user was not shown this case.
- R6's first example built as a layout table of 6 or more rows gives the rows, not the cards. The user saw that example.
- Two unrelated neighbour lists that share one class become one group (Task 4, step 5 puts it into the README).
- Another open branch can still take ADR number 0029.

## Tasks

The commits below are the ones after the rebase onto 697b8539; each `base` is from before the rebases.

Baseline on 2e0e5e4e, 2027-01-01: 433 tests passed (web-mcp, browser-core).

- Task 1: base a2f132b7555b38ceda1d83729accbb6ef7294131, commit b1c9e5a6, files clean, size 186 of ~140, review clean. Live, one load each: Galaxus notebooks 6.9 s with the window start, no note, no check page, 33 products and 6 more in group 2; idealo monitors 5.8 s, no note, no check page, 36 products. idealo's first 4 s wait ran out and the second held. R1's fourth line (a bot check that clears) is not shown live
- Task 2: base 87e7f0021697b1d61712c192b0c947c34b311d52, commit f363a69b, files clean, size 89 of ~75, 439 tests passed, review clean with one minor for the final review
- Task 3: base 9a04ffc1a1fae6b977c088773df13ae781ab623e, commit 0c0d6943, files clean, size 256 of ~200, 449 tests passed, review clean with four minors for the final review
- Task 4: base 7bf7cca033c1d5b35f0cfc1e14c8c24ed93d4d59, commit b4389767, files clean, size 153 of ~130, 456 tests passed, review clean with one minor for the final review; the captured pages' group 1 is still 25, 30 and 43, and both filter groups hold 10 (the implementer's one-off run, also in the supervisor's check before the build)
- Task 5: base d7fad561e0b77b9d5d715064e4220f2583781336, commit 23923484, files clean, size 145 of ~180, 465 tests passed, review clean with four minors for the final review
- Task 6: base 4c92ed2736319b272f59d60645645245301de150, commits 5494ee83 and 086febe0, files clean, size 97 of ~120; npm test, typecheck, skill scan and check:harnesses (codex, opencode, antigravity) passed; review found 1 important gap in the price timeline, fixed and re-checked. Live, all without the note and without a check page seen, prices whole in the rows shown: Galaxus coffee machines 5.9 s, 38 + 8 products; Galaxus headphones 4.9 s, 33 + 12; idealo 4.8 to 4.9 s, 36 products, group 2 a slider; Geizhals plain 4.1 s and filtered 3.8 s, 30 products, group 2 guide texts; Kleinanzeigen 4.7 s, 25 ads, group 2 filters. Timeline run as written once: worked
- Final review's fixes: commits 3ca8fa6a and 45bcd7d2, all nine re-checked as fixed.
- Fix 1: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit d530e7c0, files clean
- Fix 2: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 7d2f9179, files clean
- Fix 3: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 7d2f9179, files clean
- Fix 5: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 3e62bcdc, files clean
- Fix 6: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 0cc8465d, files clean. `https://www.idealo.de/robots.txt` was read twice on 2027-01-01 with web-mcp's `fetch`: in the grounding, and again by the agent that fixed this, between 16:18 and 16:29. Under `User-agent: *` it forbids `/offerpage/`, `/productpage/` and `/preisvergleich/ProductCategory/*?qd=*`. The supervisor got only idealo's block page
- Fix 7: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit d530e7c0, files clean. It also adds a rule that no finding names: a row that already ends in the page's own "…" gets no second end mark, else it would end in "… …"
- Fix 8: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit d530e7c0, files clean
- Fix 9: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 7d2f9179, files clean
- Fix 10: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 7d2f9179, files clean
- Fix 11: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 7d2f9179, files clean
- Fix 13: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 7d2f9179, files clean
- Fix 14: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 3e62bcdc, files clean
- Fix 15: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 3e62bcdc, files clean
- Fix hidden element: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit d530e7c0, files clean
- Fix Geizhals note: base 93c069a33ad38a1b060f5c4c2329179c6e90f91a, commit 0cc8465d, files clean
- Fix check (opus, a fresh agent): all 13 findings and the two extra points PASS. Of its four remarks two were reworded in 290cbb61, two are under **Parking lot**.
- Rebases, 2027-01-01: onto origin/main 64cf4c33, then onto 697b8539. Each had one conflict, in `docs/history.md`, whose table main had changed: main's table was taken, without the four rows this branch removes.

## Rulings

- 2027-01-01, Task 4: the filter groups of 10 count as checked. Why: the builder's one-off run and the supervisor's earlier approximation agree, and no committed test was planned. If wrong: a wrong number in the fixtures README. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, Task 6: the Galaxus recipe uses `site:galaxus.de producttype <product>`. Why: step 2 asks for what worked, and the plan's query found no category. If wrong: the recipe finds no address and asks the user. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, Task 6: reading Kleinanzeigen ads with `fetch` was undone. Why: the plan doesn't ask for it and it is a new call to the shop. If wrong: long descriptions stay cut, as before. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, Task 6: the sentence on descriptions over 400 characters was fixed with the final review's fixes, not in a second fix round. Why: nothing builds on it. If wrong: nothing, it is fixed and re-checked. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, final review: the error "group 2 does not exist" stays without the "not settled" note. Why: the plan gives the note to the two other replies only. If wrong: an agent misses in that one case that the page had not settled. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, final review: the `chrome-error` address counts as private again in `fetch`. Why: the plan says that `fetch`'s answers stay the same. If wrong: nothing changes against the version before this branch. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, review fixes: committed as they were made, without asking about the commits again. Why: the user picked the fixes, and the supervisor asked for the rebase onto them. If wrong: five commits to squash. Confirmed 2027-01-01, by the supervisor (decide/decisions).

## Parking lot

- `plugins/opt-in/shop/skills/shop/SKILL.md`: read a Kleinanzeigen ad with `fetch`, which gave the whole description where `rows` cuts it: follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: limit the nesting depth before parsing; the HTML parser is quadratic in depth, so a 4 MB page of nested elements can take minutes, also before this branch (deferred minor, final review): follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: the cut can fall between "1" and "299,00" of a price written with a space (deferred minor, Task 3): follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: with `item`, an element reached after the visit budget is spent prints as " …" (deferred minor, Task 3): follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: no test that many nested `b`s stay within the visit budget in `same_word` (deferred minor, Task 3): follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: the figure "10 to 17 visits per node" was not measured again after `same_word` (deferred minor, Task 3): follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: no test covers `th`, or a `tr` or `td` with a class, in `drop_wrapped` (deferred minor, Task 5): follow-up, by the supervisor (decide/parking-lot)
- `plugins/shared/web-mcp/README.md`: a line of the `rows` bullet is about 155 characters long (deferred minor, Task 1): follow-up, by the supervisor (decide/parking-lot)
- `tools/web/web-mcp/src/rows.rs`: when a text of over 40 characters without a space is glued to a price, the cut can take the price's first digits; " … " stands before the rest (fix check): follow-up, by the supervisor (decide/parking-lot)
- `plugins/opt-in/shop/skills/shop/SKILL.md`: Geizhals' page 2 (`&pg=2`) comes from the links of the captured page and was not loaded (Fix Geizhals note): follow-up, by the supervisor (decide/parking-lot)

## Deviations

### A hidden element between a number and a bold price joins the two

Confirmed 2027-01-01, by the supervisor (decide/decisions).

Status: decided 2027-01-01 by the user: a space stays where a hidden element was, so the result is as before this branch, and a word
with a hidden element inside it is split as before. A number written directly before a bold price (`2<strong>19,99</strong>`)
stays joined (D8) and is named in the pull request.

`4,5<span aria-hidden="true">★</span><b>479 €</b>` gives "4,5479 €"; before this branch it gave "4,5 479 €" (reproduced by
the review's verifier). The plan accepts such a join in its Review Focus, since hidden elements are removed before the text is
read. But the row then shows a wrong price without any sign.

- Keep a mark where a hidden element was removed, so that a space stays (recommended): a small change in `rows.rs` and one
  test; the plan's Review Focus line changes.
- Leave it and name it in the pull request.

### Geizhals sends the browser to an address with `promode=false`

Confirmed 2027-01-01, by the supervisor (decide/decisions).

Status: decided 2027-01-01 by the user: the recipe stays. The skill says that the source line shows `promode=false`, and how to
get page 2 without a link that carries it; the skill and the pull request name the limit as what was seen.

Its robots.txt forbids `promode=` to everyone. The recipe never writes it, but the category pages loaded in
Task 6 landed on an address that has it. D4 only decided that the recipe doesn't use it.

- Keep the recipe and say so in the skill and the pull request (recommended): the recipe doesn't write the
  parameter.
- Take the Geizhals category recipe out.

### A test in a file that the plan doesn't list

Confirmed 2027-01-01, by the supervisor (decide/decisions).

Status: decided 2027-01-01, by the supervisor (deviations/file, deviations/test-seam): yes, it is only a test.

Finding 11 needs a test in `tools/web/web-mcp/tests/fetch.rs`, through the `fetch` tool with the stand-in browser: `fetch`
refuses a landing that it can't look up.

### The `shortcut:` in `drop_wrapped`

Confirmed 2027-01-01, by the supervisor (decide/decisions): its walks are not charged to the visit budget; its comment says when to change that.

## Findings

Checks on 64daf496, 2027-01-01, before the review's fixes and the rebases, tree clean but for this folder, all green: `npm test` (repository checks, Node 777 passed and 3 skipped, Rust 969 passed), `npm run typecheck`, `cargo clippy` with warnings denied, `cargo fmt --check`, `treefmt` on the changed files, `cargo deny check`, the doctests, `npm run scan-skills`, `npm run check:harnesses` (Codex, opencode, Antigravity).

Checks on 290cbb61, after the second rebase, 2027-01-01, one at a time on Node 26, all exit 0: `npm ci`, `npm run typecheck`, `cargo fmt --check`, `cargo deny check`, `npm test` (repository checks, Node 790 passed and 3 skipped, Rust 978 passed), `cargo clippy` with warnings denied, the doctests, `npm run scan-skills`, `npm run check:harnesses` (Codex, opencode, Antigravity), `treefmt` on the changed files. AGENTS.md, this folder and the audit file came after them: the repository checks were run again with them, green.

## Walkthrough

| goal                                  | plan task | file:line                                      | test                                                                                                                                                                                                                                     |
| ------------------------------------- | --------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 late lists                         | 1         | `rows.rs` `SETTLED`, `run`                     | `rows_reads_a_list_that_loads_late`, `rows_says_when_the_page_never_settled`, `rows_says_so_too_when_an_unsettled_page_has_no_group`; live on Galaxus and idealo; a bot check that clears: not shown live                                |
| R2 start and end stay                 | 3         | `rows.rs` `shorten`                            | `a_long_row_keeps_its_start_and_its_end`, `a_row_whose_end_was_not_read_says_so`, `a_row_of_200_characters_is_not_cut`                                                                                                                   |
| R3 one list, one group                | 4         | `rows.rs` `candidates`                         | `items_with_an_extra_class_stay_in_the_list`, `items_without_a_class_belong_to_their_neighbours`, the three captured pages                                                                                                               |
| R4 Galaxus, idealo, no eBay or Amazon | 6         | `SKILL.md` recipes                             | live: two Galaxus pages, three idealo pages                                                                                                                                                                                              |
| R5 split words                        | 3         | `rows.rs` `same_word`                          | `formatting_does_not_split_a_word`, `separate_fields_keep_their_space`                                                                                                                                                                   |
| R6 items before sections              | 5         | `rows.rs` `drop_wrapped`                       | the nine `without_links_…` tests                                                                                                                                                                                                         |
| R7 private addresses                  | 2         | `rows.rs` `run`, `fetch.rs` `resolves_private` | `rows_refuses_a_private_landing_of_a_name_it_cannot_look_up`, `rows_refuses_a_landing_it_cannot_look_up`, `rows_reads_a_page_whose_name_only_the_browser_can_look_up`; a development name and the order of the lookups: read, not tested |
| R8 price timeline                     | 6         | `SKILL.md` price timeline                      | live: run once as written                                                                                                                                                                                                                |
| R9 Geizhals' robots.txt               | 6         | `SKILL.md` rules and Geizhals recipe           | the grep for `promode`; live: a filtered address. the loads landed on an address with `promode=false`, which the recipe doesn't write                                                                                                    |

## Review

Verdict: 5 to fix before merge. Report: [the audit file](../../audits/2027-01-01-review-rows-and-shop-follow-ups.md), verified
by an agent that ran no lens; no lens skipped.

Picks (the user, 2027-01-01): 1, 2, 3, 5 to 11 and 13 to 15; 4 and 12 go into the pull request. No extra pass, by the
supervisor (review-code/extra-passes).

Fixed 2027-01-01, in one round: all 13 picks, and the two points the user decided under **Deviations**.

Claims left unchecked: seven, listed under **Skipped** in the audit file.

## Learned

- AGENTS.md, **Traps**: how to build the Rust crates when the disk is short. The full disk stopped this run twice. No sizes are in the line, since they were not recorded with their command.

## Run verdict

Worked as a whole: not checked: the Windows leg of the test jobs, whose skip the user accepted; clean: no (the fix of one Task 6 review point was partly open at its re-check and was finished with the next fixes). Everything else is green: 13 review findings were fixed in one round and each passed its check, and one commit that only rewords came after that check. By Decide's rules, 2027-01-01.
