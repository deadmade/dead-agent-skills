# Review: mermaid-12-4-cdn-pin

branch: mermaid-12-4-cdn-pin ← origin/main (6b36ede1), 4 files, +8 −8, 1 commit (Dependabot's 47c07a5a) + uncommitted
(the fix, 3 lines) + the untracked run folder. Intent: the cause and fix of `docs/features/mermaid-12-4-cdn-pin/flow.md`
(Picked: A). Called inline by /fix; execution ran natively; pstack `interrogate` offered, the user skipped it.

Checks: `npm test` (Node 26.14.0) on 47c07a5a + the fix, exit 0: repo passed; node pass 629, fail 0, skipped 4
(Windows-only); mods 15 pass; rust NOT RUN (cargo not on PATH; the diff has no Rust). Since that run, only the untracked
flow.md changed.

Lenses: combined (small diff), one opus agent: correctness (neutral brief: the tree has uncommitted work), lean, tests,
docs, security, risk. Skipped: naming-domain, naming-pattern, naming-meaning (the diff adds or renames no names).
Verifier: one sonnet agent.

## Findings

| #   | severity          | where                                                                                          | finding                                                                                                                                                                                                                                                          | evidence                                                                                                                                                                                                                                                                                                                                                | fix (recommended)                                                                                                                                            | bucket      |
| --- | ----------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| 1   | low               | `plugins/flows/skills/diagrams/tests/render.test.mjs:352`                                      | The `cardFor` test name carries the Mermaid version. A bump has to edit it by hand, and nothing fails when that's forgotten, so it goes stale silently. It sat at 12.3.0 since `d3682be7` until this fix.                                                        | confirmed: the test body reads no version; the guard at `:521-525` checks only `render.mjs:12`; the `shortcut:` comment at `render.mjs:481` already records the checked version.                                                                                                                                                                        | Drop the version from the test name ("cardFor maps a Mermaid flowchart node element id to its pane class, and anything else to null").                       | worth doing |
| 2   | low               | `docs/features/mermaid-12-4-cdn-pin/flow.md` (Grounding, the `render.test.mjs:521-526` bullet) | Wrong provenance: the guard test came from `405ed2b9` (#182), Fix 1 for finding 1 of `docs/audits/2026-11-16-review-upgrade-2026-11-16.md`. The cited 2026-11-08 finding 14 raised the gap but wasn't picked.                                                    | confirmed: `git log -S"the page loads the Mermaid the checker parses with"` returns only `405ed2b9`; the 2026-11-16 audit says "Fixed 2026-11-16: 1 — new test …"; the 2026-11-08 audit ends "Picks: 1, 8".                                                                                                                                             | Cite the 2026-11-16 audit, finding 1 (commit 405ed2b9), and keep 2026-11-08 finding 14 as raised earlier and not picked.                                     | worth doing |
| 3   | low, pre-existing | `plugins/flows/skills/diagrams/scripts/render.mjs:509`                                         | A flowchart whose subgraphs contain each other passes the checker. Mermaid 12.3.0 and 12.4.0 then loop forever building its layout, so the page hangs in `mermaid.render`, and every diagram after it never draws. 12.4.1 (2026-12-01, upstream #8947) fixes it. | confirmed (the hang itself not observed: no headless browser here): `parseDiagrams` returned `ok: true` for two such flowcharts; `db.getData()` gave A's parent B and B's parent A; 12.3.0 and 12.4.0 dists set `parentDB.set(id, subGraph.id)` unchecked, while 12.4.1 guards it with `wouldCreateContainmentCycle`; the 12.4.1 CHANGELOG lists #8947. | Leave it to Dependabot's next weekly diagrams PR (12.4.1), and recheck `cardFor`'s id format then. Or pin 12.4.1 here (package.json, lock, `render.mjs:12`). | worth doing |

Dropped: 0.

- Gate 2, review-code: report approved: 2026-12-03

Picks: 1, 2, 3
Fixed 2026-12-03: 1
Fixed 2026-12-03: 2
Fixed 2026-12-03: 3

Fix check (one fresh sonnet agent): 1 PASS, 2 PASS, 3 PASS. For 3: the lock integrity matches `npm view mermaid@12.4.1 dist.integrity`; the domId lines are identical between 12.4.0 and 12.4.1; `db.getData()` on mutually nested subgraphs gives a parent cycle on 12.3.0 and 12.4.0 and none on 12.4.1; the 12.4.1 CDN file matches the tarball. Not run in a browser.

## Tasks

Fix 1: base 40385fec2dd91c7dfca55273709e2fda31b0496d, untracked at start: docs/audits/2026-12-03-review-mermaid-12-4-cdn-pin.md, docs/features/mermaid-12-4-cdn-pin/flow.md; files clean
Fix 2: base 40385fec2dd91c7dfca55273709e2fda31b0496d, untracked at start: as Fix 1; files clean
Fix 3: base 40385fec2dd91c7dfca55273709e2fda31b0496d, untracked at start: as Fix 1; files clean

## Rulings

## Parking lot

## Deviations

### Fix 3 widens the change to package.json and package-lock.json

Status: decided 2026-12-03: the user picked finding 3 at Gate 2, knowing it adds both files to Gate 1's Files list and needs a recheck of `cardFor`'s id format in 12.4.1. Confirmed at Decide.

## Skipped

- pstack `interrogate`: offered because execution ran natively; the user skipped it (3-line change).
- naming lenses: the diff adds or renames no names.
- Browser render and click-through of the page: headless browsers don't work on this machine.

## Run verdict

Recorded in `docs/features/mermaid-12-4-cdn-pin/flow.md`: worked: yes; clean: yes.
