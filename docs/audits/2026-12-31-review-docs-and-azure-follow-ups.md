# Review: docs-and-azure-follow-ups

`branch: docs-and-azure-follow-ups ← origin/main (1bb5d91a), 8 commits, 23 files, +550 −168 (+489 −107 without the re-padded tables)`

Checks at 735f7b49, run by the build: `npm test` (repository checks, 772 Node tests, 3 of them skipped, 864 Rust tests with 1 skipped),
`npm run typecheck`, clippy over the workspace, `cargo fmt --all -- --check` and `cargo deny check` green, `npm run check:harnesses`
green (opencode skipped, not on PATH). `npm run scan-skills` not run: no skill changed. The user accepted nothing.

Lenses: the built-in code review (high) on `1bb5d91a..735f7b49`; one agent for the correctness extras, lean, security and risk; one for
tests and naming; one for the docs and the instruction files. One fresh agent verified every candidate.

## Findings

| #   | severity | where                                                                                                              | finding                                                                                                                                                                     | evidence                                                                                                                                                                                                                                                                                                                                                             | fix (recommended)                                                                                                                                       | bucket           |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `docs/features/ado-mcp/smoke.md:7` and its **Result** section                                                      | When the server can't be reached at work, the error line you are asked to write into this public file holds the company's host name.                                        | confirmed. Lines 7-8 name only "names, titles and log text" to replace; line 259 asks for "output lines, error lines"; `tools/ado-mcp/src/api.rs:462` words the error `can't reach {host}: {cause}`.                                                                                                                                                                 | Lines 7-8: "replace names, server addresses, titles and log text with `…`". Result refers to that rule, so one edit is enough.                          | fix before merge |
| 2   | med      | `docs/features/ado-mcp/smoke.md:162`                                                                               | In a console that takes the pasted script line by line, the PAT prompt takes the next script line, and the script prints `request failed: 401`, which looks like a bad PAT. | confirmed; was in the run's parking lot as "assumed, not tried". Measured in PowerShell 7.6.9 without PSReadLine against a local server: an empty token was sent; wrapped in `& { … }`, the typed one. Not tried: Windows PowerShell 5.1, and a console that pastes the block at once. The script in section 2 (line 42) does the same and is older than the change. | Wrap both scripts in `& { … }`, and say at both: "If no `PAT:` prompt appears after pasting, press Enter once more."                                    | worth doing      |
| 3   | low      | `tools/ado-mcp/src/pipeline.rs:573`                                                                                | No test notices when the server is asked for more failed tests after such a request has failed.                                                                             | confirmed. Without the `break;` all 268 tests of the crate pass (measured in a copy): in `results_failure_keeps_failures_read` the failing test run is the last one. The base had the same gap.                                                                                                                                                                      | Add a third test run with one failed test and a `results(52)` route to that test, and assert that it gets no request; the summary then says `6 failed`. | worth doing      |
| 4   | low      | `tools/ado-mcp/tests/pipeline.rs:394`                                                                              | The name `route_runs` reads as pipeline runs and sits beside `run_routes` (line 43), which routes one; it routes the list of test runs.                                     | confirmed. The new tests call both on adjacent lines, and `GLOSSARY.md` has **Test run** as a term of its own.                                                                                                                                                                                                                                                       | `route_test_runs`.                                                                                                                                      | worth doing      |
| 5   | low      | `docs/history.md:14`                                                                                               | Someone who wants to delete the folder `later-flow-fixes` can't find the parked items it waits for: a search of the repository finds only a finished run.                   | confirmed. The line says "until the parked items that cite it are done"; `docs/features/review-code-follow-ups/items.md` cites the folder, but that run is done. The open items belong to two runs that haven't started and aren't in the repository.                                                                                                                | "(the whole folder, until the runs `build-flow-follow-ups` and `other-flows-follow-ups`, which cite it, are done)".                                     | worth doing      |
| 6   | low      | `docs/solutions/ado-mcp-test-runs-per-result-file.md:10`, `docs/solutions/ado-wiki-search-path-vs-page-path.md:10` | The commits these notes cite can't be opened in this repository. Older than the change, which corrected the paths beside them.                                              | confirmed. `git cat-file -t` on 50bf5a4, fb0ad4b and 50bb8b9: "Not a valid object name". 84f4233c (#96) holds both fixes.                                                                                                                                                                                                                                            | Cite `84f4233c` (#96) in both.                                                                                                                          | worth doing      |
| 7   | low      | `tools/ado-mcp/src/remote.rs`, test `branch_of_temp_repo`                                                          | When this test fails, as in a mutation run, it leaves an `ado-mcp-branch-*` folder, which the page on mutation testing doesn't name. Older than the change.                 | confirmed. With `current_branch` returning `None` the test failed and the folder stayed (measured in a copy). `docs/components/mutation-testing.md:92` names only `ado-mcp-it-*`, which isn't false.                                                                                                                                                                 | In the test, keep the answer, delete the folder, then assert.                                                                                           | worth doing      |

Picks: 1, 2, 3, 4, 5 (2 without the older script; the rest are follow-ups)

Fixed 2026-12-31: 1, 2, 3, 4, 5

14 candidates after merging: 7 above, 5 settled by a recorded decision, 2 dropped without a case (the test name
`failed_statistics_keep_the_list_counts` and the local `repo` in `tests/ctx.rs`: neither says anything untrue).

Below, "the run's" files are those in `docs/features/docs-and-azure-follow-ups/`.

- Settled: one request for each test run with unexplained tests, one after another and without a limit, so 200 result files with
  skipped tests cost 200 requests, about 40 s at 200 ms each — the run's `flow.md`, Plan review, point 9 ("leave it, and let the checklist ask how long
  it took"), decided by the user there on 2026-12-26. The built-in review ranked this one highest.
- Settled: tests that ended as inconclusive, blocked or not applicable show as skipped — the run's `spec.md`, R1 ("every other test
  that didn't pass counts as skipped").
- Settled: when the server doesn't say how the tests ended, more failed tests can be listed than counted (`1 failed`, then three
  names, reproduced) — the run's `plan.md`, D3: today's counts stay, and one line says that they may be too low.
- Settled: the list for a new conductor doesn't name `docs/stop-table.md` — `docs/components/flows.md:309` ("it is the user's file");
  a stop without a line there goes to the user.
- Settled: the type name `Outcome` for one outcome with its count — the run's `plan.md`, Task 1's **Adds**, approved by the supervisor at Gate 2.

## Tasks

## Rulings

## Parking lot

- `docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md`, `docs/solutions/a-spawnsync-timeout-never-ends-an-interactive-shell.md`:
  each also cites a commit that isn't in this repository (447f007, 577108f). Found beside finding 6, not touched by the change.

## Deviations

## Skipped

- `npm run scan-skills`: no skill changed. opencode in `npm run check:harnesses`: not on PATH.
- The host's `security-review` skill: its lens checked the diff by hand, because the base of this review is fixed.
- No lens was skipped.
- Not exercised: a real Azure DevOps Server (its answers to the statistics request and to the four outcomes), a throttled (429)
  statistics request, Windows PowerShell 5.1, and deleting the tests' folders on Windows.
- Claims the docs lens didn't check:
  - `docs/features/ado-mcp/smoke.md:4`: "0.7.0 still counts an analysed failure as skipped" (needs the real server)
  - `docs/features/ado-mcp/smoke.md:155`: the script "never prints a value" (the lens only read it; the build tried it in PowerShell 7.6)
  - `AGENTS.md:113`: the build that makes only fake-agent-browser (the lens only read it; the build ran it)
  - `docs/history.md:22`: "Your last two approvals and the build's own decisions are always written down, and no reviewer's finding
    gets lost"
  - `docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md:3`: the sizes, the exit code and the recovery steps, a
    record of a past event
  - `docs/components/flows.md:326`: "the repository checks fail until it has run" (read in the script, not tried)

## Run verdict
