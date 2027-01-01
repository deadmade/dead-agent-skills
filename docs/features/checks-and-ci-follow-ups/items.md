# checks-and-ci-follow-ups: the parked items

The parked follow-ups of the repository checks, the workflows, the test and mutation scripts and upstream-sync.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. hr-10

- **What:** In the weekly sync job, the security scan of the skills runs only when the repository checks before it pass. When a sync breaks both, the run shows only the first failure and the second appears a week or a fix later. The scan should also run after failed checks.
- **Source:** `docs/history.md`
- **Kind and size:** check, tiny
- **Seen:** .github/workflows/sync.yml:74-79: step "Repo checks" (`node scripts/test.mjs --strict repo`) is followed by "Skill scan" with `if: steps.run.outputs.scan == 'true'`, which carries the implicit `success()` and so is skipped after a failed step.
- **Files:** `.github/workflows/sync.yml`, `docs/components/ci.md`
- **Note:** `if: ${{ !cancelled() && steps.run.outputs.scan == 'true' }}`. When the Sync step itself fails, the `scan` output may be unset and the scan stays skipped, which is fine. The later steps keep their conditions: "Open pull request" has none and stays skipped after any failure, "Report the failure" uses `failure()`. Only a real workflow run proves it; the source asked that it fail on the state of run 49289494330. docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md describes the hidden second failure and can lose that warning afterwards.

## 2. hr-11

- **What:** The weekly pstack sync reports upstream skills that are new, so someone decides to include or skip them. It does not look at upstream's agents folder, so a new agent (upstream added `pstack/agents/poteto-agent.md`) is never reported.
- **Source:** `docs/history.md`
- **Kind and size:** feature, small
- **Seen:** tools/upstream-sync/src/adapters/pstack.ts:209-219 lists only directories under `pstack/skills/` (`git ls-tree -d --name-only HEAD pstack/skills/`) and passes them to reportNew; no line of the adapter reads `pstack/agents`. The issue text for a reported name is written for skills only: tools/upstream-sync/src/sources.ts:188-196 (title "New upstream skill in cursor/plugins pstack", source link `.../pstack/skills/${skill}`, advice "add ... to SKILLS"). The upstream agent is named in the old notes: `git show bee9c842:docs/features/conductor-repairs/flow.md` line 142.
- **Files:** `tools/upstream-sync/src/adapters/pstack.ts`, `tools/upstream-sync/src/adapters/pstack.test.mjs`, `tools/upstream-sync/src/sources.ts`, `tools/upstream-sync/src/github.ts`, `tools/upstream-sync/src/types.ts`, `docs/components/packs.md`
- **Note:** The first list lacked sources.ts: an agent sent through today's reportNew would get an issue that calls it a skill, links to pstack/skills/<name> and says to add it to SKILLS. Either give agents their own issue wording (sources.ts, types.ts, github.ts) or put them in the sync's report text only. `poteto-agent` needs a place in a skip list, or it is reported at the first run. The adapter clones sparsely (pstack.ts:198), so `pstack/agents/` must be listed with ls-tree, as the skills are. The real upstream cannot be reached in a test; pstack.test.mjs works on a local repository.

## 3. hr-12

- **What:** Decision records in docs/adr/ are numbered by hand. Twice two branches took the same number and merged cleanly; only a review noticed. A check should fail when two records share a number.
- **Source:** `docs/history.md`
- **Kind and size:** check, small
- **Seen:** AGENTS.md:150-151: "A new one takes the next free number; no check notices a number used twice." `grep -n -i adr scripts/check-repo.mjs scripts/repo-facts.test.mjs scripts/test.mjs` finds nothing; scripts/check-repo.mjs:1-166 has no docs/adr section. Today's 22 files have no duplicate (`ls docs/adr | sed 's/-.*//' | sort | uniq -d` prints nothing), so the check passes on main.
- **Files:** `scripts/repo-facts.test.mjs`, `scripts/check-repo.mjs`, `AGENTS.md`, `docs/components/ci.md`
- **Note:** Put it in one place: a test in scripts/repo-facts.test.mjs (runs in the node suite) or a section in check-repo.mjs (runs in the commit hook and the sync job). It catches a clash only once both files are in one tree, which is the merge ref that pull-request CI tests. Gaps in the numbers are normal (0003, 0006, 0008 and others were removed). Remove the "no check notices" clause from AGENTS.md afterwards. scripts/ is under Stryker.

## 4. hr-14

- **What:** Windows checkouts turn text files into CRLF, and that once broke a test whose example files were matched with LF-only patterns. Git should be told to keep LF for all test example files, so this cannot happen again.
- **Source:** `docs/history.md`
- **Kind and size:** check, small
- **Seen:** .gitattributes:1-3 holds three rules only (plugins/catalog.json, plugins/flows/plugin.json, plugins/default/hooks/**); none covers a fixtures folder. Tracked fixture folders: plugins/flows/skills/audit-prompts/tests/fixtures, plugins/flows/skills/tutor/tests/fixtures, plugins/shared/diagrams/skills/bpmn/tests/fixtures, plugins/shared/diagrams/skills/pages/tests/fixtures, scripts/fixtures, tools/ado-mcp/tests/fixtures, tools/installer/core/fixtures, tools/web/web-mcp/tests/fixtures. docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md:14 already says "Fixtures listed with `eol=lf` in `.gitattributes` are safe".
- **Files:** `.gitattributes`, `docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md`, `AGENTS.md`, `docs/components/ci.md`
- **Note:** Trap: one fixture is CRLF on purpose. `git ls-files --eol` shows tools/ado-mcp/tests/fixtures/log.txt as i/crlf, and tools/ado-mcp/tests/pipeline.rs:84 (`log_crlf_and_missing_log`) reads it. A blanket `text eol=lf` over the fixture folders would turn it into LF at the next add: exempt it (`-text`). Seven fixtures are binary (the .zip and .tar.gz under scripts/fixtures/place, tools/web/web-mcp/tests/fixtures/photo.jpg; the .sha256 files beside the archives hash them), so use `text=auto eol=lf` or name the text extensions, never plain `text`. plugins/shared/diagrams/skills/pages/tests/syntax.json is an example file outside a fixtures folder. Nobody can try a Windows checkout here; the Windows job of CI shows the result.

## 5. hs-38a

- **What:** Release builds of the shipped binaries still restore the Rust build cache that ordinary runs on main save. The review recommended, as a separate step not needed for that merge, to skip the cache when the build is called for a release tag, so that a tampered cache can never reach a released binary.
- **Source:** `docs/audits/2026-12-23-review-other-harnesses.md`
- **Kind and size:** cleanup, tiny
- **Seen:** .github/workflows/crates-build.yml:101-107: the `Swatinem/rust-cache` step runs for every call; only saving is limited (`save-if: ${{ github.ref == 'refs/heads/main' && inputs.ref == '' }}`), and the comment at :106 says a release 'only restores'. .github/workflows/release.yml:47-52 calls it with the tag as `ref`. The audit's finding 1 (fix column: 'Separately, and not needed for this merge: skip rust-cache in crates-build.yml when `inputs.ref` is set'); only its first half (harnesses.yml:14 `cache-mode: none`) was done.
- **Files:** `.github/workflows/crates-build.yml`, `docs/components/ci.md`
- **Note:** CI hardening, no test can show it; the review rated the attack 'plausible', not reproduced, and the route it described (the weekly harness workflow) is closed since harnesses.yml:14. Cost: every release build compiles from cold, so the release takes longer; say so in ci.md:23-25. It cannot be tried without a release run, and AGENTS.md says to read ci.md before touching release workflows.

## 6. hs-38b

- **What:** The weekly sync workflow installs an unpinned Claude Code while holding write rights to the repository, pull requests, issues and (by default) the Actions caches. The review recommended a pin or switching its cache access off.
- **Source:** `docs/audits/2026-12-23-review-other-harnesses.md`
- **Kind and size:** cleanup, tiny
- **Seen:** .github/workflows/sync.yml:16-19 (`contents: write`, `pull-requests: write`, `issues: write`), :72 `run: npm install -g @anthropic-ai/claude-code` with no version, no `cache-mode` line in the file. .github/workflows/test.yml:39 pins `@anthropic-ai/claude-code@2.1.319`. Audit finding 1: 'sync.yml:72 already installs an unpinned package with broader rights; that is older than this branch' and 'set the cache mode or a pin in sync.yml'.
- **Files:** `.github/workflows/sync.yml`, `docs/components/ci.md`, `AGENTS.md`
- **Note:** Simplest: `cache-mode: none` at the top of sync.yml (it uses no cache), as in harnesses.yml:13-14. A pin as well means a second place to raise by hand; AGENTS.md's 'Dependency updates' list then needs sync.yml beside test.yml. The workflow runs only on schedule or by hand, so a mistake shows a week later; start it by hand once (the user, or the gh CLI) after the change.

## 7. dg-10

- **What:** The test workflow restores npm's cache only under the exact hash of package-lock.json and has no restore-keys, so every pull request that changes the lockfile (each Dependabot update) downloads all packages again, about 520 MB.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** .github/workflows/test.yml:45-49: `actions/cache/restore` with `key: npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}` and no `restore-keys`; `grep restore-keys .github/workflows/*.yml` finds nothing. docs/components/ci.md:10-11 describes the key and the 520 MB.
- **Files:** `.github/workflows/test.yml`, `docs/components/ci.md`
- **Note:** A `restore-keys: npm-${{ runner.os }}-` line is enough: a partial hit leaves `cache-hit` false, so main still saves under the new key (test.yml:57-61). `test` is a required check by job name; do not rename the job. The effect shows only on GitHub, on the next lockfile change.

## 8. dg-7

- **What:** /design-feature's SKILL.md tells the model to read `references/gate-page.md` of the diagrams plugin's pages skill by name. No repository check fails when that file is renamed or moved, so the conductor would silently point at nothing.
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** check, small
- **Seen:** plugins/flows/skills/design-feature/SKILL.md:64 and :111 name the file; it exists at plugins/shared/diagrams/skills/pages/references/gate-page.md. docs/components/diagrams.md:119-120 states: "/design-feature's SKILL.md names that file, and no check notices when it is renamed." `grep gate-page scripts/*.mjs tools/harness-compiler/src` finds no check; scripts/flows-uses.mjs:63-69 checks only skills, agents and workflows by name.
- **Files:** `scripts/flows-uses.mjs`, `scripts/flows-uses.test.mjs`, `scripts/check-repo.mjs`, `docs/components/diagrams.md`, `docs/components/flows.md`
- **Note:** Smallest form: a check that every `references/<file>` of `<plugin>:<skill>` named in flows' own text exists under that plugin's skill folder (catalog.json gives the plugin's source). When it lands, delete the "no check notices" half-sentence in diagrams.md:119-120.

## 9. hs-30

- **What:** The harness check should also open a page in web-mcp's browser in each harness. Today it only calls `fetch`, so it stayed green on the Codex package in which search and the browser failed with 'no browser for search' (Codex stripped the variables that name the browser and the screen). The new check must fail on that old package.
- **Source:** `docs/features/other-harnesses/flow.md`
- **Kind and size:** check, medium
- **Seen:** scripts/check-harnesses.mjs:49, :106-109, :147-149: the fake model's only web call is `fetch` on a plain page; WEB_TOOLS (:16) is used only to see that the tools are offered (:330-333). runIn (:226-234) passes the harness only HOME, PATH and proxy variables, so no browser variable is even there to be lost. The fix it must detect is commit 4bb3aa08 (BROWSER_VARS in codex-antigravity.ts).
- **Files:** `scripts/check-harnesses.mjs`, `.github/workflows/harnesses.yml`, `docs/components/ci.md`
- **Note:** To fail on the old package, the script must hand the harness a browser that is reachable only through the stripped variables (WEB_MCP_CHROME, DISPLAY/WAYLAND_DISPLAY) and let the fake model call `browser open` or `rows` on the local page, then assert the reply is a page, not 'no browser'. CI needs a browser and a display: `libexec/agent-browser install` (a download) and Xvfb, or the step is skipped where no browser exists. The script's HTTP_PROXY points everything at the fake model; the browser's own traffic must stay on 127.0.0.1. Verifying means `npm run check:harnesses` with cargo, codex and agy (both on PATH here; opencode is not). Coordinate with hs-24 (same variable list).

## 10. hs-39

- **What:** The harness check hard-codes the /fix flow to see whether a long flow reaches the model whole in Codex and opencode. The review suggested, as an option, to compare the longest flow instead. The sizes the review named (/upgrade 47,236 bytes, /fix 43,534) no longer hold: the build now stops any flow over 19,000 characters (19,545 for /design-feature), so the longest flow today is most likely /design-feature.
- **Source:** `docs/audits/2026-12-23-review-other-harnesses.md`
- **Kind and size:** check, tiny
- **Seen:** scripts/check-harnesses.mjs:19 `const FLOW = 'fix'; // a long one, to see whether it arrives whole`, used at :48, :107, :146, :354-365. tools/harness-compiler/src/flows/compose.ts:377-379 `const LIMIT = 19000` and `LIMITS = { 'skills/design-feature/SKILL.md': 19545 }`, enforced at :424-426; docs/components/flows.md:67-70 describes the limit. The review ran on the branch before the flows were shortened (b833c1f2, #283, on main before 6000826d); README.md no longer lists flows that Antigravity cuts (no 'only the first' text in it).
- **Files:** `scripts/check-harnesses.mjs`, `docs/components/ci.md`
- **Note:** Text and premise corrected, status unchanged. What is left is small: pick the longest built conductor at run time (or name /design-feature) instead of 'fix'. Whether /fix is still among the long ones was not measured, because that needs a build (forbidden here); its source SKILL.md has 7,963 bytes against /design-feature's 13,297. With every flow under 19,545 characters and Antigravity's cut at 24,000, the gain is low; the planner may drop it. Changing FLOW also changes the prompts at :48, :107 and :146, so the fake model's expected skill id follows.

## 11. hc-4a

- **What:** Nobody has checked that Claude Code on Windows starts an MCP server (web-mcp, http-runner, ado-mcp) from the binary its plugin carries. The plugins name the binary without `.exe`, and that Windows then finds `<name>.exe` was only read from source. A job on GitHub's Windows runner can check it without the user's machine: install the plugins from the `release` branch into Claude Code there and read `claude mcp list`.
- **Source:** `docs/history.md`
- **Kind and size:** check, small
- **Seen:** Still unchecked: docs/adr/0018-plugins-carry-their-binaries.md:25-28 ('read from Claude Code 2.1.334's Windows bundle and the Bun and libuv sources; not yet run on Windows'); the hand check was skipped by the user (git show af99638e:docs/features/ship-binaries-in-release/flow.md:37). Not needs-user, because everything the check needs is reachable from this repository: (1) the `release` branch carries both platforms' binaries (`git ls-tree -r --name-only origin/release` lists .claude-plugin/web-mcp/libexec/web-mcp.exe, .claude-plugin/http-runner/libexec/http-runner.exe, .claude-plugin/mcp-azure/libexec/ado-mcp.exe; fb302a59 'Distribution v0.7.0'); (2) .github/workflows/test.yml:25,38-39 already installs Claude Code on windows-latest; (3) the Linux run of the same check needed no account: 'No sign-in was needed for `plugin marketplace add`, `plugin install` or `mcp list`' (git show af99638e:docs/features/ship-binaries-in-release/e2e/task-9-results.md:93); (4) docs/components/ci.md:132-148 is the written recipe (`claude --debug-file <log> mcp list` shows each server's path and whether it starts); (5) .github/workflows/harnesses.yml:3-4 is the precedent for an account-free check of the packages in a harness, Linux only today (harnesses.yml:18).
- **Files:** `.github/workflows/harnesses.yml`, `docs/components/ci.md`, `docs/adr/0018-plugins-carry-their-binaries.md`, `docs/history.md`
- **Note:** The first reader's reason against a CI job ('it would need Claude Code with the release packages') does not hold: a job can check out the `release` branch and install Claude Code. The answer exists only after the job ran on GitHub's Windows runner (a push plus `workflow_dispatch`, or a pull_request trigger while it is tried); nothing local on Linux shows it. Traps: `mcp list` says whether a server starts only in a folder Claude Code trusts (ci.md:147), so the job must seed that trust in an empty CLAUDE_CONFIG_DIR; ado-mcp exits without ADO_ORG_URL (scripts/check-harnesses.mjs:17 uses dummy values); a marketplace added as a folder runs the plugins from that folder, while ci.md:135-145's git redirect also covers Claude Code's cache copy; that `mcp list` needs no sign-in was measured on Linux with 2.1.332 only. Do not make the job a required check (ci.md:59 lists the required names). Whether it stays as a weekly check or runs once is the planner's choice. If the job cannot be made to work, the fallback is the user running `claude mcp list` once on the Windows machine; then this is needs-user again. Either way the result goes into ADR 0018 line 27-28 and the row leaves docs/history.md.

## 12. tt-38

- **What:** The theme check refuses an unknown colour role, but accepts unknown keys under `fonts` and `bpmnColours`. A sixth BPMN colour in theme.json would silently become a colour name that process files may use, and an extra font key a CSS variable on every page.
- **Source:** `docs/features/shared-theme/flow.md`
- **Kind and size:** check, small
- **Seen:** scripts/theme-copies.mjs:30 checks only that `sans` and `mono` exist; :38-40 check that the five names exist and that every entry is hex, with no "unknown" branch like :36 has for roles. :106 and :111 copy every `bpmnColours` entry into `COLOURS`, and plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs:184-185 accepts any key of `COLOURS` as a colour ("known are ${Object.keys(COLOURS).join(', ')}"). :92-96 turn every `fonts` key into a `--<name>` variable.
- **Files:** `scripts/theme-copies.mjs`, `scripts/theme-copies.test.mjs`
- **Note:** Today's tools/theme/theme.json must still pass. ADR 0024 or docs/components/diagrams.md may list the keys; check their wording.

## 13. tt-39

- **What:** When theme.json has several mistakes, the repository check reports them as one problem with line breaks inside, so only the first line carries the file name.
- **Source:** `docs/features/shared-theme/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** scripts/check-repo.mjs:134-135: `catch (error) { problems.push(`tools/theme/theme.json: ${error.message}`); }`, while `readTheme` throws `new Error(problems.join('\n'))` (scripts/theme-copies.mjs:41). The script's own entry code already splits it (scripts/theme-copies.mjs:138 `error.message.split('\n')`, :141).
- **Files:** `scripts/check-repo.mjs`
- **Note:** A JSON syntax error has one line and must keep working. check-repo.mjs has no unit test for this part (the review settled that by the plan), so try it by hand with a broken copy of the theme outside the repository.

## 14. tt-40

- **What:** In the theme script the helper `js` writes only strings and objects of strings, but its name suggests general JavaScript output; the review proposed the name `objectLiteral`. Nobody picked the finding.
- **Source:** `docs/audits/2026-12-21-review-branch-shared-theme.md`
- **Kind and size:** cleanup, tiny
- **Seen:** scripts/theme-copies.mjs:81 `const js = (value, indent = '') => {`, used at :84, :109, :111, :112. The report's finding 5 (docs/audits/2026-12-21-review-branch-shared-theme.md:26) is outside "Picks: 1, 2, 3, 4" (:42); docs/features/shared-theme/flow.md (Review) says "Finding 5 left (plausible only)".
- **Files:** `scripts/theme-copies.mjs`
- **Note:** A rename inside one file, no export. The verifier rated it plausible only; the generated copies must come out byte for byte the same (`node scripts/theme-copies.mjs`, then `git diff` shows nothing). Touches the same file as tt-38.

## 15. hs-35b

- **What:** scripts/test.mjs supports a working folder (`cwd`) and an environment (`env`) per test command, but no command sets either.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** scripts/test.mjs:49 documents 'A command is { file, args, cwd (relative to the root), env }'; :124 and :130 read `c.cwd` and `c.env`; none of the commands at :46, :53, :58, :72-73 sets them.
- **Files:** `scripts/test.mjs`, `scripts/test.test.mjs`

## 16. hs-35c

- **What:** tools/upstream-sync has an unused import in its context module.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** tools/upstream-sync/src/system/context.ts:2 imports `existsSync`; the name occurs once in the file (the import itself). Every other imported name occurs at least twice.
- **Files:** `tools/upstream-sync/src/system/context.ts`

## 17. tt-25

- **What:** The Node mutation run clears the Claude credentials and the Bedrock and Vertex switches, but not `CLAUDE_CODE_USE_FOUNDRY`, a third switch to another provider, so a mutant could still start a billed session through it.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** package.json:10: `unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN CLAUDE_CODE_OAUTH_TOKEN CLAUDE_CODE_USE_BEDROCK CLAUDE_CODE_USE_VERTEX`; no FOUNDRY anywhere in scripts/, tools/, plugins/flows or docs/components (grep). docs/components/mutation-testing.md:107 names only "the Bedrock and Vertex switches".
- **Files:** `package.json`, `docs/components/mutation-testing.md`
- **Note:** Check Claude Code's current list of provider and credential variables before adding only this one (Foundry also has its own key variables).

## 18. tt-23

- **What:** upstream-sync removes every `GIT_*` variable before it runs git, also `GIT_CEILING_DIRECTORIES`, which the Node mutation run sets to keep git inside Stryker's copy. So in a mutation run only the working directory keeps upstream-sync's git calls away from the real repository; a mutant that drops it would reach it.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** bug, small
- **Seen:** tools/upstream-sync/src/system/context.ts:9 `const cleanEnv = () => ...filter(([key]) => !key.startsWith('GIT_'))`, used at :18; tools/upstream-sync/src/text.test.mjs:74-75 deletes every `GIT_*` from process.env. package.json:10 (`mutate:node`) exports `GIT_CEILING_DIRECTORIES=$PWD/.stryker-tmp`; docs/components/mutation-testing.md:106-107 gives the reason.
- **Files:** `tools/upstream-sync/src/system/context.ts`, `tools/upstream-sync/src/text.test.mjs`, `tools/upstream-sync/src/application.test.mjs`, `docs/components/mutation-testing.md`
- **Note:** The other route, Stryker's sandbox outside the checkout, failed and is written down in docs/solutions/stryker-sandbox-outside-the-checkout-cannot-find-smol-toml.md; don't retry it. The fix is to let `GIT_CEILING_DIRECTORIES` through (it names no repository, it only stops the search upwards) while the commit hook's `GIT_DIR` and `GIT_INDEX_FILE` still go (AGENTS.md:138-139). application.test.mjs:35 and plugins/flows/tests/snapshot.test.mjs:13 strip the same way. Proving it needs a mutation run or a test that sets the variable.

## 19. tt-34

- **What:** The mutation testing page shortens the package name to `tap-runner`; write `@stryker-mutator/tap-runner` in full.
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/components/mutation-testing.md:16: "`npm ci` installs StrykerJS (`@stryker-mutator/core` and `tap-runner`, exact versions in `package.json`)." The package is `@stryker-mutator/tap-runner` (package.json:41).
- **Files:** `docs/components/mutation-testing.md`
