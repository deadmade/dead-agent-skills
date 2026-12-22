# Review: branch factory-trial-hint

branch: factory-trial-hint ← main, 1 file, +3 −0, 1 commit; the run's own folder is untracked

Checks on a8f021f9, tree otherwise only holding the untracked run folder: `npm test` passed (repo; Node 577 passed, 2
skipped; Rust 847 passed, 1 skipped), `npm run typecheck` passed, `treefmt` changed nothing.

Lenses: combined (correctness with the neutral brief, because the run folder is untracked; lean; docs; naming-pattern;
naming-domain), then one verifier.

## Findings

| #   | severity | where                          | finding                                                                                                                                                              | evidence                                                                                                                                                                                      | fix (recommended)                                                                                   | bucket      |
| --- | -------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------- |
| 1   | low      | `docs/factory-trial-hint.md:3` | "before `/factory` starts any workers" sounds like a pause; with an existing table there is none, so someone who types `/factory` first misses the chance to read it | confirmed: /factory's **Start** shows the table only when it is missing, then goes on to "write the record and start the workers"; `spec.md` **Problem**: "uses it without showing it to you" | "before you run `/factory`"; changes the approved sentence (R1). Recommended: leave it, a throwaway | worth doing |

Dropped: 0.

Settled: the path and the command don't exist on `main` — `spec.md` **Non-goals** (throwaway, not merged) and `flow.md`
**Plan review**, finding 3.

Picks: none (2026-12-22, by the supervisor on the user's delegation for this question). Finding 1 is named in the pull request.

## Skipped

- Lenses: tests (no source or tests changed), security (no input, auth, network, process or dependency), risk (no
  interface, config or migration), naming-meaning (no names in source or tests).
