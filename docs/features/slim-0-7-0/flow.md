---
flow: feature
phase: execute
now: 'Waiting for you: merge pull request 2 (branch slim-release-please); then /implement slim-0-7-0 gives the open Dependabot pull requests typed titles and goes on with Task 4 on a new branch slim-drop-unused'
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
  2026-12-20 with no findings; seven findings on Task 2 were fixed and checked again.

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

## Parking lot

## Deviations

### Task 2: the push to the release branch after a workflow repair

Status: decided 2026-12-20: A, the distribution commit leaves `.github/workflows` out

- What: when main's workflow files differ from the tag's, GitHub refuses the workflow's token to push the tag's workflow
  files to `release` (measured in a trial run, 2026-12-20). A release repaired by hand (D27) is then published, but the
  machines don't get it. The same is expected when a workflow change is merged while a release builds (inferred).
- Why the plan doesn't hold: Step 3 keeps `release-branch` "as today".
- Options: A leave `.github/workflows` out of the distribution commit (recommended, one line, nothing on that branch uses
  them); B put main's copy in it; C leave it and push by hand. A and B both passed in the trial.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |

## Review

## Learned

## Run verdict
