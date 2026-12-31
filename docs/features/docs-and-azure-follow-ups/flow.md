---
flow: feature
phase: done
now: 'Done: PR handed over for docs-and-azure-follow-ups.'
---

# Docs and Azure follow-ups: flow

## Request

The user's words for the whole batch: "Hey, could we please tacke all the parking lot stuff we havent done yet?"

This run's part is the 13 items in [items.md](items.md): all of them, and nothing that is not in it. The cut into this task
and the plain wording of each item are the supervisor's.

/factory started this run.

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (Design section and five tasks)
- ADRs:
- Glossary:

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2026-12-26, Reopened 2026-12-26: the plan review changes D1, the Files (two Azure
  documents, `REVIEW.md`, with a wiring map row each), a label of the Flow and three criteria of the spec (D7 to D11), 2026-12-31,
  Reopened 2026-12-31: the supervisor's check of the plan changes D3, two criteria and a non-goal of the spec, three wiring
  map rows, and adds D12 and D13, 2026-12-31
- Gate 2, plan approved: 2026-12-31, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2026-12-31, by the supervisor (review-code/findings); how to
  settle finding 1 after its second failed fix by the user
- Gate 4, decisions approved: 2026-12-31, by the supervisor (decide/decisions, decide/parking-lot); the checklist's rule and its two
  older sentences by the user, who also accepted that the Windows tests don't run here
- Gate 5, pull request approved: 2027-01-01, by the supervisor (close/pr-text, close/closing-commit, close/menu)

## Skipped

<!-- Phases the user chose to skip, and why. -->

- The Windows tests (the `windows-latest` jobs of `test.yml` and `crates.yml`): they can't run on this machine; the pull request's own
  checks run them. Accepted by the user, 2026-12-31 ("1 accept").
- opencode in `npm run check:harnesses`: skipped before the rebase (not on PATH), run after it: green.

## Grounding

Read on 2026-12-26 at 9be6ff9a (the item list was made at 79cf1918; the two commits since touch none of the 13 places).
Every item is still open. Read by this session itself, without a separate explorer.

- **Item 3** (measured): in a clone with `core.autocrlf=true` the `writeDeps` test passes, so the warning is out of date.
- **Item 11:** `test_lines` (`tools/ado-mcp/src/pipeline.rs:424`) takes failed from `unanalyzedTests` and calls the rest skipped;
  `test_results` (`:470`) reads failed tests only of runs with `unanalyzedTests` above 0 (`:496`).
- **Item 11, not in the list:** the documented answer of the list call has no `runStatistics`, also with details. Reading only
  that array may change nothing on the real server. Statistics per test run is a documented call of its own, and the crate has it.
- **Item 12:** most tests make the clone in a helper that returns only the server, so a folder that deletes itself at the end of
  that helper would be gone while the server still needs it. The server's test handle has to own it. No test reads
  `Mcp.project`, unlike the list says.
- **Item 9:** three parked items of tasks that haven't started (build-flow, other-flows) name a file in the run folder
  later-flow-fixes as their source.
- **Base moved** (2026-12-26): the branch had no commit, so it was fast-forwarded from 9be6ff9a to origin/main at 1bb5d91a (#294,
  #298, #299), by the stop table's fixed answer for `start/base-moved`. Those merges rewrote every row of the ideas table.
- **Measured on 1bb5d91a:** 263 tests of ado-mcp pass, and one run leaves 347 `ado-mcp-it-*` folders. The checklist's script
  printed only names in PowerShell 7.6 against a fake server; Windows PowerShell 5.1 wasn't tried.
- **Finished ideas:** `docs/history.md` lists items 4 and 11 under "Ideas that still apply"; the other tasks of this batch take
  their own rows out when done.

## Prior art

[prior-art.md](prior-art.md), only for item 11; the other items have no outside counterpart. Source check: 24 confirmed, 1 not
supported (corrected), 0 couldn't open. Four ways: `unanalyzedTests` as failed (what we do), subtracting from the total,
`runStatistics` of the list with a fallback, the Statistics call per test run (Microsoft's own agent). That
`unanalyzedTests` drops after analysis is said by two code comments of other projects, never by Microsoft.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

**Checks** (2026-12-31, first at 735f7b49 and again with the review's fixes on top, with this run's folder and the review's report untracked; all measured): `npm test` green (repository checks, 772 Node tests, 3 of them skipped, 864 Rust tests with 1 skipped), `npm run typecheck`, clippy over the workspace, `cargo fmt --check` and `cargo deny
check` green, `npm run check:harnesses` green for Codex and Antigravity, opencode skipped (not on PATH). `npm run scan-skills` not run:
no skill changed.

**Checks after the rebase** onto origin/main at 03aff474 (no conflict; run on 7aadb36a on 2026-12-31, all measured): the repository checks, 780
Node tests, 3 of them skipped, 882 Rust tests, `npm run typecheck`, clippy over the workspace, `cargo fmt --check`, `cargo deny check` and
`npm run check:harnesses` for Codex, opencode and Antigravity: all green.

## Options

### Where the number of failed tests comes from

Picked: ask the server only when tests are unexplained. User: 2026-12-26 ("take recomendations!"), my recommendation.

- **Ask when unexplained:** one more request by outcome for a test run with tests that neither passed nor count as failed.
- **Only read the list** (the smallest): no extra request, but the documented answer doesn't contain the outcomes.

Rejected without asking: subtracting from the total, since it can't tell failed from skipped.

### The history page

Picked: one line for later-flow-fixes, its folder stays. User: 2026-12-26 (the same message), my recommendation.

- **One line, delete the folder:** three parked items of tasks that haven't started point into it.
- **Lines for all 13 finished runs:** about twelve more summaries.

### The other eleven items

Picked: as listed in the question. User: 2026-12-26 (the same message), my recommendation.

### Flaky tests

Picked: a failed test marked as flaky counts as failed and is listed. User: 2026-12-26 ("apply recomended"), my recommendation.

- **Leave it out**, as Microsoft's agent does: it would show among the skipped ones.

### The results of the check at work

Picked: a Result section at the end of the checklist. User: 2026-12-26 (the same message), my recommendation.

- **In the history page:** no place for the details of single steps.

## Plan review

### Plan review round 1 (2026-12-26)

Four reviewers: correctness (fable) 7, fit (opus) 4, simpler (sonnet) 1, naming (sonnet) 5. None blocking, none dropped; the
wrong path in the conductor list (correctness 7) belongs to fit 1. The correctness reviewer built Task 1 in a scratch copy:
the named tests failed first, then all 268 passed (measured).

Should-fix:

1. The checklist's script says `runStatistics filled: False` when it found no test run, looks at the first test run only, and
   on a refused request prints the server's text, which can name you (measured) → recommended: say how many test runs came,
   take the first with a reference, print only the status number.
2. The check that a failing test deletes its folder picks a test whose server has ended before it fails, so it proves nothing
   (measured) → recommended: a test that still holds its server.
3. The crate reads the flaky mark as one of two fixed words; any other spelling loses the whole answer (measured)
   → recommended: read outcome and count into a small struct of our own, as the server does elsewhere.
4. The list of places for a new conductor misses six and says no check notices, though two checks do (measured for one)
   → recommended: complete it, with the condition for each, and say which fail a check.
5. "Unexplained" reads like "not analysed yet", nearly the opposite (naming) → recommended: other words in the test's name
   and on the flow's arrow.

Changes something approved at Gate 1:

6. Using the outcomes the list may already send is a second way for a case nobody has seen (simpler) → recommended: drop it,
   which changes D1. The checklist's script tells whether it is worth adding.
7. The plugin's README doesn't say what counts as failed (fit) → recommended: half a sentence, one more file.
8. An empty answer about the outcomes gives no line (measured) → recommended: the same kind of line as for a failed request.

Consider:

9. One request after another can take long with many test runs → recommended: leave it, and let the checklist ask how long it
   took.
10. No test for both failures at once → recommended: add it.
11. The history page's list of runs that still have files here → recommended: name later-flow-fixes there.
12. Three names and one heading (naming 2 to 5) → recommended: take them.

Decided 2026-12-26, all by the user ("Do the recommended pls", "Yes"): all twelve. With 1, 3 and 5 the user approved three changed
lines: spec R2's first criterion, the flow's label, and `docs/components/mcp-azure.md` as one more file. The supervisor's own check
(three readers, each challenged) added what the corrections need to be right; it is worked in. New from it and still the
user's: one line in `REVIEW.md` (D11), shown at the reopened Gate 1.

The corrected script was tried in PowerShell 7.6 with five kinds of answers in one session: no value, no server text, nothing left
over from the answer before (measured). Windows PowerShell 5.1 wasn't tried.

**Fix check** (one fresh agent, 2026-12-26): all 13 points pass, the new tests' numbers worked out by hand. One new problem,
fixed the same day and not checked again: the script's check said "one session" but its command would have started one for
each case. Three nits fixed: the README sentence, a prefix, three missing rows in the wiring map.

**The supervisor's check at Gate 2** (2026-12-31, four readers, each challenged; 27 minor points, 7 additions, none blocking).
Several name the same thing. Worked into the tasks:

- Task 1: a real check that an older attempt gets no request (REQ-2, CHK-2, BLK-3); tests for outcomes in another case, asking
  on after an empty answer, the larger of two counts, a 404, and a failure after an answer (CHK-3, CHK-added-2, BLK-2); what to do
  about clippy's limit (CHK-1, BLK-1); `check:harnesses` (CHK-7, BLK-9).
- Task 2: the compiler cache (BLK-added-1), the failing test's command (CHK-added-1), files staged by name (SCO-9).
- Task 3: no analysing of a real test (BLK-8, SCO-added-1); a run with skipped tests and its number of test runs (REQ-added-2,
  BLK-5); waiting times in the Result sentence (SCO-7); stderr counts as output (CHK-6, refuted, but it costs three words); Enter
  once more (BLK-7).
- Task 4: four corrections of the list (SCO-3, SCO-4, SCO-5).
- Tasks 1, 3, 4 and 5: a check for each document edit that had none (CHK-4, CHK-5, BLK-5).
- This file: the Gate 1 line (SCO-8); the older script (BLK-6) under **Parking lot**.

Asked at the reopened Gate 1, since a line of the spec or the Design section settles them: the script's fixed lines and an
answer that is no list (SCO-1, BLK-added-2), real and today's counts side by side (BLK-2), the flaky mark inside the list
(REQ-1, SCO-2, BLK-4), the non-goal's wording (SCO-6), two wiring map rows (REQ-added-1, SCO-7).

Decided 2026-12-31 by the user ("pls apply your recomendations!"): all five as recommended.

Not taken: a test for an empty answer followed by a failed one (part of CHK-added-2): both rules have a test of their own.

The script as it stands now was tried again on 2026-12-31 in PowerShell 7.6, seven kinds of answers in one session: the expected lines, no
value, no server text (measured).

## Tasks

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

Task 1: base b9c1e1390f8ed0003d5727a5ccd84a5cbfae417b, files clean
Task 2: base 75bfb987644b3791a3c9789ba1083a0be20cd2bb, files clean
Task 3: base 8db71d2b3d8a0261a6d1b2e3f502b53b32927964, files clean
Task 4: base de2328d47e325e48026a9ae6708a6889bfc2ef80, files clean
Task 5: base 41c87518641d9a71f6d221d2fd7f93dfcaa82bec, files clean
Fix 1: base e5022528c4d5fa980d88fc55779f82a477ed3c5a, files clean
Fix 2: base e5022528c4d5fa980d88fc55779f82a477ed3c5a, files clean
Fix 3: base e5022528c4d5fa980d88fc55779f82a477ed3c5a, files clean
Fix 4: base e5022528c4d5fa980d88fc55779f82a477ed3c5a, files clean
Fix 5: base e5022528c4d5fa980d88fc55779f82a477ed3c5a, files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

All confirmed 2026-12-31 by the supervisor (decide/decisions), the last one reopened by the user, see **Deviations**.

- 2026-12-31, Task 3: the checklist's script also runs for the second run, not only on a rerun run, and the analysed failure is looked
  for in a run with at most 20 failed tests — the plan asked for a number only the optional script prints, and the tool lists 20
  tests at most — two sentences to take back.
- 2026-12-31, Task 3: the text says "may send no extra request" where the plan said that only skipped tests cost extra ones — an analysed
  failure costs one too — nothing.
- 2026-12-31, Task 5: the history row differs from the plan's text in two places: 17 of 32 was our own text with the built-in's method, no
  rewrite of our brief (spec R6 has the same word), and the built-in review runs only in Claude Code and where it can — both were false
  as planned — one sentence to change back.
- 2026-12-31, final review: the checklist asks for a release newer than 0.7.0 and for the installed version — 0.7.0 still counts the old
  way, so the check would test the wrong version — two lines to take back.
- 2026-12-31, final review: the plugin README's sentence names the analysed failure itself — the plan's words read as if only aborted
  tests were meant — one sentence.
- 2026-12-31, final review: the restored note about the full disk keeps the folder names it had — the approved plan says "unchanged", and
  it names no person — one line to reword.
- 2026-12-31, final review: what its reviewer set aside stays as it is — each point is decided (D13), parked, or answered only by the
  check at work — nothing.
- 2026-12-31, review: beyond the wording the user picked, the checklist's rule also lets stay what a step asks for (a missing field's
  name, an unknown enum value, a change type, a standard link type) and the reason for a network error without names, and gives
  the public repository as its reason — without them the checklist's own questions couldn't be answered — half a sentence.
  Reopened 2026-12-31 by the user: see **Deviations**.

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

All follow-ups, by the supervisor (decide/parking-lot), 2026-12-31.

- `docs/features/ado-mcp/smoke.md`, section 2's script (older than this change): on a refused request it prints the server's text,
  which can name you, and in a console that takes a paste line by line the token prompt swallows the next line. Wrap it in
  `& { … }` like the other one and print only the status number.
- `docs/features/ado-mcp/smoke.md`, the work item links step: it doesn't say which link names are standard; one an administrator added
  prints under the company's name for it (`tools/ado-mcp/src/wi.rs`).
- `docs/features/ado-mcp/smoke.md`, section 2's version error, section 5's line naming the API version and step 9's
  `lastMergeSourceCommit`: they need to know what a refusal named, but the rule blanks the server's words. A clause such as "say in your
  own words whether it named the API version or a field" would keep the answer.
- `docs/features/ado-mcp/smoke.md`, section 2's script: the step doesn't say what to paste for a refused request.
- `docs/features/ado-mcp/smoke.md`, section 5: a third kind of `unexpected answer from the server` line, `invalid type: string "…"`, quotes
  the server's value; the step names only the two allowed kinds.
- `docs/history.md`, the idea about `smoke.md`: it still asks to replace the invented test data with a real answer, which must not
  hold work data either.
- `docs/solutions/ado-mcp-test-runs-per-result-file.md` and `ado-wiki-search-path-vs-page-path.md` (review finding 6): they cite commits
  that aren't in this repository; `84f4233c` (#96) holds both fixes. Two more notes do the same
  (`claude-p-safe-mode-loads-no-plugin-skills.md`, `a-spawnsync-timeout-never-ends-an-interactive-shell.md`).
- `tools/ado-mcp/src/remote.rs`, test `branch_of_temp_repo` (review finding 7): leaves its folder behind when it fails.

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### The checklist's rule let more stay than the user had picked

Status: decided 2026-12-31: "pls apply your recomendations!", by the user: correct it before the commits.

The user had picked: "Write down only the tool's own fixed words, numbers, dates, waiting times, the plugin's version, status and
error codes, and the field names the script prints. Replace everything else with `…`: every name, address, path, title, comment, log or
file text, and whatever the server itself says. So `can't reach tfs.company: timed out` becomes `can't reach …: timed out`. Never paste
raw JSON. When in doubt, describe it in your own words."

How the final text differs, and why:

- a first sentence that the file is in a public repository, and "paste back and write down": the steps say "paste back";
- "the reason for a network or certificate error without any name or address in it": the example keeps it;
- "field and resource names the scripts print": section 2's table asks for resource names;
- "only where a step asks for it: the field named in a `missing field` line, the value named in an `unknown variant` line, a change
  type, a standard link type": sections 4 and 5 ask for them. An open wording ("what a step itself asks for") is what the user had closed;
- "operation timed out": the tool's real wording;
- a last sentence that each step ends with what to paste back, always by this rule.

With it, by the same answer: sections 4 and 5 and the search step point to the rule, section 6 no longer says that its lines hold only the
scratch titles, and the new script's step says when to type the token.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                   | plan task | file:line                                                                             | test                                                                                                                                                                                                                                                                  |
| -------------------------------------- | --------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1, R1 test counts say how tests ended | 1         | `tools/ado-mcp/src/pipeline.rs`, `test_results` and `test_lines`; the plugin's README | `every_failed_outcome_counts_and_is_listed`, `statistics_only_when_tests_are_unaccounted_for`, `empty_statistics_keep_the_list_counts`, `failed_statistics_keep_the_list_counts`, `failed_statistics_and_results_give_two_lines`, `retried_job_counts_latest_attempt` |
| G2, R2 one pass through the checklist  | 3         | `docs/features/ado-mcp/smoke.md`, sections 1, 2, 5 and Result                         | the script against a local server in PowerShell 7.6; every tool's name found                                                                                                                                                                                          |
| G3, R3 no temp folders left            | 2         | `tools/ado-mcp/tests/common/mod.rs`, `TempDir` and `Mcp`                              | 357 folders before, 0 after; 0 after a test that fails                                                                                                                                                                                                                |
| G4, R4 AGENTS.md                       | 4         | `AGENTS.md`, `REVIEW.md`, `docs/components/flows.md` (A new conductor)                | searches; browser-core's 39 tests after the smaller build                                                                                                                                                                                                             |
| G4, R5 records and notes               | 5         | ADR 0007, 0009, 0010; three solution notes                                            | searches; the restored note equals `fe297950`                                                                                                                                                                                                                         |
| R6 the history line                    | 5         | `docs/history.md`                                                                     | its numbers against `trial.md` at 70e34a2a                                                                                                                                                                                                                            |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: 1 to fix before merge (seven findings, five settled by a recorded decision; verified).
Report: [2026-12-31-review-docs-and-azure-follow-ups.md](../../audits/2026-12-31-review-docs-and-azure-follow-ups.md)

Claims left unchecked by its docs lens: that 0.7.0 counts an analysed failure as skipped (needs the real server), that the script never
prints a value, the build of only `fake-agent-browser` and the repository checks' red state before `flows-uses.mjs` has run (all three
read; the first two were tried by this run), the later-flow-fixes outcome sentence, and the restored note's sizes and steps.
No extra pass over them, by the supervisor (review-code/extra-passes).

Picks 2026-12-31, by the supervisor (review-code/findings): 1, 2 (the script this change added), 3, 4 and 5; 6, 7 and the older
script are follow-ups. Fixed the same day, each checked by a fresh agent. Fix 1 failed its check twice, as a list of what to blank out
always missed something. User, 2026-12-31 ("1 what may stay"): the rule now says what may stay. Its first wording failed once more (an example
that wasn't the tool's wording, answers the steps need); the corrected one passed. The user then had it closed to
four named exceptions (**Deviations**); a fresh agent passed that final text and found one older step asking for link names
without a limit, corrected as it proposed and not checked again.
Fix 2 was tried in a real PowerShell 7.6 console without paste support: wrapped, the prompt gets the typed token; before, it took
the next script line (measured). Fix 3: without the `break` the test fails (measured).

## Learned

<!-- What /learn kept, and where. -->

Nothing worth keeping: what cost a turn here is fixed in the files themselves.

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: not checked: the Windows tests; clean: no (the checklist's rule needed more than one round of fixes after the review). By
Decide's rules, 2026-12-31.
