# Review: conductor-repairs

branch: conductor-repairs ← origin/main (a68d5555), 35 files, +299 −620, 1 commit + uncommitted; vendored
`plugins/flows/packs/` (34 files) and the run folders `docs/features/` skipped.

Intent: `docs/features/conductor-repairs/spec.md`, `plan.md`, and the `Picked:` lines in its flow.md. Checks: the
build's latest run, `npm test` at 74e5f758 plus the working tree (`docs/features/conductor-repairs/review/status-at-run.txt`):
repo, node (609 pass, 4 skipped, 0 fail) and mods passed, python and rust NOT RUN (no uv or cargo on PATH; the branch
touches neither); both skill scans 0 critical, 0 high.

Lenses: correctness (neutral ponytail brief: the tree is uncommitted, so the built-in review doesn't apply), lean,
tests, docs, security and risk (one agent), naming domain, pattern and meaning (one agent). Verified by one fresh agent
(`docs/features/conductor-repairs/review/verified.md`).

## Findings

| #   | severity | where                                                                  | finding                                                                                                                                                                                                                                       | evidence                                                                                                            | fix (recommended)                                                                                                                                   | bucket           |
| --- | -------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `tools/upstream-sync/src/adapters/pstack.ts:80,106`                    | `FORMS` (each skipped entry's spellings) and the local `forms` (one detector's regex alternatives) mean different things 26 lines apart.                                                                                                      | confirmed: read both; the callback destructures `FORMS` entries and builds `forms`                                  | rename the local to `alternatives`                                                                                                                  | fix before merge |
| 2   | med      | `pstack.ts:99,104`                                                     | `SKIPPED_MENTION` matches only the forms `rewrite` can turn into text; the wider `DANGLING` is the one that finds every mention, so the names point the wrong way.                                                                            | confirmed: `:103` comment "Wider than SKIPPED_MENTION"                                                              | `REWRITABLE_MENTION`; `DANGLING` → `DANGLING_CHECKS`                                                                                                | fix before merge |
| 3   | med      | `pstack.ts:112-116`                                                    | `danglingNames` returns `{ line, skipped }`, where `skipped` holds the entry string but reads as a boolean.                                                                                                                                   | confirmed: `skipped: d.entry`                                                                                       | rename the field to `entry` (keep the function name, the spec's term); it changes the shape of an export the plan named, so picking it decides that | fix before merge |
| 4   | med      | `pstack.ts:83-96,172`                                                  | `title`/`titles` hold regex source (`[tT]`, `,?[ -]`), while `rewrite`'s callback calls its matched text `title` too; `titles` is the only lowercase module constant.                                                                         | confirmed: read the builder and the callback                                                                        | `titlePattern` / `TITLE_PATTERNS`; keep `title` for the matched text                                                                                | fix before merge |
| 5   | med      | `pstack.ts:97`                                                         | `byLength` returns a `\|`-joined alternation, longest first (and sorts its argument in place); the name reads as a comparator.                                                                                                                | confirmed: callers at `:100` use the string as a regex                                                              | `longestFirstAlternation`                                                                                                                           | fix before merge |
| 6   | med      | `tools/upstream-sync/src/adapters/pstack.test.mjs:104`                 | `UNNAMED` lines do name a skipped skill: six of seven carry `**poteto-mode**`, which a REWRITES rule drops.                                                                                                                                   | confirmed: `:103` comment, `:105-107`                                                                               | `PLAIN_AFTER_REWRITES`                                                                                                                              | fix before merge |
| 7   | med      | `pstack.test.mjs:111`                                                  | The test `rewrite leaves no skipped name` also asserts the not-vendored clause and no glued word, so a glue failure is reported under the wrong name.                                                                                         | confirmed: `:117-122`                                                                                               | split off `rewrite adds an unglued not-vendored clause`                                                                                             | fix before merge |
| 8   | med      | `plugins/flows/skills/research-feature/references/claim-vote.md:50,57` | `not voted (after round two)` marks rows added in a re-grill, but the rows round two skips (repository-sourced) stay plain `not voted` though they too are unvoted after round two; at the gate it reads as "round two passed this row over". | confirmed: `:46-47` vs `:49-50`                                                                                     | `not voted (added after round two)`                                                                                                                 | fix before merge |
| 9   | low      | `docs/components/flows.md:29-30`                                       | "where the bar was 25" and "within that check's bar" name no unit or direction; their definitions live only in the run folder that gets deleted.                                                                                              | confirmed: read; AGENTS.md's docs/features rule                                                                     | "a rise of at least 25 points"; "within the 10-point drop that check allowed"                                                                       | worth doing      |
| 10  | low      | `docs/components/packs.md:17-18`                                       | Says the check fails the sync "when a skipped name still appears"; a bare one-word name passes.                                                                                                                                               | confirmed: probe `danglingNames('run reframe on it')` → `[]`                                                        | name the forms it flags; say a bare one-word name passes                                                                                            | worth doing      |
| 11  | low      | `docs/adr/0005-agent-limits-and-models.md:42-43`                       | Quotes "one investigator per category" as pack text that "still reads as written"; the re-sync removed it from pstack `why`.                                                                                                                  | confirmed: no `per category` under `pstack-picks/`; at a68d5555 `why/SKILL.md:49`                                   | quote `recall/SKILL.md:22`'s "one investigator subagent per source"                                                                                 | worth doing      |
| 12  | low      | `pstack.test.mjs:59-71` vs `pstack.ts:88-92`                           | The connective-title branch (`the`/`in`/`on`) is untested: 7 of the 18 skipped principles depend on it.                                                                                                                                       | confirmed: mutant without the branch passes all 7 tests and stops flagging "the Exhaust the Design Space principle" | add a "flags each form" row and a `NAMED` line with a connective title                                                                              | worth doing      |
| 13  | low      | `pstack.test.mjs:49-56`                                                | `SKIPPED` is scraped from source; moving entries into a spread drops them silently while the `>= 10` guard passes.                                                                                                                            | confirmed: probes (two on a line → 41 of 42; spread → all gone)                                                     | `export const SKIPPED` and import it; delete scrape and guard. A new export: picking it decides that                                                | worth doing      |
| 14  | low      | `tools/installer/core/plugins.test.ts:62-73`                           | The "gone" loop can never fail after the `deepEqual` on the line above; the title's "and flows carries the packs" is asserted by nothing.                                                                                                     | confirmed: read                                                                                                     | delete the loop; trim the title                                                                                                                     | worth doing      |
| 15  | low      | `pstack.test.mjs:82-96,127`                                            | `NAMED` excerpts duplicate its full lines (entries 3 and 12 identical); the clause test reads `NAMED[2]` by index and its `doesNotMatch` can't fail after the `match`.                                                                        | confirmed: read                                                                                                     | keep the full lines; give the clause test its own literal; drop the `doesNotMatch`                                                                  | worth doing      |
| 16  | low      | `claim-vote.md:44,55-57`                                               | On resume, round two votes only rows reading exactly `not voted`; nothing says to replace a row's earlier `source check:` text, so a row written `source check: confirmed (not voted)` (as the conductor-rework research did) is never voted. | plausible: the conductor defines only bare `not voted`; not reproduced on a run                                     | at `:44` say the `checked` cell becomes `not voted` alone                                                                                           | worth doing      |
| 17  | low      | `pstack.ts:79`                                                         | `NC` is a two-letter constant whose meaning lives only in its comment.                                                                                                                                                                        | confirmed: read                                                                                                     | `NAME_CHARS`                                                                                                                                        | worth doing      |

Dropped: 1 (`## Round two` heading: outside naming's scope, and the reference is read whole).

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17 (Gate 3, 2026-12-01; 3 and 13 approve their export changes)

Fixed 2026-12-01: 1
Fixed 2026-12-01: 2
Fixed 2026-12-01: 3
Fixed 2026-12-01: 4
Fixed 2026-12-01: 5
Fixed 2026-12-01: 6
Fixed 2026-12-01: 7
Fixed 2026-12-01: 8
Fixed 2026-12-01: 9
Fixed 2026-12-01: 10
Fixed 2026-12-01: 11
Fixed 2026-12-01: 12
Fixed 2026-12-01: 13
Fixed 2026-12-01: 14
Fixed 2026-12-01: 15
Fixed 2026-12-01: 16
Fixed 2026-12-01: 17

Noted, no fix recommended:

- `pstack.ts:120`: `poteto-mode` is in both `GUARD` and `SKIPPED`; `GUARD` catches `poteto-modes` too, so the overlap
  costs nothing (confirmed).
- Machines that update only through the marketplace keep an orphan agent-review until the installer runs or Claude Code
  prunes it (plausible; pruning not checked offline).

## Tasks

- Fix 1-17: base fbc5937265e544ed3d1eb91b1b7fe93d35bd707e (git stash create), untracked at start: the run folder only — files clean (the seven files the findings name).

## Rulings

- 2026-12-01, Fix 16: reworded the fix myself after the fixer's version (the cell becomes `not voted` alone) dropped the row's Phase 2 verdict, which Tally counts as a vote — now `not voted` goes at the end of the cell and round two and resume match a cell ending in it — if wrong, a resumed run could still misread a cell; the fix check walked Tally, Apply and resume and passed it.
- 2026-12-01, Fix 15: restored one copy of the upstream `typescript-best-practices` sentence in `NAMED` (the fixer dropped both) — the fix check found the coverage gap — none known.

## Parking lot

## Deviations

## Skipped

- pstack `interrogate`: not offered; execution was subagent-driven with per-task reviews.
- python and rust checks: NOT RUN (no uv or cargo on PATH); the branch touches neither.

## Run verdict
