---
flow: feature
phase: done
now: 'Done: PR handed over for checks-and-ci-follow-ups.'
---

# Checks and CI follow-ups: flow

## Request

`/flows:design-feature checks-and-ci-follow-ups: do the parked follow-ups of the repository checks, the workflows, the
test and mutation scripts and upstream-sync.` The user's own words for the whole batch: "Hey, could we please tacke all
the parking lot stuff we havent done yet?" This run's part is the 19 items in [items.md](items.md): all of them, and
nothing that is not in it. The cut into this task and the plain wording of each item are the supervisor's.

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The run may start subagents. It never pushes and never opens a pull request: both go to the supervisor. The final
review's base is `git merge-base origin/main HEAD`.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (7 tasks)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2026-12-31. Reopened 2026-12-31: the plan review changed D11, D12, D15, added D16 and D17, REVIEW.md and two names in Files, and one non-goal, and the lines that follow from them (the wiring-map row and Files note of `scripts/repo-facts.test.mjs`, the Files note of `AGENTS.md`). Approved again: 2026-12-31
- Gate 2, plan approved: 2026-12-31, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2027-01-01, by the supervisor (review-code/findings, review-code/extra-passes): 1 to 5, 7 to 10 and 12; 6 by the user
- Gate 4, decisions approved: 2027-01-01, by the supervisor (decide/decisions, decide/parking-lot): all confirmed, every parked line a follow-up
- Gate 5, pull request approved: 2027-01-01, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

- The tests on Windows: accepted by the user, 2027-01-01 ("pls apply your recomendations!", to "do you accept that its
  tests never ran on Windows before the pull request?"). The Windows half of the test job (`test.yml`,
  `node scripts/test.mjs --strict repo node` on `windows-latest`) ran nowhere. The branch changes five test files, the test
  runner and `.gitattributes`, and adds two things that run on Windows for the first time in the pull request: the new test
  with its stand-in `claude.cmd`, and a test file with an accent in its name that goes through git. The pull request's own
  required check runs them; a failure there comes back to this run.

No row, because nothing was left out: the codebase grounding had no `how` subagent, the main session read the small scripts
and workflows whole (the flow's rule: small things inline; shown at Gate 1). The offered pass over seven sentences in the
docs was declined by the supervisor (review-code/extra-passes: none); they stay under "Not checked". GitHub's machines, the
newest opencode and the servers' start on Windows are covered by D15 and D16 of the plan, which the user approved.

## Grounding

Read at bd7c5063 by the main session (no `how` subagent: the scripts and workflows are small and were read whole). All 19 items
are still open. What was measured on 2026-12-31, all on Linux:

1. **Windows server start (item 11).** With the `release` branch's packages, an empty `CLAUDE_CONFIG_DIR` and no account,
   Claude Code 2.1.358 installed web-mcp, http-runner and mcp-azure (`--config ado_org_url=… --config ado_pat=x`).
   `claude mcp list` said "✔ Connected" for all three once `projects.<folder>.hasTrustDialogAccepted` was true, and "Not
   checked (folder not trusted …)" before. It exits 0 either way, so a check has to read the text.
2. **Browser in the harness check (item 9).** In Codex 0.180.0 a call of web-mcp's `browser` tool is refused ("MCP tool call
   cancelled: interactive approval is unavailable in exec mode"). `fetch` of a page whose text only a script writes goes
   through the browser: with today's package the page was saved, with `env_vars` taken out the reply said "no browser for
   search" and the check failed, in about 5 s. It also passed without `DISPLAY` here (cause not looked into). Antigravity
   1.5.13 passes too, but only when github.com and githubusercontent.com are left out of the proxy, because web-mcp
   downloads its cookie extension on first use. opencode is not on this machine: not tried.
3. **What a browser leaves behind.** `agent-browser` and Chromium outlive the killed harness (own process groups) and wrote
   into the deleted home again: the check has to end them itself.
4. **Line endings (item 4).** In a clone with `core.autocrlf=true`, 130 example files arrive as CRLF today; with
   `**/fixtures/** text=auto eol=lf`, a line for `pages/tests/syntax.json` and `log.txt -text`, none does, `log.txt` keeps
   its CRLF, the 7 binaries stay the same, and no committed file changes.
5. **pstack's agents (item 2).** Upstream at 6806285b has two: `poteto-agent` and `comment-sicko`.
6. **Longest flow (item 10).** /design-feature 19,462 characters, /review-code 18,675, /fix 17,729 as built.
7. **Release build without the cache (item 5).** The slowest build with the cache took 3 min 19 s (web-mcp on Windows,
   release 0.7.0); without it, not measured.
8. **sync.yml (item 6).** `GH_TOKEN` is set for the whole job, so the unpinned `npm install -g` runs with the token that
   can write to the repository in its environment. `cache-mode: none` alone doesn't close that (inferred).
9. **Provider switches (item 17).** The 2.1.358 binary also knows `CLAUDE_CODE_USE_GATEWAY` and
   `CLAUDE_CODE_USE_ANTHROPIC_AWS`; the docs list `…_MANTLE` and `…_ANTHROPIC_GOOGLE_CLOUD` too. So naming only Foundry
   leaves others open.

## Prior art

[prior-art.md](prior-art.md): cache use in release builds, `cache-mode`, npm's cache, browsers in CI, Claude Code on a Windows
runner, decision numbers, line endings, Claude Code's variables. No other project was found that runs the real Claude Code
on Windows in CI. Source check: 27 confirmed, 3 not supported (corrected), 0 couldn't open.

## Options

Asked 2026-12-31 as four questions; the user's one answer to all: "User: pls apply your recomendations!"

### The browser in the harness check

Picked: a test page that needs a browser (recommended, also the smallest). Rejected: call the `browser` tool (Codex refuses
it in a scripted run); a stand-in browser.

### The Windows check

Picked: every week (recommended). Rejected: once, then remove the job (the smallest).

### Claude Code in the weekly sync

Picked: a fixed version and no caches (recommended). Rejected: only no caches (the smallest).

### The other 16 items

Picked: all, with my five calls: an issue for a new agent, no cache for release builds, all provider variables cleared, the
longest flow, an older npm cache allowed (recommended).

### Grill

No question was left for the user: the rest are facts (measured, under **Grounding**) and the calls marked "my call" under
**Decisions** in plan.md, shown at Gate 1.

## Plan review

### Round 1 (2026-12-31)

Reviewers: correctness (fable), fit (opus), simpler (sonnet), naming (sonnet). No blocking finding. Merged:

1. **Should-fix (correctness): Windows details of the new job.** The check mark in "✔ Connected" may print differently on
   Windows; a temp folder with a short name may not match the trust entry, and that would read as "no server starts".
   Fix: look for the word `Connected`, use `realpathSync.native`, and give an untrusted folder a message of its own.
2. **Should-fix (correctness): Task 3's test may fail on Windows** for the same short name; that check is required.
   Fix: `realpathSync.native`.
3. **Should-fix (fit): `resolveTool` changes in pull request 305.** Four arguments would then crash the harness check.
   Verified: the three-argument call works before and after it. `BROWSER_VARS` is called `PASSED_VARS` there.
4. **Should-fix (fit): rules that become untrue.** REVIEW.md:15 (decision numbers) and :16, AGENTS.md's trap (every `GIT_*`).
5. **Should-fix (fit): opencode can be tried here,** `nix shell nixpkgs#opencode` gives 2.3.0 (verified). Corrects D15.
6. **Should-fix (simpler): no cache for agent-browser.** Download it once per run, into memory. Changes D11.
7. **Should-fix (naming): two names.** `checkSkillFiles` → `checkSkillPaths`; `check-claude-servers.mjs` and the job
   `claude-servers` → `check-plugin-servers.mjs` and `plugin-servers`.
8. **Main session: D12 says too much.** Letting GitHub through also lets a harness's own calls to GitHub through.
9. **Consider, grouped.**
   - a. Comments must not say that releases restore a cache (`sync.yml`, `harnesses.yml:13`).
   - b. ADR 0018 says "first result pending" and history.md keeps its Windows row until the first run.
   - c. `sync.yml` and the log line say "skills and agents".
   - d. A JSON syntax error in the theme stays one problem, though its message has several lines (verified on Node).
   - e. `pkill` without a shell and its status ignored; the trial also looks for leftover processes and ends Xvfb.
   - f. A time limit per `claude` call, and the folder is deleted after a failure too.
   - g. `ci.md` says that the scan can fail only because the build before it failed.
   - h. A test that `test.yml` and `sync.yml` name the same Claude Code version.
   - i. Headings of Tasks 1 and 5 say what changes.
   - j. The hand-over names the two text conflicts with the open branches.

**User, 2026-12-31** ("pls apply your recomendations!", on the supervisor's sorting): 1 to 5, 7 and 8 in, with limits; 6 not
taken, the stored copy stays, with its checksum checked before each use and older copies deleted; a to j in, with c only in
the workflow file, g with a corrected sentence (the scan reads what the Sync step built; a build that fails there fails that
step, so the scan stays skipped), and h as a new test beyond the 19 items. Base: `by the supervisor (start/base-moved)`,
moved to origin/main e3da8e62.

Fix check (opus): 14 of 18 passed; 6 failed (deleting old copies could break a parallel run), h and i on wording; all
limits passed but the one of 6. Edited again; second check (sonnet): all three pass, one Global Constraints line too strict,
corrected.

**After Gate 2:** the supervisor's minor points went into the steps of Tasks 2, 3, 5, 6 and 7, the Global Constraints and the
hand-over; the spec and the Design section are unchanged. Left as it is: another checkout with a different pin can delete
the stored agent-browser (D11), which costs one download. Main moved to 03aff474 and holds pull request 305 now:
/implement rebases first (start/base-moved).

Dropped: merging the skill path check into `checkPackPaths` (it reads whole texts, that one single lines); another name for
`objectLiteral` (the parked item names it).

## Tasks

Task 1: base 6bb60b0f2a276b5f51e599e93097a9dded926020 · files clean, size 50 of ~45
Task 2: base 55ae5ba70138b9d9314256071c32e1538333f5cf · files clean, size 216 of ~95
Task 3: base 2a97a9b5b1c124221d7650378bd86c919c5d13ab · files clean, size 48 of ~40
Task 4: base fb81549842aae00b28842fa64cb6e0ecee451c48 · files clean, size 20 of ~25
Task 5: base fa82f28e9a934a5d19792310deee17d20789422f · files clean, size 87 of ~105
Task 6: base 9869540f66b2ef58000b2318ca9a86d07822c661 · files clean, size 125 of ~125, one fix round
Task 7: base 18148f99f2a66af7538922a0a23ffd61d1c56fb4 · files clean, size 150 of ~120
Final review fixes: base 61faa0b52989063e234863539ee8c97852a6a52b · files clean, two commits

### Proof that the harness check catches the old Codex package (Task 6)

Codex without the browser's variables in `env_vars`: `FAIL  the page opens in web-mcp's browser: no browser for search: set WEB_MCP_CHROME, …`, all other lines ok. Today's package: `ok    the page opens in web-mcp's browser`. Also ok in opencode 2.3.0 and Antigravity 1.5.13, all on Linux, 2027-01-01.

Fix 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12: base fbf77447055317c167016899fb7ecf040bb67314 · files clean but for the new test file (decided under Deviations)

## Findings

### Before the closing review

Checks on ed4e8c90 (rebased on origin/main e51b0378, `by the supervisor (start/base-moved)`; nine commits unchanged, the
tenth only in AGENTS.md's surrounding lines), 2027-01-01, tree clean but for this folder, all on Linux:

- green: `node scripts/test.mjs --strict repo`; `… node` (787 tests: 784 passed, 3 skipped); `… rust` (882 passed, and the doctests);
  `npm run typecheck`; `cargo clippy …`; `cargo fmt --all -- --check`; `treefmt --ci` on the changed files; `npm run scan-skills`
- green: `node scripts/check-harnesses.mjs --strict` for Codex 0.180.0, opencode 2.3.0 and Antigravity 1.5.13, with a browser
- green: `node scripts/check-plugin-servers.mjs` with release 0.7.0 and Claude Code 2.1.358: three servers connected
- pre-existing: `actionlint` doesn't know `cache-mode`, as for `harnesses.yml` on main; nothing else

### After the closing review's fixes

On the tree that the fix commit holds, 2027-01-01, Linux. `check-harnesses.mjs` and `check-plugin-servers.mjs` were last
changed at 02:21, `ci.md` and the new test's one setting at 02:28.

- green, after the last change of every file: `node scripts/test.mjs --strict repo`; `… node` (791 tests: 788 passed, 3
  skipped); `npm run typecheck`
- green at 02:24, after the last change of both scripts: `node scripts/check-harnesses.mjs --strict` with a browser for
  Codex, opencode 2.3.0 and Antigravity (ten lines ok each), and without `--strict` for Codex without one (the note, no
  failure; under `--strict` that case fails);
  `node scripts/check-plugin-servers.mjs` with release 0.7.0 (three servers connected)
- run again at 02:23 and 02:25, green: `node scripts/test.mjs rust` (882 passed), `npm run scan-skills`
- not run again: clippy, `cargo fmt` and `actionlint`; nothing they read changed since ed4e8c90
- `treefmt` ran on the files of both commits right before them

### After the rebase before the hand-over

Main had moved to 2e0e5e4e (pull request 313). The rebase onto it: `by the supervisor (start/base-moved)`. One conflict, in
`docs/history.md`, settled by the user ("Apply your recommended options"): main's table without the four finished rows. The
other commits are unchanged.

Checks on the rebased branch, 2027-01-01, Linux, tree clean; only this file changed since:

- green: `node scripts/test.mjs --strict repo`; `… node` (791 tests: 788 passed, 3 skipped); `… rust` (937 passed, and the
  doctests); `npm run typecheck`; `cargo clippy …`; `cargo fmt --all -- --check`; `npm run scan-skills`
- green: `node scripts/check-harnesses.mjs --strict` with a browser for Codex 0.180.0, opencode 2.3.0 and Antigravity 1.5.13
  (ten lines ok each); `node scripts/check-plugin-servers.mjs` with release 0.7.0 and Claude Code 2.1.358 (three servers
  connected)
- `actionlint`: only the unknown key `cache-mode`, in `harnesses.yml` as on main and in `sync.yml`, where this branch adds it

## Rulings

- 2027-01-01, start: fast-forwarded to origin/main 03aff474 (start/base-moved, by the supervisor); baseline green (repo, node, rust, typecheck) — the branch had no commits — nothing · confirmed
- 2027-01-01, all tasks: subagents get the builder rules as a file instead of pasted — same text, less context — a builder that doesn't read it · confirmed
- 2027-01-01, Task 2: size 216 of ~95 — the picks test's fixture moved into a shared helper, as Step 1 allows (110 of the lines are that move) — a larger diff to read · confirmed
- 2027-01-01, Task 3: Step 5's mutation run counts as done with that installer test left out through a temporary config (217 mutants, 2 min 41 s) — the failure is on main, not from this task — a full Node mutation run stays broken until it is fixed · confirmed
- 2027-01-01, Task 6: besides the plan's `pkill`, the check ends every process whose environment has the run's own `HOME` (Linux) — without a screen agent-browser starts an `Xvfb` that carries the home only there, and the Review Focus allows no leftover — a few more lines to keep · confirmed
- 2027-01-01, final review: the check gives each harness a short temporary folder of its own and deletes it, so R3's "no folder is left behind" holds — a folder inside the home breaks Chromium's socket path (107 characters) — one more folder to delete; a `TMPDIR` of the caller over about 50 characters would still break it · confirmed
- 2027-01-01, final review: fixed of its small points: the output of a hung `claude`, three unclear sentences and a comment; the others went into the parking lot, where two were fixed later as findings 8 and 10 — rare cases, small cost — a stray file, process or message on a local run · confirmed
- 2027-01-01, final review: what it declined to judge stays so — each is in the hand-over, in the parking lot or outside the 19 items — nothing new · confirmed

## Parking lot

- upstream pstack: a new skill `no-prose` is in neither list, so the next weekly sync opens an issue for it (seen in Task 2) · follow-up
- `tools/installer/steps/plugins.test.ts`: every Node mutation run stops in its dry run at "an update that stayed behind is a problem"; the command from before Task 3 fails the same way, the file last changed in pull request 305. It passes under `node --test`; the cause is a guess (the TAP reporter's lines land in the mocked stdout) · follow-up
- `scripts/theme-copies.mjs`: run directly, it still splits a `SyntaxError` into one line per quoted line of the file (finding 11, older than the branch) · follow-up
- `tools/upstream-sync/src/text.test.mjs`: the expected failure prints git's "fatal: not a git repository" in a passing run (deferred minor, Task 3) · follow-up
- `scripts/check-harnesses.mjs`: a missing `pkill` goes unnoticed, the browser would then stay (deferred minor, Task 6) · follow-up
- `scripts/check-plugin-servers.mjs`: `claude` inherits the caller's environment; not tried from a normal shell or inside a Claude Code session (deferred minor, Task 7) · follow-up
- `tools/upstream-sync/src/adapters/pstack.ts`: a new upstream skill whose folder name git prints in quotes is reported under a garbled name; `release.ts` leaves such a skill out of the copy (read only). Older than the branch · follow-up
- `scripts/theme-copies.test.mjs`: it never deletes its temporary folders. Older than the branch · follow-up
- AGENTS.md: the trap on single tests that need a build does not name `tools/upstream-sync/src/application.test.mjs`. Older than the branch · follow-up
- `scripts/check-plugin-servers.test.mjs`: it does not notice the trust step left out, a failed `marketplace add` that no longer stops the check, a `break` after the first failed install, or `CLAUDE_CONFIG_DIR` no longer set (measured in the supervisor's check) · follow-up
- `scripts/check-plugin-servers.mjs`: when `claude mcp list` itself fails, the run ends with that one message and names no server · follow-up
- `tools/upstream-sync/src/adapters/release.ts`: its two listings split `ls-tree --name-only` on line breaks, like the skills listing in `pstack.ts`. Older than the branch · follow-up
- `scripts/check-harnesses.mjs`: when deleting the partial agent-browser file fails too, that error replaces the one that explains the failure · follow-up

## Deviations

### A test file for the Windows server check (finding 6)

Status: decided 2027-01-01: add it now, by the user ("pls apply your recomendations!", to the supervisor's recommendation) · confirmed

No test notices when a half connected server counts as started. The plan lists neither a test file nor a test seam for
`scripts/check-plugin-servers.mjs`. Options: a test through the script's command line with a stand-in `claude` (picked), or
a follow-up. New file: `scripts/check-plugin-servers.test.mjs`. On Windows it is not tried here; a failure would first show
in the pull request's Windows check.

## Walkthrough

| goal                                                               | plan task  | file:line                                                                                                                                                                                         | test                                                                                                                  |
| ------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| G1 the weekly jobs show what is broken                             | 1, 2, 6, 7 | `sync.yml` (Skill scan), `adapters/pstack.ts` (`SKIPPED_AGENTS`), `scripts/check-harnesses.mjs` (`/page`, `endLeftovers`), `scripts/check-plugin-servers.mjs`, `harnesses.yml` (`plugin-servers`) | `application.test.mjs` (agents), `check-plugin-servers.test.mjs`; the harness and server checks run for real on Linux |
| G2 no cache in releases, a chosen Claude Code in the sync          | 1, 5       | `crates-build.yml` (rust-cache `if`), `sync.yml` (`cache-mode`, version)                                                                                                                          | `repo-facts.test.mjs` (one version); the rest shows in the next runs                                                  |
| G3 mistakes only a reviewer caught fail a check                    | 4, 5       | `scripts/flows-uses.mjs` (`checkSkillPaths`), `scripts/theme-copies.mjs` (`readTheme`), `scripts/check-repo.mjs`, `.gitattributes`                                                                | `repo-facts.test.mjs`, `flows-uses.test.mjs`, `theme-copies.test.mjs`; a CRLF clone by hand                           |
| G4 a mutation run stays away from paid accounts and the repository | 3          | `package.json` (`mutate:node`), `tools/upstream-sync/src/system/context.ts` (`cleanEnv`)                                                                                                          | `text.test.mjs` (search limit); the command by hand                                                                   |
| G5 what nobody uses is gone, the documents are true                | 1 to 7     | `scripts/test.mjs`, `context.ts`, `test.yml` (`restore-keys`), the docs                                                                                                                           | `test.test.mjs`, `--list` by hand                                                                                     |

## Review

- Verdict: 3 to fix before merge (all three are misleading names; nothing found behaves wrongly in today's use)
- Audit file: [2027-01-01-review-checks-and-ci-follow-ups.md](../../audits/2027-01-01-review-checks-and-ci-follow-ups.md)
- Claims its docs lens didn't check: seven, listed in the audit file under **Skipped**; all rest on other programs' behaviour
- Fixed 2027-01-01: findings 1 to 10 and 12, in one round; a fresh agent checked each: all pass, and each new test fails
  when what it guards is broken. Finding 11 is older than the branch: a follow-up. After its check, one sentence in
  `ci.md` and a colour setting of the new test changed on its notes.

## Hand-over

For the supervisor, who pushes and opens the pull request:

- After the push and before the merge, start `harnesses.yml` by hand on this branch
  (`gh workflow run harnesses.yml --ref checks-and-ci-follow-ups`). Its `harnesses` job tries GitHub's Chrome and the
  newest opencode, its `plugin-servers` job the start on Windows.
- After that run, one more commit before the merge: the date, the Claude Code version (the job prints it) and the result
  replace "first result pending" in ADR 0018, and the Windows row in `docs/history.md` is cut down to the bot-check pages.
  When a server doesn't start, both say so, and it goes to the user, not into a repair here.
- When the `harnesses` job is red for a reason of the check's own setup (GitHub's Chrome, the session folder), that is the
  user's question, not a merge.
- Look at the pull request's own checks: it is the first Windows run with Unix endings in the example files and of
  `scripts/check-plugin-servers.test.mjs`, and it starts both Rust workflows. Also the first Windows run of an agent file
  with an accent in its name: `tools/upstream-sync/src/application.test.mjs` puts `café-agent.md` into a git repository and
  reads it back with `ls-tree -z`.
- `/code-review` reads REVIEW.md from main and may report `cleanEnv`: that `GIT_CEILING_DIRECTORIES` stays is approved.
- GitHub's machine may have a `chromium` on PATH, which web-mcp takes without `WEB_MCP_CHROME`. That the old Codex package
  fails there too is not proven, only on this machine.
- What shows later: R1 in the first weekly sync whose repository checks fail, R6 in the next weekly sync, R5 in the next
  release, R10 in the next pull request that changes the lockfile.
- Text conflict to expect: `docs/history.md` with `http-runner-follow-ups`, which realigns the whole ideas table where this
  branch deletes four rows.

## Learned

- Nothing worth keeping beyond the code: the limits found (Chromium's socket path, the `Xvfb` that only the environment
  gives away) are in comments where they matter.

## Run verdict

Worked as a whole: not checked: the tests on Windows (the Windows half of `test.yml` ran nowhere, accepted by the user); clean: no (the final review's fix for leftover folders needed a second round; a pre-existing red: `actionlint` doesn't know `cache-mode`). By Decide's rules, 2027-01-01.
