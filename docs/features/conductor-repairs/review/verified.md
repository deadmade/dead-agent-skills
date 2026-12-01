# Verified candidates

Read against the working tree (base a68d5555). Probes ran under
`/tmp/claude-1000/.../scratchpad/verify/` with Node 24 (`probe3.mjs`, `probe6.mjs`, mutant copy `mut1/`). The pstack
adapter's own tests pass as is (`node --test tools/upstream-sync/src/adapters/pstack.test.mjs`: 7 pass, 0 fail).
Naming candidates (C11-C20) take their severity and bucket from `naming.md` § Severity: a Meaning finding or a clash is
`med` / `fix before merge`; a pattern mismatch that confuses nobody is `low` / `worth doing`.

## C1: plausible, low, worth doing

`claim-vote.md:55-57`: on resume, round two votes only rows whose `checked` cell reads exactly `not voted`.

The row-status format question: the conductor defines these cell values and no others: `source check: <verdict>` and
`source check: corrected` (SKILL.md:77-78), `not checked` (SKILL.md:69), `n/m confirmed`, `split`, `unverified`
(claim-vote.md:35-36), `not voted` (claim-vote.md:44) and `not voted (after round two)` (claim-vote.md:50).
`measured (not voted)` and `source check: confirmed (not voted)` are not formats the conductor writes. They are ad hoc
values from the conductor-rework research (research.md:40-48, 88-89), written before round two existed (the branch adds
round two).

What keeps it plausible: claim-vote.md:44 says a row "an option picks up after round one reads `not voted`" but never
says to overwrite the cell. A row from Phase 2 already holds `source check: confirmed`; an agent marking it as picked
up later can append `(not voted)`, exactly as the past research did. On resume such a row with an external source
(E29, E30, E32, E33 in that research) is not exactly `not voted`, so round two never votes it and records nothing.
The `measured (not voted)` rows (E25, E26) are from this repository and round two skips them anyway, so that form
alone causes no loss. Not reproduced on a real run.

Smallest fix: at claim-vote.md:44 say the `checked` cell is replaced by `not voted` alone (dropping any
`source check:` text), so the exact match on resume has one form to meet.

## C2: confirmed, low, worth doing

`tools/installer/core/plugins.test.ts:62-73`: line 64's `assert.deepEqual(ids, [dead-skills@M])` already rules out
every id the "gone" loop checks, so the loop cannot fail. Nothing in the test touches flows or packs, so the title's
"and flows carries the packs" is asserted by nothing.

Smallest fix: delete the loop; title `bundle ids are the bundle alone: it lists no dependencies`.

## C3: confirmed, low, worth doing

`pstack.test.mjs:49-56` parses `SKIPPED` from `pstack.ts` with `/^\s*'([^']+)'/gm`. Probe: today it yields 42 (all of
them). Putting two entries on one line (`'reflect', 'setup-pstack',`) yields 41 with no failure, and moving entries
into a spread (`...PRINCIPLES`) drops them all silently while the `>= 10` guard still passes. Prettier keeps one entry
per line, so the first case is unlikely; the spread refactor is not.

Smallest fix: `export const SKIPPED` in `pstack.ts`, import it in the test, delete the scrape and the guard.

## C4: confirmed, low, worth doing

`pstack.test.mjs:82-96`: NAMED[0], [1], [2], [4], [5] are substrings of NAMED[9], [10], [11], [13]; NAMED[3] and
NAMED[12] are the same string. The excerpts add no case the full lines don't cover. The clause test (`:127`) reads
`NAMED[2]` by index, so reordering the list silently changes what it tests. Its `doesNotMatch(/not vendored here and/)`
cannot fail once the preceding `match` requires `not vendored here) and **principle-redesign…` and the line has only
one skipped mention.

Smallest fix: keep the full lines, drop the excerpts and the duplicate; give the clause test its own literal; drop its
`doesNotMatch`.

## C5: confirmed, low, leave

`pstack.ts:120`: `poteto-mode` is in both `GUARD` and `SKIPPED` (it was in `GUARD` before this branch). `GUARD` runs
first (`:245-253`), so a prose `poteto-mode` the rewrite misses fails with "add a rule to REWRITES" instead of
danglingNames' "extend rewrite()". Both hints name the same file, and REWRITES is how the poteto-mode sentences are
handled, so the hint is not wrong. `GUARD` is also slightly wider: it catches `poteto-modes`, which danglingNames does
not (probe: `danglingNames('use poteto-modes here')` is `[]`). Dropping it loses that.

Smallest fix: none needed; if wanted, a comment at `GUARD` saying it overlaps `SKIPPED` on purpose.

## C6: confirmed, low, worth doing

`pstack.ts:88-92`'s connective branch (`the`/`in`/`on` as `[tT]`) is untested. Mutation: replacing it with plain
`w[0].toUpperCase()` (copy in `scratchpad/verify/mut1/`) leaves all 7 tests passing, and the mutant's
`danglingNames('see the Exhaust the Design Space principle')` returns `[]` (the original flags it). 7 of the 18
skipped principles depend on it (attack-the-premise, build-the-lever, encode-lessons-in-structure,
exhaust-the-design-space, guard-the-context-window, never-block-on-the-human, explain-the-number); the candidate said 17.

The doubled "principle" probe is real but is not tied to the connective branch: any title followed by "principle"
doubles, e.g. `per the Laziness Protocol principle.` becomes `per the laziness protocol principle (from upstream
pstack, not vendored here) principle.` No vendored file shows it today (grep for `not vendored here) principle`).

Smallest fix: add `['see the Exhaust the Design Space', 'principle-exhaust-the-design-space']` to "danglingNames flags
each form", and a NAMED line with a connective title. Separately, if wanted, let the title branch of `SKIPPED_MENTION`
swallow a following ` principle`.

## C7: confirmed, low, worth doing

`docs/components/packs.md:17-18` says danglingNames "fails the sync when a skipped name still appears". Probe:
`danglingNames('run reframe on it')` is `[]`, and the test "danglingNames ignores plain words" makes that deliberate.
It flags only bold/backtick names, `/name`, hyphenated names and principle titles.

Smallest fix: "...fails the sync when a skipped name still appears in bold or backticks, as `/name`, hyphenated, or as
a principle's title; a bare one-word name passes."

## C8: confirmed, low, worth doing

`docs/adr/0005-agent-limits-and-models.md:42-43` (not changed here) cites "one investigator per category" as a pack
fan-out that "still reads as written". At a68d5555 that sentence was pstack `why/SKILL.md:49`; this branch's re-sync
removed it, and no file under `pstack-picks/` contains "per category" now. The nearest is `recall/SKILL.md:22`, "Spawn
one investigator subagent per source".

Smallest fix: change the quote to `("one investigator subagent per source")`.

## C9: confirmed, low, worth doing

`docs/components/flows.md:29-30`: "where the bar was 25" and "within that check's bar" name no unit or direction, and
the definitions live only in the run folder that the docs rule deletes once the run is done.

Smallest fix: "...added 3.3 points where adoption needed a rise of at least 25 points" and "...within the 10-point drop
that check allowed".

## C10: plausible, low, leave

`plugins/default/plugin.json` drops the `agent-review` dependency and `catalog.json` drops the plugin. The installer
retires it (`plugins.test.ts:111-119`). A machine that only updates through the marketplace keeps the dependency it
auto-installed earlier, with nothing left to update it. Whether Claude Code prunes an orphaned auto-installed
dependency was not checked (no offline way to run it).

Smallest fix: none in code; optionally one line in the release notes or README saying to run the installer or
`/plugin uninstall agent-review@dead-claude-skills`.

## C11: confirmed, med, fix before merge

`pstack.test.mjs:104` `UNNAMED`. Evidence: six of its seven lines contain `**poteto-mode**` (`:105-107`; SURVIVORS[0],
[3], [4], [6] all end in the poteto-mode sentence), a SKIPPED entry; the comment at `:103` says so. The name says the
lines name no skipped skill, the code says they do and that a REWRITES rule removes the sentence, so a reader thinks
this list only guards against false positives. Proposed: `PLAIN_AFTER_REWRITES` or `NO_CLAUSE`.

## C12: confirmed, med, fix before merge

`claim-vote.md:50,57` `not voted (after round two)`. Evidence: `:46-47` leaves rows round two skipped (repo-sourced) as
plain `not voted`, though they too are not voted after round two; the suffix goes only to rows added in the re-grill
(`:49-50`). A reader at the gate reads it as "round two passed this row over". Proposed: `not voted (added after round
two)`.

## C13: confirmed, med, fix before merge

`pstack.ts:80` `FORMS` (per-entry descriptors `{entry, alts, hyphenated, title}`) and `:106` local `forms` (regex
source strings joined into one pattern), inside a callback that destructures `FORMS`' entries. The same word with two
meanings 26 lines apart reads as "a subset of FORMS". Clash, so `med`. Proposed: `SKIPPED_FORMS` for the constant, or
`alternatives` for the local.

## C14: confirmed, med, fix before merge

`pstack.ts:99` `SKIPPED_MENTION` matches only the forms `rewrite()` rewrites; `:103-104` `DANGLING` matches more
mentions ("Wider than SKIPPED_MENTION"). The name says "a mention of a skipped name", which is what `DANGLING`
catches; a reader expects `SKIPPED_MENTION` to be the complete one. Proposed: `REWRITABLE_MENTION`; `DANGLING_CHECKS`
for the `{entry, pattern}` list.

## C15: confirmed, med, fix before merge

`pstack.ts:112-116` `danglingNames` returns `{ line, skipped }` hits; `skipped` holds the SKIPPED entry string
(`skipped: d.entry`). `skipped` reads as a boolean ("was it skipped"), and the elements are line hits, not names.
Proposed: field `entry` (`{ line, entry }`); function `danglingMentions`.

## C16: confirmed, med, fix before merge

`pstack.ts:83-96`: `title` holds regex source (`[tT]`, `,?[ -]`), and `titles` the array of those sources, while
`rewrite`'s callback at `:172-173` names its matched text `title` too. A reader expects "Laziness Protocol", not a
pattern. `titles` is also the only lowercase module constant among `SKIPPED`, `FORMS`, `SKIPPED_MENTION`, `DANGLING`.
Proposed: `titlePattern` / `TITLE_PATTERNS`; keep `title` for the matched text.

## C17: confirmed, med, fix before merge

`pstack.ts:97` `byLength` returns a `|`-joined alternation sorted longest first (and sorts its argument in place). The
name reads as a comparator or a sorted array; its callers at `:100` use the string as a regex alternation. Proposed:
`longestFirstAlternation`.

## C18: confirmed, low, worth doing

`pstack.ts:79` `NC`: a two-letter abbreviation among spelled-out constants (`SKIPPED`, `FORMS`, `DANGLING`); its
meaning lives only in the trailing comment, and it is used three lines and 30 lines away (`:100`, `:106-108`). Pattern
mismatch, the comment prevents real confusion: `low`. Proposed: `NAME_CHARS`.

## C19: dropped

`claim-vote.md:42` `## Round two` covers the resume rule at `:55-57`, which mentions round one. A Markdown section
heading in a reference is outside naming.md's scope for `/review-code` (files, types, functions, keys, flags, locals,
test names; headings count only in plan review), and the conductor reads the reference whole, so no reader misses the
rule because of the heading. No concrete case.

## C20: confirmed, med, fix before merge

`pstack.test.mjs:111` `rewrite leaves no skipped name` also asserts each NAMED output contains `not vendored` and has no
glued word (`:117-122`). When the glue assertion fails, the report names the test as "leaves no skipped name", pointing
the reader at danglingNames instead of the clause text. Too narrow. Proposed: split off `rewrite adds an unglued
not-vendored clause`, or rename `rewrite replaces each skipped name with a clause`.
