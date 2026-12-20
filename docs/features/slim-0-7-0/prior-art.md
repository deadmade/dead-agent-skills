Gaps: no small hand-written release script found; the closest real project (oxc) built a Rust tool. Untested: release-please on a `[workspace.package]` root, a semantic-release rule that maps breaking to minor, knope with four crates in one Cargo.lock, cocogitto with nothing releasable. This repo's own release workflow was not read. No blog posts cited.

Tags: [S] a fetched page says it; [I] my inference.

Source check (2026-12-19): 39 confirmed, 4 not supported, 0 couldn't open; corrected below.

# Prior art: conventional-commit releases, one version

## Constraints every approach shares

- Breaking is `!` before the colon or an uppercase `BREAKING CHANGE:` / `BREAKING-CHANGE` footer. The spec maps it to MAJOR. Its FAQ says to proceed in 0.x "as if you've already released the product" and gives no 0.x version mapping, so breaking-to-minor is tool config ([spec](https://www.conventionalcommits.org/en/v1.0.0/)) [S].
- Other types "have no implicit effect" (unless breaking); revert behaviour is left to tools, which should use `revert:` plus a `Refs:` footer ([spec](https://www.conventionalcommits.org/en/v1.0.0/)) [S].
- Squash: a one-commit PR defaults to the commit's own title; two or more use the PR title. A PR-title-only option exists ([GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/configuring-commit-squashing-for-pull-requests)) [S]. [amannn's action](https://github.com/amannn/action-semantic-pull-request) lints titles, says to enable "Default to PR title", and notes one-line titles need `!` for breaking [S].
- `GITHUB_TOKEN` pushes, tags and releases start no runs, except `workflow_dispatch` and `repository_dispatch`; PRs it opens get `pull_request` runs held for approval ([GitHub](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)) [S].
- Dependabot `commit-message.prefix` (up to 50 chars) and `include: scope` set titles; without them it imitates repo history; for grouped updates the title is defined by the group, and whether the prefix applies there isn't stated (every entry here is grouped) ([reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)) [S]. The vendoring bot needs a prefix too; current titles ("Sync postgres to ...") carry no type [I].
- Changing the rule from path allowlist to commit type changes behaviour: a `chore:` sync PR touching `plugins/` would stop releasing [I].

## 1. Release PR

Shape: a bot keeps a PR holding bumped files and notes; merging it tags and releases. ([release-please README](https://github.com/googleapis/release-please/blob/main/README.md)) [S]. Main changes only through PR merge, which fits a ruleset [I].

- Used by: googleapis libraries (README examples). oxc does it with its own weekly workflow: a [prepare workflow](https://raw.githubusercontent.com/oxc-project/oxc/main/.github/workflows/prepare_release_crates.yml) runs its tool, `cargo check` refreshes Cargo.lock, and create-pull-request opens the PR with a GitHub App token because a bot token is "required for triggering workflow runs"; the merge fires a path-filtered [release workflow](https://raw.githubusercontent.com/oxc-project/oxc/main/.github/workflows/release_crates.yml). Its [tool](https://github.com/oxc-project/cargo-release-oxc) edits Cargo.toml and package.json from commits [S].
- 0.x: `bump-minor-pre-major` makes breaking minor; `bump-patch-for-minor-pre-major` makes feat patch ([manifest docs](https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md)) [S]. Only feat, fix and deps release; chore and build do not ([README](https://github.com/googleapis/release-please/blob/main/README.md)) [S].
- Files: the [node strategy](https://raw.githubusercontent.com/googleapis/release-please/main/src/strategies/node.ts) edits package.json and package-lock.json [S]. The [Cargo.toml updater](https://raw.githubusercontent.com/googleapis/release-please/main/src/updaters/rust/cargo-toml.ts) throws on a manifest without `[package]` [S], so a virtual root with `[workspace.package]` needs [`extra-files`](https://github.com/googleapis/release-please/blob/main/docs/customizing.md) TOML paths; measured on this repo's files with 17.13.1 (see flow.md, **Options**).
- Costs: its tags and releases start no workflows, so binary builds sit in the same workflow behind `release_created`, or the action gets its own token ([action](https://github.com/googleapis/release-please-action)) [S]. A stuck `autorelease: pending` label blocks new PRs [S]. Notes can be fixed after merge with `BEGIN_COMMIT_OVERRIDE` [S].
- Bad fit: you want every merge shipped [I]. release-plz is the Cargo twin; it has `release_always` and `git_only` but edits no package.json ([config](https://release-plz.dev/docs/config)) [S/I].

## 2. Release on merge, tool owns tag

Shape: semantic-release runs on each push to main, reads commits since the last tag, tags, and creates the release ([how it works](https://semantic-release.org/foundation/how-it-works/)) [S].

- Used by: no named project on the pages read; amannn's action says it is typically paired with it [S].
- 0.x: unsupported; a 0.0.1 start is declined ([FAQ](https://semantic-release.org/support/faq/)) [S]. Default rule is `breaking: true` to major, `revert` to patch ([rules](https://raw.githubusercontent.com/semantic-release/commit-analyzer/master/lib/default-release-rules.js)) [S]. Custom `releaseRules` apply before defaults ([README](https://github.com/semantic-release/commit-analyzer)), so a breaking-to-minor rule may work [I].
- Non-releasing: anything but feat, fix, perf, revert, breaking; `[skip release]` excludes a commit [S].
- Costs: committing versions back needs the release user to bypass protection, and the FAQ "strongly" advises against it ([FAQ](https://semantic-release.org/support/faq/)) [S]; the [git plugin](https://github.com/semantic-release/git) pushes to the release branch [S]. [exec](https://github.com/semantic-release/exec) can stamp files in `prepareCmd` [S].
- Bad fit: versions that live in Cargo files and 0.x policy [I].

## 3. A CLI decides, your workflow acts

Shape: keep the current workflow; replace "always patch" with a CLI call [I].

- [knope](https://knope.tech/reference/config-file/packages/): one package lists package.json, package-lock.json, a workspace `Cargo.toml` and Cargo.lock as `versioned_files` [S]. In 0.x breaking gives 0.(x+1).0 and everything else patch ([versioning](https://knope.tech/reference/concepts/semantic-versioning/)) [S]; other types are ignored ([commits](https://knope.tech/reference/concepts/conventional-commits/)) [S]. `PrepareRelease` stages without committing and exits non-zero when nothing is releasable unless `allow_empty` ([step](https://knope.tech/reference/config-file/steps/prepare-release/)) [S]. Used by its own [knope.toml](https://raw.githubusercontent.com/knope-dev/knope/main/knope.toml) [S].
- [git-cliff](https://git-cliff.org/docs/configuration/bump/): `--bumped-version` prints the next version; `breaking_always_bump_major = false` gives minor in 0.x; `no_increment_regex` leaves the version unchanged [S]. "Release at all" means comparing to the latest tag [I]. Needs `fetch-depth: 0` ([action](https://github.com/orhun/git-cliff-action)) [S].
- [cocogitto](https://docs.cocogitto.io/guide/bump.html): `cog bump --dry-run --auto` prints only the version and never auto-bumps 0.y.z to 1.0.0; a real bump commits and tags the current branch [S].
- Costs: you keep stamping, Cargo.lock, tagging and notes. Tags on commits off main are not ancestors of main, so ancestry-based tag lookup may miss them [I].
