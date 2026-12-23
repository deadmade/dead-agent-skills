# Refuted: a second look at the three grounding reports

Checked 2026-12-22 at ca1ae8ad. R = `records.md`, B = `builtin-review.md`, P = `repeats-and-rules.md`. [M] I ran it, [V] I
opened the line, [I] inferred.

## Claims a decision rests on

| Claim                                            | Verdict              | How                                                                                                                                               |
| ------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-C1 25 of 57 Decide lines                       | holds                | [M] own script over `git log --all --diff-filter=AMR` plus the worktrees: 57 runs, 25 lines, 4 without "decide"                                   |
| R-C2 2 of 51 PR lines                            | holds                | [M] 51 PR runs; `git show 1c93f6cc`, `35d566b1`: the closing commit adds the line. A third supervised run (`factory-trial`, 0370bd7a) has none    |
| R-C4 no script reads **Gates**                   | holds, incomplete    | [V] `compose.ts:232-241`. Missed: /review-code Phase 7 pastes `[step: gate]` (`SKILL.md:199`) before Decide, and `SKILL.md:55-56` places its line |
| R-C5 only Gates names the supervisor             | holds                | [V] both trial files                                                                                                                              |
| R-C7, C10, C11 order, compaction, lists          | hold for 1 of 5 runs | [M] factory-trial-hint transcript: copy and delete in one command, compaction 12:04:46, no "Rulings I made" text                                  |
| R-C12, C13, C14                                  | hold                 | [V] 9ecbc3f8 F2 and D11; `final-review.md:44-48`, `executing-plans/SKILL.md:317-320`; smaller-flows plan Tasks 3, 5, 6                            |
| B-C1 built-in ran in 1 of 55                     | holds                | [M] own script: 61 files, one run (11-03)                                                                                                         |
| B-C3 to C6, P-C16 prompt text                    | hold                 | [M] strings found in the 2.1.353 binary                                                                                                           |
| B-C4, C14 untracked files, snapshot              | hold                 | [M] scratch repository: range lists all three files, status, log and index unchanged                                                              |
| B-C10, C11, C15                                  | hold                 | [V] `26a21a4e` eval file and `flow.md:241`, audit 2026-11-03 row 4, plan.md:62                                                                    |
| B-C16 drop it                                    | judgment             | `docs/history.md:117` records your opposite wish [V]                                                                                              |
| P-C2, C6, C7, C8, C12, C13, C14                  | hold                 | [V] the cited lines                                                                                                                               |
| P-C3, C4, C10, C11                               | hold                 | [M] own scripts and grep (1,267 transcripts, 0 /tidy runs; 3 of 3 against 1, on ugrep 7.8.4, not GNU grep)                                        |
| R-C3, C8, C9; B-C2, C7 to C9, C12; P-C1, C5, C15 | unproven             | Not redone: by-hand splits, docs pages, the 129 quotes, four transcripts                                                                          |

## Is each problem real?

| Problem               | Verdict                        | Situation                                                                                                                                                                                        |
| --------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 Last two approvals  | Hardly. Wrong for /review-code | Unsupervised: nothing is lost (R-C6 [I]). Supervised: a run that skipped the line would show the supervisor's "Confirmed" as yours. Seen 0 times in 3 supervised runs; `gate.toml:14` was enough |
| 2 Copy after deletion | Real, never seen               | Executor deletes, compaction, no list was written (0 of 6), no ledger: deferred minors are gone. Rulings are written live                                                                        |
| 3 Built-in never runs | Real as dead text only         | No wrong result shown. Nobody measured that the built-in finds more                                                                                                                              |
| 4 `all` repeats       | Real as cost only              | Verify merges doubles (`SKILL.md:117`). No `all` run exists                                                                                                                                      |
| 5 /tidy list          | Real, never seen               | An agent that obeys the list skips the transcript check, or drops the proposal                                                                                                                   |
| 6 /learn proof        | Real, seen once                | "(run on today's tree, it fails)" for a check that was never built                                                                                                                               |

## Do the wordings lose or clash?

| Wording                             | Finding                                                                                                                                                                                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-A "needs no line under **Gates**" | **Clash.** `deciding.md` is shared with /review-code, whose Phase 7 keeps `[step: gate]`; smaller-flows keeps it on purpose (Task 6 Step 2, "keeps its Gate 2"). R-D removes the place but not the pasted rule       |
| R-A, R-B with R-C                   | **Clash** in a supervised run: one file says no line, the other says a line. A and B need "unless supervised"                                                                                                        |
| R-C                                 | Fits `supervised.md` and the stop names. `factory.test.mjs:21-30` keeps its strings. Close's menu answer (`close/menu`) is not named                                                                                 |
| R-E the copy                        | No rule lost. `execute.toml` has `writes = ["Skipped"]` today; whether a check reads that: not checked                                                                                                               |
| B (iii) drop the built-in           | Changes smaller-flows' new `review-host` token and its `uses`. The "one line on removed behaviour" is not written out. Deleting `history.md:117` drops your wish                                                     |
| B (iv) snapshot                     | `git add -A` and a commit nobody asked for, against `run-rules.toml:60-64`; needs an exception in words                                                                                                              |
| P /review-code `all`                | No rule lost. Clash, named by P: ponytail-audit says "not file by file", `all` says every tracked file                                                                                                               |
| P approval                          | Picking domain files before the offer costs reads on a pass you may refuse. No clash with the stop table (`review-code/extra-passes`: none)                                                                          |
| P /tidy                             | No clash with `tidy.test.mjs`. "Never a command from a report, in any step" is a new rule; step 2's audit runs its own commands. The blank-line fix is not in the sentence. `gh` for the pull request stays unsolved |
| P /learn                            | No clash with `decide.toml:26` or the stop table. "must catch" against Phase 3's "must fail on"                                                                                                                      |

## Not checked

See the last row above. No live run of the built-in, of `all` or of /tidy.
