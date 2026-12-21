# Slim 0.7.0: plan

<!-- glance -->

```
Plan: Slim 0.7.0: plan · 17 tasks · ~116860 lines · 486 files
 1  [1 Let releases run again]
 2  [2 Release by merging a pu… ←1]
 3  [3 Ask for a typed title ←2]
 4  [4 Take Codex out of the i… ←3]  [9 Take lookup out of web-… ←3]
 5  [5 Take the old-version cl… ←4]  [7 Print the rules from a … ←4]  [10 Take experiments and we… ←9]
 6  [6 Take mcp-github and unu… ←5]
 7  [8 Build for Claude Code o… ←4,6,7]
 8  [11 Run the checks by simpl… ←8,10]  [13 Drop /understand and th… ←8]
 9  [12 Take weak tests out of … ←11]  [14 Drop the pack parts and… ←13]  [15 Put the old runs on one… ←13]
10  [16 Shorten the documents ←14,15]
11  [17 Release 0.7.0 and check… ←16]

#   does                                                          files  adds                            size
1   Repairs the two tests that stop every release, and puts thi…  4      `triesFor` in plugins/default…  ~50
2   release-please proposes the next version, and merging its p…  19     release-please-config.json, .…  ~620
3   A pull request without a type in its title fails a check, a…  11     .github/workflows/title.yml, …  ~110
4   The installer sets up Claude Code only and no longer asks w…  43     nothing new                     ~2400
5   The installer stops looking for what versions before 0.7.0 …  30     nothing new                     ~850
6   mcp-github, the dcg toggle, the updates page, Night City's …  23     nothing new                     ~620
7   The session-start hook becomes one short script that prints…  22     nothing new                     ~950
8   The build makes Claude Code packages only, and the sources …  54     nothing new                     ~900
9   web-mcp keeps search, fetch, browser and rows.                29     nothing new                     ~2900
10  Finished experiments, an unused setting and tests that guar…  35     nothing new                     ~2000
11  The checks no longer depend on a routing script, and three …  16     nothing new                     ~1250
12  Tests that pin wording, repeat another test or test Node it…  15     nothing new                     ~520
13  /explain sends people who want to practise to /tutor, and /…  13     nothing new                     ~560
14  Skills, hooks, agents and evals that nothing reads go, and …  46     `skippedSkills` beside `skipp…  ~9600
15  One page keeps a line per old run, the tool verdicts and th…  113    docs/history.md                 ~93000
16  README, AGENTS.md and the component pages say only what is …  12     nothing new                     ~500
17  You merge the release pull request; I check that 0.7.0 is c…  1      nothing new                     ~30
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                           | what                                                                                          | req     |
| --------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------- | ------- |
| entry point     | `.github/workflows/release.yml:59`              | today every merge cuts a patch; release-please's pull request takes its place                 | R2, R3  |
| entry point     | `tools/installer/install.ts:67`                 | the installer's flow, top to bottom; loses the Codex branch and the clean-up steps            | R5      |
| entry point     | `tools/web/web-mcp/src/main.rs:12`              | web-mcp's modules; lookup goes                                                                | R6      |
| call site       | `tools/installer/steps/codex.test.ts:623`       | the test that downloads the release being made and blocks it                                  | R1      |
| call site       | `tools/upstream-sync/src/application.ts:51`     | builds the titles of the weekly sync pull requests                                            | R10     |
| call site       | `.github/dependabot.yml:3`                      | Dependabot's entries, without a type today                                                    | R10     |
| call site       | `.github/workflows/crates-build.yml:20`         | takes its list of servers from the routing script, also in a release                          | R4, R11 |
| call site       | `scripts/check-repo.mjs:29`                     | imports the names of the Rust packages from the old release script                            | R2      |
| call site       | `plugins/flows/skills/explain/SKILL.md:3`       | points to /understand; will point to /tutor                                                   | R8      |
| module touched  | `tools/harness-compiler/src/targets/index.ts:1` | the list of harnesses the build serves; Codex leaves it                                       | R6, R12 |
| module touched  | `tools/harness-compiler/src/runtime/run.mjs:20` | prints the rules at session start, wrapped in Codex handling                                  | R7      |
| module touched  | `tools/installer/core/settings.ts:102`          | deletes keys that old installers wrote                                                        | R5      |
| module touched  | `tools/upstream-sync/src/adapters/tob.ts:71`    | copies a pack with parts nobody reads                                                         | R9      |
| module touched  | `tools/upstream-sync/src/adapters/pstack.ts:33` | skills a sync leaves out on purpose; the dropped ones join this list                          | R9      |
| must not change | `tools/installer/core/plugins.ts:86`            | plugins of ours that the marketplace no longer lists get uninstalled                          | R5      |
| must not change | `tools/installer/core/release.ts:35`            | a stale cached installer hands over to the newest release                                     | R5      |
| must not change | `tools/installer/core/settings.ts:121`          | settings the user chose are never overwritten                                                 | R5      |
| must not change | `scripts/place-binaries.mjs:23`                 | the servers in the packages are checked against their checksums                               | R4      |
| must not change | `.github/workflows/release.yml:188`             | the release branch, from which machines install, only moves forward and only after publishing | R4      |
| must not change | `tools/web/web-mcp/src/guard.rs:1`              | web-mcp's protection against private addresses and untrusted text                             | R6      |
| must not change | `scripts/flows-uses.mjs:1`                      | the check that every pack file and quoted sentence the conductors use exists                  | R8, R9  |

### Flow

```flow
you     @1,1  You                                          {stage 1}
pr      @2,1  Pull request | typed title                   {stage 1}
check   @2,2  Title check | refuses a title without a type {new, stage 1}
main    @3,1  main                                         {stage 1}
rp      @4,1  release-please | reads the types             {key, new, stage 2}
relpr   @4,2  Release pull request | version and notes     {new, stage 2}
draft   @5,1  Draft release | tagged, not public           {new, stage 3}
build   @6,1  Build | servers and installer                {stage 3}
branch  @7,1  release branch | machines update from it     {db, stage 4}
you -> pr: opens                {stage 1}
check -> pr: allows             {new, stage 1}
pr -> main: squash              {hot, stage 1}
main -> rp: every merge         {hot, new, stage 2}
rp -> relpr: keeps current      {hot, new, stage 2}
rp -> draft: once you merge it  {hot, new, stage 3}
draft -> build: same run        {hot, new, stage 3}
build -> branch: published      {hot, stage 4}
stage 1: You merge work as today, with a title such as "fix: …" or "feat!: …".
stage 2: release-please keeps one pull request open with the next version and its notes.
stage 3: You merge that one when you want to release. The release stays hidden while the servers are built.
stage 4: Only a complete release is published and reaches your machines.
```

### Files

```files
~ .github/workflows/release.yml  release-please decides; draft until built
~ .github/workflows/test.yml  no routing script
~ .github/workflows/crates.yml  path rules instead of routing; no Nix and old-Rust jobs
~ .github/workflows/crates-build.yml  a fixed list of the three servers
- .github/workflows/changes.yml  the routing script's workflow
+ .github/workflows/title.yml  refuses a pull request title without a type
~ .github/dependabot.yml  typed titles
+ release-please-config.json  how versions and notes are made
+ .release-please-manifest.json  the last released version
- scripts/release.mjs  release-please does this now
- scripts/release.test.mjs
- scripts/ci-changes.mjs  routing
- scripts/ci-changes.test.mjs
- scripts/cargo-workspace.mjs  a style rule
- scripts/cargo-workspace.test.mjs
- scripts/plugin-dirs.mjs  a naming rule
- scripts/plugin-dirs.test.mjs
- scripts/repo-scripts.test.mjs  tests that search workflow text
- scripts/test.test.mjs  tests of the test runner
~ scripts/check-repo.mjs  without the checks whose helpers go
~ scripts/test.mjs  no coverage floor
~ tools/installer/install.ts  one harness, no clean-up, no updates page
~ tools/installer/core/settings.ts  no old keys, no dcg
~ tools/installer/core/plugins.ts  no checks for old layouts
~ tools/installer/core/tools.ts  no old copies and uv
~ tools/installer/ui/view.ts  the terminal's own colours
- tools/installer/steps/codex.ts  Codex setup
- tools/installer/core/codex.ts
- tools/installer/core/agents.ts
- tools/installer/core/rules-migration.ts
- tools/installer/system/harness-setup.ts
- tools/installer/steps/leftovers.ts  clean-up after retired plugins
- tools/installer/steps/dcg.ts  the dcg toggle
~ tools/harness-compiler/src/targets/index.ts  Claude Code only
- tools/harness-compiler/src/targets/codex.ts
- tools/harness-compiler/src/templates/codex.ts
- tools/harness-compiler/src/templates/hosts/codex.ts
- tools/harness-compiler/src/runtime/run.mjs  replaced by the rules script itself
- tools/harness-compiler/src/runtime/codex.mjs
~ plugins/default/hooks/rules.mjs  prints the rules, nothing else
~ plugins/catalog.json  without mcp-github and Atlassian
- plugins/opt-in/mcp/mcp-github/plugin.json
- plugins/flows/skills/understand/SKILL.md
- plugins/flows/skills/evaluate/references/doc-vs-code.md
~ plugins/flows/skills/evaluate/SKILL.md  tools only
~ plugins/flows/skills/explain/SKILL.md  offers /tutor to practise
- tools/web/web-mcp/src/lookup/mod.rs  the lookup tool, with its folder
~ tools/web/web-mcp/src/tools.rs  four tools
- tools/web/web-mcp/examples/h4.rs  a finished experiment
- tools/web/web-mcp/benches/extract.rs  never run
~ tools/upstream-sync/src/sources.ts  typed titles, smaller packs
~ tools/upstream-sync/src/adapters/tob.ts  without the unread parts
~ tools/upstream-sync/src/adapters/pstack.ts  skips the unread skills
~ tools/upstream-sync/src/adapters/mattpocock.ts  skips the unread skills
+ docs/history.md  one line per old run, tool verdicts, ideas that still apply
~ docs/components/installer.md
~ docs/components/harness-compiler.md
~ docs/components/ci.md
~ README.md
~ AGENTS.md
```

### Seams

- the version: resolved in release-please-config.json and .release-please-manifest.json; never seen by scripts, workflows or sources, which only read package.json
- the kind of a change: resolved in the pull request's title; never seen by anything but the title check and release-please
- the harness: resolved in tools/harness-compiler/src/targets and src/templates/hosts; never seen by plugins/ and the installer's core
- a plugin that no longer exists: resolved in retiredPlugins in tools/installer/core/plugins.ts; never seen by name anywhere
- what a sync leaves out: resolved in the adapter's skip list in tools/upstream-sync/src/adapters; never seen by the conductors

### Decisions

Yours:

- **D1** Which unused plugins go? → mcp-github goes; shop and mcp-azure stay
- **D2** How much of the multi-harness support stays? → Codex code goes; the neutral sources and the check that keeps them neutral stay, with a record of the last commit that had Codex
- **D3** Which plugins and tools stay besides the core? → csharp-skills, postgres and http-runner stay; web-mcp's lookup tool goes
- **D4** Which larger features stay? → the whole-repository mode of /review-code, the picture pages and the installer's clean slate stay; the dcg toggle goes
- **D5** What does a feature do to the version? → it raises the middle number, and so does a breaking change while we are on 0.x
- **D6** How is a release made? → release-please keeps a release pull request, and you release by merging it
- **D7** When does /tutor land? → before the clean-up, and it must keep working
- **D8** What else goes? → /understand, the document kind of /evaluate, the installer's updates page, its Night City colours and its long messages for macOS and ARM
- **D9** What happens to old run notes? → new ones are merged as today; the old folders leave the files, git keeps them, and one history page has a line per run
- **D10** What happens to old ideas and tool verdicts? → the ones that still apply go on the same history page; evidence that decision records cite is kept
- **D11** Which GitHub checks go? → the routing script, the check against an old Rust version and the Nix packages of the servers
- **D12** How is the work split? → four pull requests: repair, release-please, old code, old documents and vendored files

My calls, to correct if you disagree:

- **D13** Is a draft release used? → yes, published only once the servers and the installer are attached
- **D14** Where does the first release start counting? → at the commit before the second pull request, named once in the config, because the old tags sit beside main
- **D15** How do pull requests merge? → by squash only, with the title as the message; I change the two GitHub settings for that and make the title check required
- **D16** What type do automatic pull requests get? → `fix(deps)` for what ships (weekly syncs, Rust and skill packages), `ci` and `build` for the rest
- **D17** Does the unread part of a pack go? → yes, if no conductor, step or reference names it; a sync then leaves it out for good
- **D18** Does the rules hook change? → yes, to a short script that only prints the rules; it counts as done only after a real session shows them
- **D19** Which tests go? → the ones in the tests report's group A, minus those the second check asked to keep, plus the tests of removed code; the coverage floor goes too
- **D20** What about Codex on your machines? → 0.7.0 doesn't touch it; its plugins stay on 0.6 until you remove them
- **D21** What replaces the updates page? → nothing to pick: each installer run updates our outdated plugins and the summary names them
- **D22** Does the drawing test keep its time limit? → no, because the check machines are slower than the limit; the test checks the rule for the number of tries instead
- **D23** Does the check that all version numbers agree stay? → yes, because release-please skips a file it can't read without failing
- **D24** Does the clean slate still keep dcg's hook? → yes, always, although the toggle goes
- **D25** Does the installer still list jq and python3 as missing? → no, nothing you get by default uses them

From the plan review, decided by you:

- **D26** Do the weak tests of mcp-azure go too, beyond group A of D19? → yes, 27 of them; those that guard data and the token stay
- **D27** How does a failed release get repaired? → the release workflow can be started by hand with a tag, and builds that tag again with the current workflow
- **D28** Does the release pull request follow every merge? → yes, release-please always refreshes it, so its checks run against the newest main
- **D29** What does the installer say when adding our marketplace fails? → Claude Code's own error and the one settings entry to delete, because removing the marketplace also deletes plugins and saved tokens
- **D30** How is the update from 0.6 tested? → two throwaway setups are made on 0.6 before the release; one is updated by Claude Code, one by the installer
- **D31** What do the notes of 0.7.0 say? → release-please's lines, plus a list of what is gone, added after publishing
- **D32** Where does cited evidence live? → where it is: the ten cited files stay in `docs/features/`, the rest of their folders goes
- **D33** In which form does the rules hook print? → plain text, which Claude Code adds to the context (measured in a real session) and which names no harness
- **D34** How do the unread vendored files go? → they are deleted directly; a preview of the next sync must leave them out
- **D35** What stays of the code that compares harnesses? → the `Target` type with one entry, as the open door; the reports about what a harness can't do go

## Global Constraints

- the version: resolved in release-please-config.json and .release-please-manifest.json; never seen by scripts, workflows or sources, which only read package.json
- the kind of a change: resolved in the pull request's title; never seen by anything but the title check and release-please
- the harness: resolved in tools/harness-compiler/src/targets and src/templates/hosts; never seen by plugins/ and the installer's core
- a plugin that no longer exists: resolved in retiredPlugins in tools/installer/core/plugins.ts; never seen by name anywhere
- what a sync leaves out: resolved in the adapter's skip list in tools/upstream-sync/src/adapters; never seen by the conductors
- One implementation gets no interface; one caller gets no helper; no option nobody sets. (One exception, D35: the harness compiler's `Target`.)
- Rust tasks load the skill `rust-skills:rust-best-practices`.
- Commit messages are one sentence with a type in front and no co-author line. Stage the task's own files by name, never `git add -A`. Never commit `docs/features/slim-0-7-0/.usage-local.txt`.
- The grounding reports cite 559c7380; find a place by its name, not by its line. A report's "keep" beats its "remove".
- Each task also edits the sentences in README.md, AGENTS.md, GLOSSARY.md, THIRD_PARTY.md, the component pages and the plugin READMEs that name what it removes: `git grep` the removed names before its commit. Task 16 shortens what is left.
- After every task: `npm test` and `npm run typecheck` pass, and for Rust also `cargo clippy --workspace --all-targets --locked -- -D warnings` and `cargo fmt --all -- --check`. On this machine Node 26, cargo and treefmt come from `nix develop`.

### Pull requests

Each is its own branch from a fresh `origin/main`, opened and linked when its last task is done. The run then stops with
`now: Waiting for you: merge pull request <n>`. The pull request release-please opens is not merged before Task 17.

| #   | branch                | tasks    | title                                                                            | after the merge                                                                                           |
| --- | --------------------- | -------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | `slim-0-7-0`          | 1        | `fix: let releases run again`                                                    | the old workflow publishes the last 0.6 release; you run its installer once on every machine, Windows too |
| 2   | `slim-release-please` | 2, 3     | `ci: release by merging a release pull request`                                  | nothing is released                                                                                       |
| 3   | `slim-drop-unused`    | 4 to 13  | `feat!: drop Codex, old clean-ups and the parts nobody uses`                     | release-please opens the pull request for 0.7.0; it waits                                                 |
| 4   | `slim-old-files`      | 14 to 16 | `chore: drop old run notes and unread vendored files, and shorten the documents` | Task 17                                                                                                   |

### Test seams

| boundary                                                       | a test there catches                                                             | it misses                                                                      |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| the pure functions of `tools/installer/core/`                  | a lost user setting, a wrong plugin picked for removal, a wrong version compared | what Claude Code does with the result                                          |
| the installer in a terminal with a scratch `CLAUDE_CONFIG_DIR` | a broken import, a step in the wrong order, a fresh machine that can't be set up | Windows                                                                        |
| `node plugins/default/hooks/rules.mjs` as a program            | missing or changed rules                                                         | whether a session reads it; one real session shows that                        |
| `buildTree()` of the harness compiler                          | a missing plugin, a wrong manifest, a conductor without its text                 | whether Claude Code loads it; `claude plugin validate` and the real session do |
| web-mcp's tool list and calls over stdio                       | a missing tool, a changed reply                                                  | live websites                                                                  |
| a sync adapter's `run()` against a fake upstream               | a deleted file coming back, a removed skill reported as new                      | an upstream that changed its layout; `npm run sync -- preview` shows it        |
| `release-please release-pr --dry-run` against GitHub           | a wrong config, a wrong next version                                             | the publish steps; Task 17 runs them for real                                  |
| two throwaway setups on 0.6, updated to 0.7.0                  | lost settings, a plugin that stays behind, a failed update                       | Windows                                                                        |

### Review Focus

- A settings file where the user picked their own theme, status line, sandbox keys or output style: each is still there afterwards (Task 5).
- A clean slate on a machine with dcg: its hook is still in settings.json (Task 6).
- `rules.md` with quotes, line breaks and non-ASCII text: the session gets it unchanged (Task 7).
- A build that fails after the version is tagged: `releases/latest` still names the release before it (Task 2).
- A title with a scope that Dependabot writes, such as `build(deps-dev): bump x`: the title check lets it pass (Task 3).

### Task 1: Let releases run again

**Does:** Repairs the two tests that stop every release, and puts this run's notes on main.
**Delivers:** R1
**Depends on:** none
**Adds:** `triesFor` in plugins/default/skills/bpmn/scripts/draw.mjs
**Size:** ~50

**Files:**

- Modify: `tools/installer/steps/codex.test.ts`
- Modify: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Modify: `plugins/default/skills/bpmn/tests/draw.test.mjs`
- Modify: `.gitattributes`

- [ ] **Step 1: See the installer test fail without a network.** Run `unshare -rn sh -c 'ip link set lo up; exec node --test tools/installer/steps/codex.test.ts'` after `npm run build:harnesses`. Expected: "Codex offers shop when web-mcp has a build for the platform" fails on a download.
- [ ] **Step 2: Let that test find web-mcp on PATH.** Pass `true` as its `webMcpOnPath` argument, so nothing is downloaded. Its assertions stay.
- [ ] **Step 3: Run all installer tests the same way**, with `'tools/installer/**/*.test.ts'`. Expected: all pass. A test that still needs the network gets the same treatment, not a skip.
- [ ] **Step 4: Drop the time limit of the drawing test.** The limit is the only thing that guards the rule "one try for more than 100 steps" today. So in `draw.mjs` the expression at `const tries =` becomes `export const triesFor = (steps) => (steps > 100 ? 1 : ARRANGEMENTS);`, and a small test asserts `triesFor(101) === 1` and `triesFor(100) === 10`. The big test loses its time limit and is called "a very large process is drawn".
- [ ] **Step 5: Keep LF in the file the Windows test compares.** Add `plugins/flows/plugin.json text eol=lf` to `.gitattributes`.
- [ ] **Step 6: Run `npm test`.** Expected: `repo` and `node` pass.
- [ ] **Step 7: Commit** the four files with `fix: stop the tests from downloading the release being made`, then the run folder, GLOSSARY.md and ADRs 0022 and 0023 with `docs: plan the slim 0.7.0 release`.
- [ ] **Step 8: Open pull request 1.** Expected: `test (ubuntu-latest)`, `test (windows-latest)` and `skills` are green without a bypass.
- [ ] **Step 9: After the merge, check the release.** `gh release view --json tagName,assets` names a 0.6 version above 0.6.95 with `installer.tgz` and the server archives. Stop until the user says that its installer ran on every machine.

### Task 2: Release by merging a pull request

**Does:** release-please proposes the next version, and merging its pull request builds and publishes it.
**Delivers:** R2, R3, R4
**Depends on:** Task 1
**Adds:** release-please-config.json, .release-please-manifest.json, the action `googleapis/release-please-action`
**Size:** ~620

**Files:**

- Create: `release-please-config.json`
- Create: `.release-please-manifest.json`
- Modify: `.github/workflows/release.yml`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `treefmt.toml`
- Modify: `scripts/check-repo.mjs`
- Modify: `scripts/repo-facts.test.mjs`
- Delete: `scripts/release.mjs`
- Delete: `scripts/release.test.mjs`
- Delete: `scripts/repo-scripts.test.mjs`
- Delete: `docs/adr/0006-release-on-every-merge.md`
- Delete: `docs/solutions/release-notes-list-everything-since-the-last-tag-on-main.md`
- Modify: `docs/solutions/google-results-are-goto-links-that-resolve-only-a-few-times.md`
- Modify: `docs/adr/0018-plugins-carry-their-binaries.md`
- Modify: `docs/components/ci.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Write the config.** `<sha>` is the commit on main that the last 0.6 tag was cut from (`git merge-base origin/main <tag>`), `<last>` its version:

```json
{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "release-type": "node",
  "include-component-in-tag": false,
  "bump-minor-pre-major": true,
  "always-update": true,
  "draft": true,
  "force-tag-creation": true,
  "ignore-pull-request-overrides": true,
  "last-release-sha": "<sha>",
  "packages": { ".": {} },
  "extra-files": [
    { "type": "toml", "path": "Cargo.toml", "jsonpath": "$.workspace.package.version" },
    { "type": "toml", "path": "Cargo.lock", "jsonpath": "$.package[?(@.name.value=='web-mcp')].version" },
    { "type": "toml", "path": "Cargo.lock", "jsonpath": "$.package[?(@.name.value=='browser-core')].version" },
    { "type": "toml", "path": "Cargo.lock", "jsonpath": "$.package[?(@.name.value=='ado-mcp')].version" },
    { "type": "toml", "path": "Cargo.lock", "jsonpath": "$.package[?(@.name.value=='http-runner')].version" }
  ]
}
```

The manifest is `{ ".": "<last>" }`.

- [ ] **Step 2: Bring main's version up to the last release**, while the old script still exists, because an installer run from a checkout hands over to any newer release: write `<last>` into every place `versionBumps()` in `scripts/release.mjs` lists. `node scripts/check-repo.mjs` reports no version drift.
- [ ] **Step 3: Rewrite `release.yml`.** It runs on every push to main without a path filter, and by hand (`workflow_dispatch`) with a required input `tag`. It keeps `concurrency: release`. Its jobs:
  - `release-please` (contents, pull-requests and issues: write): `googleapis/release-please-action@27f1e904f8f8f51ba798e71484ab92895a74d0dc # v5.0.4`, outputs `release_created` and `tag_name`. It is skipped on a run by hand.
  - `binaries`: `crates-build.yml` with `ref` the tag, when `release_created` or on a run by hand. The tag is the input or else `tag_name`, here and in the jobs after it; each runs when the one before succeeded, also when `release-please` was skipped.
  - `publish`: today's steps up to the upload of `native`, with the download limited to the server archives (`pattern: '*-x86_64-*'`), so that a re-run doesn't attach `native.tar`, then `gh release upload "$TAG" dist/* --clobber`, then publish the draft: `gh api -X PATCH "$(gh release view "$TAG" --json apiUrl -q .apiUrl)" -F draft=false -f make_latest=legacy -f target_commitish=main`. `legacy` keeps an older version published late from becoming the latest. `target_commitish=main` is for a run by hand after a repaired workflow: GitHub refuses the workflow's token when the release's commit has other workflow files than main, and the existing tag doesn't move.
  - `release-branch`: as today, after `publish`.

  `version` and `check` go: the release pull request passed the same checks on the same files, because `always-update` keeps it on the newest main.

- [ ] **Step 4: Remove the old release script and its tests**, and the `release` entry in `package.json`. `workspacePackages` moves into `check-repo.mjs`, its one user, where the version check stays. In `repo-facts.test.mjs` the test "ci-changes routes every Rust package" goes, with its imports of `release.mjs` and `ci-changes.mjs`. `CHANGELOG.md` joins treefmt's `excludes`.
- [ ] **Step 5: Check the config against GitHub.** Commit, push the branch, then run `npx release-please@17.13.1 release-pr --dry-run --repo-url=deadmade/dead-agent-skills --target-branch=slim-release-please --token="$(gh auth token)"`. Expected: it reads both files without a warning about a path and would open no pull request. Then do the same on a scratch branch that has one more empty commit `feat: try`. Expected: the next middle number, with changes in `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`, `CHANGELOG.md` and the manifest. Delete the scratch branch on GitHub. Try the publish call once on a throwaway draft release: its tag `publish-trial` (no `v`, or today's release script counts it) is on an old commit whose workflow files differ from main's, and the draft is made with `--target <that commit's full sha>`, as release-please does. It runs from a scratch workflow that runs on push to a scratch branch, with the workflow's own token; expected: published, tag unmoved, "latest" unchanged. Delete that release and its tag.
- [ ] **Step 6: Describe the new way** in `docs/components/ci.md` and in AGENTS.md's "Versions and releases": who picks the number, the "Approve workflows to run" click, and what to do with a failed build: re-run the failed jobs; after a repair in the workflow, or when the `release-please` job failed although the tag and the draft exist, start it by hand with the tag; after a repair in the code, merge it as `fix:`, release again and delete the old draft. Never "Re-run all jobs": that run finds no new release.
- [ ] **Step 7: `npm test`, commit** with `ci: release by merging a release pull request`.

### Task 3: Ask for a typed title

**Does:** A pull request without a type in its title fails a check, and the automatic ones get a type.
**Delivers:** R10
**Depends on:** Task 2
**Adds:** .github/workflows/title.yml, the check `typed-title`
**Size:** ~110

**Files:**

- Create: `.github/workflows/title.yml`
- Modify: `.github/dependabot.yml`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/upstream-sync/src/application.ts`
- Modify: `tools/upstream-sync/src/types.ts`
- Modify: `tools/upstream-sync/src/cli.ts`
- Modify: `tools/upstream-sync/src/application.test.mjs`
- Modify: `.github/workflows/sync.yml`
- Modify: `plugins/flows/steps/close.toml`
- Modify: `docs/components/ci.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Write the check.** Job `typed-title`, on `pull_request` with the types opened, edited, reopened and synchronize, no permissions, the title passed through `env: TITLE` and never written into the script. It matches `^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()]+\))?!?: .+`; otherwise it prints `::error::` with the title and the allowed types, and exits 1.
- [ ] **Step 2: Try the expression in bash.** It passes for `fix: a`, `feat!: a`, `build(deps-dev): bump x`, `chore(main): release 0.7.0`; it fails for `Add a thing`, `fix : a`, `fix:`, `feature: a`.
- [ ] **Step 3: Give automatic pull requests a type.** Dependabot's `commit-message.prefix`: `ci` for actions, `build` for the root npm entry, `fix` for diagrams, bpmn and cargo, each with `include: scope`. In `sources.ts` every sync title starts with `fix(deps): ` (`fix(deps): sync ${label} to ${sha}`, `fix(deps): pin agent-browser to ${tag}`). The commit message of a sync is its title, so `commitMessage` goes from the source type, `application.ts`, `cli.ts`'s output and self-review, whose title then carries the commit; `sync.yml` uses the title for both.
- [ ] **Step 4: Change the title tests first, see them fail, then pass.** `application.test.mjs` expects the new titles and, for every source, one that the expression of Step 1 accepts.
- [ ] **Step 5: Tell the conductors.** In `steps/close.toml`, "The title is concise and specific." becomes "The title is concise and specific, and follows the repository's own convention for titles when it has one."
- [ ] **Step 6: `npm test`, commit** with `ci: refuse a pull request title without a type`, and open pull request 2. Edit its title to `Try` and back. Expected: `typed-title` fails, then passes.
- [ ] **Step 7: Change the GitHub settings**, after the check exists on that pull request: `gh api -X PATCH repos/deadmade/dead-agent-skills -F allow_merge_commit=false -F allow_rebase_merge=false -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=BLANK`. In ruleset 26041536 (read it with `gh api`, keep every other field) the allowed merge methods become squash only and `typed-title` joins the required checks. Read both back.
- [ ] **Step 8: After pull request 2 is merged**, give the open Dependabot pull requests a typed title. Expected: `typed-title` runs on each.

### Task 4: Take Codex out of the installer

**Does:** The installer sets up Claude Code only and no longer asks which agent.
**Delivers:** R5, R6
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~2400

**Files:**

- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/context.ts`
- Modify: `tools/installer/core/binaries.ts`
- Modify: `tools/installer/core/binaries.test.ts`
- Modify: `tools/installer/core/tools.ts`
- Modify: `tools/installer/core/tools.test.ts`
- Modify: `tools/installer/core/options.ts`
- Modify: `tools/installer/core/release.test.ts`
- Modify: `tools/installer/steps/agent-browser.ts`
- Modify: `tools/installer/system/files.ts`
- Modify: `tools/installer/system/files.test.ts`
- Modify: `tools/installer/system/net.ts`
- Modify: `tools/installer/system/net.test.ts`
- Modify: `tools/installer/system/proc.ts`
- Modify: `tools/installer/system/proc.test.ts`
- Delete: `tools/installer/steps/codex.ts`
- Delete: `tools/installer/steps/codex.test.ts`
- Delete: `tools/installer/steps/tools.ts`
- Delete: `tools/installer/steps/tools.test.ts`
- Delete: `tools/installer/core/agents.ts`
- Delete: `tools/installer/core/agents.test.ts`
- Delete: `tools/installer/core/catalog.ts`
- Delete: `tools/installer/core/catalog.test.ts`
- Delete: `tools/installer/core/codex.ts`
- Delete: `tools/installer/core/codex.test.ts`
- Delete: `tools/installer/core/rules-migration.ts`
- Delete: `tools/installer/core/rules-migration.test.ts`
- Delete: `tools/installer/core/fixtures/codex-mcp-list.json`
- Delete: `tools/installer/system/catalog.ts`
- Delete: `tools/installer/system/catalog.test.ts`
- Delete: `tools/installer/system/harness-setup.ts`
- Delete: `tools/installer/system/harness-setup.test.ts`
- Delete: `tools/installer/system/fixtures/fake-x86_64-pc-windows-msvc.zip`
- Delete: `tools/installer/system/fixtures/fake-x86_64-unknown-linux-musl.tar.gz`
- Modify: `scripts/test.mjs`
- Delete: `scripts/test.test.mjs`
- Modify: `scripts/place-binaries.mjs`
- Modify: `GLOSSARY.md`
- Modify: `package.json`
- Modify: `.github/workflows/test.yml`
- Modify: `docs/components/installer.md`
- Modify: `docs/solutions/agent-browser-install-never-retried.md`
- Modify: `README.md`

- [ ] **Step 1: Drop the coverage floor**, the four coverage flags in `scripts/test.mjs`: removing well-tested code would trip it. `scripts/test.test.mjs`, which tests the runner and names those flags, goes with them.
- [ ] **Step 2: Remove the Codex step and everything only it used**: the files above and the rows of `grounding/codex.md` 2.4, with the tests of the removed functions. That includes the download chain `downloadBin`, `fetchOk`, `tar`, `replaceBin`, `planTool`, `versionOf` and `versionIn`, wherever nothing else calls it. `core/release.test.ts` loses its Codex marketplace row. `sha256Of`, `sha256Matches`, `resolveTool`, `TOOLS`, `toolPath`, `shippedToolPath` and `proc.ts` stay: `place-binaries.mjs`, `check-repo.mjs` and `test.mjs` import them.
- [ ] **Step 3: Replace the agent question** in `install.ts`. When `claude` is not on PATH, the installer prints `Claude Code isn't on PATH. Install it, then run this again.` and exits 1. `--agents=` is no longer read.
- [ ] **Step 4: Ship less.** `plugins/catalog.json` and `.agents/plugins/` leave `files` in `package.json`, and the lines that look for them leave the "Installer package" step in `test.yml`.
- [ ] **Step 5: Check.** `npm test` and `npm run typecheck` pass; `git grep -il codex -- tools/installer` prints only `steps/leftovers.ts`, which goes in Task 5, and a test's own text about another topic. `npm pack` followed by the "Installer package" commands of `test.yml` still refuses to run without a terminal.
- [ ] **Step 6: Commit** with `feat!: set up Claude Code only`.

### Task 5: Take the old-version clean-ups out of the installer

**Does:** The installer stops looking for what versions before 0.7.0 left behind.
**Delivers:** R5
**Depends on:** Task 4
**Adds:** nothing new
**Size:** ~850

**Files:**

- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/context.ts`
- Modify: `tools/installer/core/config.ts`
- Modify: `tools/installer/core/config.test.ts`
- Modify: `tools/installer/core/plugins.ts`
- Modify: `tools/installer/core/plugins.test.ts`
- Modify: `tools/installer/core/release.ts`
- Modify: `tools/installer/core/release.test.ts`
- Modify: `tools/installer/core/settings.ts`
- Modify: `tools/installer/core/settings.test.ts`
- Modify: `tools/installer/core/tools.ts`
- Modify: `tools/installer/core/tools.test.ts`
- Modify: `tools/installer/steps/binaries.ts`
- Modify: `tools/installer/steps/config.ts`
- Modify: `tools/installer/steps/config.test.ts`
- Modify: `tools/installer/steps/plugins.ts`
- Modify: `tools/installer/steps/settings.ts`
- Modify: `tools/installer/system/files.ts`
- Modify: `tools/installer/system/files.test.ts`
- Modify: `tools/installer/system/net.ts`
- Modify: `tools/installer/system/net.test.ts`
- Delete: `tools/installer/steps/leftovers.ts`
- Delete: `tools/installer/steps/leftovers.test.ts`
- Delete: `tools/installer/core/fixtures/uv-tool-list.txt`
- Modify: `package.json`
- Modify: `GLOSSARY.md`
- Modify: `docs/components/installer.md`
- Modify: `docs/components/ci.md`
- Modify: `plugins/default/README.md`
- Modify: `README.md`

- [ ] **Step 1: Write one settings test, "keeps what the user chose"**, and see it fail. `mergeSettings` gets `theme: 'custom:dead-skills:night-city'`, `statusLine.command: 'ccstatusline'`, `preferredNotifChannel: 'notifications_disabled'`, `sandbox: { enabled: true }` and `outputStyle: 'Concise'`. All five come back unchanged.
- [ ] **Step 2: Remove rows 1, 3 and 6 to 17** of the table in `grounding/installer.md`, with their tests. The style rule becomes `if (outputStyleInPlace) out.outputStyle ??= 'i-have-adhd'`. `retiredPlugins`, `newerInstaller`, `outdated`, `stripDefaults`, the clean slate and everything else in that report's "keep" table stay.
- [ ] **Step 3: Help where the old marketplace entry was repaired.** When adding our marketplace fails, the installer prints what Claude Code said, then: `If it names another source, delete the "dead-claude-skills" entry under "extraKnownMarketplaces" in <settings.json's path> and run this again.` It never advises `claude plugin marketplace remove`, which also uninstalls our plugins and deletes their saved options.
- [ ] **Step 4: Check.** The test of Step 1 passes, `npm test` and `npm run typecheck` pass, and `git grep -iE 'night-city|graphify|serena|headroom|ccstatusline|feature-flow' -- tools/installer` finds only the test of Step 1, sample names in `core/plugins.test.ts` and `core/fixtures/installed_plugins.json`.
- [ ] **Step 5: Commit** with `feat!: drop the installer's clean-ups for older versions`.

### Task 6: Take mcp-github and unused features out of the installer

**Does:** mcp-github, the dcg toggle, the updates page, Night City's colours and the long platform messages go.
**Delivers:** R5, R6
**Depends on:** Task 5
**Adds:** nothing new
**Size:** ~620

**Files:**

- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/core/binaries.ts`
- Modify: `tools/installer/core/binaries.test.ts`
- Modify: `tools/installer/core/config.ts`
- Modify: `tools/installer/steps/config.ts`
- Modify: `tools/installer/core/options.ts`
- Modify: `tools/installer/core/options.test.ts`
- Modify: `tools/installer/core/plugins.ts`
- Modify: `tools/installer/core/plugins.test.ts`
- Modify: `tools/installer/core/settings.ts`
- Modify: `tools/installer/core/settings.test.ts`
- Modify: `tools/installer/core/fixtures/installed_plugins.json`
- Modify: `tools/installer/steps/settings.ts`
- Modify: `tools/installer/ui/view.ts`
- Modify: `tools/installer/ui/view.test.ts`
- Delete: `tools/installer/steps/dcg.ts`
- Delete: `plugins/opt-in/mcp/mcp-github/plugin.json`
- Modify: `plugins/catalog.json`
- Modify: `tools/harness-compiler/src/targets/claude-code.ts`
- Modify: `docs/components/installer.md`
- Modify: `THIRD_PARTY.md`
- Modify: `README.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Change the clean-slate tests first.** "reset keeps only our settings plus the dcg hook while dcg stays on" becomes "reset keeps only our settings plus dcg's hook": it calls `resetSettings(before, {})` and expects dcg's entry, and its half with dcg off goes. The fixture test calls it the same way. Both fail.
- [ ] **Step 2: Remove the dcg toggle**: `steps/dcg.ts`, `dcgCommand`, the System page, the `dcg` key and option. `hasDcgHook` stays for `resetSettings`, which now always keeps that hook.
- [ ] **Step 3: Remove the updates page**: its screen, its row and the skipping. `applyPlugins` gets `outdated(rows, shipped)` without the plugins picked for removal, so every run still updates and the summary names each update.
- [ ] **Step 4: Remove mcp-github** from the sources and the catalog, and with it `needsToken`, `tokenPlugins`, `handoff` in `planPlugins`, the token note in the view, and `HANDOFF`'s entry. mcp-azure's two lines move to where its questions are asked. `retiredPlugins` uninstalls it without naming it.
- [ ] **Step 5: Remove Night City's colours and the unused helpers**: `NIGHT_CITY` (`paint` is then `styleText`) with its THIRD_PARTY.md section, `bulk`, `configEnv`, `configDir`, `missingBinaries`, and the dependencies between options (`withDependencies`, `deps`).
- [ ] **Step 6: One short message for other platforms.** Right after the terminal check, on anything but Linux x64 and Windows x64, the installer prints `dead-agent-skills runs on Linux x64 and Windows x64 only.` and exits 1. `unavailable` and `hidden` go.
- [ ] **Step 7: Run the installer for real.** `npm run build:harnesses`, then in a terminal `node tools/installer/install.ts` on a fresh throwaway machine: `HOME` and `CLAUDE_CONFIG_DIR` are new folders in the scratchpad, and this machine's managed settings are hidden with `unshare -rm sh -c 'mount -t tmpfs none /etc/claude-code; …'`. Pick the defaults and apply. Expected: plugins, settings.json and the style are in that folder, the browser is in that home, and the summary has no error but the one about `node`, which this machine shows before the change too, because only its `claude` command brings node along. A second run changes nothing. The real home folder is not touched.
- [ ] **Step 8: `npm test`, `npm run typecheck`, commit** with `feat!: drop mcp-github and the installer's extras`.

### Task 7: Print the rules from a short script

**Does:** The session-start hook becomes one short script that prints the global rules.
**Delivers:** R7
**Depends on:** Task 4
**Adds:** nothing new
**Size:** ~950

**Files:**

- Modify: `plugins/default/hooks/rules.mjs`
- Modify: `plugins/default/hooks/rules.test.mjs`
- Modify: `plugins/default/hooks/hooks.json`
- Modify: `plugins/default/README.md`
- Modify: `plugins/catalog.json`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/model.ts`
- Modify: `tools/harness-compiler/src/schema/manifest.ts`
- Modify: `tools/harness-compiler/src/targets/hooks.ts`
- Delete: `tools/harness-compiler/src/runtime/run.mjs`
- Delete: `tools/harness-compiler/src/runtime/common.mjs`
- Delete: `tools/harness-compiler/src/runtime/claude-code.mjs`
- Delete: `tools/harness-compiler/src/runtime/codex.mjs`
- Delete: `tools/harness-compiler/test/runtime.test.mjs`
- Delete: `tools/harness-compiler/test/fixtures/README.md`
- Delete: `tools/harness-compiler/test/fixtures/claude-code.json`
- Delete: `tools/harness-compiler/test/fixtures/codex.json`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `tools/harness-compiler/test/hooks.test.ts`
- Modify: `tools/harness-compiler/test/schema.test.ts`
- Modify: `.gitattributes`
- Modify: `docs/components/harness-compiler.md`

- [ ] **Step 1: Rewrite the test to run the script** as a program with `{}` on stdin. It exits 0 and its output equals `rules.md` byte for byte. It fails.
- [ ] **Step 2: Rewrite `rules.mjs`** to write `../rules.md` to standard output, and nothing else. In `hooks.json`, `"handler": "rules"` becomes `"script": "hooks/rules.mjs"`, and its `required` line goes. The plugin's README describes the script instead of the adapter.
- [ ] **Step 3: Remove the `handler` kind of hook**, which nothing uses any more, with the `runtime/` folder and its tests. The `script` kind stays; /tutor uses it too.
- [ ] **Step 4: See the test pass**, then build and read `.claude-plugin/dead-skills/hooks/hooks.json`: the command is `node` with `${CLAUDE_PLUGIN_ROOT}/hooks/rules.mjs`. `npm test` passes.
- [ ] **Step 5: Prove it in a real session.** This machine's managed settings force the installed dead-skills, so a copy under its own name would be ignored. Copy the built package into the scratchpad, rename it `rules-probe` in its manifest, and add the line `- The probe word is <random word>.` to its `rules.md`. From an empty folder run `claude -p --plugin-dir <absolute path> --setting-sources project "Which probe word were you given at session start? Answer NONE if none."`. Expected: the word. Then `--resume` that session and run `/compact`, with the same `--plugin-dir` and `--setting-sources` and `--output-format stream-json --verbose --include-hook-events`: the hook's output shows up each time, because by then the word alone would prove nothing.
- [ ] **Step 6: Commit** with `refactor: print the global rules from one short script`.

### Task 8: Build for Claude Code only

**Does:** The build makes Claude Code packages only, and the sources stay free of harness names.
**Delivers:** R6, R12
**Depends on:** Task 4, Task 6, Task 7
**Adds:** nothing new
**Size:** ~900

**Files:**

- Modify: `tools/harness-compiler/src/cli.ts`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/emit/commands.ts`
- Modify: `tools/harness-compiler/src/emit/fs.ts`
- Modify: `tools/harness-compiler/src/flows/compose.ts`
- Modify: `tools/harness-compiler/src/load.ts`
- Modify: `tools/harness-compiler/src/model.ts`
- Modify: `tools/harness-compiler/src/schema/catalog.ts`
- Modify: `tools/harness-compiler/src/schema/manifest.ts`
- Modify: `tools/harness-compiler/src/targets/claude-code.ts`
- Modify: `tools/harness-compiler/src/targets/hooks.ts`
- Modify: `tools/harness-compiler/src/targets/index.ts`
- Modify: `tools/harness-compiler/src/transforms/rules.ts`
- Modify: `tools/harness-compiler/src/transforms/text.ts`
- Delete: `tools/harness-compiler/src/targets/codex.ts`
- Delete: `tools/harness-compiler/src/templates/codex.ts`
- Delete: `tools/harness-compiler/src/templates/skills.ts`
- Delete: `tools/harness-compiler/src/templates/hosts/codex.ts`
- Delete: `tools/harness-compiler/src/templates/hosts/codex.md`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `tools/harness-compiler/test/compose.test.ts`
- Modify: `tools/harness-compiler/test/hooks.test.ts`
- Modify: `tools/harness-compiler/test/rules.test.ts`
- Modify: `tools/harness-compiler/test/schema.test.ts`
- Modify: `plugins/catalog.json`
- Modify: `plugins/default/plugin.json`
- Modify: `plugins/flows/README.md`
- Modify: `scripts/check-repo.mjs`
- Modify: `scripts/flows-uses.mjs`
- Modify: `scripts/flows-uses.test.mjs`
- Modify: `scripts/place-binaries.test.mjs`
- Modify: `.github/workflows/release.yml`
- Modify: `tools/installer/core/tools.test.ts`
- Modify: `tools/harness-compiler/package.json`
- Modify: `tools/harness-compiler/src/targets/target.ts`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/upstream-sync/src/application.test.mjs`
- Modify: `plugins/opt-in/mcp/http-runner/README.md`
- Modify: `plugins/opt-in/mcp/mcp-azure/README.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `docs/components/http-runner.md`
- Modify: `docs/components/mcp-azure.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `.gitignore`
- Modify: `treefmt.toml`
- Modify: `package.json`
- Modify: `docs/adr/0010-release-only-distributions.md`
- Modify: `docs/adr/0018-plugins-carry-their-binaries.md`
- Modify: `docs/adr/0023-claude-code-only-with-neutral-sources.md`
- Modify: `docs/components/harness-compiler.md`
- Modify: `docs/components/flows.md`
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `GLOSSARY.md`

- [ ] **Step 1: Keep the packages from before.** Build and copy `.claude-plugin/` into the scratchpad.
- [ ] **Step 2: Remove what only Codex used**: section 2.1 of `grounding/codex.md`, plus the Atlassian entry with `url` sources, the `targets`, `instructions` and `lsp` fields, and the check of built text for Claude-only phrases. With one harness that supports every hook, the reports about what one can't do never appear, so they go as well: `selectHooks`, a hook's `required` (a setting's `required` stays), `Diagnostic`, the `unavailable` list and `targetById`. `catalog.json` loses `targets` in every entry, and `the shipped manifest is complete` in the installer's tests then matches by name only. These stay: `CLAUDE_ONLY` for the lint, `targets/hooks.ts` with `renderSkillHooks` (/tutor uses it), the `Target` type, `TARGETS` with one entry, the host wording in `templates/hosts/`, and `lint.ts` whole.
- [ ] **Step 3: Draw one host.** `renderTree(uses)` in `flows-uses.mjs` takes Claude Code's uses and prints names without a suffix. Regenerate the tree with `node scripts/flows-uses.mjs`. `check-repo.mjs` composes once and always runs the lint; its probe for an older compiler goes.
- [ ] **Step 4: Remove `.agents/plugins`** from `release.yml`, `.gitignore`, `treefmt.toml` and the docs. `release.yml`'s text no longer mentions Codex. Delete this worktree's built `.agents/`, which nothing ignores any more, and tell the user to do the same in the main checkout once pull request 3 is merged.
- [ ] **Step 5: Compare the packages.** `diff -r <copy> .claude-plugin`. Expected: no difference except in the README tree, mcp-github (gone in Task 6) and the manifest's description. Explain any other line or undo it.
- [ ] **Step 6: Prove the lint still works.** Write `AskUserQuestion` into `plugins/flows/steps/one-task.toml`: `npm test` fails and names that file and line. Undo it.
- [ ] **Step 7: Put the commit of the last 0.6 tag into ADR 0023** ("The last commit with Codex support is `<sha>`, tagged v0.6.<n>"), and correct ADRs 0010 and 0018 where they say what Codex gets today.
- [ ] **Step 8: `npm test`, `npm run typecheck`, commit** with `feat!: build for Claude Code only`.

### Task 9: Take lookup out of web-mcp

**Does:** web-mcp keeps search, fetch, browser and rows.
**Delivers:** R6
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~2900

**Files:**

- Delete: `tools/web/web-mcp/src/lookup/mod.rs`
- Delete: `tools/web/web-mcp/src/lookup/certs.rs`
- Delete: `tools/web/web-mcp/src/lookup/dns.rs`
- Delete: `tools/web/web-mcp/src/lookup/ip.rs`
- Delete: `tools/web/web-mcp/src/lookup/rdap.rs`
- Delete: `tools/web/web-mcp/src/lookup/vuln.rs`
- Delete: `tools/web/web-mcp/src/lookup/wayback.rs`
- Delete: `tools/web/web-mcp/tests/lookup.rs`
- Modify: `tools/web/web-mcp/src/main.rs`
- Modify: `tools/web/web-mcp/src/tools.rs`
- Modify: `tools/web/web-mcp/src/config.rs`
- Modify: `tools/web/web-mcp/src/archive.rs`
- Modify: `tools/web/web-mcp/src/api.rs`
- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/src/guard.rs`
- Modify: `tools/web/web-mcp/src/papers.rs`
- Modify: `tools/web/web-mcp/tests/mcp.rs`
- Modify: `plugins/shared/web-mcp/plugin.json`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `plugins/default/README.md`
- Modify: `plugins/flows/skills/tutor/scripts/write-block.mjs`
- Modify: `plugins/flows/skills/tutor/tests/write-block.test.mjs`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/browser-core.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/adr/0017-web-mcp-guards-replies-keeps-capabilities.md`
- Modify: `GLOSSARY.md`
- Modify: `README.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Change the tool-list test** in `tests/mcp.rs` to expect `["browser", "fetch", "rows", "search"]` and see it fail.
- [ ] **Step 2: Remove the tool**: the folder, its tests, its cache in `Ctx`, its URLs and deadline in `Config`, `Item`'s lookup kind in the archive, and the parameters of `api.rs` that only lookup set (`json`, `accept`, `lookup_ua`, `LOOKUP_UA`), with POST. `tokio::net::lookup_host` is something else and stays, and so do `guard.rs`'s checks; only the word lookup leaves its comments.
- [ ] **Step 3: Take lookup out of what /tutor allows**: the expression in `write-block.mjs` and its test, which now expects `mcp__plugin_web-mcp_web__lookup` to be blocked.
- [ ] **Step 4: Run** `cargo build --locked -p web-mcp --bin fake-agent-browser`, `cargo test -p web-mcp -p browser-core --locked`, clippy and fmt. Expected: all pass, and no unused dependency is left in web-mcp's `Cargo.toml`.
- [ ] **Step 5: `npm test`, commit** with `feat!: drop web-mcp's lookup tool`.

### Task 10: Take experiments and weak tests out of the Rust code

**Does:** Finished experiments, an unused setting and tests that guard nothing leave the Rust code.
**Delivers:** R11
**Depends on:** Task 9
**Adds:** nothing new
**Size:** ~2000

**Files:**

- Delete: `tools/web/web-mcp/examples/h4.rs`
- Delete: `tools/web/web-mcp/benches/extract.rs`
- Modify: `tools/web/web-mcp/Cargo.toml`
- Modify: `Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `tools/web/web-mcp/src/archive.rs`
- Modify: `tools/web/web-mcp/src/config.rs`
- Modify: `tools/web/web-mcp/src/engines/mod.rs`
- Modify: `tools/web/web-mcp/src/fuse.rs`
- Modify: `tools/web/web-mcp/src/guard.rs`
- Modify: `tools/web/web-mcp/src/pace.rs`
- Modify: `tools/web/web-mcp/src/papers.rs`
- Modify: `tools/web/web-mcp/tests/browser.rs`
- Modify: `tools/web/web-mcp/tests/fetch.rs`
- Modify: `tools/web/web-mcp/tests/papers.rs`
- Modify: `tools/web/web-mcp/tests/rows.rs`
- Modify: `tools/web/web-mcp/tests/search.rs`
- Modify: `tools/web/browser-core/src/browser.rs`
- Modify: `tools/web/browser-core/src/profile.rs`
- Modify: `tools/http-runner/tests/mcp.rs`
- Modify: `tools/http-runner/tests/run.rs`
- Delete: `tools/ado-mcp/tests/fixtures.rs`
- Modify: `tools/ado-mcp/src/api.rs`
- Modify: `tools/ado-mcp/src/out.rs`
- Modify: `tools/ado-mcp/src/search.rs`
- Modify: `tools/ado-mcp/tests/api.rs`
- Modify: `tools/ado-mcp/tests/mcp.rs`
- Modify: `tools/ado-mcp/tests/pipeline.rs`
- Modify: `tools/ado-mcp/tests/pr.rs`
- Modify: `tools/ado-mcp/tests/search.rs`
- Modify: `tools/ado-mcp/tests/wi.rs`
- Modify: `tools/ado-mcp/tests/wiki.rs`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `plugins/opt-in/mcp/mcp-azure/README.md`
- Modify: `docs/components/web-mcp.md`

- [ ] **Step 1: Remove the experiments**: the example, the bench, the features `h4` and `test-hooks`, and `criterion` and `model2vec-rs` from both manifests. `WEB_MCP_TEST_PUBLIC_IP` then works in debug builds only. `examples/botcheck.rs` stays.
- [ ] **Step 2: Remove the setting nobody sets**: `WEB_MCP_PROJECT_DIR` and its test. `CLAUDE_PROJECT_DIR` stays: the plugin sets it. The two notes about older versions in the plugin READMEs go (candidate 4 in `grounding/rust.md`).
- [ ] **Step 3: Remove the tests** in the Rust table of [test-cuts.md](test-cuts.md), with helpers and fixtures only they used.
- [ ] **Step 4: Run** `cargo metadata --locked` after one unlocked `cargo check` refreshed `Cargo.lock`, then the workspace tests, clippy and fmt. Expected: all pass, about 68 packages fewer in `Cargo.lock`, and no version of a kept dependency changed.
- [ ] **Step 5: Commit** with `test: drop finished experiments and tests that guard nothing`.

### Task 11: Run the checks by simple path rules

**Does:** The checks no longer depend on a routing script, and three jobs you don't need go.
**Delivers:** R11
**Depends on:** Task 8, Task 10
**Adds:** nothing new
**Size:** ~1250

**Files:**

- Delete: `.github/workflows/changes.yml`
- Modify: `.github/workflows/test.yml`
- Modify: `.github/workflows/crates.yml`
- Modify: `.github/workflows/crates-build.yml`
- Delete: `scripts/ci-changes.mjs`
- Delete: `scripts/ci-changes.test.mjs`
- Delete: `scripts/fixtures/ci-pr122-paths.json`
- Delete: `scripts/cargo-workspace.mjs`
- Delete: `scripts/cargo-workspace.test.mjs`
- Delete: `scripts/plugin-dirs.mjs`
- Delete: `scripts/plugin-dirs.test.mjs`
- Modify: `scripts/check-repo.mjs`
- Modify: `scripts/test.mjs`
- Modify: `flake.nix`
- Modify: `docs/components/ci.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: `test.yml` always runs all its steps.** The job names `test (ubuntu-latest)`, `test (windows-latest)` and `skills` stay, because the ruleset requires them.
- [ ] **Step 2: `crates.yml`** keeps its `rust` job for the whole workspace on both systems, on `paths:` `tools/web/**`, `tools/ado-mcp/**`, `tools/http-runner/**`, `Cargo.toml`, `Cargo.lock`, `.cargo/**`, `scripts/test.mjs` and the file itself. `nix` and `msrv` go.
- [ ] **Step 3: `crates-build.yml`** uses the fixed list `[web-mcp, ado-mcp, http-runner]`, on the same paths for pull requests and always when `release.yml` calls it.
- [ ] **Step 4: Remove the scripts above** and their calls in `check-repo.mjs`. The check that every folder with a `plugin.json` is in the catalog goes with `plugin-dirs.mjs`; the lint still reports an entry without one. `scripts/test.mjs` loses `--packages` and `--each-package`.
- [ ] **Step 5: `flake.nix` loses `packages`** and what only they used. `nix develop` still gives the toolchain and the hooks.
- [ ] **Step 6: Check.** `npm test` and the Rust suite pass, and `nix run nixpkgs#actionlint` accepts all workflows.
- [ ] **Step 7: Commit** with `ci: pick the checks by path rules`.

### Task 12: Take weak tests out of the Node code

**Does:** Tests that pin wording, repeat another test or test Node itself go.
**Delivers:** R11
**Depends on:** Task 11
**Adds:** nothing new
**Size:** ~520

**Files:**

- Modify: `scripts/flows-uses.test.mjs`
- Modify: `scripts/repo-facts.test.mjs`
- Modify: `scripts/place-binaries.test.mjs`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Delete: `tools/installer/modules.test.ts`
- Modify: `tools/installer/system/net.test.ts`
- Delete: `tools/installer/system/fixtures/localhost.key`
- Delete: `tools/installer/system/fixtures/localhost.pem`
- Delete: `tools/installer/system/fixtures/test-ca.pem`
- Modify: `tools/installer/ui/view.test.ts`
- Modify: `tools/installer/core/options.test.ts`
- Modify: `tools/installer/core/plugins.test.ts`
- Modify: `tools/installer/core/tools.test.ts`
- Delete: `tools/upstream-sync/src/cli.test.ts`
- Modify: `plugins/flows/skills/diagrams/tests/render.test.mjs`

- [ ] **Step 1: Remove the tests** in the Node table of [test-cuts.md](test-cuts.md), with helpers and fixtures only they used. `run-rules names exactly the packs that exist` and `scripts/tidy.test.mjs` stay.
- [ ] **Step 2: Keep the test beside the certificate test.** "trustSystemCerts adds the OS store to the roots fetch trusts" stays, and passes today only because the removed test ran before it. Its first line becomes `tls.setDefaultCACertificates(tls.getCACertificates('default'));`. It passes when run alone.
- [ ] **Step 3: `npm test`.** Expected: it passes, and the layout check names no test that nothing runs.
- [ ] **Step 4: Commit** with `test: drop Node tests that guard nothing`.

### Task 13: Drop /understand and the document kind of /evaluate

**Does:** /explain sends people who want to practise to /tutor, and /evaluate judges tools only.
**Delivers:** R6, R8
**Depends on:** Task 8
**Adds:** nothing new
**Size:** ~560

**Files:**

- Delete: `plugins/flows/skills/understand/SKILL.md`
- Delete: `plugins/flows/skills/evaluate/references/doc-vs-code.md`
- Delete: `plugins/flows/skills/evaluate/references/doc-evaluation-template.md`
- Delete: `plugins/flows/skills/evaluate/scripts/quotes.mjs`
- Delete: `plugins/flows/skills/evaluate/tests/quotes.test.mjs`
- Modify: `plugins/flows/skills/evaluate/SKILL.md`
- Modify: `plugins/flows/skills/explain/SKILL.md`
- Modify: `plugins/flows/README.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/components/packs.md`
- Modify: `docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md`
- Modify: `GLOSSARY.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Keep the packages from before**, as in Task 8.
- [ ] **Step 2: Remove /understand and the document kind.** In `explain/SKILL.md` both mentions of `/understand` become `/tutor`. In `evaluate/SKILL.md` go the kind's template, rule, start lines and its words in `description:` and `argument-hint:`; a document or pasted text gets the answer that /evaluate is for tools and that /review-code or a plain question checks a document. The glossary terms only they used go. The fixture `gate-page/plan.txt` is test input and stays as it is.
- [ ] **Step 3: Regenerate the README tree and compare the packages.** Expected: every conductor but /understand is there, and only explain, evaluate and the README differ.
- [ ] **Step 4: `npm test`, commit** with `feat!: drop /understand and the document kind of /evaluate`, and open pull request 3. Expected: all required checks are green, and after its merge release-please's pull request says 0.7.0.

### Task 14: Drop the pack parts and evals nothing reads

**Does:** Skills, hooks, agents and evals that nothing reads go, and the weekly syncs leave them out.
**Delivers:** R9
**Depends on:** Task 13
**Adds:** `skippedSkills` beside `skipped`, renamed `skippedFolders`, in tools/upstream-sync/src/adapters/release.ts
**Size:** ~9600

**Files:**

- Modify: `tools/upstream-sync/src/adapters/mattpocock.ts`
- Modify: `tools/upstream-sync/src/adapters/pstack.ts`
- Modify: `tools/upstream-sync/src/adapters/pstack.test.mjs`
- Modify: `tools/upstream-sync/src/adapters/release.ts`
- Modify: `tools/upstream-sync/src/adapters/release.test.mjs`
- Modify: `tools/upstream-sync/src/adapters/tob.ts`
- Modify: `tools/upstream-sync/src/adapters/tob.test.mjs`
- Modify: `tools/upstream-sync/src/application.test.mjs`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/harness-compiler/src/emit/fs.ts`
- Modify: `tools/harness-compiler/src/transforms/rules.ts`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `plugins/flows/skills/design-feature/SKILL.md`
- Modify: `.gitattributes`
- Modify: `.github/skill-scanner.yaml`
- Modify: `THIRD_PARTY.md`
- Modify: `docs/adr/0001-vendor-language-skills.md`
- Modify: `docs/components/packs.md`
- Modify: `AGENTS.md`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/grill-me/`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/grill-with-docs/`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/handoff/`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/to-questionnaire/`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/to-spec/`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/to-tickets/`
- Delete: `plugins/flows/packs/mattpocock-picks/skills/wait-what/`
- Delete: `plugins/flows/packs/pstack-picks/skills/bro/`
- Delete: `plugins/flows/packs/pstack-picks/skills/no-comments/`
- Delete: `plugins/flows/packs/pstack-picks/skills/show-me-your-work/`
- Delete: `plugins/flows/packs/pstack-picks/skills/technical-writing/`
- Delete: `plugins/flows/packs/pstack-picks/skills/principle-make-operations-idempotent/`
- Delete: `plugins/flows/packs/pstack-picks/skills/principle-model-the-domain/`
- Delete: `plugins/flows/packs/pstack-picks/skills/principle-type-system-discipline/`
- Delete: `plugins/flows/packs/pstack-picks/agents/`
- Delete: `plugins/flows/packs/ponytail/hooks/`
- Delete: `plugins/flows/packs/ponytail/skills/ponytail-gain/`
- Delete: `plugins/flows/packs/ponytail/skills/ponytail-help/`
- Delete: `plugins/flows/packs/ponytail/skills/ponytail-task-to-pr/`
- Delete: `plugins/flows/packs/superpowers/hooks/`
- Delete: `plugins/flows/packs/superpowers/skills/diagnosing-superpowers/`
- Delete: `plugins/flows/packs/superpowers/skills/dispatching-parallel-agents/`
- Delete: `plugins/flows/packs/superpowers/skills/receiving-code-review/`
- Delete: `plugins/flows/packs/tob-picks/workflows/`
- Delete: `plugins/flows/packs/tob-picks/agents/`
- Delete: `plugins/opt-in/implementation/rust-skills/evals/`
- Delete: `plugins/opt-in/implementation/csharp-skills/evals/`

- [ ] **Step 1: Change the adapter tests first** and see them fail: a fake upstream with a skipped skill, a `hooks/` folder and (tob) an agent and a workflow gives a pack without them, and `newSkills` doesn't name them.
- [ ] **Step 2: Move these to the skip lists:**
  - mattpocock, with their upstream folder as `SKILLS` has it: `engineering/` grill-with-docs, to-spec, to-tickets; `productivity/` grill-me, handoff, to-questionnaire, wait-what (6 stay). `agents/openai.yaml` is filtered as `tob.ts` does.
  - pstack: bro, no-comments, show-me-your-work, technical-writing, principle-make-operations-idempotent, principle-model-the-domain, principle-type-system-discipline (12 stay). `AGENTS` and its `exists` check go.
  - ponytail: ponytail-gain, ponytail-help, ponytail-task-to-pr. superpowers: diagnosing-superpowers, dispatching-parallel-agents, receiving-code-review. Both through `skippedSkills`; `skipped` becomes `skippedFolders` and gets `hooks`, and `otherHosts`, `hookFiles` and the hook part of `missingParts` go. A skipped name that upstream no longer has doesn't fail the sync.
  - tob: `workflows/` and `agents/`. The checker for `flows/agents/spec-compliance-checker.md` is read from the clone.
- [ ] **Step 3: Delete the folders listed above** with `git rm -r`, and mattpocock's `agents/openai.yaml` files. `sources.ts` counts 6 and 12. No sync is applied here, so no new upstream text comes in.
- [ ] **Step 4: Remove what is now pointless**: the ponytail-help rule, the `packs/*/hooks` exception in `fs.ts` with its test lines, the superpowers lines in `.gitattributes`, the `evals/` folders with their sentence in ADR 0001, and "(… this is what `grill-with-docs` does)" in `design-feature/SKILL.md`.
- [ ] **Step 5: Check.** `npm test` passes: every pack path and quote the conductors use still exists. The skill scan passes (through `uvx` on this machine). Commit with `chore: drop pack parts and evals nothing reads`.
- [ ] **Step 6: Preview the next sync.** `npm run sync -- preview <source>` for all five brings none of the deleted files back and names none of the removed skills as new. Newer upstream text in a preview is left to the weekly sync.

### Task 15: Put the old runs on one page

**Does:** One page keeps a line per old run, the tool verdicts and the ideas that still apply; the old folders go.
**Delivers:** R9
**Depends on:** Task 13
**Adds:** docs/history.md
**Size:** ~93000

**Files:**

- Create: `docs/history.md`
- Delete: `docs/audits/`
- Delete: `docs/features/adhd-output-style/`
- Delete: `docs/features/ado-mcp/plan.md`
- Delete: `docs/features/ado-mcp/spec.md`
- Delete: `docs/features/ado-mcp-next/flow.md`
- Delete: `docs/features/ado-mcp-next/plan.md`
- Delete: `docs/features/ado-mcp-wi-comments-missing-url/`
- Delete: `docs/features/bpmn-skill/`
- Delete: `docs/features/cargo-bump-htmd-compile/`
- Delete: `docs/features/carrier-api-integration/`
- Delete: `docs/features/change-map/`
- Delete: `docs/features/conductor-repairs/`
- Delete: `docs/features/conductor-rework/flow.md`
- Delete: `docs/features/conductor-rework/literature.md`
- Delete: `docs/features/conductor-rework/prior-art-evaluate.md`
- Delete: `docs/features/conductor-rework/prior-art-principles.md`
- Delete: `docs/features/conductor-rework/prior-art-spec.md`
- Delete: `docs/features/conductor-rework/round2-evaluate-skills.md`
- Delete: `docs/features/conductor-rework/round2-page-skills.md`
- Delete: `docs/features/conductor-rework/round2-spec-skills.md`
- Delete: `docs/features/conductor-rework/round3-review-skills.md`
- Delete: `docs/features/conductor-rework/source-check-literature.md`
- Delete: `docs/features/conductor-rework/source-check-prior-art-evaluate.md`
- Delete: `docs/features/conductor-rework/source-check-prior-art-principles.md`
- Delete: `docs/features/conductor-rework/source-check-prior-art-spec.md`
- Delete: `docs/features/conductor-rework/source-check-round2-evaluate-skills.md`
- Delete: `docs/features/conductor-rework/source-check-round2-page-skills.md`
- Delete: `docs/features/conductor-rework/source-check-round2-spec-skills.md`
- Delete: `docs/features/conductor-rework/source-check-round3-review-skills.md`
- Delete: `docs/features/csharp-skills-sync-fails/`
- Delete: `docs/features/design-feature/`
- Delete: `docs/features/evaluate-bloom/`
- Delete: `docs/features/evaluate-caveman/`
- Delete: `docs/features/evaluate-doc-vs-code/`
- Delete: `docs/features/evaluate-elephant-goldfish-model/`
- Delete: `docs/features/evaluate-gortex/`
- Delete: `docs/features/evaluate-last30days-skill/`
- Delete: `docs/features/evaluate-lean-miri/`
- Delete: `docs/features/evaluate-petri-bloom/`
- Delete: `docs/features/evaluate-strix/`
- Delete: `docs/features/evaluate-symposium/`
- Delete: `docs/features/flows-compose/eval-raw/build.md`
- Delete: `docs/features/flows-compose/eval-raw/fix-review.md`
- Delete: `docs/features/flows-compose/eval-raw/research-understand-learn-set.md`
- Delete: `docs/features/flows-compose/evaluation.md`
- Delete: `docs/features/flows-compose/flow.md`
- Delete: `docs/features/flows-compose/plan.md`
- Delete: `docs/features/flows-compose/prior-art.md`
- Delete: `docs/features/flows-compose/spec.md`
- Delete: `docs/features/flows-uses-catalog-formatting/`
- Delete: `docs/features/harness-independent-plugins/`
- Delete: `docs/features/mattpocock-sync-stale-quote/`
- Delete: `docs/features/mcp-conductor/`
- Delete: `docs/features/mermaid-12-4-cdn-pin/`
- Delete: `docs/features/model-run-verdict/`
- Delete: `docs/features/move-web-mcp-to-default/`
- Delete: `docs/features/plan-naming-check/`
- Delete: `docs/features/ponytail-v5/`
- Delete: `docs/features/refactor-md-pane/`
- Delete: `docs/features/refactor-web-mcp-browser/`
- Delete: `docs/features/refactor-writing/`
- Delete: `docs/features/remove-headroom-serena/`
- Delete: `docs/features/remove-night-city/`
- Delete: `docs/features/review-code-tests-verifier-worktrees/`
- Delete: `docs/features/rustls-ring-provider-deprecated/`
- Delete: `docs/features/security-audit-sync/`
- Delete: `docs/features/serena-replaces-graphify/`
- Delete: `docs/features/ship-binaries-in-release/`
- Delete: `docs/features/shopping-search/flow.md`
- Delete: `docs/features/shopping-search/live-client.mjs`
- Delete: `docs/features/shopping-search/plan.md`
- Delete: `docs/features/shopping-search/prior-art.md`
- Delete: `docs/features/superpowers-sync-v7-1/`
- Delete: `docs/features/superpowers-v7-1-follow-up/`
- Delete: `docs/features/symposium-evaluation/`
- Delete: `docs/features/sync-preview-no-node-modules/`
- Delete: `docs/features/t3code-pr-prompt/`
- Delete: `docs/features/teach/`
- Delete: `docs/features/tutor/`
- Delete: `docs/features/upgrade-2026-11-16/`
- Delete: `docs/features/upgrade-2026-11-30/`
- Delete: `docs/features/web-mcp-bot-detection/`
- Delete: `docs/features/web-mcp-browser-warning-bars/`
- Delete: `docs/features/web-mcp-google-block/flow.md`
- Delete: `docs/features/web-mcp-google-block/plan.md`
- Delete: `docs/features/web-mcp-google-block/spec.md`
- Delete: `docs/features/web-mcp-human-and-guard/`
- Delete: `docs/features/web-mcp-human-and-injection/filter-libraries.md`
- Delete: `docs/features/web-mcp-human-and-injection/flow.md`
- Delete: `docs/features/web-mcp-human-and-injection/literature.md`
- Delete: `docs/features/web-mcp-human-and-injection/prior-art.md`
- Delete: `docs/features/web-mcp-one-window/flow.md`
- Delete: `docs/features/web-mcp-one-window/plan.md`
- Delete: `docs/features/web-mcp-one-window/spec.md`
- Delete: `docs/features/web-mcp-search/flow.md`
- Delete: `docs/features/web-mcp-search/plan.md`
- Delete: `docs/features/web-mcp-search/spec.md`
- Delete: `docs/features/windows-gate-page-test-crlf/`
- Delete: `docs/adr/0003-per-plugin-versions.md`
- Delete: `docs/adr/0008-python-through-installer-uv.md`
- Delete: `docs/adr/0012-installer-runs-its-own-copy-of-every-tool.md`
- Delete: `docs/adr/0014-prose-check-is-code-only.md`
- Delete: `docs/adr/0016-serena-replaces-graphify.md`
- Modify: `docs/adr/0002-vendor-ponytail.md`
- Modify: `docs/adr/0018-plugins-carry-their-binaries.md`
- Modify: `docs/solutions/ado-mcp-missing-field-url.md`
- Modify: `docs/features/web-mcp-human-and-injection/research.md`
- Modify: `docs/features/conductor-rework/research.md`
- Modify: `docs/features/ado-mcp-next/spec.md`
- Modify: `docs/features/ado-mcp/flow.md`
- Modify: `GLOSSARY.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: Write `docs/history.md`** from the folders, not from their names. Three tables:
  - **Runs**: date, what it was about, what came out of it, commit. One line per folder in `docs/features/` except this run's. The commit is the last one that touched the folder (`git log -1 --format=%h -- <folder>`), so `git show <commit>:docs/features/<slug>/flow.md` opens the notes; the page says so once.
  - **Tools looked at**: name, verdict, the reason in one line, from the nine `evaluate-*` folders and `symposium-evaluation`.
  - **Ideas that still apply**: from the parking lots and from mcp-conductor. Check each line against today's code; leave out what is done or was about something 0.7.0 removed. One line each, with its run.
- [ ] **Step 2: Keep the ten files a kept document cites**, where they are: `findings.md` of web-mcp-google-block, web-mcp-one-window and web-mcp-search; `research.md` of web-mcp-human-and-injection and conductor-rework; `designs.md` of flows-compose; `spec.md` of shopping-search and ado-mcp-next; `flow.md` and `smoke.md` of ado-mcp. Their links to files that go become plain text. `ado-mcp-missing-field-url.md` loses its link to a folder that goes. The history page says which runs still have a file.
- [ ] **Step 3: Rewrite ADR 0002** to why ponytail is vendored today: its hooks would run in every session, and a pack read by path has none. Correct the sentences in other ADRs that point at a deleted one.
- [ ] **Step 4: Delete the folders and the five ADRs** with `git rm`. Nothing untracked is touched.
- [ ] **Step 5: Check.** Every run folder of the commit before has a line: a script compares `git ls-tree -d --name-only HEAD docs/features/` with the page. Every commit on the page resolves. No relative link in a tracked Markdown file outside `plugins/flows/packs` and vendored folders points at a missing file. `git grep -nE 'docs/(features|audits)/[a-z0-9]'` finds only this run, the page, the ten kept files with their citations, the example plan in the diagrams' tests, and the rules that say where such files go.
- [ ] **Step 6: Change the rule in AGENTS.md**: when a finished run's folder is deleted, it gets a line in `docs/history.md`. GLOSSARY.md gets the term **History page**.
- [ ] **Step 7: `npm test`, commit** with `docs: put the old runs on one history page`.

### Task 16: Shorten the documents

**Does:** README, AGENTS.md and the component pages say only what is there, in fewer words.
**Delivers:** R9, R13
**Depends on:** Task 14, Task 15
**Adds:** nothing new
**Size:** ~500

**Files:**

- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `GLOSSARY.md`
- Modify: `THIRD_PARTY.md`
- Modify: `docs/components/ci.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/components/harness-compiler.md`
- Modify: `docs/components/installer.md`
- Modify: `docs/components/packs.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md`
- Modify: `docs/vendor-a-pack.md`

- [ ] **Step 1: Read each file against the code** and remove what is gone, said twice, or only history. AGENTS.md is loaded in every session, so it gets under 130 lines: facts that matter for one component move to that component's page if they aren't there.
- [ ] **Step 2: Search for what 0.7.0 removed**: `codex`, `.agents`, `mcp-github`, `atlassian`, `lookup` as a tool, `/understand`, `doc-vs-code`, `night city`, `headroom`, `serena`, `graphify`, `ci-changes`, `cargo-workspace`, `plugin-dirs`, `npm run release`, `coverage floor`. The search covers code comments and package descriptions too. Outside decision records, the kept evidence, the history page, this run, the changelog and vendored text, only the glossary and the lint may name Codex, as the example of a second harness, and the code that strips or skips Codex parts of vendored files, with its tests.
- [ ] **Step 3: Count.** `git ls-files -z | xargs -0 cat | wc -l` before pull request 3 and now. Expected: at least 100,000 lines fewer.
- [ ] **Step 4: `npm test`, commit** with `docs: describe only what is there`, and open pull request 4.

### Task 17: Release 0.7.0 and check it here

**Does:** You merge the release pull request; I check that 0.7.0 is complete and that this machine gets it.
**Delivers:** R2, R3, R4, R5, R7
**Depends on:** Task 16
**Adds:** nothing new
**Size:** ~30

**Files:**

- Modify: `docs/features/slim-0-7-0/flow.md`

- [ ] **Step 1: Make two throwaway setups on 0.6** while 0.6 is still the newest, as in Task 6 Step 7, with the installer of the last 0.6 release. Each has mcp-azure with made-up values, mcp-github (`claude plugin install mcp-github@dead-claude-skills --config github_pat=made-up`, since the installer only prints how), a chosen theme and its own `permissions` entry. Keep a copy of both.
- [ ] **Step 2: Read the release pull request.** It says 0.7.0, changes the eight version lines, the changelog and the manifest, and its notes list the typed titles. Copy `~/.claude/settings.json` and the output of `claude plugin list --json` into the scratchpad. Then stop: the user clicks "Approve workflows to run" and merges it.
- [ ] **Step 3: While it builds**, `gh api repos/deadmade/dead-agent-skills/releases/latest -q .tag_name` still names the 0.6 release, and so does the `release` branch.
- [ ] **Step 4: After it**, v0.7.0 is the latest release, with `installer.tgz` and six server archives with their checksums. The `release` branch holds 0.7.0 with the binaries in `libexec/`. A failed build is repaired as `docs/components/ci.md` says, never by hand on the release branch. Then add the list of what is gone (Codex, mcp-github, Atlassian, web-mcp's lookup, /understand, the document kind of /evaluate, the dcg toggle, the updates page, the clean-ups for old versions) to the release text with `gh release edit v0.7.0 --notes-file`.
- [ ] **Step 5: Update the throwaway setups**: in one, `claude plugin marketplace update dead-claude-skills` and then `claude plugin update` for each of ours, which is what Claude Code's own update does; in the other, the README's installer command. Expected in both: our plugins are 0.7.0 and the theme, the `permissions` entry and mcp-azure's values are as before. mcp-github is gone in the second; in the first it stays until the installer runs.
- [ ] **Step 6: Update this machine** with the README's command. Expected: every plugin of ours is 0.7.0, mcp-github is gone if it was there, and the settings file differs from the copy only in nothing or in keys the installer writes. dcg and its hook are unchanged.
- [ ] **Step 7: Start a new session.** The rules are in its context, web-mcp lists four tools, and `/flows:explain` and `/flows:tutor` start.
- [ ] **Step 8: Write the results into flow.md.** The user checks the Windows machine; flow.md says so until they have. `last-release-sha` can leave the config with the next change to it.
