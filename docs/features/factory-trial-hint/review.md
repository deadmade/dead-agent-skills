# Review: branch factory-trial-hint

branch: factory-trial-hint ← main, 1 document (+3 −0) and the run's own folder, 4 commits + uncommitted notes. This is the
second review, after Task 2 changed the wording; it replaces the first one (in git, 40f56c80).

Checks on ef84f60a, tree otherwise only holding edits to the run's notes: `npm test` passed (repo; Node 577 passed, 2
skipped; Rust 847 passed, 1 skipped), `npm run typecheck` passed, `treefmt` changed nothing.

Lenses: combined (correctness with the neutral brief, because the notes are uncommitted; lean; docs; naming-pattern;
naming-domain), then one verifier. Nothing found on `docs/factory-trial-hint.md`; all three findings are in the notes.

## Findings

| #   | severity | where                                                                        | finding                                                                                                                                    | evidence                                                                                   | fix (recommended)                                       | bucket      |
| --- | -------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------- | ----------- |
| 1   | low      | `flow.md`, **Rulings**, second line                                          | says the misleading "before" stays in the document; Task 2 removed it, so someone who reads only the rulings reports a defect that is gone | confirmed: "costs a slightly misleading "before" in a file nobody keeps" against ef84f60a  | add that the user overruled it and Task 2 fixed it (D8) | worth doing |
| 2   | low      | `flow.md`, **Options**, "When does the sentence tell you to read the table?" | says /factory makes no pause; without a stop table it does wait for a yes                                                                  | plausible: /factory's `SKILL.md:22-23`, "Without a yes, write nothing and start no worker" | add "when a table already exists"                       | worth doing |
| 3   | low      | `prior-art.md:38`                                                            | the link for "clig.dev leans towards less" goes to a section that doesn't say so                                                           | confirmed: "err on the side of less" stands under `#output`                                | link to `https://clig.dev/#output`                      | worth doing |

Dropped: 0.

Picks: 1, 2, 3 (2026-12-22, by the supervisor (review-code/findings)).

Fixed 2026-12-22: 1
Fixed 2026-12-22: 2
Fixed 2026-12-22: 3

Checks after the fixes, on ef84f60a with the corrected notes: `npm test` and `npm run typecheck` passed with the same
numbers, `treefmt` changed nothing.

The first review's one finding ("before `/factory` starts any workers" sounds like a pause) is fixed by Task 2, ef84f60a.

## Skipped

- Lenses: tests (no source or tests changed), security (no input, auth, network, process or dependency), risk (no
  interface, config or migration), naming-meaning (no names in source or tests).
