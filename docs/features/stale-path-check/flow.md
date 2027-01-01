---
flow: feature
phase: done
now: 'Done: PR handed over for stale-path-check.'
---

# Stale path check: flow

## Request

`/flows:design-feature stale-path-check: do the parked follow-up for a repository check that fails when a document names
a file that does not exist.` The user's own words for the whole batch: "Hey, could we please tacke all the parking lot
stuff we havent done yet?" This run's part is the 1 item in [items.md](items.md): all of it, and nothing that is not in
it. The cut into this task and the plain wording of the item are the supervisor's.

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The run may start subagents. It never pushes and never opens a pull request: both go to the supervisor. The final
review's base is `git merge-base origin/main HEAD`. Edits to `docs/components/flows.md` and `AGENTS.md` stay as small as
the item needs, because two open branches change them. No cargo build; one build or `npm test` at a time.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (1 task)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2027-01-01. Reopened 2027-01-01: the plan review changed D1, D6, D7 and added one non-goal (names without a file ending). Approved again: 2027-01-01. Reopened 2027-01-01: seven Design lines followed from that: the wiring-map rows of `sync.yml:78`, `docs/components/flows.md` and `AGENTS.md`, the flow's label "Files here" and its stage 3, the Files note of `pathProblems`, and the seam line "Which files git tracks". Approved again: 2027-01-01
- Gate 2, plan approved: 2027-01-01, execution: subagent-driven. The plan by the user, the method and ten small corrections to the steps by the supervisor (design-feature/gate-2)
- Gate 3, /review-code's findings: 2027-01-01, by the supervisor (review-code/findings, review-code/extra-passes): 1 to 9, 11 and 12; 10 left
- Gate 4, decisions approved: 2027-01-01, by the supervisor (decide/decisions, decide/parking-lot); the skipped checks by the user
- Gate 5, pull request approved: 2027-01-01, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

- The review's risk lens: no migration, public interface, wire format, config or hot path in the diff. Accepted by the user, 2027-01-01.
- The tests on Windows: no Windows machine here. The pull request's own required check runs them. Accepted by the user,
  2027-01-01 (`User: 1 yes`).

## Grounding

Read at 436beb8a by the main session (no `how` subagent: three small scripts, read whole). Measured on 2027-01-01 with
read-only probes that are not kept:

1. **Where a check goes.** `scripts/check-repo.mjs:74-92` already lists the tracked files with `git ls-files` for
   `layoutProblems` and collects problem lines; `npm test` and the required checks on Linux and Windows run it. The commit
   hook runs it only when code changes (`flake.nix`, `files =`), so a commit of documents alone is first caught by
   `npm test` or the pull request.
2. **Today's hits, written as full paths from the root: 7**, as the item says. Five are right, only written from their
   plugin's folder: `scripts/glance.mjs` (`AGENTS.md:144`), `scripts/snapshot.mjs` (`docs/components/flows.md:87`, `:149`),
   `scripts/prompts.mjs` (`:253`) and `scripts/gate-page.mjs:25` (`windows-ci-test-fails-on-crlf-fixtures.md:9`). Two are
   stale: `tools/installer/install.mjs` and `tools/evals/doc-vs-code/run.mjs` (two solutions pages). My first probe missed
   two of the five, and the options message said three; the plan's fix check found it. It changes no decision: the chosen
   rule passes all five.
3. **Most documents use short paths** (`core/tools.ts`, `steps/run-rules.toml`), and a rule that reads only full paths
   does not see them.
4. **Replay over every release tag.** The case behind the parked line, `crates/web-mcp/src/profile.rs`, starts with a
   folder that no longer exists, so a rule "starts with one of today's top folders" misses it, and the three
   `crates/ado-mcp/...` pages beside it. A rule "a file path must be the end of a tracked file's path" finds all four.
5. **Both rules together:** 403 paths (the first probe said 386; 402 with the corrected rule) checked in 81 documents, 2 hits, both really stale, with a list of 11 beginnings
   left out (built folders such as `.claude-plugin/` and `lib/`, other programs' files such as `agents/openai.yaml`).
   The open branches `build-flow-follow-ups` and `rows-and-shop-follow-ups` bring no further hit.
6. **Paths inside commands** (`node scripts/x.mjs`): 26, with 2 hits that are both false. **Links** between documents: none
   is broken.

## Prior art

[prior-art.md](prior-art.md): three approaches. Link checkers (remark-validate-links, lychee) read links, not paths in
backticks. Anchored beginnings (alint, the Linux kernel's script) are predictable, but a missing beginning is silent. A
shape rule (BobLib/LHRE) takes every token that looks like a file path and accepts it when a tracked file ends with it.
Files gone on purpose: a list with reasons, a comment in the page, or whole documents left out. Source check: 44
confirmed, 1 not supported (reworded), 0 couldn't open.

## Findings

Checks, 2027-01-01, at a4516893, `git status --short`: only this run's folder. All run by the main session:

- `node scripts/test.mjs --strict repo node`: green; repo passed, Node tests 807, 804 pass, 0 fail, 3 skipped (two that
  need Windows, one that needs a broken browser's shell scripts; all there before).
- `npm run typecheck`: green. `treefmt` on the six files: nothing to change.
- The plan's closing checks: no workflow and not `check-repo.mjs` names the script; the parked row is gone; the slash is
  there. With git failing and with git listing nothing, 13 tests pass and the repository's own test skips.
- Not run, because nothing they check changed: the Rust suite, the skill scan, the harness check.

Checks after the review's fixes, 2027-01-01, by the main session, on a4516893 plus the changed `docs/components/ci.md`,
`scripts/doc-paths.mjs` and `scripts/doc-paths.test.mjs`: `node scripts/test.mjs --strict repo node` exit 0 (repo passed;
Node tests 807, 804 pass, 0 fail, the same 3 skipped); `npm run typecheck` exit 0; `treefmt` 0 files changed. These three
files are unchanged since.

Rebased onto 63b6e168 (#318), 2027-01-01, by the supervisor (start/base-moved). One conflict, in `docs/history.md`: the
four rows main deleted and the one this branch deletes all stay deleted, by the user (close/conflict). The commits
a4516893, 8d27d725 and fb871856 became 0fee8be8, 1ec73bab and c9c03427. Checks again at c9c03427, by the main session:
`node scripts/test.mjs --strict repo node` exit 0 (repo passed; Node tests 807, 804 pass, 0 fail, the same 3 skipped);
`npm run typecheck` exit 0; `treefmt` on the 12 files: 0 changed.

## Options

### Which paths the check reads

Picked: full and short paths, 2027-01-01, `User: apply your recomendations` (design-feature/questions, design-feature/approach)

- A, full paths only: the smallest version; misses the parked case, and three correct short paths must be written out.
- B, full and short paths (recommended): finds the parked case; needs a list of 11 beginnings to skip.
- C, a ready-made link checker: reads links, not paths in backticks.

### How a page names a file that is gone on purpose

Picked: by its file name alone, 2027-01-01, `User: apply your recomendations` (design-feature/questions)

- File name only (recommended): nothing to maintain.
- A mark in the page: the old path stays, one more rule to build and know.
- Leave the solved-problem notes out: misses the parked case.

## Plan review

### Round 1, 2027-01-01

Four reviewers (Correctness on opus, Fit and Naming on sonnet, Simpler on fable). Nothing blocking; two double findings
merged, none dropped.

| id  | severity   | finding                                                                                                              | recommended                                                                                          |
| --- | ---------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| F1  | should-fix | Step 7 is red as written: the page names the new script before it is staged.                                         | stage the files first                                                                                |
| F2  | should-fix | A branch name such as `docs/evaluate-review-module` is read as a missing path, against R3.                           | under a top folder, read a name without a file ending only when it closes with `/` or is a `LICENSE` |
| F3  | should-fix | origin/main moved (#316) and changed the table of `docs/history.md`.                                                 | move the branch to origin/main before the build                                                      |
| F4  | should-fix | `missingPaths` also reports unused exceptions; its neighbours are called `…Problems`.                                | `pathProblems`                                                                                       |
| F5  | consider   | A file deleted without `git add` crashes the test or passes here and fails in the pull request.                      | count only tracked files that are on disk                                                            |
| F6  | consider   | D7's reason is wrong: a mutation run's copy lies inside the checkout, and only a setting of `mutate:node` hides git. | skip when git lists no files, which covers both                                                      |
| F7  | consider   | The rule for fixture folders repeats what `vendoredPath` does.                                                       | drop it                                                                                              |
| F8  | consider   | Step 3 doesn't say that the file ending is tested with the closing `/` still there.                                  | say it                                                                                               |
| F9  | consider   | Other line forms (`:4:5`, `#L4`) are not read. No document uses one.                                                 | leave it                                                                                             |
| F10 | consider   | `rows-and-shop-follow-ups` changes the same table; its merge could bring the done row back.                          | tell the supervisor at the handover                                                                  |

Decided 2027-01-01: F1 to F6 and F8 as recommended, `User: 1 yes`. F7 declined (`User: 1 yes`, on the supervisor's
correction): dropping the rule breaks a row of the plan's own tests. F9 left. F10 goes into the handover. The details are
by the supervisor (design-feature/findings): `.github/workflows/` gets its closing `/`, the message reads "names no file",
four more test cases, the on-disk test sits in `pathProblems`. Design lines D1, D6 and D7 changed and were approved again.

Fix check, 2027-01-01 (a fresh agent on opus): F1 to F6 and F8 PASS, F7 intact. It built the rule from the plan alone: all
13 rows of the test table as expected, exactly the two notes before Step 5, nothing after Step 6. Four new `consider`
points, all corrected as facts or wording: the number of hits in the wiring map, two labels of the flow, the page's words
on branch names, one long line. No fresh-eyes round: the plan's shape did not change.

## Tasks

- Task 1: base e682005a87f117311ebfe9bb69dbf78ab8dc732f, files clean, size 189 of ~150, a4516893, review clean
- Fix 1 to 9, 11, 12: base 282d6a09a53cf2de78a3d9a7f460d5a9dcaa996b, files clean

## Rulings

- 2027-01-01, final review: its findings are all minor and got no fix wave; they wait for /review-code's gate — the picks belong there — one round later if one of them matters. Confirmed 2027-01-01, by the supervisor (decide/decisions).
- 2027-01-01, start: the branch moved from 64cf4c33 to origin/main 697b8539 (#317), by the supervisor (start/base-moved). Only line numbers in the plan changed. Measured again there: 81 documents, 408 paths, the same two notes, all 11 exceptions needed. Confirmed 2027-01-01, by the supervisor (decide/decisions).

## Parking lot

- `scripts/doc-paths.test.mjs`: the range form `:4-9` is pinned only by the repository's own test; a stale `tools/gone.mjs:4-9` in the row would pin it. Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:10`: nothing tests the two guards against a doubled backtick. Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:50`: the ending rule's `i` flag and its letter after the dot are untested. Follow-up, by the supervisor (decide/parking-lot).
- `docs/components/ci.md:99`: the page says nothing about a leading `./` and about `..`. Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:13`: an exception such as `lib/` matches only at a path's start, so a full path into a built folder needs an entry of its own (deferred minor, final review). Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:51`: a branch, repository or example that ends like a file (`mozilla/pdf.js`, `src/index.ts`) is read (deferred minor, final review). Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:10`: `file.ts:4:2` and `file.ts#L4` are not read (deferred minor, final review). Follow-up, by the supervisor (decide/parking-lot).
- `docs/components/ci.md:103`: "Links" are not read, but a path in backticks inside a link's text is; "Link targets" would be true (deferred minor, final review). Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:46`: paths in backticks inside code fences and HTML comments are read; the page doesn't say so (deferred minor, final review). Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.test.mjs:105`: a skip in the pull request's checks would be quiet; fail instead when `CI` is set (deferred minor, final review). Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:51`: a file written as a folder (`tools/installer/install.ts/`) passes (deferred minor, Task 1). Follow-up, by the supervisor (decide/parking-lot).
- `scripts/doc-paths.mjs:1`: the header comment is one character over the width (deferred minor, Task 1). Follow-up, by the supervisor (decide/parking-lot).
- `docs/components/mutation-testing.md:28`: its count of mutated files is out of date, and the new script makes it one further off. Follow-up, by the supervisor (decide/parking-lot).

## Deviations

## Walkthrough

| goal                                            | plan task | file:line                                                      | test                                                                                                                          |
| ----------------------------------------------- | --------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| G1 a moved or deleted file turns the checks red | Task 1    | `scripts/doc-paths.mjs:30`                                     | `every path in the documents names a file`, `a full path that names nothing is reported`, `a file deleted from disk is gone…` |
| G2 correct documents stay green                 | Task 1    | `scripts/doc-paths.mjs:13`, `:47`                              | `what is no path is not read`, `a line number, a range and ./ are left off`, `a path that may be missing passes, but only…`   |
| G3 a note about the past can name a gone file   | Task 1    | `docs/components/ci.md:95`, the two notes in `docs/solutions/` | `what is no path is not read` (`gone.mjs`)                                                                                    |

## Review

Verdict: 4 to fix before merge. Audit: [docs/audits/2027-01-01-review-stale-path-check.md](../../audits/2027-01-01-review-stale-path-check.md)
(12 findings, 5 settled by recorded decisions). Claims left unchecked by the docs lens: GitHub refuses a push with other
workflow files (`docs/components/ci.md:162`); `--setting-sources project,local` loads no installed plugins
(`docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:8`); the "Seen" date in
`docs/solutions/agent-browser-install-never-retried.md:3`. This branch changed none of the three claims.

Fixed 2027-01-01, in one round: 1 to 9, 11 and 12; a fresh agent checked each, all PASS. 10 stays and goes into the pull
request.

## Learned

Nothing worth keeping: the rule is in `docs/components/ci.md`, and a red run points there.

## Run verdict

Worked as a whole: not checked: the tests on Windows; clean: not checked: the tests on Windows (everything that ran is
green, and the review's findings were fixed in one round). By Decide's rules, 2027-01-01.
