---
flow: feature
phase: execute
now: 'Waiting for you: merge pull request 4 of the plan (branch slim-old-files); then /implement slim-0-7-0 goes on with Task 17, which ends with you merging the 0.7.0 pull request (264)'
---

# Slim 0.7.0: flow

## Request

Hey, could we refactor this a bit. I would like to move to 0.7.0 with breaking changes. I would like to move to conventional commits with releses by this! I would like to remove all the stuff we had for backwarts compatability in the installer. I also would like to remove all uneccesary test stuff etc and overall make the repo slimmer with less stuff I dont need/use

## Artifacts

- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) with the tests to remove in [test-cuts.md](test-cuts.md)
- ADRs: [0022](../../adr/0022-releases-come-from-a-release-pull-request.md), [0023](../../adr/0023-claude-code-only-with-neutral-sources.md)
- Glossary: Release pull request, Typed title ([GLOSSARY.md](../../../GLOSSARY.md))

## Gates

- Gate 1, spec and Design section approved: 2026-12-20. Reopened 2026-12-20: R13 also allows the history page R9 asks for, and D22 names how the tries are tested. Approved again 2026-12-20
- Gate 2, plan approved: 2026-12-20, execution: subagent-driven

## Skipped

## Grounding

Branch `slim-0-7-0` in `.worktrees/slim-0-7-0`, cut from `origin/main` at 559c7380 (2026-12-19).

Reports (read, nothing built or run unless a report says measured): [installer](grounding/installer.md),
[codex](grounding/codex.md), [tests](grounding/tests.md), [content](grounding/content.md),
[release](grounding/release.md), [rust](grounding/rust.md). One fresh agent then tried to refute every removal.

- Releases are broken (measured, `gh run list`): nothing shipped since v0.6.95 on 2026-12-18; 5 failed and 3 cancelled
  runs, 8 merges unshipped. `tools/installer/steps/codex.test.ts:623` downloads the binary of the version being released.
- `test (windows-latest)` is a required check and red on main, so merges use the admin bypass.
- Order: run the 0.6.95 installer on every machine before 0.7.0 is published; later it hands over to 0.7.0 and the old
  cleanups are gone. Codex on this machine is still at 0.6.25 with graphify and hallmark installed (measured).
- Keep though they look like compatibility: `retiredPlugins`, `newerInstaller`, the marketplace id, web-mcp's
  `CLAUDE_PROJECT_DIR`, the catch around a failed Codex plugin removal (`steps/codex.ts:197-206`).
- Refuted or corrected removals, all to be respected by the plan: tidy.test.mjs stays; settings.test.ts:35-39 and
  229-243, application.test.mjs:51-61, release.test.mjs:72-117, fetch.rs:235-268 and archive.rs:536-543 stay;
  `ci-changes` is also called by crates-build.yml, which release.yml calls; `principle-separate-before-serializing-shared-state`
  is named by arena; tob.ts:122 reads the spec-compliance-checker agent; pack trimming must change adapters, SKIPPED
  lists and counts in sources.ts together or the weekly sync fails or brings files back.
- mcp-github going also frees the installer's token handoff (needsToken, tokenPlugins, HANDOFF, install.ts:112-115).
- The compiler's `lsp` support has no user since nix-lsp went.
- Branch `tutor` is merged before the clean-up; its neutral `tool.starting` hook keeps the compiler's hook mapping in use.

## Prior art

Three approaches: a release PR (release-please), a tool that owns the release (semantic-release), or our workflow asking
a small parser or CLI for the bump (knope, git-cliff, cocogitto). Source check: 39 confirmed / 4 not supported (fixed in
the report) / 0 couldn't open; 12 inferred claims: 6 follow, 5 partly, 1 does not (dropped).

## Findings

- Baseline 2026-12-20 at bedafb25, `nix develop -c npm test`: repo and rust pass; node fails only "a broken browser"
  (plugins/default/skills/bpmn/tests/draw.test.mjs:322), because this machine has no second browser on PATH. With
  `PATH="$PATH:$(dirname $WEB_MCP_CHROME)"` that file passes 19 of 19 (measured), so the suite counts as green here.
- On GitHub main is red for exactly what Task 1 repairs (read in runs 50548952101 and 50548952232).

## Options

### Unused plugins

Picked: mcp-github goes; shop and mcp-azure stay (the user, 2026-12-19, unasked: "mcp-github can go I rarly use it. shop and azure stay").

### Why, and Codex

The user, 2026-12-19: the reading is right (one person keeps the repo going without old baggage). On Codex: "I only use
claude at the momen, and im also not sure if I want the correct techniueq we use to vendor for more than one, but the
basic idea of supporting more than one hanress I would like to keep but im also not sure when I have interest in it".

### How much harness support stays

Picked: keep the idea only (2026-12-19). All Codex code goes; sources stay free of Claude-only wording and the lint that
enforces it stays; a note records the last commit with Codex support. Rejected: Claude only with no neutral sources;
keep building Codex packages without the installer step; keep everything.

### Plugins, tools and features

Picked: keep csharp-skills, postgres, http-runner, /review-code all, the Mermaid picture pages and the installer's clean
slate. web-mcp's lookup tool and the installer's dcg toggle go (2026-12-19).

### What a feature does to the version

Picked: feat raises the middle number, "basic semver now so normal middle number count when new feature" (2026-12-19).
I had recommended the last number.

### How a release is decided

Offered 2026-12-19: A our own small script in today's workflow (recommended, also the smallest), B git-cliff in the same
place, C a release PR kept by release-please.

The user asked about C ("doesnt google already provide an action for this?"). Tested with release-please 17.13.1 on this
checkout's files (measured, scratch folder, no GitHub run): it changes exactly the 8 version lines in package.json,
package-lock.json, Cargo.toml (`$.workspace.package.version`) and Cargo.lock
(`$.package[?(@.name.value=='web-mcp')].version`; the form without `.value` silently changes nothing). With
`bump-minor-pre-major`, `feat!:` and `feat:` take 0.6.96 to 0.7.0 and `fix:` to 0.6.97; an untyped subject is skipped.
From its docs: `draft` plus `force-tag-creation` keep a release unpublished until our binaries are attached;
`ignore-pull-request-overrides` ignores override text in PR bodies; only-`chore` changes open no release PR
(`strategies/base.js:173`). My recommendation is now C.

Picked: C, release-please (the user, 2026-12-19: "yeah thats good :)").

### Grill, 2026-12-19

- /tutor: merged first.
- Also drop: /understand (the user: "I think I never really knew understand existed"; /explain points to /tutor instead),
  the document kind of /evaluate, the installer's updates page and extras.
- Run notes: merged as today, "to know the history of the codebase"; old folders go, one history page has a line per run,
  with the tool verdicts and the ideas that still apply.
- Checks: the routing script, the old-Rust job and the Nix packages all go.
- Order: four pull requests (repair; release-please; old code; old documents and vendored files).

## Plan review

### Plan review round 1, 2026-12-20

Four fresh reviewers (correctness, fit, simpler, naming): 0 blocking. The user took all nine proposals ("Apply all nine")
and dropped the weak mcp-azure tests too ("Yes, drop them"). Decisions D26 to D35 in plan.md.

| #   | finding                                                                                                      | severity   | what changed                                                    |
| --- | ------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------- |
| 1   | a release that failed because of its own workflow had no way out, and a late older one became "latest"       | should-fix | T2: start by hand with a tag; publish with `make_latest=legacy` |
| 2   | a `chore:` merge left the release pull request on an older main, so its checks said nothing about what ships | should-fix | T2: `always-update`                                             |
| 3   | the advice to remove the marketplace deletes our plugins and saved tokens (measured)                         | should-fix | T5: Claude Code's own error and the settings entry to delete    |
| 4   | the update from 0.6 was only tested on this machine                                                          | should-fix | T17: two throwaway setups                                       |
| 5   | the notes list titles, not what is gone                                                                      | should-fix | T17: the list is added after publishing                         |
| 6   | a new folder for evidence meant editing nine citations                                                       | consider   | T15: cited files stay where they are                            |
| 7   | the rules hook wrote JSON where plain text works (measured)                                                  | consider   | T7: plain text                                                  |
| 8   | applying five syncs brings unrelated upstream text in                                                        | should-fix | T14: delete directly, preview must leave them out               |
| 9   | reports about what a harness can't do have no case left                                                      | consider   | T8: they go, `Target` stays                                     |

Corrected without asking, as plain mistakes: files missing from T3, T4 and T8; `runtime/` goes in T7, not T8, or `npm test`
is red between them; T7's proof used a name that managed settings override; T6's test and its throwaway setup; names
(`typed-title`, `slim-drop-unused`, `skippedFolders`, several headings); T15 doesn't wait for T14.

Not taken: skipping T2's step that brings main's version up. A checkout's installer would hand over to the released one.
Also not taken: another slug for this run (consider); it is in every path and branch by now.

Fix check, 2026-12-20 (one fresh agent): 2 FAIL, the rest PASS. Failed: publishing after a repaired workflow (GitHub
refuses the workflow's token when the release's commit has other workflow files than main; checked in GitHub's docs, not
run) and `required` in `plugins/default/hooks/hooks.json`, which T8's schema would refuse. Both fixed, with six smaller
new points (T2 release address, T4 and T15 expected search hits, T7 README and proof after resume, T15 file list, T17
how mcp-github gets into the throwaway setup).
Second check, same agent: all PASS except the new trial in T2 Step 5, which could pass without testing the case; it now
names the target commit and a tag without `v`.

### Fresh readers, 2026-12-20

Four new readers, one per part of the plan, with only the spec, plan, grounding and ADRs; four others tried to refute
each finding. 0 blocking, 3 should-fix and 6 consider held, 8 were refuted. All that held is in the plan:

- T1, D22: the drawing test never checked the number of tries, its time limit did (read in the test). Now `triesFor`.
- T12: "trustSystemCerts adds the OS store…" passes only because the removed test runs before it (run on Node 26). Reset
  in its own first line.
- T6: the installer's summary shows a `node` error on this machine before the change too (run).
- T2 repair text; T5, T16 and R13 expected search hits; T6 file list; T8 leftover `.agents/`.

Run in scratch copies: T4's deletions typecheck apart from the two files it lists; T7's script, test and build pass; T11's
deletions pass check-repo and the scripts tests; T12's cuts pass with the fix. Not run: Windows, Rust, GitHub's publish call.

## Tasks

- Task 1: base d991c24a2dbaf8dfc8718765de1b5022aa4aba4d (HEAD bedafb254f7376d8be6dfac3382489a3fde54017); untracked at the start: ADRs 0022 and 0023, `docs/features/slim-0-7-0/`.
  Steps 1 to 7 done in 89053c48, reviewed clean; files clean (+14 −9 of ~50). Pull request 260 merged as 97506e05 with the
  required checks green on both systems. v0.6.96 published 2026-12-20 with installer.tgz and six server archives with
  checksums; the release branch is at 0.6.96 (measured). The user ran its installer on every machine, 2026-12-20.
- Task 2: base 97506e0516a551c1ed56bbdc441cdbbaab63189b, branch `slim-release-please`; untracked at the start: `.usage-local.txt`.
  fbbac033 and the review fixes in 185545c3; files clean, 135 lines added and 520 removed of ~620. Step 5 (measured): no pull
  request for this branch, 0.7.0 with every version file for an added `feat:`; a draft on an old commit was published with
  the workflow's token, its tag unmoved and "latest" unchanged; a run by hand does build. Trial release and branches deleted.
- Task 3: base 185545c3, same untracked file. Steps 1 to 5 in ce66e374; files clean (+73 −28 of ~110). Task 3 and the whole pull request were reviewed on
  2026-12-20 with no findings; seven findings on Task 2 were fixed and checked again. Pull request 261 merged as 58428f63
  without a release. Step 8: Dependabot gave its open pull requests typed titles itself.
- Task 4: base 58428f63, branch `slim-drop-unused`; untracked at the start: `.usage-local.txt`.
  6ba8ed84; files clean (outside the list only documents that named Codex), 84 lines added and 2642 removed of ~2400. Reviewed
  through two lenses: nothing critical or important.
- Task 5: base 6ba8ed84, same untracked file. 3f0bc056; files clean (outside the list only documents and
  `package-lock.json`'s copy of the changed `bin` line), 99 lines added and 934 removed of ~850. Reviewed, nothing critical or important.
- Task 6: base 3f0bc056, same untracked file. ac01b238; files clean (outside the list one sentence in mcp-azure's README),
  108 lines added and 593 removed of ~620. Step 7 (measured, throwaway home): a fresh setup works, a second run changes
  nothing, and a setup with mcp-github, old versions and a dcg hook ends as planned; the real home was mounted read-only.
  Reviewed, nothing critical or important.
- Task 7: base ac01b238, same untracked file. 7c0ed3ce; files clean (outside the list sentences in README, AGENTS and
  GLOSSARY), 50 lines added and 805 removed of ~950. Step 5 (measured, Claude Code 2.1.353): a real session got the rules
  unchanged at start, on resume and after /compact. Reviewed, no findings.
- Task 8: base 7c0ed3ce, same untracked file. c8f6d7d3; files clean (outside the list sentences in THIRD_PARTY, ci.md and
  installer.md), 328 lines added and 1008 removed of ~900. The built Claude Code packages are the same byte for byte
  (measured). After pull request 3, `.agents/` in the main checkout can be deleted: nothing ignores it any more.
  Reviewed, nothing critical or important.
- Task 9: base c8f6d7d3, same untracked file. 62cbe7c3; files clean, 56 lines added and 2926 removed of ~2900; one
  leftover outside the list went to the user (Deviations). Reviewed, nothing critical or important.
- Task 10: base 62cbe7c3, same untracked file. 894d6666 ends Task 9 (its leftovers), 7ce1e1fa is the task: 47 lines added and
  1916 removed of ~2000; outside the list `tools.rs`, a comment in `flake.nix`, mcp-azure.md and a test helper, each a few
  lines. 68 packages fewer in `Cargo.lock`, no kept one moved. The review broke the code
  behind a sample of the removed tests; three came back in 92ff9354, so 847 Rust tests of 893 stay (measured).
- Task 11: base 92ff9354, same untracked file. 520303ce; files clean (outside the list one sentence each in http-runner.md,
  vendor-a-pack.md and upstream-sync's README), 76 lines added and 846 removed of ~1250. GitHub runs the new workflows first
  in pull request 3. Reviewed, nothing critical or important.
- Task 12: base 520303ce, same untracked file. 7b50b15d settles small notes from the reviews, b06f7edf is the task: files clean
  (outside the list a sentence in AGENTS.md and one `export` in upstream-sync's `cli.ts`), 14 lines added and 388 removed of
  ~520. 508 Node tests of 572 stay (measured). Reviewed, nothing critical or important.
- Task 13: base b06f7edf, same untracked file. 68d07091; files clean (outside the list one comment in `view.test.ts`), 40 lines
  added and 518 removed of ~560. Of the packages only /evaluate and /explain differ, and /understand is gone (measured).
  Reviewed, nothing critical or important.
- Pull request 3 as a whole was reviewed on 2026-12-20 through five lenses (the machine that upgrades, GitHub, leftovers,
  code, the skills' text), each finding checked by a second reviewer: nothing critical or important came from this run.
  Two leftovers and two sentences in /evaluate were fixed in c9ee0c32 and checked again. One older bug went to the user
  (Deviations, Task 14).
- Pull request 263 (the plan's number 3) merged as 57f88ced on 2026-12-20, required checks green on both systems. release-please
  opened pull request 264 for 0.7.0, which waits for Task 17.
- Task 14: base 57f88ced, branch `slim-old-files`; untracked at the start: `.usage-local.txt`. 834927a6 ships csharp-skills'
  `build` skill (your decision), 7fa220aa is the task: files clean (outside the list two READMEs, one test and a sentence in
  `run-rules.toml`, all about removed parts), 232 lines added and 8392 removed of ~9600. Previews of all five syncs bring
  nothing back (measured). Reviewed, nothing critical or important.
- Task 15: base 7fa220aa, same untracked file. 73431d09; files clean (outside the list four comments that cited deleted notes),
  248 lines added and 90352 removed of ~93000. The review checked the rows against the old notes; five wrong or misleading
  ones were corrected in ecabf02b.
- Task 16: base 73431d09, same untracked file. ecabf02b settles small notes from the reviews, d36ebef9 is the task, 789 lines
  of ~500: files clean (outside the list one-line leftovers in four files, and three component pages that took facts from
  AGENTS.md). AGENTS.md has 129 lines instead of 206. The repository has 179,000 lines instead of 288,800 (measured).
- Pull request 4 as a whole was reviewed together with Task 16 through three lenses on 2026-12-20: nothing critical or
  important. Eight small points and three optional ones were fixed in one commit, "docs: correct what the branch review found",
  and checked again. One test run hit the known browser-core flake; the second passed. Skill scan: nothing high or critical.

## Rulings

- 2026-12-20, Task 1: three small review notes stay as they are (nothing ties `draw()` to `triesFor`, the Codex test's
  name promises a little more than it checks, the shortcut comment sits away from the 30 s stop) — D22 chose the first,
  Task 4 deletes the second, the third is taste — if wrong, a diagram of more than 100 steps is drawn slower, up to the
  30 s stop.
- 2026-12-20, Task 2: the workflow's order "place the binaries, then pack them for the release branch" has no test any more — the
  plan removes tests that search workflow text, and the workflow itself checks the placed files — if wrong, a later edit that
  swaps the two steps ships packages without servers.
- 2026-12-20, Task 2: `Cargo.toml`'s `members` list takes several lines now — the formatter asks for it once the file is
  changed — nothing.
- 2026-12-20, Task 5: the installer matches installed plugins by their full id, not by name any more — the removal of
  duplicates (row 13) was the only reason for matching by name — if wrong, a plugin of our name from another marketplace
  loads beside ours when ours is picked.
- 2026-12-20, Task 6: mcp-azure's two hint lines were deleted, not moved — its questions already print the same text from
  its `plugin.json` — if wrong, one hint is missing.
- 2026-12-20, Task 6: the review screen still lists the updates, without a choice — otherwise it says "Nothing to change"
  while plugins are updated — nothing.
- 2026-12-20, Task 9: one new test for following a redirect and stopping after three, in `tests/papers.rs` — paper search
  still uses that code and its only tests went with lookup; a changed copy of the code passed every remaining test — if
  wrong, one small test too many.
- 2026-12-20, Task 9, by your standing yes: `limits.rs` loses the 6 s wait, the research skill's `literature.md` the word
  lookup; `tools/upstream-sync/README.md` and ADR 0011 follow in Task 16.
- 2026-12-20, Task 10: five tests of the list stay (`rows_deep_nesting_around_one_huge_space_text_…`,
  `every_engine_waits_for_the_page_to_finish_parsing`, `fallback_session_names_include_pid`,
  `close_waits_for_session_files`, `query_rejected`) — with the code behind each one broken, no other test failed, so each
  guards something (R11) — if wrong, five small tests too many.
- 2026-12-20, Task 10: three more tests of the list came back (`trimmed`, `scopes_follow_the_area`, the second page of the
  rows test) — the review showed that nothing else notices a trimmed answer that reads as complete, a wrong missing-scope
  hint or a page that stalls `rows` — if wrong, three small tests too many. What stays without a test: the English
  parameters in Google's and Bing's addresses, the window's idle time, ado-mcp's instructions and argument texts, the texts
  of rare search notices, `--version` of http-runner, the range of the random pause, and that three views fetch at once.
- 2026-12-20, Task 10, by your standing yes: a comment in `flake.nix` and one field in ado-mcp's test helper.
- 2026-12-20, Task 11: the builder's extra `if: !cancelled()` in `crates-build.yml` goes again — the trial of Task 2 showed
  that the build runs after a skipped first job — if wrong, a release started by hand builds nothing, which shows at once.
- 2026-12-20, Task 12: four tests of the list stay (`opt-ins from the real manifests`, `a build reports an unresolved node
path`, `the bar counts files by marker`, `a file with no grammar says so`) — with the code behind each one broken, no other
  test failed; without the first, a plugin missing in the catalog would be uninstalled on every machine — if wrong, four
  small tests too many.
- 2026-12-20, Task 12: the test that searched `install.ts` for one wrong way to find plugin folders stays removed — it
  caught a single spelling and today's code is right — if wrong, a later edit with that mistake stops updates without a word.
- 2026-12-20, Task 12, by your standing yes: one `export` in upstream-sync's `cli.ts` that only a removed test used.
- 2026-12-20, branch review, by your standing yes: a false comment in `crates-build.yml` and the installer's code for
  plugins from a web address, which only Atlassian used.
- 2026-12-20, Task 14, by your standing yes: the conductors' rule for running a pack's agent now says the packs ship without
  agents and the skill's own text holds — if wrong, /review-code's sharp-edges lens loses that agent's output format.
- 2026-12-20, Task 15: the history page keeps 46 of 120 ideas; merged ones, nits and what a page already records are left
  out — the page is for scanning — if wrong, an idea is found only in git.
- 2026-12-20, Task 16, by your standing yes: `smoke.md` names today's installer command, and comments that cited deleted notes
  or Codex are corrected.
- 2026-12-20, Task 16: the release notes of 0.7.0 don't mention the `build` skill of csharp-skills by themselves, because pull
  request 4 has a `chore:` title — Task 17 adds it by hand — nothing.

## Parking lot

- `tools/installer/core/tools.ts`: `resolveTool` still builds a download address for our own servers that nothing reads
  since the Codex step went (Task 4)
- `tools/installer/core/plugins.ts`: the clean slate and strip-defaults also try to uninstall Claude Code's own `@builtin`
  plugins, which fails with 7 errors in the summary; older than this run (Task 6)
- `tools/installer/core/settings.ts`: the clean slate keeps a whole hook entry when dcg shares it with another command, so
  that command stays too; older than this run (Task 6)
- `tools/installer/core/config.ts`: only a test calls `configureArgs`; `steps/binaries.ts` spells the same arguments out
  itself, so the test guards nothing; older than this run (branch review)
- `tools/harness-compiler/src/model.ts`, `scripts/test.mjs`, `tools/upstream-sync/src/system/context.ts`: an unused `env` on
  settings, unused `cwd` and `env` on test commands, an unused import; older than this run (branch review)
- `docs/solutions/ado-mcp-test-runs-per-result-file.md`, `ado-wiki-search-path-vs-page-path.md`: say `crates/ado-mcp/`, the
  folder is `tools/ado-mcp/`; older than this run (Task 15)
- `docs/adr/0007`, `0009`, `0010`: small gaps, such as `rows` also opening a tab (Task 15, Task 16)

## Deviations

### Task 2: the push to the release branch after a workflow repair

Status: decided 2026-12-20: A, the distribution commit leaves `.github/workflows` out

- What: when main's workflow files differ from the tag's, GitHub refuses the workflow's token to push the tag's workflow
  files to `release` (measured in a trial run, 2026-12-20). A release repaired by hand (D27) is then published, but the
  machines don't get it. The same is expected when a workflow change is merged while a release builds (inferred).
- Why the plan doesn't hold: Step 3 keeps `release-branch` "as today".
- Options: A leave `.github/workflows` out of the distribution commit (recommended, one line, nothing on that branch uses
  them); B put main's copy in it; C leave it and push by hand. A and B both passed in the trial.

### Task 9: leftovers of removed things in files no task lists

Status: decided 2026-12-20: A, fix the four, and leftovers of the same kind for the rest of this run

- What: `limits.rs` still waits 6 s between requests to the vulnerability database only lookup asked, and the research
  skill still says "every web-mcp search and lookup". Task 8 left similar sentences in `tools/upstream-sync/README.md` and
  ADR 0011. No task's Files list names these files.
- Why the plan doesn't hold: a file outside the list needs your yes, also for a line.
- Options: A fix these four, and allow the rest of the run to fix such leftovers when they only name or serve something
  0.7.0 removes, a few lines each, with every case recorded under Rulings (recommended); B fix these four and ask each time;
  C leave them.

### Task 14: csharp-skills' build skill never reaches a machine

Status: decided 2026-12-20: A, fix it in Task 14

- What: the compiler leaves out every folder named `build`, and one of csharp-skills' six skills is named `build`. It is
  missing from every package, also in today's release, while flows' `stack-packs.md` offers it and its 33 entries are
  listed nowhere else (measured). Older than this run.
- Why the plan doesn't hold: no task fixes it. Task 14 changes the same function (`emit/fs.ts`) and its test.
- Options: A fix it in Task 14, a few lines and one test line (recommended); B after 0.7.0; C leave it.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
