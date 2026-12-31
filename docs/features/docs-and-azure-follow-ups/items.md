# docs-and-azure-follow-ups: the parked items

The parked corrections to AGENTS.md, the decision records, the solution notes and the history page, and the parked follow-ups of the Azure DevOps server.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. tt-9

- **What:** AGENTS.md tells you to add `-p web-mcp` when testing browser-core, which also runs all of web-mcp's tests. Building only the fake browser once (`cargo build --locked -p web-mcp --bin fake-agent-browser`) is cheaper, and AGENTS.md doesn't name it.
- **Source:** `docs/features/faster-tests/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** AGENTS.md:112-113: "For browser-core, add `-p web-mcp`: that build makes web-mcp's fake-agent-browser." The cheaper command is already in docs/components/browser-core.md:61-62 and in the panic text at tools/web/browser-core/src/browser.rs:995, only AGENTS.md lacks it.
- **Files:** `AGENTS.md`
- **Note:** Pure wording; copy the command from browser-core.md so the two don't drift.

## 2. tt-35

- **What:** The Layout list in AGENTS.md has no entry that leads from `stryker.config.mjs` and `.cargo/mutants.toml` to the mutation testing page, so someone changing those files isn't told to read it first.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** AGENTS.md names mutation testing only at :84 (cargo-mutants in flake.lock) and :116 (Checks: "Mutation testing, on demand only: ... → `mutation-testing.md`"); the Layout section names neither config file (grep for stryker and mutants in AGENTS.md).
- **Files:** `AGENTS.md`
- **Note:** The review report settles its own finding by this line (docs/audits/2026-12-21-review-branch-mutation-testing.md:30). The Checks line already has an arrow; only the Layout entry is missing.

## 3. ft-9b

- **What:** AGENTS.md still warns that the 'writeDeps … byte for byte' test fails in a Windows checkout with core.autocrlf=true. Both files are forced to LF since 2026-12-20 and the run's own last test run on Windows no longer shows the failure, so the sentence is out of date and should go.
- **Source:** `docs/features/tidy-prompt-audit/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** AGENTS.md:143-145 still reads '`writeDeps … byte for byte` fails there too (CRLF working copy against LF output, also on `main`): the machine, not your change.' The sentence was written from a measurement of 2026-12-18 and merged with 192bbf77 (#269, 2026-12-21), one day after 97506e05 (#260) added `plugins/flows/plugin.json text eol=lf` (.gitattributes:2). The same run measured after merging origin/main: `npm test` 482 pass, 2 fail, both symlink `EPERM` (docs/features/tidy-prompt-audit/flow.md:252-254).
- **Files:** `AGENTS.md`
- **Note:** Remove only the writeDeps sentence. The first half of the same bullet (`npm ci` rewrites tools/harness-compiler/src/cli.ts to LF) is another matter and was not checked here; .gitattributes has a line for `tools/harness-compiler/src/runtime/**` but none for cli.ts. CLAUDE.md includes AGENTS.md, so there is no second copy.

## 4. hc-12

- **What:** AGENTS.md should say in one line where a new conductor has to be listed by hand. Only the generated skill tree in the flows README is checked; the other places go stale without any check noticing.
- **Source:** `docs/history.md`
- **Kind and size:** docs, tiny
- **Seen:** AGENTS.md has no such line: its Layout entry for plugins/flows/ (AGENTS.md:15-16) only points to steps and flows.md, and `git grep -i 'new conductor|adding a conductor'` over AGENTS.md, docs/components, README.md and plugins/flows/README.md finds nothing. The hand-kept places today: plugins/flows/README.md:3-6 (intro) and 9-24 (table row), GLOSSARY.md:136-141 (**Conductor**), docs/components/flows.md:5 and 21 (which conductors have no steps or `uses:`), README.md:238, and for a stop /factory may answer the stop table (docs/components/flows.md:284: 'no check notices'). The only check is the uses tree: scripts/check-repo.mjs:119-121.
- **Files:** `AGENTS.md`, `docs/components/flows.md`
- **Note:** AGENTS.md is read into every session, so keep it to one line that points to a short list in docs/components/flows.md. Places that need an entry only sometimes: .github/skill-scanner.yaml (a scanner suppression), tools/harness-compiler/src/lint-allowlist.json (a harness-specific word), plugins/flows/skills/factory (the flows a worker may run). Do it before or with hc-1, which adds a conductor.

## 5. hs-36

- **What:** Two solution notes about the Azure server give its code under `crates/ado-mcp/`; the folder is `tools/ado-mcp/`.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/solutions/ado-mcp-test-runs-per-result-file.md:9 '`crates/ado-mcp/src/pipeline.rs:404`' and docs/solutions/ado-wiki-search-path-vs-page-path.md:8 '`crates/ado-mcp/src/search.rs:160`'. These are the only `crates/` paths left under docs/solutions.
- **Files:** `docs/solutions/ado-mcp-test-runs-per-result-file.md`, `docs/solutions/ado-wiki-search-path-vs-page-path.md`
- **Note:** The line numbers in both notes still match today (tools/ado-mcp/src/pipeline.rs:404 `latest_attempts`, :377 `job_attempt`; tools/ado-mcp/src/search.rs:160 `page_path`); only the folder is wrong.

## 6. hs-37a

- **What:** The decision record about web-mcp's single browser window lists what runs as a tab of it (engines, `browser` sessions, the fetch fallback) but leaves out `rows`, which opens its pages as a tab of that window too.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/adr/0007-one-browser-window.md:8-9 'Every engine, `browser` session and fetch fallback is a tab of that Chrome' and :35 'The `browser` tool and the fetch fallback need the window too': neither names `rows`. The other docs already have it: docs/components/web-mcp.md:21 '`rows` opens its pages as a tab of that window too', plugins/shared/web-mcp/README.md:148 '`search`, `browser`, `rows` and the fetch fallback all need it'.
- **Files:** `docs/adr/0007-one-browser-window.md`
- **Note:** Files corrected: the first list also named docs/components/web-mcp.md, but that page already says it (line 21), so only the decision record changes. Two places in the record: the sentence at lines 8-9 and the consequence at line 35.

## 7. hs-37b

- **What:** The decision record about not announcing automation in web-mcp's browser has small gaps against today's code. The parked line names none for this record; comparing it with the code shows one: it says a blocked engine rests for 30 minutes, but the rest now depends on the kind of block.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/adr/0009-no-automation-flag.md:34-35 'an engine that blocks anyway rests for 30 minutes'. tools/web/web-mcp/src/search.rs:561-568 `rest_length`: 1 min (interstitial), 10 min (proof of work), 30 min (captcha, consent), 2 h (refused). The rest of the record (the launch switch, no user agent override, `--version` only to check that Chrome for Testing starts: tools/web/browser-core/src/profile.rs:463-473) matches.
- **Files:** `docs/adr/0009-no-automation-flag.md`
- **Note:** The source does not say which gap it meant for 0009, so this is my reading; ask the user only if a wider review is wanted. The record's last line ('Windows is not measured … the user runs the checks there once after release') is a check only the user can do on a Windows machine; it is not part of this parked line.

## 8. hs-37c

- **What:** The decision record about building the packages only for releases has small gaps against today. The parked line names none for this record; comparing shows two: it gives the marketplace command with the repository's old name, and it describes releases as cut by hand, which release-please replaced.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/adr/0010-release-only-distributions.md:51 '`/plugin marketplace add deadmade/dead-claude-skills@release`' against README.md:16 and package.json:5 (`deadmade/dead-agent-skills`). :13 '`main` keeps the last version cut by hand' and :40 'a release cut by hand is committed on `main`' against docs/adr/0022-releases-come-from-a-release-pull-request.md:5; the 'Amended by' lines at :3-8 name 0018, 0023 and 0027 but not 0022. The jobs it names (`publish`, `release-branch`) still exist: .github/workflows/release.yml:54, :128.
- **Files:** `docs/adr/0010-release-only-distributions.md`
- **Note:** As for hs-37b, the source gives no list for this record. Commit 6000826d already added the ADR 0027 amendment, so the Codex part is covered; an 'Amended by ADR 0022' line plus the corrected repository name is all that is left by my comparison.

## 9. ff-8

- **What:** docs/history.md should get a line for the run later-flow-fixes, with the result of its review comparison (Claude Code's built-in review found 24 of 32 known bugs, the flow's own brief 13 on sonnet and 18 on opus, the project's own rewrite 17), at the time the run's folder is removed. The source adds 'the runs before it keep theirs too'; history.md has no line for any run that ended after 2026-12-19.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** docs, small
- **Seen:** docs/history.md:21: the newest row is 2026-12-19 (tutor); no row names later-flow-fixes and the file holds neither '24 of 32' nor the word 'built-in' (grep, 0 hits). The numbers are in docs/features/later-flow-fixes/trial.md:50 and :95. Thirteen folders under docs/features/ have `phase: done` and no history row: audit-prompting, diagrams-one-place, direct-script-tests, faster-tests, flow-factory-2, general-evaluate, later-flow-fixes, mutation-testing, other-harnesses, shared-theme, smaller-flows, task-factory, tidy-prompt-audit.
- **Files:** `docs/history.md`, `docs/features/later-flow-fixes/`
- **Note:** docs/components/flows.md is not part of this: the run decided that no comparison numbers go there (flow.md:164-165, plan review point 8). Trap: the folder may only go once its other parked lines are done or copied elsewhere, because the nine 'Found nearby' rows (ff-5a to ff-5i) exist only in docs/features/later-flow-fixes/grounding/repeats-and-rules.md. Only docs/audits/ links into the folder, which AGENTS.md's rule and /tidy's `remove` don't count as a link. Lines for the other twelve finished runs are the same kind of work and make it medium; docs/features/flow-factory-2/research.md must stay, ADR 0025 cites it.

## 10. ff-1b

- **What:** The research run says under Learned that it wrote a solutions note about the full disk (how the emptied run file was restored and how to spot a full disk sooner). That note was never committed, so docs/solutions/ lacks it.
- **Source:** `docs/features/flow-factory-2/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/features/flow-factory-2/flow.md:521-522 names `docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md`; the file is not in docs/solutions/ (listing read) and no branch has it. Its full text is still in this repository's git objects: `git show fe297950:docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md` prints it (Seen, Cause, Fix, Spot it next time). 178 T3 checkpoint commits under refs/t3/orchestration-v2/checkpoints/ hold the same blob 13adb4a8, so there is one version only.
- **Files:** `docs/solutions/a-full-disk-empties-the-file-a-script-was-rewriting.md`
- **Note:** Nothing has to be rewritten: restore the file from commit fe297950 (a local T3 checkpoint ref, not on the remote, so do it on this machine) and format it. Not a parked line itself; it belongs to the incident of the first parked line (ff-1a).

## 11. hv-17

- **What:** `pipeline_view` prints 'N passed, N failed, N skipped' for a run's tests. It takes the failed number from the server's count of failures nobody has analysed yet, and counts everything else that did not pass as skipped. A failure that someone already analysed would therefore show as skipped, and its details would not be listed.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/ado-mcp/src/pipeline.rs:428-432: `let (p, f) = (n(r.passed_tests), n(r.unanalyzed_tests)); ... skipped += n(r.total_tests).saturating_sub(p + f);`; :496 failed results are fetched only for runs with `r.unanalyzed_tests.unwrap_or(0) > 0`. The fixtures and tests use only `unanalyzedTests` (tools/ado-mcp/tests/fixtures/test-runs.json:40, :89; tools/ado-mcp/tests/pipeline.rs:233, :316).
- **Files:** `tools/ado-mcp/src/pipeline.rs`, `tools/ado-mcp/tests/pipeline.rs`, `tools/ado-mcp/tests/fixtures/test-runs.json`, `docs/features/ado-mcp/smoke.md`
- **Note:** The old review rated the effect 'plausible', never seen on a server. The crate's `TestRun` model has `run_statistics: Vec<RunStatistic>` (outcome and count; azure_devops_rust_api 0.39.1, src/test/models.rs:9917), and the list call already asks for run details (pipeline.rs:481), so failed and skipped can be summed by outcome with the present count as fallback when the list is empty. Whether Server 2022.2 fills `runStatistics` in the list answer is only visible in the check at work (hv-16a); smoke.md's test-result step should ask for it. `RunStatistic` may hold closed enums: one unknown value fails the whole answer (mcp-azure.md:26-28), so read it defensively.

## 12. tt-27

- **What:** The integration tests of the Azure DevOps server (ado-mcp) create `ado-mcp-it-*` folders in the temp directory and never delete them; a mutation run left 1385 of them.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** test, small
- **Seen:** tools/ado-mcp/tests/common/mod.rs:218-228 `tempdir()` creates `ado-mcp-it-<pid>-<n>` under `std::env::temp_dir()` and returns a plain PathBuf; nothing removes it afterwards (the only `remove_dir_all` at :225 clears a leftover of the same name before creating). Callers: mod.rs:249 (`clone_of`), mod.rs:275 (`ado`, the project folder of every started server), tools/ado-mcp/tests/ctx.rs:132, tools/ado-mcp/tests/api.rs:209 and :233. docs/components/mutation-testing.md:90-91 still tells the reader to delete them by hand ("ado-mcp's tests also leave `ado-mcp-it-*` folders there").
- **Files:** `tools/ado-mcp/tests/common/mod.rs`, `tools/ado-mcp/tests/ctx.rs`, `tools/ado-mcp/tests/api.rs`, `docs/components/mutation-testing.md`
- **Note:** Only the files changed: the first list lacked docs/components/mutation-testing.md, whose lines 90-91 describe the leftover folders and become untrue once the tests clean up. No `tempfile` crate is in the workspace (no hit in any Cargo.toml); using it would add a dev-dependency in the root Cargo.toml's [workspace.dependencies] and must pass `cargo deny check`. A guard that deletes on Drop in tests/common/mod.rs avoids that. `Mcp.project` (mod.rs:262) is a public PathBuf the tests read, so the folder must live as long as the server.

## 13. hv-m1

- **What:** The checklist for the check at work (`docs/features/ado-mcp/smoke.md`) is not ready for what the parked line wants from it. It has no step that yields the shape of a test run's `pipelineReference`, so the invented test data could not be replaced afterwards; it never calls the `project_list` tool; and it has no place for the result. Bring it up to date before the user goes through it.
- **Source:** `docs/history.md`
- **Kind and size:** docs, small
- **Seen:** docs/features/ado-mcp/smoke.md:123-137 ('pipeline_view test results') asks for the `tests:` line, the counts against the web UI and, for a rerun job, 'whether the first attempt's failures were left out': a yes or no, not the reference's keys. The file names `pipelineReference` nowhere, in no version in git (84f4233c, 9a189265, 051048c5). Yet docs/solutions/ado-mcp-test-runs-per-result-file.md:12-14 says the checklist 'asks for a live run's reference keys', and the old notes left 'a run's `pipelineReference` shape (the 7.1 sample has none)' to it (`git show 84f4233c:docs/features/ado-mcp-next/flow.md`, lines 246-248). `project_list` is a tool (tools/ado-mcp/src/tools.rs:289; plugins/opt-in/mcp/mcp-azure/README.md:41) and is absent from smoke.md, which uses the other 25 tools. smoke.md:31-46 already shows the pattern to copy: a PowerShell snippet that reads the PAT hidden and prints names only.
- **Files:** `docs/features/ado-mcp/smoke.md`, `docs/solutions/ado-mcp-test-runs-per-result-file.md`
- **Note:** This is the part of the Azure DevOps row (hv-16a, hv-16b) that an agent can do here, split off; it is not a row of its own in the table. Do it before asking the user to run the checklist. The new step must print key names and nesting only, never values (smoke.md:6-7), for example a snippet like the one in section 2 against `_apis/test/runs?buildUri=…&includeRunDetails=true`. Worth adding in the same pass: a `project_list` call in section 2 or 4; a run with a failure that someone already analysed, which is the only live proof for hv-17; and a short 'Result' section or a named place where the pasted lines get recorded. The labels D1, D4 and D8 in the checklist point into docs/features/ado-mcp/flow.md, which still exists. Nothing here can be tested locally: no server is reachable.
