# Review: rows-and-shop-follow-ups

`branch: rows-and-shop-follow-ups ← 2e0e5e4e (merge base with origin/main), 9 commits, 17 files, +793 −138`

The hashes above and in the next paragraph, and all line numbers, are from before the branch was rebased. The hashes of the `Fixed` lines are from after
the rebase onto 697b8539.

The only uncommitted files are the run's own folder. Checks at 64daf496, run by the build and all green: `npm test`,
`npm run typecheck`, `cargo clippy`, `cargo fmt --check`, `treefmt`, `cargo deny check`, the doctests, `npm run scan-skills`,
`npm run check:harnesses`.

Lenses: correctness (the built-in code review at high), security with risk and correctness' extra checks, lean and spec,
tests, docs with naming (domain, pattern, meaning). One fresh agent that ran no lens verified all 27 candidates; it ran the
`rows` tests (105 passed) and recomputed `shorten`'s cuts. No mutation was run: that a mutation survives was read, and for
finding 8 recomputed.

## Findings

`rows.rs` and `fetch.rs` are in `tools/web/web-mcp/src/`, `SKILL.md` is `plugins/opt-in/shop/skills/shop/SKILL.md`. "Older"
means that the base commit has it too. All findings are confirmed.

| #   | severity | where                                                       | finding                                                                                                                                                                                                                                                                            | evidence                                                                                                                                                               | fix (recommended)                                                                                                                                                                                                                                                                                                                                 | bucket           |
| --- | -------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `rows.rs:71`, `:224`, `:290`, `:305`, `:471`, `:891`        | `unread` says that nothing was read, but means that reading stopped before the item's end.                                                                                                                                                                                         | `text_of` returns `(out, true)` with up to 400 characters in `out`.                                                                                                    | Rename to `cut_short`, also in the comments and the test `one_unread_word_gets_one_mark`.                                                                                                                                                                                                                                                         | fix before merge |
| 2   | med      | `rows.rs:49`, `docs/components/web-mcp.md:43`               | `SETTLED` is not the whole "settled": it lacks the rule on check titles, so whoever reuses it alone takes a check page as settled.                                                                                                                                                 | GLOSSARY.md "Settled page" includes "no Bot check's title"; `rows.rs:101` adds that rule; `web-mcp.md:43` credits `SETTLED` with it.                                   | Rename to `STOPPED_CHANGING` and correct `rows.rs:46` and `web-mcp.md:43`.                                                                                                                                                                                                                                                                        | fix before merge |
| 3   | med      | `rows.rs:107`                                               | The local `asked` reads as the asked address, but holds whether that address is private.                                                                                                                                                                                           | `Option<bool>`, in one tuple at `:125` with a check of `landed`, which is a `Url`.                                                                                     | Rename to `asked_private`.                                                                                                                                                                                                                                                                                                                        | fix before merge |
| 4   | med      | `rows.rs:1010`, `:1044`                                     | Two new test names call a Group a "list", a word the glossary avoids for it.                                                                                                                                                                                                       | GLOSSARY.md:449 `_Avoid_: list, block, section`; the second test's page holds no list.                                                                                 | `items_with_an_extra_class_stay_in_the_group`, `an_id_like_class_per_item_does_not_split_the_group` (flow.md's walkthrough names the first).                                                                                                                                                                                                      | fix before merge |
| 5   | low      | `docs/adr/0029-…:9`                                         | The ADR says that `fetch` counts a failed lookup as private and that this is the safe answer. Behind a proxy it isn't for `fetch`'s own redirects: a hop that can't be looked up counts as private, so a private one after it is followed. The code is older, the sentence is new. | `private_target` in `fetch.rs` (`resolved.is_none_or(…)`), then `allow_private &= hop_private` keeps `true`.                                                           | Text only: "In search, and where `fetch`'s browser lands, a failed lookup still counts as private, and refusing it is the safe answer. `fetch`'s own redirects are unchanged: behind a proxy a hop that can't be looked up counts as private, so a private one after it is followed." The other choice is to change `fetch`, in a run of its own. | fix before merge |
| 6   | low      | `SKILL.md:31`                                               | The idealo rule leaves out two paths that robots.txt forbids to everyone and that the run had read, so an agent can't recognise a row link to them. That a row links there is not shown.                                                                                           | `/offerpage/` and `/productpage/` in the robots.txt notes of `.superpowers/sdd/plan/task-6-report.md`; `SKILL.md:27` forbids such links "also when a row links to it". | Add both paths to the line.                                                                                                                                                                                                                                                                                                                       | worth doing      |
| 7   | low      | `rows.rs:309`, `:326-333`                                   | A long text with almost no spaces, such as a Japanese title, loses nearly all of its start.                                                                                                                                                                                        | Recomputed: `新品 ` and 398 characters without a space give `新品 …`; the base kept the first 200 characters.                                                          | Cut at a space only when that costs few characters (say 40), else cut hard, in `before`, `after` and for the unread last word.                                                                                                                                                                                                                    | worth doing      |
| 8   | low      | `rows.rs:326-333`                                           | No test shows that a row is cut between words, as R2 asks.                                                                                                                                                                                                                         | Both matches replaced by their `None` branch: every assertion still holds (recomputed).                                                                                | `let text = row_text(&format!("{}price", "abcdefg ".repeat(40)));` then assert that every word is `abcdefg`, `…` or `price`.                                                                                                                                                                                                                      | worth doing      |
| 9   | low      | `rows.rs:534`                                               | No test shows that linked cards stay when each holds a longer list without links.                                                                                                                                                                                                  | Without `c.score == 0 &&` in the filter that fills `sizes`, no existing test changes; such cards would be replaced by their feature lines.                             | A test: 6 `li`s, each with a link and a `ul` of `items("li", "", 8)`, gives `sizes(…) == [6]`; `[8, 8]` under the mutation.                                                                                                                                                                                                                       | worth doing      |
| 10  | low      | `fetch.rs:781`                                              | No test covers 95e0edd2, which counts an address without a known port as private again.                                                                                                                                                                                            | Without `url.port_or_known_default()?;` every test passes. It matters where DNS answers every name.                                                                    | A test in `tests/rows.rs` with `x.landed` = `chrome-error://8.8.8.8/`, refused; needs no DNS.                                                                                                                                                                                                                                                     | worth doing      |
| 11  | low      | `fetch.rs:772`                                              | No test shows that `fetch` refuses a landing it can't look up. Older, but the line is new.                                                                                                                                                                                         | `unwrap_or(false)` passes every test; all `fetch` tests land on `127.0.0.1`.                                                                                           | A copy of `check_that_clears_onto_a_private_address_is_dropped` for `/guarded` that lands on `http://shop.invalid/admin-panel`.                                                                                                                                                                                                                   | worth doing      |
| 12  | low      | `rows.rs:107`, `:125`                                       | Where DNS times out for every name, each call now waits for two timeouts instead of one, outside any deadline. The page is still read.                                                                                                                                             | The base's `&&` skipped the second lookup; `lookup_host` has no timeout. The delay was not measured.                                                                   | Optional: a short `tokio::time::timeout` around the first lookup, which then counts as failed. The price: a private address with slow DNS is refused.                                                                                                                                                                                             | worth doing      |
| 13  | low      | `docs/components/web-mcp.md:142`                            | "They are:" reads as the signs that `rows` doesn't use, but the list also holds the check titles, which it does use.                                                                                                                                                               | `:141-142` against `:43-45`.                                                                                                                                           | "The signs `fetch.rs` looks for are: …".                                                                                                                                                                                                                                                                                                          | worth doing      |
| 14  | low      | `GLOSSARY.md:465`                                           | A Recipe "holds no selectors except an `item` hint where the guess ranks the wrong group", but the skill also has `item` for what no group holds. Older.                                                                                                                           | `SKILL.md:43` (`#viewad-description-text`), `:55` (`a.o-category`).                                                                                                    | "no selectors except `item` hints where the default groups don't hold what is needed".                                                                                                                                                                                                                                                            | worth doing      |
| 15  | low      | `docs/adr/0029-rows-looks-an-address-up-before-it-loads.md` | The file name tells the order of the lookups, the title and the decision are about what a failed lookup means.                                                                                                                                                                     | ADRs 0022 to 0028 are named after their titles.                                                                                                                        | Rename to `0029-rows-reads-a-failed-lookup-as-unknown.md`, and its links in flow.md and plan.md.                                                                                                                                                                                                                                                  | worth doing      |

Picks: 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15 (the user, 2027-01-01). 4 and 12 are left: the spec says "list" for the
same thing, and nobody measured the delay of 12, whose limit would refuse a private development site with a slow lookup.

- Fixed 2027-01-01: 1 (d530e7c0)
- Fixed 2027-01-01: 2 (7d2f9179)
- Fixed 2027-01-01: 3 (7d2f9179)
- Fixed 2027-01-01: 5 (3e62bcdc)
- Fixed 2027-01-01: 6 (0cc8465d)
- Fixed 2027-01-01: 7 (d530e7c0)
- Fixed 2027-01-01: 8 (d530e7c0)
- Fixed 2027-01-01: 9 (7d2f9179)
- Fixed 2027-01-01: 10 (7d2f9179)
- Fixed 2027-01-01: 11 (7d2f9179)
- Fixed 2027-01-01: 13 (7d2f9179)
- Fixed 2027-01-01: 14 (3e62bcdc)
- Fixed 2027-01-01: 15 (3e62bcdc)

A fresh agent checked each fix against its finding: all pass.

Dropped: 7 candidates without a case or with a wrong one (a test that is no duplicate, the glossary's Group, five claims of
the skill as one candidate, the names `held`, `names`, `is` and `firsts`).

Settled, 5, all of them real behaviour. The decision files are in `docs/features/rows-and-shop-follow-ups/`:

- Settled: a hidden icon between a number and a bold price joins them, `4,5<span aria-hidden="true">★</span><b>479 €</b>`
  gives `4,5479 €` (`rows.rs:397`; the base gave `4,5 479 €`) — plan.md:196. Worth a second look: unlike a cut price, the
  row shows no sign of it. The user reopened it on 2027-01-01 and it is fixed (d530e7c0): a space stays.
- Settled: the cut can fall inside `1 299,00 €`, so the row reads `… 299,00 €` (`rows.rs:326`) — flow.md:213. Reproduced, also
  as `1 …` at the end of a row that was not read to its end.
- Settled: the error "group 2 does not exist" doesn't say that the page had not settled — flow.md:206.
- Settled: a private name such as `nas.local` whose first lookup fails and second works is refused as "redirected", without a
  redirect (`rows.rs:124`; the base read it) — spec.md:72, plan.md:142 (D10), ADR 0029. A second call works. Exempting the
  same host would reopen the hole that R7 closes.
- Settled: the label of a group of mostly classless items names a class that only some have, so as an `item` it returns only
  those — plan.md:624 and `docs/components/web-mcp.md:33`.

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- No lens was skipped. `interrogate` did not run in this flow.
- Mutation testing and shop pages: left out on purpose (disk space, the shops' robots.txt).
- Not exercised: the wait expression in a real browser with a bot check that clears; a development name that points to a
  private address; the running time of `drop_wrapped` and `same_word` on hostile deep pages; several calls to one host at
  once.
- Claims the docs lens could not check:
  - `SKILL.md:28`: `/software/` and `/haushalt/` as paths like `/hardware/`
  - `SKILL.md:31`: the names `/price-chart/` and `priceChartApi`
  - `SKILL.md:43`: "on an ad page the default groups are the seller's other ads" (older)
  - `SKILL.md:53`: a filter row "links only to that filter's own `&fcols=` page" (older)
  - `SKILL.md:74`: where the link of an idealo row leads, and whether robots.txt allows it
  - `tools/web/web-mcp/tests/fixtures/rows/README.md:25` and `:27`: "all in one group"; only the build's one-off run shows it
  - `docs/components/web-mcp.md:52`: about 1.5 s for the page behind a check page that reloads
  - The other statements on live pages and robots.txt were compared only with the run's own notes.

## Run verdict
