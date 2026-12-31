# Prior art: counting passed, failed and skipped tests of a run

Source check (2026-12-26, a fresh agent on another model): 24 confirmed, 1 not supported (corrected below), 0 couldn't be opened; the 12
[inferred] claims follow, two with a limit now written beside them.

Gaps:

- No page shows a real Server 2022.2 answer. Unknown whether Runs - List with `includeRunDetails=true` fills `runStatistics` there. The documented sample does not contain it.
- No official page or maintainer note found saying `unanalyzedTests` drops after analysis. Two third-party code comments say so (paramify and cockpit-demo, below), neither official.
- No official statement on several entries per outcome. Several searches timed out; no Developer Community thread was read.

## Approaches

**A. `unanalyzedTests` as failed (what we do)**
Shape: read run totals, `failed = unanalyzedTests`. No extra request.
Used by: [quality-time](https://github.com/ICTU/quality-time/blob/master/components/collector/src/source_collectors/azure_devops/tests.py) (sums the fields the user picks; [mapping](https://raw.githubusercontent.com/ICTU/quality-time/master/components/shared_code/src/shared_data_model/sources/azure_devops.py): failed, incomplete, not applicable, passed; no "skipped"), [Elad-Health MCP](https://github.com/Elad-Health/azure-devops-mcp/blob/main/src/tools/testResults.ts) (no skipped), [helix.mcp](https://github.com/lewing/helix.mcp/blob/main/src/HelixTool.Core/AzDO/AzdoModels.cs) (`failedTests` falls back to it), [rfennell's script](https://raw.githubusercontent.com/rfennell/AzureDevOpsPowershell/main/REST/TCMReplacement.ps1).
Good at: cheap; matches the documented field description.
Cost: analysed failures may be missing [source: the paramify comment under B]. Our subtraction then calls them skipped [inferred].
Bad fit: teams that triage failures [inferred].

**B. Subtract from totals**
Shape: `not passed = totalTests - passedTests - notApplicableTests`.
Used by: [paramify fetcher](https://github.com/paramify/paramify-fetchers/blob/main/fetchers/azure/devops_pipelines/fetcher.py), with the comment "From the totals, not unanalyzedTests, which drops as failures are triaged."
Good at: unaffected by triage [source: same file].
Cost: failed, skipped and incomplete are one number [inferred].
Bad fit: us, since we report failed and skipped apart [inferred].

**C. Sum `runStatistics` by outcome, with fallback**
Shape: add `count` over entries whose outcome is in a failure set; if the array is empty, use totals.
Used by:

- [Tiberriver256 MCP](https://github.com/Tiberriver256/mcp-server-azure-devops/blob/main/src/features/pipelines/get-build-test-results/test-results-aggregator.ts) (`computeFailedTestsCount`): failed = Failed + Aborted + Timeout + Error, case-insensitive. An explicit `failedTests` comes first. Fallback: `unanalyzedTests`, then `total - passed - incomplete - notApplicable`. Inconclusive, Blocked, Warning, NotImpacted and NotExecuted are not failures; no skipped count.
- [cockpit-demo](https://github.com/Jawstheone/cockpit-demo/blob/main/server/tnr/summary.ts): failed = `Failed` only, else `unanalyzedTests`; `others = total - passed - failed`. Its comment: Azure keeps failures in `unanalyzedTests` while they are unanalysed.

Good at: no extra request when the list carries the array.
Cost: two code paths.
Bad fit: if Server leaves the array out of the list answer, the fallback is all that runs [inferred].

**D. Statistics endpoint per run**
Shape: `GET _apis/test/runs/{id}/Statistics`, then loop over `runStatistics`.
Used by: [Microsoft azure-pipelines-agent, legacy publisher](https://raw.githubusercontent.com/microsoft/azure-pipelines-agent/b148a697c5f2ad94fa424509dc244c79694b6a7b/src/Agent.Worker/TestResults/Legacy/TestRunPublisher.cs) (`IsTestRunFailed`): only `Failed` entries whose `resultMetadata` is not `Flaky` fail the run. It does not count skipped.
Good at: documented as ["summary of a run by outcome"](https://learn.microsoft.com/en-us/rest/api/azure/devops/test/runs/get-test-run-statistics?view=azure-devops-server-rest-7.1); on-premises URL documented there.
Cost: one request per run [inferred]. The agent's interface comment says its separate summary call can return 404 until the summary is ready (same file, `GetTestRunSummaryAsync`; that is another API from this one).
Bad fit: builds with very many runs [inferred].

## Official docs (7.1)

- [Get Test Run By Id, TestRun](https://learn.microsoft.com/en-us/rest/api/azure/devops/test/runs/get-test-run-by-id?view=azure-devops-rest-7.1): `unanalyzedTests` "Number of failed tests in the run." `incompleteTests` "Number of Incomplete Tests." `notApplicableTests` "Number of Not Applicable Tests." `passedTests` "Number of passed tests in the run". `totalTests` "Total tests in the run". `runStatistics` "RunSummary by outcome." `includeDetails` (default true) "includes details like run statistics".
- Same page, RunStatistic: "Test run statistics per outcome." Fields `count`, `outcome` (a string), `resolutionState` (`id`, `name`, `project`), `resultMetadata` (`rerun`, `flaky`), `state`.
- [Runs - List, Server 7.1](https://learn.microsoft.com/en-us/rest/api/azure/devops/test/runs/list?view=azure-devops-server-rest-7.1): `includeRunDetails`: "If true, include all the properties of the runs." The "with details" sample has no `runStatistics`. It shows `unanalyzedTests: 1` with `totalTests: 2`, `passedTests: 1`, and in-progress runs with `incompleteTests` equal to `totalTests`.
- [Statistics sample](https://learn.microsoft.com/en-us/rest/api/azure/devops/test/runs/get-test-run-statistics?view=azure-devops-server-rest-7.1): one entry, `{"state":"Completed","outcome":"Passed","count":1}`.
- [Results - List](https://learn.microsoft.com/en-us/rest/api/azure/devops/test/results/list?view=azure-devops-rest-7.1): `outcomes` is a "Comma separated list of test outcomes to filter test results." Valid outcomes: Unspecified, None, Passed, Failed, Inconclusive, Timeout, Aborted, Blocked, NotExecuted, Warning, Error, NotApplicable, Paused, InProgress, NotImpacted.
- [Pipeline test glossary](https://learn.microsoft.com/en-us/azure/devops/pipelines/test/test-glossary?view=azure-devops): "Not executed: Test marked as skipped for execution."

Several entries can likely share an outcome, since each also carries `state`, `resolutionState` and `resultMetadata` [inferred]. So sum, never take the first. A plain sum also counts flaky failures, which Microsoft's agent leaves out.

## Pitfalls

- A field named `failedTests` does not exist; reading it gave 0 for every run ([helix.mcp #149](https://github.com/lewing/helix.mcp/issues/149)).
- In the same issue, empty result lists looked like "no failures"; a follow-up comment suspects unauthenticated redirects.
- In our `tools/ado-mcp/src/pipeline.rs`, failed results are fetched only when `unanalyzed_tests > 0` (line 496) and only with `outcomes=Failed`. Changing only the counts would leave a run whose failures are all analysed counted but not listed [inferred].
- Summing only `Passed`, `Failed` and `NotExecuted` drops Aborted, Error, Timeout and the rest; define skipped explicitly or show an "other" count [inferred].
- Crate 0.39.1 (`src/test/`): `run_statistics` defaults to empty when missing or null, and `get_test_run_statistics` exists. `ResultMetadata` is a closed enum, so an unknown value would fail to deserialize [inferred].

Before choosing C, call Runs - List once against the real server for a run with an analysed failure [inferred].
