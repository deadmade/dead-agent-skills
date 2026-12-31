# Docs and Azure follow-ups

<!-- glance -->

```
Plan: Docs and Azure follow-ups · 5 tasks · ~470 lines · 24 files
 1  [1 `pipeline_view` counts …]  [4 AGENTS.md is true again…]
 2  [2 The Azure server's test… ←1]  [3 The checklist for the c… ←1]  [5 Decision records, solut… ←1,4]

#  does                                                          files  adds                            size
1  A failed test counts as failed and is listed, also after so…  4      the private types `Statistics…  ~190
2  Each temp folder of these tests goes when its test ends, al…  9      the test type `TempDir` and t…  ~100
3  One pass through the checklist at work answers every open q…  1      nothing new                     ~90
4  Four lines of AGENTS.md are corrected or added, and flows.m…  3      nothing new                     ~45
5  Three decision records and two notes are corrected, a lost …  7      the note `docs/solutions/a-fu…  ~45
```

<!-- /glance -->

## Design

One behaviour changes: how `pipeline_view` counts failed tests. The tests of that server clean up after themselves, and the
rest corrects documents.

### Wiring map

| kind            | where                                                               | what                                                                                                          | req |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --- |
| entry point     | `tools/ado-mcp/src/pipeline.rs:470`                                 | `test_results` reads a run's test runs and failed tests; gets the real failed count here                      | R1  |
| module touched  | `tools/ado-mcp/src/pipeline.rs:424`                                 | `test_lines` prints the counts; takes the corrected failed count                                              | R1  |
| call site       | `tools/ado-mcp/src/pipeline.rs:496`                                 | failed tests are read only when `unanalyzedTests` is above 0                                                  | R1  |
| must not change | `tools/ado-mcp/src/pipeline.rs:404`                                 | `latest_attempts`: which test runs count                                                                      | R1  |
| module touched  | `docs/features/ado-mcp/smoke.md:123`                                | the check at work: reference keys, `project_list`, an analysed failure, the waiting time, a place for results | R2  |
| module touched  | `tools/ado-mcp/tests/common/mod.rs:218`                             | `tempdir` returns a folder that deletes itself                                                                | R3  |
| module touched  | `tools/ado-mcp/tests/common/mod.rs:262`                             | `Mcp`, the server's test handle, owns the folders it needs                                                    | R3  |
| call site       | `tools/ado-mcp/tests/ctx.rs:22`                                     | `in_clone` and its like in five more test files hand their clone over                                         | R3  |
| module touched  | `docs/components/mcp-azure.md:27`                                   | the answer to a test run's Statistics request is read by hand                                                 | R1  |
| module touched  | `plugins/opt-in/mcp/mcp-azure/README.md:34`                         | says what counts as failed                                                                                    | R1  |
| module touched  | `REVIEW.md:7`                                                       | the rule about a new conductor, beside the one about a new plugin                                             | R4  |
| module touched  | `AGENTS.md:112`                                                     | the cheaper build, the mutation testing entry, the outdated warning, the new-conductor line                   | R4  |
| module touched  | `docs/components/flows.md:324`                                      | the list of places a new conductor goes                                                                       | R4  |
| module touched  | `docs/adr/0010-release-only-distributions.md:41`                    | the repository's name today; ADR 0007 and 0009 get their own small corrections                                | R5  |
| module touched  | `docs/history.md:21`                                                | the line for the run later-flow-fixes; finished ideas go                                                      | R6  |
| must not change | `docs/features/later-flow-fixes/grounding/repeats-and-rules.md:160` | tasks of this batch that haven't started still cite it                                                        | R6  |

### Flow

```flow
you    @1,2  You | pipeline_view                    {stage 1}
view   @2,2  test_results | reads the test runs     {key, stage 1}
list   @2,1  Azure DevOps Server | test run totals  {db, stage 1}
stats  @3,2  Test run statistics | per outcome      {new, stage 2}
lines  @2,3  test_lines | counts and failed tests   {stage 3}
you -> view: asks                  {stage 1}
view -> list: totals               {hot, stage 1}
view -> stats: if some tests are unaccounted for   {new, stage 2}
view -> lines: real failed count   {hot, stage 3}
stage 1: The server's totals come as today.
stage 2: Only where tests neither passed nor count as failed, the outcomes are asked for.
stage 3: An analysed failure counts and is listed as failed.
```

### Files

```files
~ tools/ado-mcp/src/pipeline.rs  an analysed failure counts and is listed as failed
    ~ test_results  gets the failed count by outcome
    ~ test_lines  prints it
~ plugins/opt-in/mcp/mcp-azure/README.md  says what counts as failed
~ docs/components/mcp-azure.md  the outcomes are read by hand
~ tools/ado-mcp/tests/pipeline.rs  tests for analysed failures and for a server that gives no statistics
~ tools/ado-mcp/tests/common/mod.rs  temp folders delete themselves
    ~ tempdir  returns the folder's owner
    ~ clone_of  the same
    ~ Mcp  owns the folders its server needs
~ tools/ado-mcp/tests/ctx.rs  hands its clones over
~ tools/ado-mcp/tests/api.rs  hands its folders over
~ tools/ado-mcp/tests/search.rs  hands its clone over
~ tools/ado-mcp/tests/file.rs  hands its clone over
~ tools/ado-mcp/tests/wi.rs  hands its clone over
~ tools/ado-mcp/tests/pr.rs  hands its clone over
~ docs/features/ado-mcp/smoke.md  the check at work asks for what is still unknown
~ docs/components/mutation-testing.md  the leftover folders are gone
~ docs/components/flows.md  where a new conductor has to be listed
~ AGENTS.md  four corrections
~ REVIEW.md  the rule about a new conductor
~ docs/adr/0007-one-browser-window.md  names rows
~ docs/adr/0009-no-automation-flag.md  the rest depends on the kind of block
~ docs/adr/0010-release-only-distributions.md  the repository's name, and ADR 0022
~ docs/solutions/ado-mcp-test-runs-per-result-file.md  the right folder
~ docs/solutions/ado-wiki-search-path-vs-page-path.md  the right folder
+ docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md  the lost note, restored
~ docs/history.md  the run's line; finished ideas go
```

### Seams

- How a test ended: resolved in `test_results` (`tools/ado-mcp/src/pipeline.rs`); never seen by `latest_attempts`, `pipeline_log` or
  the tool's arguments.
- How long a temp folder lives: resolved in `Mcp` (`tools/ado-mcp/tests/common/mod.rs`); never seen by the single tests.

### Decisions

- **D1** When is the server asked for a test run's results by outcome? → Only when it has tests that neither passed nor count in `unanalyzedTests`.
- **D2** Which outcomes count as failed? → Failed, Aborted, Timeout and Error, in the count and in the list of failed tests.
- **D3** What if that request fails? → The test runs without an answer keep today's counts, those already answered keep their real ones, and one line gives the reason.
- **D4** Which history lines are written? → Only the one of later-flow-fixes, and its folder stays.
- **D5** Does a failed test that the server marks as flaky count as failed? → Yes, it is counted and listed like any other failed test.
- **D6** Where do the results of the check at work go? → Into a Result section at the end of `docs/features/ado-mcp/smoke.md`, one row for each section.
- **D7** Are the outcomes used that the list of test runs may already send? → No. There is one way, the request; the checklist's script tells whether the list sends them.
- **D8** What does an empty answer about the outcomes give? → Today's counts, and a line that failed may be too low.
- **D9** Does the plugin's README say what counts as failed? → Yes, in half a sentence.
- **D10** Are the other nine points of the plan review taken? → Yes, all nine; they change `docs/components/mcp-azure.md` and one label of the flow too.
- **D11** Does the rule about a new conductor go into `REVIEW.md` too? → Yes, in one line: AGENTS.md sends every new rule there that no check enforces.
- **D12** What does the checklist's script print when there is nothing to show? → One fixed line: `no pipelineReference`, `no list of test runs` or `request failed: no answer`.
- **D13** What if the list of test runs itself carries a flaky mark in a spelling the library doesn't know? → The test part can't be read, as today; the checklist's script shows whether the list carries outcomes at all.

## Global Constraints

- How a test ended: resolved in `test_results` (`tools/ado-mcp/src/pipeline.rs`); never seen by `latest_attempts`, `pipeline_log` or the tool's arguments.
- How long a temp folder lives: resolved in `Mcp` (`tools/ado-mcp/tests/common/mod.rs`); never seen by the single tests.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack skill: rust-skills `rust-best-practices` (Tasks 1 and 2).
- Every reply line below `tests:` starts with two spaces, also where a rendered page shows one or none.
- No new dependency. No line of the tool's reply changes except those named in Task 1.
- Run cargo in `nix develop -c …` from the repository root: outside it there is no `cargo nextest`. One build or `npm test` at a time.
- This machine's compiler cache (`RUSTC_WRAPPER`) keeps the `TMPDIR` of the command that started it. A command with a `TMPDIR` of its own runs with `RUSTC_WRAPPER=` empty, or later builds fail once that folder is gone.
- Format only the changed files: `nix develop -c treefmt <files>`.
- Commit messages are one sentence, without co-author lines. Stage by name.
- No personal data and no value from a real server in any document: the repository is public.

## Test seams

- The ado-mcp binary over stdio against the fake server (`tools/ado-mcp/tests/`): catches wrong requests, counts and reply lines; misses what the real server answers.
- `test_lines` in `pipeline.rs`'s own unit tests: catches wrong sums and the cap of 20; misses the requests.
- The temp directory after a full run of the crate's tests: catches a folder left behind; misses a killed test process.
- The checklist's script against a fake server in PowerShell: catches a printed value; misses Windows PowerShell 5.1 and the real server.

## Review Focus

- Many test runs that each have skipped tests: one request each, one after another; the first one that fails ends the asking, and the test runs already answered keep their real counts (Task 1, step 1, `failed_statistics_keep_the_list_counts`).
- An answer without outcomes (`[]`, `null` or no list): the count never falls below `unanalyzedTests`, and a line says so (Task 1, step 1, `empty_statistics_keep_the_list_counts`).
- Several entries with one outcome, one per resolution state: they are added up (Task 1, step 1, `every_failed_outcome_counts_and_is_listed`).
- A test run of an older attempt of a retried job: no request for it (Task 1, step 1, `retried_job_counts_latest_attempt`).
- A clone whose variable ends before its server does: the server still finds it (Task 2: every test that reads the clone's branch or remote).

### Task 1: `pipeline_view` counts failed tests by how they ended

**Does:** A failed test counts as failed and is listed, also after somebody has analysed it.
**Delivers:** R1
**Depends on:** none
**Adds:** the private types `Statistics` and `Outcome` in `tools/ado-mcp/src/pipeline.rs`
**Size:** ~190

**Files:**

- Modify: `tools/ado-mcp/src/pipeline.rs`
- Test: `tools/ado-mcp/tests/pipeline.rs`
- Modify: `docs/components/mcp-azure.md`
- Modify: `plugins/opt-in/mcp/mcp-azure/README.md`

**Interfaces:**

- Consumes: `api.test.runs_client().get_test_run_statistics(&api.org, proj, id)` of the crate, sent with `.send()` in `api.az`, and `api::json` on its raw body, as `comments_in` in `wi.rs` does. The crate's own model isn't used: one spelling of `resultMetadata` it doesn't know loses the whole answer.
- Produces: `fn test_lines(runs: &[(TestRun, usize)], failed: &[TestCaseResult], rest: Option<&str>) -> Vec<String>`; the number is the test run's failed tests.

- [ ] **Step 1: Write the failing tests** in `tools/ado-mcp/tests/pipeline.rs`

Add `fn statistics(id: u32) -> String` beside `results`, giving `/tfs/Coll/b5d2a1e7-6c40-4f8b-8a3d-2e9c7f10a455/_apis/test/runs/{id}/Statistics` (lower-case `runs`, as the crate sends it). `test_routes` also routes `statistics(43)` to `{"runStatistics": [{"outcome": "Passed", "count": 3}, {"outcome": "NotExecuted", "count": 2}]}`, so the tests that exist keep their expected text.

- `every_failed_outcome_counts_and_is_listed`: one test run `{"id": 50, "name": "A", "totalTests": 9, "passedTests": 2, "unanalyzedTests": 0}`; its statistics are `Passed` 2, `Failed` 1 with `resolutionState` `{"id": 1, "name": "Product issue"}`, `Failed` 1 with `resultMetadata` `"Flaky"` (a spelling the crate doesn't know), `Aborted` 1, `Timeout` 1, `error` 1 (lower case on purpose), `NotExecuted` 2; `results(50)` answers `failed_results("a", 5)`. Assert the lines from `tests:` on are `tests: 2 passed, 5 failed, 2 skipped`, `  a0` to `  a4`, and that the query of `results(50)` contains `outcomes=Failed%2CAborted%2CTimeout%2CError`.
- `statistics_only_when_tests_are_unaccounted_for`: two test runs, one all passed (3 of 3), one with 2 passed and 1 in `unanalyzedTests` of 3; route the results of the second. Assert no request to either `statistics(…)`.
- `empty_statistics_keep_the_list_counts`: test run 50 has `totalTests` 4, `passedTests` 1, `unanalyzedTests` 2, and `results(50)` answers `failed_results("a", 2)`; test run 51 has `totalTests` 3, `passedTests` 1, `unanalyzedTests` 1, its statistics are `Passed` 1 and `NotExecuted` 1 (fewer failed than the list says), and `results(51)` answers `failed_results("b", 1)`. `statistics(50)` answers, one after another, `{"runStatistics": []}`, `{"runStatistics": null}` and `{}`. Assert for each that the lines from `tests:` on are `tests: 2 passed, 3 failed, 2 skipped`, `  a0`, `  a1`, `  b0` and `  failed may be too low: the server didn't say how the tests ended`, and that `statistics(51)` was asked.
- `failed_statistics_keep_the_list_counts`: test run 50 has `totalTests` 3, `passedTests` 1, `unanalyzedTests` 0, its statistics are `Passed` 1, `Failed` 1 and `NotExecuted` 1, and `results(50)` answers `failed_results("a", 1)`; test runs 51 and 52 each have `totalTests` 2, `passedTests` 1, `unanalyzedTests` 0; `statistics(51)` answers 500. Assert the lines from `tests:` on are `tests: 3 passed, 1 failed, 3 skipped`, `  a0` and `  failed may be too low: how the tests ended couldn't be read (the server failed (500); try again)`, and that `statistics(52)` got no request.
- `failed_statistics_and_results_give_two_lines`: one test run, `totalTests` 3, `passedTests` 1, `unanalyzedTests` 1; `statistics(50)` answers 404 and `results(50)` 500. Assert the lines from `tests:` on are `tests: 1 passed, 1 failed, 1 skipped`, `  failed tests couldn't be read (the server failed (500); try again)` and `  failed may be too low: how the tests ended couldn't be read (not found: test statistics)`, in this order.
- `retried_job_counts_latest_attempt` (exists): for its second call only, give test run 41 `totalTests` 12, so that it has tests unaccounted for, and assert no request to `statistics(41)`; put it back to 10 before the third call, where run 41 counts.

- [ ] **Step 2: Run them to see them fail**

Run: `nix develop -c cargo nextest run --locked -p ado-mcp -E 'test(statistics) + test(every_failed_outcome)'`
Expected: FAIL for all but `statistics_only_when_tests_are_unaccounted_for`, which passes already: it guards today's behaviour.

- [ ] **Step 3: Implement it in `test_results` and `test_lines`**

- `const FAILED_OUTCOMES: &str = "Failed,Aborted,Timeout,Error";` beside `FAILED_MAX`: used for the count (split at the comma, compared without case) and as the results call's `outcomes`.
- `Statistics` holds `runStatistics` as `Option<Vec<Outcome>>`, so a missing list and `null` read as empty; `Outcome` holds `outcome: Option<String>` and `count: Option<usize>`. A comment says why the crate's model isn't used.
- `test_results`, after `latest_attempts`: pair each test run with its failed count. Only when `total_tests` is above `passed_tests + unanalyzed_tests`, and no statistics call has failed yet, ask for its statistics. The count is the larger of `unanalyzed_tests` and the sum of `count` over the entries whose outcome is in `FAILED_OUTCOMES`.
- One last line at most, below everything else, also below `  failed tests couldn't be read (…)`: when a statistics call failed, `  failed may be too low: how the tests ended couldn't be read (<e>)` with `e.with_what("test statistics")`; else, when an answer held no entry, `  failed may be too low: the server didn't say how the tests ended`. An empty answer doesn't end the asking.
- The loop that reads failed tests skips a test run whose count is 0, in place of `unanalyzed_tests`.
- `test_lines` takes the pairs and uses their number for `fails`; `skipped` stays the total less passed and failed. Its unit test `test_lines_summary_stack_and_cap` passes pairs with the same expected lines. Its comment and doc comment say what the count now is.

- All of it stays in `test_results`. Written plainly, that is just over clippy's 100 lines for a function (`too_many_lines`): tighten it, and if it then reads worse, put `#[expect(clippy::too_many_lines, reason = "…")]` on it instead of adding a helper.

- [ ] **Step 4: The two documents**

- `plugins/opt-in/mcp/mcp-azure/README.md`, `pipeline_view`: after the sentence that ends "of its stack trace." add "Tests that were aborted, timed out or ended in an error count as failed, analysed or not."
- `docs/components/mcp-azure.md`: the list of our own structs gets "`Statistics` in `pipeline.rs`"; the sentence on closed enums says that the answer to a test run's Statistics request is the exception, since it is read by hand, while `runStatistics` inside the list of test runs is not; the list of calls sent or read by hand gets "a test run's Statistics request", with its reason in `pipeline.rs`.

- [ ] **Step 5: Run the crate's tests and lints**

Run: `nix develop -c bash -c 'cargo nextest run --locked -p ado-mcp && cargo clippy -p ado-mcp --all-targets --locked -- -D warnings && cargo fmt --all -- --check && treefmt docs/components/mcp-azure.md plugins/opt-in/mcp/mcp-azure/README.md'`
Expected: 268 tests passed (263 and the five new ones), no warning, no diff in the Rust files.
Then `grep -c 'timed out or ended in an error' plugins/opt-in/mcp/mcp-azure/README.md` gives 1 and `grep -c 'Statistics' docs/components/mcp-azure.md` at least 2 (both 0 before).
Then `nix develop -c npm run check:harnesses`, which AGENTS.md asks for after a change to a server; expected: exit 0. It skips a harness that isn't on PATH: name the skipped ones in the report.

- [ ] **Step 6: Commit**

```bash
git add -- tools/ado-mcp/src/pipeline.rs tools/ado-mcp/tests/pipeline.rs docs/components/mcp-azure.md plugins/opt-in/mcp/mcp-azure/README.md
git commit -m "fix: count and list an analysed failed test as failed in pipeline_view"
```

### Task 2: The Azure server's tests delete their temp folders

**Does:** Each temp folder of these tests goes when its test ends, also when the test fails.
**Delivers:** R3
**Depends on:** Task 1
**Adds:** the test type `TempDir` and the test function `in_clone` in `tools/ado-mcp/tests/common/mod.rs`
**Size:** ~100

**Files:**

- Modify: `tools/ado-mcp/tests/common/mod.rs`
- Modify: `tools/ado-mcp/tests/ctx.rs`
- Modify: `tools/ado-mcp/tests/api.rs`
- Modify: `tools/ado-mcp/tests/pipeline.rs`
- Modify: `tools/ado-mcp/tests/search.rs`
- Modify: `tools/ado-mcp/tests/file.rs`
- Modify: `tools/ado-mcp/tests/wi.rs`
- Modify: `tools/ado-mcp/tests/pr.rs`
- Modify: `docs/components/mutation-testing.md`

**Interfaces:**

- Consumes: nothing from Task 1; it edits `tests/pipeline.rs` too, so it comes after it.
- Produces, in `tests/common/mod.rs`: `pub struct TempDir(PathBuf)` with `Deref<Target = Path>` and a `Drop` that removes the folder and ignores an error; `pub fn tempdir() -> TempDir`; `pub fn clone_of(remote: &str) -> TempDir`; `Mcp::start_with(project: TempDir, envs: &[(&str, &str)]) -> Mcp`; `pub fn in_clone(fx: &Fixture, clone: TempDir) -> Mcp`, which starts `ado` with `ADO_PROJECT_DIR` set to the clone and hands the clone to the `Mcp`.

- [ ] **Step 1: See the folders stay**

Run: `mkdir /var/tmp/ado-mcp-check && nix develop -c bash -c 'RUSTC_WRAPPER= TMPDIR=/var/tmp/ado-mcp-check cargo nextest run --locked -p ado-mcp'; ls /var/tmp/ado-mcp-check | grep -c ado-mcp-it-; rm -rf /var/tmp/ado-mcp-check`
Expected: all pass, and a count above 300 (347 before Task 1).

- [ ] **Step 2: Implement `TempDir` and let `Mcp` own its folders**

`Mcp`'s field `project: PathBuf`, which no test reads, becomes a private `dirs: Vec<TempDir>`. `Drop for Mcp` kills the server and waits for it first; the fields go after that, so on Windows no running process holds the folder. `in_clone` moves from `ctx.rs` to `common/mod.rs`; the server still starts in an empty folder of its own, so a test notices when `ADO_PROJECT_DIR` is ignored.

- [ ] **Step 3: Hand the folders over**

- `env` in `pipeline.rs`, `search.rs`, `file.rs`, `wi.rs` and `pr.rs`: `in_clone(fx, clone_of(&own_remote(fx)))`.
- `ctx.rs`: pass the clone itself to `in_clone`. In `the_folder_codex_names_decides_the_project_and_branch`, bind the clone to a variable first: only its address goes to `file_url`, and the folder must outlive the calls.
- `api.rs`, both places: take the folder's path as a `String` before `start_with` gets the folder.

- [ ] **Step 4: See the folders go, also from a failing test**

Run step 1's command again. Expected: all pass, count 0.
Then the failing test. It must hold its server while it fails, so take `retried_job_counts_latest_attempt`: put `panic!("probe");` right after its line `let mut mcp = env(&fx);` for the moment. Run `nix develop -c bash -c 'RUSTC_WRAPPER= TMPDIR=<a new folder> cargo test --locked -p ado-mcp --test pipeline retried_job'` (cargo test, so in one process with the harness; `TMPDIR` inside `bash -c`, since `nix develop` sets its own), see it fail with `probe` and the count of `ado-mcp-it-*` be 0, and undo the change.

- [ ] **Step 5: Correct `docs/components/mutation-testing.md`**

In the bullet about a stopped Rust mutation run, the last sentence becomes: "web-mcp's tests also leave `web-mcp-browser-budget-*` folders there, after any mutation run, and a test that was killed at the time limit can leave an `ado-mcp-it-*` folder."

- [ ] **Step 6: Lint and commit**

Run: `nix develop -c bash -c 'cargo clippy -p ado-mcp --all-targets --locked -- -D warnings && cargo fmt --all -- --check && treefmt docs/components/mutation-testing.md'`
Expected: no warning, no diff.

```bash
git add -- tools/ado-mcp/tests/common/mod.rs tools/ado-mcp/tests/ctx.rs tools/ado-mcp/tests/api.rs tools/ado-mcp/tests/pipeline.rs tools/ado-mcp/tests/search.rs tools/ado-mcp/tests/file.rs tools/ado-mcp/tests/wi.rs tools/ado-mcp/tests/pr.rs docs/components/mutation-testing.md
git commit -m "test: delete the temp folders of the Azure DevOps server's tests"
```

### Task 3: The checklist for the check at work asks for everything still unknown

**Does:** One pass through the checklist at work answers every open question, and its answers have a place.
**Delivers:** R2
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~90

**Files:**

- Modify: `docs/features/ado-mcp/smoke.md`

**Interfaces:**

- Consumes: Task 1's two lines that start with two spaces and `failed may be too low:`.
- Produces: nothing a later task uses.

- [ ] **Step 1: `project_list`** in section 2, after `repo_list`: "Then call `project_list`." The paste-back line asks for the number of lines of both.

- [ ] **Step 2: An analysed failure** in "pipeline_view test results", as a paragraph of its own before the paste-back: pick a run with a failed test somebody has already analysed (it has a failure type, a resolution or a linked bug); without one, leave this out and say so in the Result section. Call `pipeline_view run=<run>`: the test must count as failed and be listed. Paste back: the `tests:` line, the web UI's counts, whether that test was listed, and any line that starts `failed may be too low`. For the run with several result files, the step asks for one that also has skipped tests, since only those cost extra requests, and the paste-back also asks how many test runs it has (the script below prints it) and how long the answer took to come (the seconds you waited, not the durations it prints).

- [ ] **Step 3: The names in a test run's reference**, as a subsection "Optional: the field names of a test run's pipeline reference" after it. It says that the test data for reruns is invented, that the script prints field names, two counts, on a refusal the status number, and one fixed line when there is no reference, no list or no answer, never a value; that a run with a rerun job is best; and to press Enter once more when nothing appears after pasting. The script (tried in PowerShell 7.6, seven kinds of answers in one session):

```powershell
$collection = "https://tfs.company/tfs/DefaultCollection"  # yours
$project = "My%20Project"  # yours, a space as %20
$run = 1234  # yours
$pat = Read-Host "PAT" -AsSecureString
$plain = [System.Net.NetworkCredential]::new("", $pat).Password
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$plain"))
$plain = $null
function Show-Names($o, $pad = "") {
  foreach ($p in $o.PSObject.Properties) {
    "$pad$($p.Name)"
    if ($p.Value -is [System.Management.Automation.PSCustomObject]) { Show-Names $p.Value "$pad  " }
  }
}
function Show-TestRuns {
  $uri = [uri]::EscapeDataString("vstfs:///Build/Build/$run")
  $url = "$collection/$project/_apis/test/runs?buildUri=$uri&includeRunDetails=true&api-version=7.1-preview"
  try { $r = Invoke-RestMethod $url -Headers @{ Authorization = "Basic $auth" } }
  catch {
    $status = $_.Exception.Response.StatusCode
    if ($status) { "request failed: $([int]$status)" } else { "request failed: no answer" }
    return
  }
  if ($r.value -isnot [array]) { "no list of test runs"; return }
  $runs = @($r.value | Where-Object { $_ })
  "test runs: $($runs.Count)"
  "with runStatistics: $(@($runs | Where-Object { $_.runStatistics }).Count)"
  $named = $runs | Where-Object { $_.pipelineReference } | Select-Object -First 1
  if ($named) { Show-Names $named.pipelineReference } else { "no pipelineReference" }
}
Show-TestRuns
```

Paste back: everything it prints.

- [ ] **Step 4: The Result section** at the end, `## Result`: one sentence ("Write down here what came out, by the rule at the top: output lines, error lines, counts, waiting times and field names, never work data.") and a table `Section | Date | What came out` with one empty row for each of the sections 1 to 7, by number and title.

- [ ] **Step 5: Check it**

- Every tool is in the checklist: for each name in the `READS` and `WRITES` lists (`tools/ado-mcp/tests/mcp.rs`, `tools/ado-mcp/src/tools.rs`), `grep -c <name> docs/features/ado-mcp/smoke.md` is above 0.
- The script, as it stands in the file, against a small local server: one copy for each case below, and a wrapper that dot-sources them one after another and the first one again at the end (`nix shell nixpkgs#powershell -c pwsh -NoProfile -File <wrapper>`), so that anything left over from the answer before would show; in a copy only `$collection`, `$project`, `$run` and the `Read-Host` line differ. All values in the answers contain `SECRET`. Compare the whole output, stdout and stderr together:
  - two test runs, the second with `pipelineReference` (`pipelineId`, `stageReference` with `stageName` and `attempt`, `jobReference` with `jobName` and `attempt`) and `runStatistics`: `test runs: 2`, `with runStatistics: 1`, then the seven names and nothing else, the nested ones indented by two spaces;
  - an empty list: `test runs: 0`, `with runStatistics: 0`, `no pipelineReference`;
  - 200 with an HTML page, and 200 with `{"count": 0, "value": null}`: `no list of test runs` alone;
  - 401 with a body: `request failed: 401` alone;
  - no server at that port: `request failed: no answer` alone.
- `grep -c` finds `already analysed`, `seconds you waited` and `## Result` in the checklist, and the Result table has seven rows.
- `nix develop -c treefmt docs/features/ado-mcp/smoke.md`

- [ ] **Step 6: Commit**

```bash
git add -- docs/features/ado-mcp/smoke.md
git commit -m "docs: let one pass through the Azure DevOps checklist answer every open question"
```

### Task 4: AGENTS.md is true again and says where a new conductor goes

**Does:** Four lines of AGENTS.md are corrected or added, and flows.md gets a list of places for a new conductor.
**Delivers:** R4
**Depends on:** none
**Adds:** nothing new
**Size:** ~45

**Files:**

- Modify: `AGENTS.md`
- Modify: `REVIEW.md`
- Modify: `docs/components/flows.md`

**Interfaces:** none.

- [ ] **Step 1: AGENTS.md**

- **Layout**, the `plugins/flows/` entry ends with: "A new conductor has to be listed by hand in several places: **A new conductor** in `flows.md`."
- **Layout**, a new entry after `scripts/`: "`stryker.config.mjs` and `.cargo/mutants.toml`: what mutation testing changes and leaves out → `mutation-testing.md`".
- **Checks**, "For browser-core, add `-p web-mcp`: that build makes web-mcp's fake-agent-browser." becomes: "browser-core's need web-mcp's fake-agent-browser: build it once with `cargo build --locked -p web-mcp --bin fake-agent-browser`, or add `-p web-mcp`, which also runs web-mcp's tests."
- **Traps**, the `core.autocrlf=true` bullet ends after "don't commit it."; the sentence about `writeDeps` goes.

- [ ] **Step 2: flows.md**, a section `## A new conductor` right before `## Trying a conductor`

"The build picks up a new folder in `plugins/flows/skills/`, and `node scripts/flows-uses.mjs` writes the README's tree and flows' dependencies; the repository checks fail until it has run. These places are kept by hand, and unless one names a check, nothing notices a missing entry. The list holds most of what earlier conductors needed, so also search the repository for the name of the one most like yours:" Then the list, every path from the repository root:

- `plugins/flows/README.md`: a row in the table, and the first paragraphs where they say which conductors have no gate or what each keeps, and the sentence about who runs /review-code as an agent, when it does
- `GLOSSARY.md`: **Conductor**, when it keeps a record of its own or runs no other skill; and its own new terms
- this page: the first paragraphs, when it has no steps or no `uses:`; the table under **Stage files** and who opens `fix.md`, when it opens one of those files; the sentence about who runs /review-code as an agent, when it does; a section of its own, when a change to it can break something its SKILL.md doesn't show
- `plugins/flows/references/build-template.md`: its two lists of conductors, when it uses that template
- `TEMPLATE_FILES` in `scripts/flows-uses.mjs`, when it brings a flow.md template of its own
- when /factory may start it: the list and the description in `plugins/flows/skills/factory/SKILL.md`, the /factory lines in `plugins/flows/README.md`, `WORKER_COMMANDS` in `scripts/factory.test.mjs`, and a line for each of its stops in `plugins/flows/skills/factory/references/stop-table.md` (`factory.test.mjs` fails when a command in `WORKER_COMMANDS` has no row in factory's SKILL.md or no line at all in the stop table, not when one stop is missing)
- Claude-only wording: a `{{token}}` in `tools/harness-compiler/src/templates/hosts/` (the build stops on an unknown one), and what it is for in `docs/components/harness-compiler.md`
- a harness's own path, variable or command that it reads by design: `tools/harness-compiler/src/lint-allowlist.json` (the lint fails without it)
- something the skill scan reports although it is meant: `.github/skill-scanner.yaml` (the `skills` job fails without it for a high or critical finding; `npm test` doesn't run it)
- `README.md`, **What doesn't work yet**, when it does less in another harness
- `AGENTS.md`, when it brings a script run by hand or writes to a folder named there, such as `docs/audits/`

- [ ] **Step 3: REVIEW.md**, one line in the form of the one about `plugins/catalog.json`: "A new conductor is in the places that **A new conductor** in `docs/components/flows.md` lists."

- [ ] **Step 4: Check it**

Each path in the list exists (`ls`). With `has() { tr -s '\n ' ' ' < "$1" | grep -cF -- "$2"; }`, `has AGENTS.md` gives 1 for `**A new conductor** in`, `.cargo/mutants.toml` and `--bin fake-agent-browser`, and 0 for `writeDeps`; `has REVIEW.md 'A new conductor is in the places'` and `has docs/components/flows.md '## A new conductor'` give 1. The repository checks don't read these files, so only this shows a missed edit. Run `cargo build --locked -p web-mcp --bin fake-agent-browser && cargo nextest run --locked -p browser-core` in `nix develop`; expected: all pass. Run `nix develop -c treefmt AGENTS.md REVIEW.md docs/components/flows.md`, then `node scripts/test.mjs repo`; expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add -- AGENTS.md REVIEW.md docs/components/flows.md
git commit -m "docs: correct four lines of AGENTS.md and list where a new conductor goes"
```

### Task 5: Decision records, solution notes and the history page match today

**Does:** Three decision records and two notes are corrected, a lost note comes back, and the history page gets its line.
**Delivers:** R5, R6
**Depends on:** Task 1, Task 4
**Adds:** the note `docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md`
**Size:** ~45

**Files:**

- Modify: `docs/adr/0007-one-browser-window.md`
- Modify: `docs/adr/0009-no-automation-flag.md`
- Modify: `docs/adr/0010-release-only-distributions.md`
- Modify: `docs/solutions/ado-mcp-test-runs-per-result-file.md`
- Modify: `docs/solutions/ado-wiki-search-path-vs-page-path.md`
- Create: `docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md`
- Modify: `docs/history.md`

**Interfaces:** none.

- [ ] **Step 1: The decision records**

- 0007: "Every engine, `browser` session and fetch fallback is a tab" becomes "Every engine, `browser` session, `rows` page and fetch fallback is a tab"; "**The `browser` tool and the fetch fallback need the window too:**" becomes "**The `browser` and `rows` tools and the fetch fallback need the window too:**".
- 0009: "rests for 30 minutes instead of being worked around further" becomes "rests, for 1 minute to 2 hours by the kind of block, instead of being worked around further".
- 0010: the first paragraph ends with "Amended by [ADR 0022](0022-releases-come-from-a-release-pull-request.md): a release comes from release-please's pull request; none is cut by hand any more." The marketplace command has `deadmade/dead-agent-skills@release`.

- [ ] **Step 2: The solution notes**

- Both Azure notes: `crates/ado-mcp/` becomes `tools/ado-mcp/`. In `ado-mcp-test-runs-per-result-file.md`, take out the two line numbers, since Task 1 moves them: `latest_attempts` (`tools/ado-mcp/src/pipeline.rs`, key from `job_attempt`).
- The lost note: `git show fe297950:docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md`, its text unchanged. That commit exists only in this machine's repository.

- [ ] **Step 3: The history page**

- **Runs**, a new first row: date `2026-12-23`; run `later-flow-fixes`; about "Six places where the flows' texts contradicted themselves."; outcome "Your last two approvals and the build's own decisions are always written down, and no reviewer's finding gets lost. In a comparison on 16 known bugs, two rounds each (32 chances), Claude Code's built-in review found 24, our own brief 13 on sonnet and 18 on opus, and our rewrite of the brief 17 on opus. So every build now uses the built-in review."; commit `70e34a2a`.
- **Ideas that still apply:** the rows "Write down in AGENTS.md where a new conductor has to be listed." and "Count failed tests by their result." go. The row about `smoke.md` stays.
- **Runs that still have a file here:** the bullet gets "`later-flow-fixes` (the whole folder, until the parked items that cite it are done)".
- `docs/features/later-flow-fixes/` stays as it is.

- [ ] **Step 4: Check it**

Run `git grep -n 'crates/ado-mcp\|dead-claude-skills@release' -- docs/adr docs/solutions`; expected: nothing. `git show 70e34a2a:docs/features/later-flow-fixes/trial.md` holds 24, 13, 18 and 17. With Task 4's `has`, 1 for each: 0007 `` `rows` page ``, 0009 `1 minute to 2 hours`, 0010 `0022-releases-come-from-a-release-pull-request.md`, and `docs/history.md` `70e34a2a` and `until the parked items that cite it are done`; 0 in `docs/history.md` for `where a new conductor has to be listed` and `Count failed tests by their result`. `git show fe297950:docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md | diff - docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md` shows at most formatting. Run `nix develop -c treefmt` on the seven files, then `node scripts/test.mjs repo`; expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add -- docs/adr/0007-one-browser-window.md docs/adr/0009-no-automation-flag.md docs/adr/0010-release-only-distributions.md docs/solutions/ado-mcp-test-runs-per-result-file.md docs/solutions/ado-wiki-search-path-vs-page-path.md docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md docs/history.md
git commit -m "docs: bring decision records, solution notes and the history page up to date"
```
