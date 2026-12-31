---
flow: feature
phase: done
now: 'Done: PR handed over for installer-and-packages-follow-ups.'
---

# Installer and packages follow-ups: flow

## Request

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The user's own words for the whole batch: "Hey, could we please tacke all the parking lot stuff we havent done yet?"

The supervisor's task: do the parked follow-ups of the installer and of the packages the build makes for Claude Code,
Codex and Antigravity (a true summary when the marketplace can't be refreshed, dead code in the installer, built-in
plugins and dcg's hook at a clean slate, removing dropped plugins, proxy variables in Codex, the unused `env` field of a
setting, the Azure token prompt in Antigravity). This run's part of the batch is the 9 items in [items.md](items.md):
all of them, and nothing that is not in it. The cut and the plain wording are the supervisor's.

The branch starts at `git merge-base origin/main HEAD` (9be6ff9a when it was cut, 1bb5d91a from 2026-12-26, bd7c5063 since the rebases of 2026-12-31). The run never pushes and never opens a pull request:
the supervisor does both.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none needed (D7)
- Glossary: **Retired plugin** changed in `GLOSSARY.md`

## Gates

- Gate 1, spec and Design section approved: 2026-12-26. Reopened 2026-12-26: `HTTP_RUNNER_DIR` in spec R3, and the plan review's corrections in the Design section, approved 2026-12-26
- Gate 2, plan approved: 2026-12-26, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2026-12-31, by the supervisor (review-code/findings); 1, 6 and 14 by the user
- Gate 4, decisions approved: 2026-12-31, by the supervisor (decide/decisions, decide/parking-lot); the opencode check and the Windows tests that did not run by the user
- Gate 5, commits: 2026-12-31, by the supervisor (decide/commits); the rebase before the last one by the user
- Gate 6, pull request approved: 2026-12-31, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

- The Windows legs of `test.yml` and `crates.yml` ran nowhere, although this run changed Node tests and Rust code; the pull request's own
  checks run them. Accepted 2026-12-31: User: "1 accept".
- /review-code never saw Task 6 or the twelve fixes: they came after it and had smaller checks of their own (**Review**). The rebases of 2026-12-31
  had none either, only the checks again.
- Not tried: a real Codex session with proxy variables, a proxy in Chrome or agent-browser, plugins from managed settings, the interactive
  installer as a whole.

opencode wasn't installed here; at the user's wish ("1 try it") it ran from a temporary Nix shell.

## Grounding

Read and measured by the main session itself (the code is about ten small files). Measured with Claude Code 2.1.358 and
throwaway profiles unless a line says otherwise. All nine items are still open on 9be6ff9a.

1. **Summary after a failed refresh.** `applyPlugins` (`tools/installer/steps/plugins.ts:91`) writes "updated X old → new"
   whenever the command exits 0. Measured on 2.1.269, 2.1.334 and 2.1.358: with an old marketplace copy
   `claude plugin update <id> --json` exits 0 with `"updateOutcome":"up_to_date"` and `"newVersion"` = the old version;
   after a real update `"updateOutcome":"updated"` and the new one. The command does not refresh the copy itself.
2. **Unused address.** `resolveTool` (`tools/installer/core/tools.ts:43`) builds `url` for release tools; its only caller
   outside tests, `scripts/place-binaries.mjs:29`, passes `''` as version and reads `url` for github tools only.
3. **Built-in plugins.** `claude plugin list --json` lists 8 ids ending in `@builtin`; `plugin uninstall` on two of them
   exits 1, "not found in installed plugins". `foreignPlugins` (`tools/installer/core/plugins.ts:61`) keeps them. The strip
   toggle's short ids (`agents-md@builtin`) still switch off today's `cc-plugin-agents-md@builtin`.
4. **dcg's hook.** `resetSettings` (`tools/installer/core/settings.ts:180`) filters whole entries, not commands.
5. **`configureArgs`** (`tools/installer/core/config.ts:66`) is called only by its test; `steps/binaries.ts:15` writes the
   same arguments by hand.
6. **Dropped plugins.** With `forceRemoveDeletedPlugins: true` in the marketplace file, the next interactive session start
   uninstalled the dropped plugin and its `enabledPlugins` entry, also one dropped before the key was there.
   `claude plugin marketplace update` alone removes nothing. An installed plugin that still named the removed one as a
   dependency kept loading, once the marketplace listed its newer version. `claude plugin validate` knows the key and
   `renames` (a misspelt key gets a warning). Plugins from managed settings stay (docs). CI's Claude Code is 2.1.334 now.
7. **Codex.** Codex 0.180.0 passed a server HOME, LANG, LC_ALL, LOGNAME, PATH, SHELL, TERM, TMPDIR, TZ and USER, plus the
   names in `env_vars`: more than the code comment and `harness-compiler.md` say, but no proxy variable and no
   `XDG_DATA_HOME`. An unset name did no harm. The servers' HTTP library reads `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`,
   `NO_PROXY` and the lower-case forms (hyper-util `client/proxy/matcher.rs:231`). On Windows, Codex already passes
   LOCALAPPDATA and SYSTEMROOT (its source). `ADO_TIMEOUT_MS` works in debug builds only (`tools/ado-mcp/src/api.rs:185`).
8. **`env` of a setting**: allowed at `tools/harness-compiler/src/schema/manifest.ts:54`, copied at `:64`, read nowhere, set
   by no plugin, in no test.
9. **Antigravity's prompt.** Its docs name `name`, `title`, `description` and `link` for a setting, and the program's own
   type (1.5.13) has only these. Measured: a test value typed into "Configure MCP servers..." stays readable, also with
   `sensitive`, `secret`, `is_secret`, `password` and `type: password` set. It is saved as plain text in
   `~/.gemini/config/config.json`, a file only the user can read (mode 0600).

## Prior art

[prior-art.md](prior-art.md): approaches for dropped plugins, Codex's variables and the summary; for Antigravity the docs name
no secret field. Source check: 30 confirmed, 1 partly (corrected), 0 not supported, 0 couldn't open.

## Options

Asked 2026-12-26 as four questions; the user's one answer to all: "User: apply your recomendations pls!"

### Summary after a failed refresh

Picked: say what was really reached (recommended). Rejected: skip the updates after a failed refresh (the smallest).

### Dropped plugins

Picked: one key in the marketplace file (recommended, also the smallest). Rejected: the key plus a list of old names;
leave it to the installer.

### Variables in Codex

Picked: the parked ones plus `WEB_MCP_SEARCH_DIR` and `WEB_MCP_AGENT_BROWSER` (recommended; the user was told that these
two are not in the parked list). Rejected: only the parked ones (the smallest).

### The other six items

Picked: all six as listed (recommended).

### Grill

No question was left for the user after these answers: the rest are facts (measured, under **Grounding**) and the calls
marked "my call" under **Decisions** in plan.md, shown at Gate 1.

## Plan review

### Round 1 (2026-12-26)

Reviewers: correctness (fable), fit (opus), simpler (sonnet), naming (sonnet). Simpler had no findings. No blocking
finding. Merged:

1. **Should-fix (correctness, fit): http-runner in Codex.** `XDG_DATA_HOME` also moves http-runner's saved logins
   (`tools/http-runner/src/store.rs:162`), and its own folder variable `HTTP_RUNNER_DIR` is not passed. **User, 2026-12-26:** pass it too ("take recomendations!").
2. **Should-fix (correctness): nothing guards the plugin list now that a missing name uninstalls everywhere.** The main
   session downgraded it to a documentation point: `tools/installer/core/plugins.test.ts` already pins the names.
   Measured: with shop, diagrams or dead-skills taken out of the built marketplace file, that test file fails.
3. **Consider, grouped.** **User, 2026-12-26:** yes, all six, with limits: (b) says "the old name is uninstalled by
   Claude Code at its next start", (e) speaks only of web-mcp's browser profile, (f) changes plan text only, not the
   approved spec or Design.
   - a. `docs/components/web-mcp.md:275` becomes untrue (Task 5).
   - b. `docs/components/ci.md:127` and AGENTS.md don't say that a dropped or renamed plugin is uninstalled everywhere (Task 4).
   - c. The version parser belongs into `core/` with captured answers as a fixture (`installer.md`'s own rule), so its
     test runs on Windows too; an answer of `null` counts as no version (Task 1).
   - d. Task 2 depends on Task 1: both edit `installer.md`.
   - e. The READMEs say that Codex-only logins have to be made again (Task 5).
   - f. Names: `PASSED_VARS` instead of `USER_VARS`, "retired" instead of "dropped" in Task 4, "variables" instead of
     "settings" in Task 5.

Dropped: none.

Changed: spec R3 (`HTTP_RUNNER_DIR`, http-runner's logins); in the Design section one wiring row, seven Files lines, the first
seam, D3 and D8 to D10; Tasks 1, 2, 4 and 5. `REVIEW.md:8` stays as it is: still true, and it points to AGENTS.md for the rest.

Fix check (sonnet, one fresh agent): all seven findings PASS. It added two points, both corrected: a relative folder path
lands in the plugin's folder in Codex, not in the project; and logins also move when `WEB_MCP_SEARCH_DIR` or
`HTTP_RUNNER_DIR` itself is set, on Windows too (spec R3, D8, two README steps). Fresh eyes not run: no new task order
beyond one dependency, no new module or library (my call). The two wording fixes were not checked again.

### The supervisor's Gate 2 points (2026-12-26)

29 minor points and 9 additions, many of them the same; none blocking.

Taken, in the tasks only: which test files fail first and a grep for `values-stdin` (Task 3); how the fake `claude` prints, a
row for an update that got only part of the way, a check of the progress line (Task 1); `claude plugin validate .` (measured:
`.claude-plugin` as path is no check of the marketplace file), the refresh and the managed-settings exception in all sentences
and in the glossary entry, now quoted, earlier drops named in the README, the version it was seen on, the conflict in
`docs/history.md` (Task 4); "on Linux" for `XDG_DATA_HOME`, a condition for deleting the old `logins.json`, absolute paths in
both READMEs, what to look at when `check:harnesses` fails, greps for the sentences that become untrue (Task 5).

Not taken:

- The wiring row on `core/plugins.ts:90` points at `outdated`, beside which `reachedVersion` goes, and D8 says logins "move"
  although only the folder that is read changes: both are approved Design lines and mislead no builder. Spec R3 has it right.
- D10's "(the user)": the user has approved that line since.
- The comparison of versions in the step instead of `core/`: the approved seam says so.
- A sentence on the proxy in mcp-azure's README: a file outside the approved list, and Codex then does what Claude Code does today.
- A marketplace source that lists fewer plugins than are installed, such as an old local build: inferred, not tried.

For the pull request's text: plugins dropped in earlier releases also go at the first start after this release, without a
question. Only the user can see that for real, on a machine that still has one.

## Tasks

Before the build (2026-12-26): Supervisor (start/base-moved): rebase first. Rebased onto 1bb5d91a; `npm test` exit 0 there.

- Task 1: base 5269da815c5478ca6b48352a2acc3a26ab89a934, end 9bff1fdf065a4abec7dc09f6bdce60824d5e84fa: files clean, 97288240
- Task 2: base 1b758088ce18d6f5c26d633dabd322e31d22011f, end 14f3aea93c76beac4fbf7300c746a95b84bcec70: files clean, 4c50ddf4
- Task 3: base 9a6881bed1c8b6a49185564f5f75805c9a2ae1ee, end 2ef35c86c1d04c853cab51b5ef956fed307e7559: files clean, c05046d9
- Task 4: base 450453e609d1d498d62d5163edcb62a783f28f1b, end 2a83642b149cecdce870dcee6f24997559db2ba0: files clean, 5d9bec6b
- Task 5: base 675834e608b69497fac438fcf919a887b24f3508, end 0773c1e09e8d58d8877c3123f9550d2c15791be2: files clean, 4fbe705e
- Fix 1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 14, 15: base 66e556f44c7d512bdbd9ce7e363d248387c2fdae, end 2507aca04961cbd0c15b34e1bc01dc90697d6b7a: files clean, b398377f, 653c175e, d61d0236
- Task 6: base 2507aca04961cbd0c15b34e1bc01dc90697d6b7a, end 68435934009f2756f4a731f1008e64fa81ce8553: files clean, 7c237d56

Rebased onto bd4c8d17 on 2026-12-31, at the user's word ("1 rebase"). Two conflicts, both resolved as the union: `Cargo.toml` (main's versions plus
the `socks` feature) and the imports of `tools/web/web-mcp/tests/fetch.rs`. Rebased once more the same day, onto bd7c5063, without a conflict:
Supervisor (start/base-moved). The commits named above for Tasks 1 to 5 are now 6a25af87, f4a18003,
6f8a8f0a, e99506c5 and 822e35e9.

## Rulings

- 2026-12-31, Fix 14: the sentence says "starts with dcg's path and a space" — the fix check measured that `dcg; fmt.sh` and `fmt.sh && dcg` are dropped, dcg included, so the worded brief was untrue — a wrong doc sentence if wrong → confirmed 2026-12-31
- 2026-12-31, Task 6: the web-mcp README says that behind a proxy the proxy decides what a name reaches — Task 6 made "public-only" imprecise, and the README is on the fixes' list — one sentence to take out → confirmed 2026-12-31
- 2026-12-31, Task 6: `127.0.0.1` stands for "a private name" in the resolver's test — other names depend on the machine — a weaker test → confirmed 2026-12-31
- 2026-12-31, Fixes: the twelve picks run as one task with one base — most share files and are one line — a files check per pick isn't possible → confirmed 2026-12-31
- 2026-12-26, Task 4: the plan's note on a merge conflict in `docs/history.md` is moot — the rebase brought `main`'s table in, the row is deleted there — nothing if wrong → confirmed 2026-12-31

## Parking lot

- `tools/installer/steps/plugins.ts`: the installer prunes unused dependencies only when it removed something itself. Once
  Claude Code has uninstalled a retired plugin first, what only that plugin needed can stay (inferred). → a follow-up
- `docs/components/web-mcp.md`: "of these" names two variables listed in the paragraph before; true, the plan's wording (deferred minor, Task 5) → a follow-up
- `tools/installer/steps/plugins.ts`: the line for an answer without a version doesn't show the answer (deferred minor, final review) → a follow-up
- `README.md`: "keeps dcg's hook" doesn't say that a command sharing its entry goes (deferred minor, final review) → a follow-up
- `tools/installer/steps/plugins.ts`: a plugin installed for the user and for a project: only the project's copy is updated, the summary says "updated" (finding 7) → a follow-up
- `tools/installer/core/options.ts`, `steps/clean.ts`, `README.md`: texts say built-in plugins are removed (finding 9) → a follow-up
- `docs/components/harness-compiler.md`, `AGENTS.md`: a project's install of a retired plugin goes only at a start in its folder (finding 11) → a follow-up
- `REVIEW.md`: a rule that a server's new variable is passed on in Codex (finding 16) → a follow-up
- `tools/web/web-mcp/src/api.rs`: a paper service's redirect to the proxy's own host name reaches that private host directly whenever the name
  bypasses the proxy: listed in `NO_PROXY`, a proxy for the other scheme only, a scheme the library ignores (`socks://host:1080/`), the name only in the
  lower-case variable, or `REQUEST_METHOD` set. Measured by the supervisor's check; a web page can't use it, `fetch` refuses it. Closing it
  means resolving each hop, as `send` in `fetch.rs` does → a follow-up
- `tools/installer/core/settings.ts`: a clean slate drops dcg too when its line is `dcg; other` or `other && dcg`, so dcg is off afterwards; older than this branch, measured (the fix check) → a follow-up
- `tools/web/web-mcp/src/fetch.rs`: the test `rebinding_resolver_never_connects_to_private` reads the proxy variables of whoever runs it and fails when one names
  localhost; it passed before Task 6 (the supervisor's check) → a follow-up
- `plugins/shared/web-mcp/README.md`, `src/fetch.rs`: "the proxy resolves the names" is too strong for `socks5://` and `socks4://`, where this machine does → a follow-up
- `docs/components/installer.md`: the dcg sentence is true but narrower than the code: a quoted path is kept whatever follows it, a tab counts as a space → a follow-up
- `docs/components/harness-compiler.md`: "Seen with a dropped plugin" now also stands behind sentences that were seen with a renamed one; managed settings weren't tried → a follow-up
- `plugins/shared/web-mcp/README.md`, `plugins/opt-in/mcp/http-runner/README.md`: two lines of 121 characters → a follow-up

## Deviations

### SOCKS proxies in the servers

Status: decided 2026-12-31: User: (a), switch SOCKS on, with one test; confirmed 2026-12-31

- **What:** finding 1 of the review. With only `ALL_PROXY=socks5://…` set, the servers' own HTTP requests fail in Codex after Task 5;
  before it they connected directly (measured by the review). In Claude Code they fail today.
- **Why the plan doesn't hold:** it passes `ALL_PROXY` on (R3), but the servers' HTTP library is built without SOCKS support.
  The fix is in the root `Cargo.toml`, a file no task lists, and needs a test through a seam the plan doesn't name.
- **Options:** (a) switch on the library's `socks` feature, with one test that a server reaches a SOCKS address; it adds no
  package (verified: `socks = []` in reqwest 0.13.5). Recommended. (b) Only document it. (c) Leave `ALL_PROXY` out, against R3.

### An automatic uninstall deletes what a plugin saved

Status: decided 2026-12-31: User: (a), keep the key and say in the docs what goes; confirmed 2026-12-31

- **What:** finding 6 of the review (measured there): when Claude Code uninstalls a retired plugin, its saved settings, secret and data
  go too, also its entry in a project's `.claude/settings.json`. A renamed plugin is not installed under its new name.
- **Why the plan doesn't hold:** D2 was approved without this being known.
- **Options:** (a) keep the key and say it in the docs. Recommended. (b) Take the key out again; the installer alone removes retired plugins.

### A proxy named by a private host

Status: decided 2026-12-31: User: (a), fix it here; it is Task 6 of the plan; confirmed 2026-12-31

- **What:** web-mcp's paper search fails when the proxy is named by a host with a private address, as a company proxy usually is
  (`http://localhost:P`: no connection to the proxy, "error sending request"; `http://127.0.0.1:P`: works; both measured on 4fbe705e). The client
  that only talks to public hosts (`tools/web/web-mcp/src/fetch.rs:149`) refuses the proxy's own name. New in Codex, older in Claude Code.
- **Why the plan doesn't hold:** it passes the proxy variables on (R3), but this client can't use such a proxy. The fix is in a file no task lists.
- **Options:** (a) let that client resolve the names in the proxy variables, with one test. Recommended. (b) Only document it. (c) A follow-up.

## Findings

Checks on 4fbe705e, the tree clean but for this folder (2026-12-26), all green, run by the main session:
`node scripts/test.mjs repo node` (780 tests, 777 pass, 0 fail, 3 skipped), `node scripts/test.mjs rust` (859 pass, 1 skipped),
`npm run typecheck`, `npm run check:harnesses` (Codex 0.180.0 and Antigravity 1.5.13 all ok; opencode not on PATH), the
installer package check of `test.yml`, `npm run scan-skills` (its four scans). Rust lints not run: no crate changed.

Each task had its own review, all approved without a Critical or Important finding. The executor's final review (fable):
ready to merge, no Critical or Important finding, six minor points; they are under **Parking lot** and went to the
review below as undecided candidates.

Checks after the last rebase, onto bd7c5063, on 5626dfbd (2026-12-31), all green: `npm ci`, `node scripts/test.mjs repo node` (780 tests, 777 pass, 0 fail,
3 skipped), `node scripts/test.mjs rust` (877 pass), `npm run typecheck`, clippy, `cargo fmt --check`, `cargo deny check` (`Cargo.lock` as on
`main`), the harness check with `--strict` (Codex 0.180.0, Antigravity 1.5.13, opencode 2.3.0), the installer package check of `test.yml`,
`npm run scan-skills` and `claude plugin validate .`.

## Walkthrough

| goal                                                               | plan task     | file:line                                                                                                                      | test                                                                                |
| ------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| G1 the installer reports what happened                             | 1, 2          | `tools/installer/steps/plugins.ts:91`, `core/plugins.ts:70`, `core/plugins.ts:63`                                              | `steps/plugins.test.ts:71` to `:111`, `core/plugins.test.ts`                        |
| G2 a machine follows what ships                                    | 4, 2          | `tools/harness-compiler/src/targets/claude-code.ts:115`, `tools/installer/core/settings.ts:178`                                | `tools/harness-compiler/test/build.test.ts:84`, `core/settings.test.ts`             |
| G3 same network and folder settings in Codex                       | 5             | `tools/harness-compiler/src/targets/codex-antigravity.ts:39`                                                                   | `tools/harness-compiler/test/build.test.ts` (`env_vars`), `npm run check:harnesses` |
| G3, the user's additions: SOCKS, a proxy named by an internal host | Fix 1, Task 6 | `Cargo.toml:41`, `tools/web/web-mcp/src/fetch.rs:163`                                                                          | `tools/web/web-mcp/tests/fetch.rs`, `tests/papers.rs`                               |
| G4 no unused code                                                  | 3             | `tools/installer/core/tools.ts:43`, `tools/installer/steps/binaries.ts:16`, `tools/harness-compiler/src/schema/manifest.ts:54` | `core/tools.test.ts`, `tools/harness-compiler/test/schema.test.ts`                  |
| R6, the README on Antigravity's token prompt (no goal of its own)  | 5             | `README.md:220`                                                                                                                | none, prose                                                                         |

## Review

- Verdict: 5 to fix before merge ([audit file](../../audits/2026-12-26-review-installer-and-packages-follow-ups.md)), 16 findings, all verified; no lens skipped.
- Claims the docs lens left unchecked: 8 groups, listed in the audit file under **Skipped**. The every-claim pass: no, by the supervisor (review-code/extra-passes).

- Picked: 1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 14, 15. All fixed; a fresh agent checked each: 11 PASS, 14 FAIL (the sentence promised too much),
  corrected and checked again by another fresh agent: PASS. Left as follow-ups: 7, 9, 11, 16.
- Task 6 (the private proxy) had its own review (opus): approved, no Critical or Important finding, 4 minors: one text fixed in the code's comment, one in
  the README, one kept (the test's address), one parked (`api.rs`).
- Not in the review: Task 6 and the fixes came after it; they had these smaller checks instead.

## Learned

Nothing worth keeping beyond the fixes and the parked lines.

## Run verdict

Worked as a whole: not checked: the Windows tests; clean: no (the Windows legs of `test.yml` and `crates.yml` ran nowhere, accepted by the user; finding 14's sentence needed a second round of fixes after the review). By Decide's rules, 2026-12-31.
