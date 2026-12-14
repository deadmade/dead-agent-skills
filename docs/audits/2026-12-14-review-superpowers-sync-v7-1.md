# Review: superpowers-sync-v7-1

branch: t3/fix-superpowers-sync ← origin/main (45961064), 0 commits + uncommitted: 3 flows files reviewed (+17 −13), the
synced superpowers pack (43 files) skipped as vendored, the run's flow.md skipped as run notes.

Checks: `npm test` (repo + node) passed on 45961064 + uncommitted tree; skill scan (pinned 2.3.2 via uvx) passed on the
synced tree. Lenses: combined (small diff), one opus agent: correctness (neutral brief, the tree has uncommitted work),
lean, docs. Interrogate offered (native execution), declined by the user.

## Findings

| #   | severity | where                                                  | finding                                                                                                                                                                                                                | evidence                                                                                                                                                                                                    | fix (recommended)                                                                                                                                                        | bucket           |
| --- | -------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1   | low      | `plugins/flows/skills/design-feature/SKILL.md:112`     | A change shown whole stays in the flow and "its short spec draft is the spec", but brainstorming writes no draft on that route and nothing tells the agent to write one, so the run can reach Phase 3 with no spec.md. | confirmed: pack `brainstorming/SKILL.md:250` "A change you showed whole \| none: the change as shown is the design"; conductor Spec shape `:125-126` covers only "brainstorming's, or your own under Skip". | In the Size bullet say the agent writes the short spec draft itself for a change shown whole; extend Spec shape to "or your own under Skip or for a change shown whole". | fix before merge |
| 2   | low      | `plugins/flows/skills/design-feature/SKILL.md:111-112` | The clause "a yes to it in chat isn't Gate 1, nothing is built here" repeats `:92` ("Approving a design in chat isn't Gate 1") and `:26-27` ("nothing is built in this run").                                          | confirmed: the three lines read.                                                                                                                                                                            | Delete the clause; the marker stands on its own.                                                                                                                         | worth doing      |

Dropped: 0.

- Gate 2, review-code: report: 2026-12-14

Picks: 1, 2

Fixed 2026-12-14: 1
Fixed 2026-12-14: 2

## Tasks

Fix 1: base 93f1a08beb119605255bed04951368741b672736, untracked at start: the run folder, this file, the pack's branch-guard.md; files clean (design-feature SKILL.md)
Fix 2: same base and change as Fix 1 (one sentence); files clean

## Rulings

## Parking lot

## Deviations

## Skipped

- interrogate: offered (native execution), declined by the user 2026-12-14.

## Run verdict
