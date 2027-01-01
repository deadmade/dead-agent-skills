# Review: checks-and-ci-follow-ups

`branch: checks-and-ci-follow-ups ← origin/main (e51b0378), 10 commits, 33 files, +558 −143; uncommitted: only the run's folder`

Checks at ed4e8c90, run by the build on Linux: the repository checks, 787 Node tests (784 passed, 3 skipped), 882 Rust tests and the doctests,
`npm run typecheck`, clippy, `cargo fmt`, `treefmt` on the changed files and `npm run scan-skills` green; the harness check with a
browser green for Codex 0.180.0, opencode 2.3.0 and Antigravity 1.5.13; `check-plugin-servers.mjs` green with release 0.7.0 and
Claude Code 2.1.358. Pre-existing: `actionlint` doesn't know `cache-mode`. The user accepted nothing red.

Lenses: the built-in code review (high) on the branch's snapshot; one agent for the correctness extras, security and risk; one for
lean, spec and naming (domain, pattern, meaning); one for the tests; one for the docs and the instruction files. One fresh agent
verified every candidate.

## Findings

| #   | severity | where                                              | finding                                                                                                                                                                                                                                   | evidence                                                                                                                                                                               | fix (recommended)                                                                                                                                                                       | bucket           |
| --- | -------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `scripts/check-plugin-servers.mjs:9,64-65`         | The name `settings` holds `.claude.json`, Claude Code's state with the trusted folders, and `SETTINGS` in the same file holds install arguments, so a reader thinks that the two belong together or that trust goes into `settings.json`. | confirmed. Line 64: `const state = join(config, '.claude.json')`, line 65: `const settings = readJson(state)`; in `tools/installer/core/settings.ts` "settings" means `settings.json`. | `state` → `stateFile`, `settings` → `state`, `SETTINGS` → `INSTALL_ARGS`.                                                                                                               | fix before merge |
| 2   | med      | `scripts/check-plugin-servers.mjs:32,89`           | The name `home` says that Claude Code runs in a home of its own, but it is only the folder that holds the config and the project; `HOME` stays the user's.                                                                                | confirmed. Line 46: `env: { ...process.env, CLAUDE_CONFIG_DIR: config }`. In `scripts/check-harnesses.mjs` `home` really is the throwaway `HOME`.                                      | `tempDir`.                                                                                                                                                                              | fix before merge |
| 3   | med      | `scripts/check-harnesses.mjs:215`                  | The name `endBrowser` hides that it kills every process that belongs to the throwaway home, also when no browser was tried.                                                                                                               | confirmed. Lines 216-221 match the home in any command line and `HOME=` in any environment; the calls at 226 and 405 don't ask for a browser.                                          | `endLeftovers`, and say so in the comment at line 214.                                                                                                                                  | fix before merge |
| 4   | med      | `scripts/flows-uses.test.mjs:226`                  | The new check of skill files could stop working unnoticed: its test uses no name with a hyphen, and the only real mention has one (`references/gate-page.md`).                                                                            | confirmed. With `-` taken out of the pattern (`scripts/flows-uses.mjs:174`) all 24 tests of the file pass, and a missing `gate-page.md` is no longer reported (measured in a copy).    | One more assertion, with `references/gate-page.md` of `my-picks:how-to`; tried, it fails for each lost hyphen.                                                                          | worth doing      |
| 5   | low      | `scripts/check-plugin-servers.mjs:60`              | When one plugin fails to install, the check stops there: the job is red, but the other servers aren't tried, so the run doesn't say whether they start (R4: "names each server of ours that didn't start").                               | confirmed with a stand-in `claude` whose first install fails: no second install, no `mcp list`, exit 1.                                                                                | Catch per plugin and give the message as that server's reason; a failed `marketplace add` still stops the check. Tried.                                                                 | worth doing      |
| 6   | low      | `scripts/check-plugin-servers.mjs:25`              | No test notices when a server that is only half connected counts as started.                                                                                                                                                              | confirmed. With `/Connected/` as the pattern, `! Connected · tools fetch failed` gives exit 0 (measured with a stand-in); no test names the script.                                    | Export `problem`, put the script's own run behind `import.meta.main`, test a good line, the half connected one, `Not checked` and a missing line. This is a seam the plan doesn't list. | worth doing      |
| 7   | low      | `tools/upstream-sync/src/application.test.mjs:517` | No test notices when the issue about a new pstack skill gets the text meant for agents.                                                                                                                                                   | confirmed. With `spec.agent?.decide` at `tools/upstream-sync/src/github.ts:23` the suite's result doesn't change (measured in a copy).                                                 | Assert that the body for skill `x` matches ``/to `SKIPPED`\./``; tried.                                                                                                                 | worth doing      |
| 8   | low      | `scripts/check-harnesses.mjs:421`                  | On a machine without a pinned agent-browser (Linux on ARM, macOS) the check says "set WEB_MCP_CHROME" although it is set.                                                                                                                 | confirmed; in the run's parking lot. `resolveTool` gives `undefined` for both. `docs/components/ci.md:57` names only the variable too.                                                 | When the variable is set, print `no agent-browser for <platform>-<arch>`, and name the case in `ci.md`.                                                                                 | worth doing      |
| 9   | low      | `tools/upstream-sync/src/adapters/pstack.ts:225`   | A new upstream agent whose file name has an umlaut, a quote or a backslash is never reported.                                                                                                                                             | confirmed in a scratch repository: git prints such a name in quotes, and `endsWith('.md')` drops it. Upstream has no such name today.                                                  | `-z` for `ls-tree`, and split on `'\0'`; tried.                                                                                                                                         | worth doing      |
| 10  | low      | `scripts/check-harnesses.mjs:344`                  | A full disk while agent-browser is stored leaves a partial file in the cache folder that no later run deletes.                                                                                                                            | confirmed by reading; in the run's parking lot. The clean-up's pattern doesn't match `.agent-browser-<hash>-<pid>`.                                                                    | Write and rename in a `try`, with `rmSync(partial, { force: true })` in its `finally`.                                                                                                  | worth doing      |
| 11  | low      | `scripts/theme-copies.mjs:142`                     | Older than the change: run directly on a theme file with broken JSON, the script prints one mistake as several.                                                                                                                           | confirmed; in the run's parking lot. Broken JSON over three lines gives four lines.                                                                                                    | The same `SyntaxError` exception as in `scripts/check-repo.mjs`.                                                                                                                        | worth doing      |
| 12  | low      | `REVIEW.md:16`                                     | "drops every `GIT_*` variable except `GIT_CEILING_DIRECTORIES`" can be read as a duty to keep that one; code that drops all of them would then break the rule.                                                                            | plausible: nobody was seen reading it so. AGENTS.md says "may stay"; `tools/upstream-sync/src/application.test.mjs:35` drops all.                                                      | "drops every `GIT_*` variable; only `GIT_CEILING_DIRECTORIES`, which names no repository, may stay."                                                                                    | worth doing      |

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12

Fixed 2027-01-01: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12

Three were fixed in another way than the table recommends. 5: the message of a failed install is printed once, and each server
of that plugin gets "the plugin <name> was not installed". 6: a new file, `scripts/check-plugin-servers.test.mjs`, runs the
script with a stand-in `claude`; the script has no export and no guard. 8: the note names the platform.

11 is not fixed: it is older than the change and a follow-up.

21 candidates after merging: 12 above, 7 settled by a recorded decision, 2 dropped without a case (the comment on Ctrl-C in
`check-plugin-servers.mjs` is short but true, measured; AGENTS.md's line on the harness check points to `ci.md`, which explains
`WEB_MCP_CHROME`).

Below, "the plan" is `docs/features/checks-and-ci-follow-ups/plan.md`.

- Settled: a flow that names a pack's file as `` `SKILL.md` of `mattpocock-picks:teach` `` would be told that the file is missing although it
  exists (reproduced; no flow does today) — the plan, line 334: "a plugin that isn't in the catalog gives the same problem"; the
  run rules name a pack's files by their `<packs>/` path. The built-in review ranked this one highest.
- Settled: `ci.md` says that the files of other plugins are covered, and only one form of mention is — the plan, lines 188 ("Misses a
  mention in another form") and 345.
- Settled: without a browser, the harness check no longer notices that a saved page lost its text — the plan, line 370: that line
  "now looks for the heading `Page` and the stray folders". The weekly run always has a browser and does notice.
- Settled: the Windows check takes its list of servers from the package it tests — the plan, line 398.
  `tools/harness-compiler/test/build.test.ts:371` catches a missing server before a merge.
- Settled: upstream-sync's git keeps `GIT_CEILING_DIRECTORIES` — the plan, lines 279 and 411 ("is approved").
- Settled: a local run with a browser leaves session files in `$XDG_RUNTIME_DIR/agent-browser`, and R3 says that no folder is left
  behind — the plan, lines 373 and 377.
- Settled: the field `agent` of `NewSkillPolicy` holds an issue's wording, not an agent — the plan, lines 234 and 248.

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- No lens was skipped. The host's `security-review` skill: its lens checked the diff by hand, because the base of this review is fixed.
- The review ran no build, no full suite and no harness check again; they were green on the same commit.
- Not exercised: the servers' start on Windows (the first run is still to come), the harness check on GitHub's machine, a release
  build without the cache, a partial npm cache restore, and a weekly sync with a failing check.
- Seven claims of the docs rest on other programs' behaviour and weren't checked by the docs lens (line numbers as at
  ed4e8c90):
  - `docs/components/ci.md:12`: "npm never drops a package from it".
  - `docs/components/ci.md:63`: agent-browser's session files stay in `$XDG_RUNTIME_DIR/agent-browser`, which live sessions share.
  - `docs/components/ci.md:64`: without `DISPLAY` agent-browser starts an `Xvfb`, whose socket stays in `/tmp/.X11-unix`.
  - `docs/components/ci.md:70`: `mcp list` exits 0 also when a server failed.
  - `docs/components/ci.md:72` and `docs/adr/0018-plugins-carry-their-binaries.md:29`: an installed machine starts the servers from
    Claude Code's own copy.
  - `docs/components/ci.md:74`: the marketplace must be renamed when your settings already name ours.
  - `docs/adr/0018-plugins-carry-their-binaries.md:27`: how Windows picks the file, read from Claude Code's bundle and the Bun and
    libuv sources.

## Run verdict
