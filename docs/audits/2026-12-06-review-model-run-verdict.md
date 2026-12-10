# Review: model-run-verdict

branch: design-feature ← f3f21613 (the run's base), 8 files, +40 −23, 2 commits (c5347797, 32e507f8); the run folder
`docs/features/model-run-verdict/` untracked (intent); `docs/features/pseudocode-in-specs/` and `.serena/` left out (not
this run's). Checks: `npm test` at 32e507f8, exit 0 (repo, node passed; rust NOT RUN, no cargo; the diff touches no
Rust). Lenses: correctness (neutral brief, sonnet: non-default base and untracked files), lean (opus), docs (sonnet);
verifier opus.

## Findings

| #   | severity | where                                   | finding                                                                                                                                                             | evidence                                                                                                                | fix (recommended)                                                                          | bucket           |
| --- | -------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------- |
| 1   | medium   | `plugins/flows/steps/decide.toml:53-54` | "a task over its size … already count[s] as deviations" is false: a size miss is a deviation only above twice N, so a model may mark a run unclean for any overrun. | confirmed: `deviations.toml:18` (twice N), `:68-70`; this run's Task 2, size 17 of ~14, is no deviation (flow.md Tasks) | delete the clause                                                                          | fix before merge |
| 2   | low      | `plugins/flows/steps/decide.toml:52-53` | No precedence between `no` and `not checked`: worked not checked plus a Deviations entry fits both answers.                                                         | confirmed: `decide.toml:52-53`, spec R1 same shape                                                                      | "the first that fits, in this order: no, not checked, yes" in both bullets                 | worth doing      |
| 3   | low      | `plugins/flows/steps/decide.toml:50-51` | "a pre-existing red check counted as green and noted" has no place on the line, whose parenthetical holds only the facts behind each no or not checked.             | confirmed: `decide.toml:57-58`                                                                                          | parenthetical: "the facts that set each no or not checked, and any pre-existing red check" | worth doing      |
| 4   | low      | `plugins/flows/steps/decide.toml:52`    | A decision reopened at Decide is marked lowercase `reopened` on its line; if no Deviations entry is written for it, the clean rule doesn't see it.                  | plausible: `decide.toml:31`, `:40-41`, `deviations.toml:23-25`; no past run reopened a decision at Decide               | "a gate line or a decision line carries `reopened`"                                        | worth doing      |

Dropped: 2 (lean: "Nobody is asked for it" repeats the commits question; GLOSSARY.md's fact list may drift: no case).

Settled: the clean rule's triggers (a `Reopened` gate line, any Deviations entry) mark 9 of 9 spot-checked
`clean: yes` runs as `no` — plan review round 1, item 1, `docs/features/model-run-verdict/flow.md:117-120`.
Settled: "a check was skipped" makes `worked: not checked` on every run here with a routine rust-not-run row (5 of 5
spot-checked runs were answered `worked: yes`) — plan review round 1, item 3, `flow.md:126-128`.

Picks: 1, 2, 3, 4. Settled items reopened by the user: both (Deviations in the run's flow.md).

- Gate 3, review-code: report approved: 2026-12-06
  Fixed 2026-12-06: 1, 2, 3, 4 (3311b6e2; fix check 2 failed once more on 4's wording, resolved by the user's pick)

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- Lenses tests, security, risk, naming-domain, naming-pattern, naming-meaning: Markdown and TOML prose only, no source
  and no code names.
- pstack `interrogate`: offered (native execution), declined by the user.

## Run verdict
