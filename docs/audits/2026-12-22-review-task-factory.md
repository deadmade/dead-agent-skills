# Review: task-factory

branch: t3/flow-factory-2-design-feature ← main, 14 files, +580 −26, 6 commits + uncommitted run folder (the research report in 22c16df8 is documents only)

Verdict: 3 to fix before merge.
Checks on 4c0e28f0: `npm test` (repo, Node 588, Rust 847) and `npm run typecheck` passed; on fdf7e537: `npm test` without Rust and `scan-skills` passed.

## Findings

| #   | severity | where                                                                                | finding                                                                                                                               | evidence                                                                                    | fix (recommended)                                                  | bucket           |
| --- | -------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------- |
| 1   | med      | `plugins/flows/skills/factory/SKILL.md:124`, `:129`, `:133`                          | after an overturn or a red-check fix, nothing says to update the open pull request's text, so `## Answers` keeps an overturned answer | confirmed: the text covers only the push; the live run's supervisor updated #280 on its own | update title and body when it is open already                      | fix before merge |
| 2   | med      | `plugins/flows/skills/factory/SKILL.md:103`, `plugins/flows/steps/run-rules.toml:18` | "the record" also means a run's flow.md in the glossary                                                                               | confirmed: `GLOSSARY.md:107`, `:176`                                                        | "batch record", with a glossary term                               | fix before merge |
| 3   | med      | `scripts/factory.test.mjs:14`                                                        | `RUNS` holds command names; a run is one execution                                                                                    | confirmed: `GLOSSARY.md:112`                                                                | `WORKER_COMMANDS`                                                  | fix before merge |
| 4   | med      | `plugins/flows/skills/factory/SKILL.md:144`                                          | resumed from another checkout, workers check against the old checkout's table                                                         | confirmed from the text                                                                     | Resume writes this checkout's table path into the record first     | worth doing      |
| 5   | med      | `tools/harness-compiler/src/templates/hosts/t3-code.md:12`                           | a worker's request with several questions may be answered in parts                                                                    | plausible: T3's behaviour on a partial answer is untested                                   | respond once, when all have an answer                              | worth doing      |
| 6   | med      | `scripts/factory.test.mjs`                                                           | "Record it as the user's yes" and a gate without the supervisor's clauses pass every test                                             | confirmed: the mutations survive                                                            | check these strings                                                | worth doing      |
| 7   | med      | `scripts/factory.test.mjs:63`                                                        | `factory/overlap`, `execute/irreversible-or-security`, `upgrade/gate-1` can leave the user unnoticed                                  | confirmed: the mutations survive                                                            | add them to the user-owned list                                    | worth doing      |
| 8   | low      | `plugins/flows/skills/factory/SKILL.md:40`                                           | a task waits forever when the overlapping one ends without a merge                                                                    | confirmed from the text                                                                     | then ask whether to start it                                       | worth doing      |
| 9   | low      | `plugins/flows/steps/gate.toml:14`                                                   | names one stop where an answer can cover several                                                                                      | confirmed                                                                                   | `(<stop>, …)`                                                      | worth doing      |
| 10  | low      | `plugins/flows/skills/factory/references/stop-table.md:62`                           | `implement/method` (user) overlaps `implement/gate-1` (check): an extra question                                                      | plausible                                                                                   | rename to `implement/missing-method`, also in `docs/stop-table.md` | worth doing      |
| 11  | low      | `scripts/factory.test.mjs:80`                                                        | the command table, "holds only this task's commits" and `## Answers` can change unnoticed                                             | confirmed: the mutations survive                                                            | check the table's cells and both strings                           | worth doing      |
| 12  | low      | `docs/components/flows.md:5`, `:18`                                                  | lists /factory among the conductors; the glossary says it is none                                                                     | confirmed                                                                                   | drop it from both lists                                            | worth doing      |
| 13  | low      | `plugins/flows/skills/tidy/SKILL.md:87`                                              | /tidy's question has no question line, R3 says every command's has                                                                    | confirmed                                                                                   | one sentence in /tidy                                              | worth doing      |

Picks: 1 to 13

Fixed 2026-12-22: 1 to 13 (fix check: 13 of 13 passed)

Dropped: 4 (ADR 0025's "nothing changes", its link to the research report, the table value `user`, two AGENTS.md lines that `flows.md` already has).
Settled: the token name `run-workers` — `docs/features/task-factory/flow.md`, Plan review round 1.

## Skipped

- security lens: the diff parses no input and touches no auth, network or secrets in code.

## Extra pass: interrogate

Run 2026-12-22 on the user's request at Decide: four adversaries (fable, opus, sonnet, haiku), each in its own worktree. The
coordinating session reproduced 14 to 19 again in throwaway repositories.

| #   | severity | finding                                                                                                                      | shown by                                                                                                        | fix                                                           |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 14  | med      | a run that is already partly built, given by its slug, starts on a new branch without its commits                            | `git switch -c` fails on the taken name; under another name flow.md says Task 1 is done and its file is missing | such a run goes on the list                                   |
| 15  | med      | the final review covers other people's commits when the local `main` is behind                                               | `git merge-base main HEAD`: 4 commits instead of 1                                                              | the first message names `origin/<default branch>` as the base |
| 16  | med      | after the fallback push the worker's branch has no upstream, looks never pushed and may be rebased; the next push is refused | `non-fast-forward`                                                                                              | push with `-u`                                                |
| 17  | low      | backticks in a worker's title run as a command in the fallback `gh pr create`                                                | `echo INJECTED` ran                                                                                             | read the title from a file                                    |
| 18  | low      | a branch with the name of a tag can't be pushed, and the commit check lists nothing                                          | `src refspec … matches more than one`                                                                           | `refs/heads/<branch>` in both commands                        |
| 19  | low      | from the main checkout the batch record's path is relative                                                                   | prints `.git`                                                                                                   | `--path-format=absolute`                                      |
| 20  | low      | the test for T3 names misses four T3 tools                                                                                   | the test passes with them in SKILL.md                                                                           | add them                                                      |

Picks: 14 to 20

Dropped: sentences of the texts that no test pins (a test per sentence would only repeat the prose); T3's wording in the Claude
Code build (intended, ADR 0023); `treefmt` on the run folder (runs before its commit).

Fixed 2026-12-22: 14 to 20 (fix check: 7 of 7 passed; the base sentence was too broad and three small gaps next to the fixes
were closed afterwards)
