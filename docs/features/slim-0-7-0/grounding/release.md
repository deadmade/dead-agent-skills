# Versions, releases, CI and commits

Read at `559c7380` (2026-12-19). GitHub state read with `gh` the same day. "Inferred" means read from code, not run.
Line counts are from `wc -l` or the named line range.

## Read this first

1. **Releases are broken now.** The last release is v0.6.95 (2026-12-18 12:36 UTC). Every release run since then failed (5)
   or was cancelled by a newer one (3). Eight merges on `main` have not shipped.
   - The failing test is "Codex offers shop when web-mcp has a build for the platform"
     (`tools/installer/steps/codex.test.ts:623`). Log of run 50482138847: `no release at …/v0.6.96/web-mcp-x86_64-unknown-linux-musl.tar.gz yet`.
   - Cause: the test downloads the real web-mcp binary of `VERSION` (`steps/codex.ts:232-235`, error text at
     `system/net.ts:30`). `release.mjs:86-95` stamps the next version first and tests second, so it asks for a release that
     does not exist yet.
   - PR runs stay green on this test because `main` still says 0.6.0, and v0.6.0 has binaries.
   - The first failing run is the merge of #245 (`f7c4261f`), which made every Codex install fetch web-mcp (inferred from timing and code).
   - **0.7.0 cannot ship until that test stops using the network.** The fixture already has `io.download`.
2. **`test (windows-latest)` is red on `main` and on every open PR.** It is a required check, so each recent merge used the admin
   bypass. Failing tests: "writeDeps … byte for byte" (CRLF checkout: `.gitattributes` pins `plugins/catalog.json` but not
   `plugins/flows/plugin.json`; inferred), and on `main` also "a very large process is drawn in one try" (33 s).
   A required PR title check means little while merges are bypassed anyway.
3. **"Sync PRs run no CI" is out of date** (`ci.md:20-22`, `sync.yml:69`). See below.

## How a merge becomes a release today

```text
PR merged to main (squash)
  └ release.yml on push, if a path in the allowlist changed                    release.yml:11-28
     ├ version   tag on HEAD? use it. Else: npm run release -- patch --detach   :59-70
     │             nextVersion = highest of package.json and the tags, +1        release.mjs:22-30
     │             edit 4 files, run repo + node tests                           release.mjs:84-96
     │             commit off main, tag vX.Y.Z, push only the tag                release.mjs:98-101, release.yml:73-78
     ├ check     checkout tag, tag == package.json, the same tests again         :80-102
     ├ binaries  crates-build.yml: 3 crates x 2 systems, from the tag            :104-109
     ├ publish   npm pack, place-binaries, gh release create --generate-notes    :111-182
     └ release-branch   tag + one "Distribution vX.Y.Z" commit, force push       :188-224
```

- The bump is always `patch` (`release.yml:66`). `minor` and `major` need a hand release pushed to `main` with the admin bypass (`AGENTS.md:107-110`).
- A normal run takes about 9 minutes (v0.6.95: 12:28:32 to 12:37:34).
- Runs queue one at a time; a newer one replaces a waiting one (`release.yml:35-36`). 15 of the last 131 runs were cancelled this way.
- Patch tags are not ancestors of `main`. Each tag's parent is. So `git log <tag>..HEAD` still gives the right commits (checked: v0.6.95 gives 8).
- 103 tags, 102 releases. `v0.6.64` is a tag without a release: a run that failed after pushing its tag.

### Who writes a version

| Place                                                                                   | Line                                                                                                     |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `package.json`, `package-lock.json` (2 places), `Cargo.toml`, `Cargo.lock` (4 packages) | `scripts/release.mjs:38-50,86-90`                                                                        |
| git tag `vX.Y.Z`                                                                        | `release.mjs:101`, pushed at `release.yml:78`                                                            |
| Generated marketplaces, plugin manifests, `hooks/runtime/package.json`                  | `harness-compiler/src/emit/build.ts:28,68,73,98`; `targets/claude-code.ts:46,112`; `targets/codex.ts:65` |
| GitHub release and `release` branch commit text                                         | `release.yml:176,223`                                                                                    |

### Who reads a version

| Reader                       | Line                                                                                                                                                                                               | For                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `nextVersion`                | `release.mjs:68-73`                                                                                                                                                                                | base for the next number                                                               |
| check-repo                   | `scripts/check-repo.mjs:137-157`                                                                                                                                                                   | all files agree                                                                        |
| release workflow             | `release.yml:67,93,212-213`                                                                                                                                                                        | tag name, tag check, never move `release` back                                         |
| Installer `VERSION`          | `tools/installer/context.ts:24`                                                                                                                                                                    | used in `install.ts:79,122,177,182,210`, `steps/tools.ts:28`, `steps/codex.ts:104-366` |
| `newerInstaller`             | `core/release.ts:36-39`, `install.ts:76-86`                                                                                                                                                        | stale npx copy hands over to the newest                                                |
| Download URL of our binaries | `core/tools.ts:58`                                                                                                                                                                                 | `/v<version>/<file>`                                                                   |
| Plugin updates               | `core/plugins.ts:107-126`, `install.ts:205`                                                                                                                                                        | which plugins are old                                                                  |
| Hook runtime                 | `harness-compiler/src/runtime/run.mjs:47`, `steps/codex.ts:303`                                                                                                                                    | package version                                                                        |
| Rust binaries                | `CARGO_PKG_VERSION` in `web-mcp/src/main.rs:48`, `api.rs:19`, `fetch.rs:125`, `ado-mcp/src/main.rs:7`, `api.rs:38`, `tools.rs:299`, `http-runner/src/main.rs:7`, `browser-core/src/profile.rs:119` | `--version`, user agents                                                               |
| Nix packages                 | `flake.nix:107,114,132,150`                                                                                                                                                                        | package version                                                                        |

Claude Code offers a plugin update only when the version changes (ADR 0006:8). So "no release" means "does not reach the owner's machines".

## What must change for conventional commits

### 1. Where the bump is decided

Today: the literal `patch` in `release.yml:66`. New: a small pure function reads the subjects since the last release and returns
`minor`, `patch` or nothing. `nextVersion` (`release.mjs:22-30`) can stay for the arithmetic.

| Subject                                                      | While 0.x                                        | Note                                                                       |
| ------------------------------------------------------------ | ------------------------------------------------ | -------------------------------------------------------------------------- |
| `type!:`                                                     | minor                                            | 0.6.95 becomes 0.7.0                                                       |
| `feat:`                                                      | **owner decides**: minor or patch                | 46 of the last 200 commits look like `feat`. Minor gives high numbers fast |
| `fix:`, `perf:`                                              | patch                                            |                                                                            |
| `docs:` `ci:` `test:` `chore:` `build:` `refactor:` `style:` | none                                             | ships with the next release                                                |
| anything else                                                | **owner decides**: patch plus a warning, or fail | Silent "no release" is the worst choice: the change never arrives          |

Traps:

- **Count from the last published release, not the last tag.** Say v0.7.0 is tagged, its build fails, and the repair is a `ci:` commit.
  Counted from the tag there is nothing to release, so 0.7.0 never ships. The notes step already works this way (`release.yml:173-175`).
  The new number must still pass the highest tag.
- **Don't write 0.7.0 into `main` by hand.** `nextVersion` takes the highest of package.json and the tags (`release.mjs:23`), so the merge would release 0.7.1 or 0.8.0.
- **Read `!` in the subject only, never `BREAKING CHANGE:` in the body.** Dependabot commits and release-based sync PRs carry upstream text
  (`adapters/release.ts:70-90`; commit `dad60edb`). An upstream "BREAKING CHANGE" line would bump our version.
- **Each `!` merge is its own release.** If 0.7.0 arrives as several PRs with `!`, they become 0.7.0, 0.8.0, 0.9.0. Use one PR, or only the last one with `!`.

### 2. What must not release

Today a path list decides (`release.yml:14-28`, tested by `scripts/repo-scripts.test.mjs:65-122`). With types, the type should decide alone.
Two gates would hide each other: `fix:` outside the list would silently not release. Drop the path list. The workflow then starts on every push and stops after one short job.

### 3. What the notes are made from

`gh release create --generate-notes --notes-start-tag` (`release.yml:176`) lists PR titles, not commit types. Same parsed list, printed in groups (breaking, features, fixes)
and passed as a notes file, replaces it. The hand-written install text (`:177-182`) can stay.

### 4. Titles written by automation

| Author            | Today                                 | Where                                                  | Change                                     |
| ----------------- | ------------------------------------- | ------------------------------------------------------ | ------------------------------------------ |
| Dependabot        | `Bump the cargo group with 5 updates` | no `commit-message` in `.github/dependabot.yml`        | add `commit-message: prefix` per entry     |
| sync              | `Sync <name> to <sha>`                | `tools/upstream-sync/src/sources.ts:51,67,104,164,184` | `fix(deps): …`                             |
| agent-browser pin | `Pin agent-browser to <tag>`          | `sources.ts:84`                                        | `fix(deps): …`                             |
| self-review       | title and commit text differ          | `sources.ts:278-279`                                   | one text; the `commitMessage` field can go |

- Sync: simplest is one prefix in `application.ts:51`, plus `:63`. Tests with exact titles: `application.test.mjs:217,378`.
- Sync creates one commit per PR, so under today's squash setting the commit subject is used, not the PR title.
- Dependabot docs: `prefix` applies to commits and PR titles; a colon is added; `include: scope` adds `(deps)` or `(deps-dev)`.
  Without the setting it copies the style it finds in the repo. So set it.

| Dependabot entry                         | Ships?                                       | Type                                                                    |
| ---------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| github-actions (`:3-10`)                 | no                                           | `ci`                                                                    |
| npm root (`:12-19`)                      | no: dev tools and the compiler's `smol-toml` | `build` (today it releases, because `package-lock.json` is in the list) |
| npm diagrams (`:22-29`), bpmn (`:32-41`) | yes, the skill installs them                 | `fix`                                                                   |
| cargo (`:43-53`)                         | yes, in the binaries                         | `fix`                                                                   |

### 5. Squash merging

| Setting (read with `gh api`)             | Now                                                                                | Needed                                             |
| ---------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------- |
| `squash_merge_commit_title`              | `COMMIT_OR_PR_TITLE`: one commit uses the commit subject, several use the PR title | `PR_TITLE`, so the checked text is the merged text |
| `squash_merge_commit_message`            | `COMMIT_MESSAGES`: every branch commit as a bullet                                 | `BLANK` (PR bodies hold upstream text)             |
| Merge methods in repo settings           | squash, merge, rebase                                                              | squash only                                        |
| Ruleset 26041536 `allowed_merge_methods` | squash, rebase (merge commits already blocked, except by bypass)                   | `["squash"]`                                       |

Rebase puts every branch commit on `main` with its own subject. Branch commits are plain sentences, so rebase must go or they all need types.

### 6. Who checks a PR title

Nothing does. No workflow reads the title, and there is no commitlint or similar in the repo. GitHub fills branch names in: "T3/design feature issue 232", "Claude/relaxed ritchie 72nuoe", "Dev".

- `test.yml:4-5` uses the default PR events, which do not include `edited`. Fixing a title there would not re-run it. Use a small workflow with `opened, edited, reopened, synchronize`.
- Pass the title through `env`, never inside `run:` text.
- Use the same parser file as the release step. `release.mjs` imports `smol-toml` (`:11`) and needs `npm ci`; a separate file with no imports does not.
- Add the new check name to ruleset 26041536.

### 7. Rulesets

| Ruleset                 | Content                                                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 26041536 `main`         | no delete, no force push, linear history, PR needed (0 approvals, threads resolved), required checks `test (ubuntu-latest)`, `test (windows-latest)`, `skills`; not strict; admin role always bypasses |
| 26041557 `release tags` | `v*` tags cannot be moved or deleted; creating is open; admin bypasses                                                                                                                                 |

No change is needed for the workflow to tag. Job names `test` and `skills` must stay, or the ruleset must change with them.

### 8. Sync PRs and CI

`ci.md:20-22` says `test.yml` does not run on sync PRs. Measured on #246: the run exists, attempt 1 ended as `action_required`, attempt 2 was started by `deadmade`.
GitHub's docs say the same: a PR opened with `GITHUB_TOKEN` gets its runs "approval-required", and **Approve workflows to run** starts them.

- So a required title check works on sync PRs after one click. Retitling by the workflow itself starts nothing; retitling by the owner does.
- No click at all needs a GitHub App or personal token. #88 tried an App token; no secrets are set now. Not worth it for one person.
- `sync.yml:69-78` runs check-repo and the scan itself. That is now a second copy of the PR checks, but it turns a broken sync into a "Sync failing" issue.

### 9. Our own commit rules

| Rule                             | Where                                                         | Conflict?                                                                                                           |
| -------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Commit messages are one sentence | `plugins/default/rules.md:1`, `flows/steps/run-rules.toml:45` | No: `feat(web-mcp): add rows` is one sentence. It does rule out a `BREAKING CHANGE:` footer. Another reason for `!` |
| No co-author lines               | `rules.md:2`, `run-rules.toml:45`                             | No. GitHub adds its own `Co-authored-by` on squash (seen on #245, #246)                                             |
| PR title "concise and specific"  | `flows/steps/close.toml:30`                                   | Gap: add "in the repository's own title convention"                                                                 |

Put the convention in this repo's `AGENTS.md`, not in `rules.md`. `rules.md` goes to every project on every machine.

### 10. `main`'s lagging package.json (0.6.0, tagged 0.6.95)

Effects today:

- A local build, a nix build and `--version` from a checkout all say 0.6.0.
- `node tools/installer/install.ts` in a checkout sees a newer release and starts the published one (`install.ts:76-86`; inferred). So `AGENTS.md:99-101` is wrong when online.
- The lag hides version bugs from PRs. The broken release above is one.

| Option                                                                                                                   | Good                                                          | Bad                                                    |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------ |
| **A. Tags are the only truth.** `main` holds a fixed placeholder such as `0.0.0`; the release step stamps. _Recommended_ | no bot commit on `main`, no ruleset change, no drift to check | a checkout has no real version                         |
| B. The workflow pushes the bump to `main`                                                                                | `main` is right                                               | needs a bypass for the bot; rejected in ADR 0006:31-32 |
| C. A release PR (release-please style)                                                                                   | `main` is right, notes can be read first                      | one more merge per release; rejected in ADR 0003:29-30 |
| D. Leave it                                                                                                              | no work                                                       | lag grows                                              |

With A, tags can also sit on the merge commit itself if each job stamps after checkout. That removes the off-`main` commit. It needs a stamp in three jobs, so it is optional.

### 11. Files to touch

`release.yml`, `scripts/release.mjs` and its test, a parser file and test, a title workflow, `dependabot.yml`, `sources.ts` and `application.ts` (and test), `close.toml`,
`AGENTS.md:79-113`, `docs/components/ci.md`, a new ADR (next free number 0021) that replaces 0006, the repo merge settings and the `main` ruleset.

## The last 200 commits

`git log -200 origin/main`, back to `071650bc` (2026-10-14). **0 of 200 are conventional today.** 155 end in `(#n)`. Sorted by reading the subjects (my judgement):

| Would be                                             | Count   | Releases?                                                                   |
| ---------------------------------------------------- | ------- | --------------------------------------------------------------------------- |
| breaking (`!`): plugin or command removed or renamed | 17      | yes                                                                         |
| feat                                                 | 46      | yes                                                                         |
| fix                                                  | 17      | yes                                                                         |
| sync and pin bot PRs                                 | 37      | yes, patch                                                                  |
| Dependabot                                           | 19      | cargo and skill bumps yes; 6 actions and 2 plain root-npm bumps at least no |
| refactor 8, build 9, ci 9, test 6, docs 11, chore 5  | 48      | no                                                                          |
| release commits 4, merge commits 12                  | 16      | no                                                                          |
| **Total**                                            | **200** |                                                                             |

171 of the 200 touch today's release path list (older commits used other folders, so treat this as rough). By type, about 120 to 130 would release.
At least 10 subjects are branch names that say nothing about the change.

## What can be merged or dropped

Seconds are from PR #252's runs.

| What                                                                    | Lines                                                                 | Used by                                                                              | If it goes                                                                                                                                                              | Verdict               |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `check` job in release.yml, the same tests a second time                | 23 (`:80-102`)                                                        | `publish` needs it                                                                   | nothing: `release.mjs:93` just ran them                                                                                                                                 | remove                |
| Release path list and its test                                          | 15 + 58 (`release.yml:14-28`, `repo-scripts.test.mjs:65-122`)         | release trigger                                                                      | commit types decide                                                                                                                                                     | remove                |
| Hand release (`minor`, push to `main`, tag on HEAD)                     | inside `release.mjs:66-103`, `release.yml:62-69`, `AGENTS.md:107-110` | owner, for v0.3.0 to v0.6.0                                                          | `workflow_dispatch` with a version can replace it                                                                                                                       | remove                |
| "Check the placed binaries" step                                        | 10 (`release.yml:147-156`)                                            | release                                                                              | `placeBinaries` already throws on a missing file and sets the mode (`place-binaries.mjs:24,29,35,44`)                                                                   | remove                |
| Version drift check                                                     | 21 (`check-repo.mjs:137-157`)                                         | every check-repo run                                                                 | `release.mjs:88` stops on a missing version line; cargo `--locked` stops on a wrong lock                                                                                | remove, with option A |
| CI routing: `ci-changes.mjs` 93, test 229, fixture 17, `changes.yml` 44 | 383                                                                   | `test.yml:15`, `crates.yml:16`, `crates-build.yml:20`, `repo-facts.test.mjs:6,12-18` | docs-only PRs run Node tests (128 s Linux, 404 s Windows) and scan (69 s); a change in one crate builds all three. Plain `paths:` can still skip the two Rust workflows | remove                |
| `msrv` job                                                              | 22 (`crates.yml:86-107`)                                              | nobody: crates are `publish = false`, releases use latest stable                     | nothing for the owner. `rust-version` lines can go too                                                                                                                  | remove                |
| `nix` job and the flake packages                                        | 19 + 72 (`crates.yml:66-84`, `flake.nix:93-164`)                      | only each other; no doc tells anyone to use them                                     | `nix build .#web-mcp` stops. The job took 1314 s for web-mcp, the slowest in CI                                                                                         | owner decides         |
| `crates-build.yml` on PRs                                               | 2 (`:6-7`)                                                            | PRs                                                                                  | a release-only build break shows after the merge. Keep the file, the release calls it                                                                                   | owner decides         |
| `cargo-workspace.mjs` 53 and test 118                                   | 171 (+7 in check-repo)                                                | `check-repo.mjs:15,159-164`                                                          | a crate could set its own dependency version unnoticed                                                                                                                  | remove                |
| `plugin-dirs.mjs` 19 and test 47                                        | 66 (+4 in check-repo)                                                 | `check-repo.mjs:28,40,111-112` only                                                  | a plugin folder missing from the catalog is not reported; it just does not ship                                                                                         | remove                |
| `repo-scripts.test.mjs`                                                 | 122                                                                   | node suite                                                                           | tests that match workflow and script text; they break on rewording, not on bugs                                                                                         | remove                |
| `place-binaries.mjs` 117 and test 164                                   | 281 (+12 fixtures)                                                    | `release.yml:145`, ADR 0018                                                          | Claude Code plugins would ship without servers                                                                                                                          | keep                  |
| its own tar and zip reader                                              | 45 (`place-binaries.mjs:65-109`)                                      | the script above                                                                     | `tar` and `unzip` on the Linux runner do this (inferred)                                                                                                                | owner decides         |
| `flows-uses.mjs` 286 and test 340                                       | 626                                                                   | check-repo, `repo-facts.test.mjs:7`, flows README and dependencies                   | stale pack quotes and dead pack paths go unseen; it guards every sync                                                                                                   | keep                  |
| `checkShapes` inside it                                                 | 42 (`:131-172`)                                                       | `check-repo.mjs:125`                                                                 | a renamed heading in a flow template is not caught                                                                                                                      | owner decides         |
| sync's own repo check and scan                                          | 10 (`sync.yml:69-78`)                                                 | weekly sync                                                                          | a bad sync shows as a red PR, not as an issue                                                                                                                           | keep                  |

`crates.yml` and `test.yml` should stay apart: only `test.yml` holds required names, so only `crates.yml` can use `paths:` without leaving a required check waiting forever.

## Order

1. Make the Codex shop test offline, and fix the two Windows failures. Until then nothing ships and the required check means nothing.
2. Change the merge settings to squash only with the PR title.
3. Parser, bump, notes, title check, Dependabot and sync prefixes in the same PR.
4. Merge as one `feat!:` PR. From v0.6.95 that gives v0.7.0. The eight unshipped merges go out with it.

## Not checked

- No build, test or release was run. Nothing on GitHub was changed.
- The proposed workflow changes are not tried.
- Why "a very large process is drawn in one try" fails on Windows was not looked into.
