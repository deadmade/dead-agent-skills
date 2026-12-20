# CI, releases and the repository rulesets

`.github/workflows/` and the repository's GitHub settings.

CI: `changes.yml` uses `scripts/ci-changes.mjs` to route checks from the complete Git diff (PR merge base or push range,
including deleted and renamed paths). `test.yml` runs Node/plugin checks and skill scanning when their inputs change;
its two OS matrix jobs retain their required check names even when their steps skip. A detection failure fails those
jobs. `crates.yml` tests selected Rust packages together and independently on Linux and Windows, lints them together,
checks their minimum Rust version and Nix packages. Root Cargo, Nix and npm dependencies, CI changes and unknown paths
select all checks; docs/ changes select none. Manual runs select everything. `crates-build.yml` builds only selected
binaries on PRs, but release calls always build the complete matrix because each version ships all binaries. Keep
routing and its tests current when adding consumers.

`title.yml` (check `typed-title`) fails a pull request whose title has no type (`fix: …`, `feat(web-mcp)!: …`), because
the title becomes the commit on main that release-please reads. Editing the title runs it again. Automatic pull requests
get their type from `.github/dependabot.yml` (`commit-message`) and `tools/upstream-sync/src/sources.ts` (`title`).

The repo's merge settings and rulesets live in its GitHub settings (Settings → General and Rules), not in the repo. Pull
requests merge by squash only, with the title as the whole commit message. main takes one once `test (ubuntu-latest)`,
`test (windows-latest)`, `skills` and `typed-title` pass (admins can bypass it), and only admins move or delete a `v*`
tag. Creating one stays open, since `release.yml` tags a release with the workflow's token; it has no tag trigger, so a
tag pushed any other way publishes nothing. Renaming one of those jobs or a matrix entry changes its check name: update
the main ruleset's required checks.

`sync.yml` opens its PRs with the workflow's own token, so GitHub holds their checks until you click "Approve workflows
to run", again after each refresh of the PR. Each sync job also runs check-repo and, except for the agent-browser pin
bump, the skill scan itself before it opens the PR, so a broken sync becomes a `Sync <name> failing` issue, not a PR.

## How a release is made

`release.yml` runs release-please on every push to main (ADR 0022).

1. **The number comes from the titles.** Pull requests merge as one commit with a typed title, and release-please reads
   the types since the last release: `feat` and a breaking change (`!`) raise the middle number while we are on 0.x,
   `fix`, `perf` and `revert` the last one. The other types release nothing by themselves and don't appear in the notes.
   For a number of your own, such as 1.0.0, set `release-as` in `release-please-config.json` and take it out after that
   release. It needs an unreleased change that shows in the notes; without one, the pull request that sets it needs a
   `feat:` title.
2. **One release pull request stays open** with the next version, `CHANGELOG.md` and every version line
   (`release-please-config.json`, `.release-please-manifest.json`). Every merge refreshes it, so its checks run on the
   newest main. GitHub starts none by itself for a pull request opened with the workflow's token: click "Approve
   workflows to run" on it, again after each refresh.
3. **Merging it releases.** release-please tags the merge commit and writes the notes into a draft release. The same run
   builds and publishes it, so `releases/latest` and the `release` branch keep naming the release before it until
   everything is attached. Merge it only once the Release run of the last merge is finished and the pull request shows its
   refresh: before that it can release a wrong number, and the notes miss a change. Then merge nothing that changes
   `.github/workflows/` until the release run is finished.

When a build fails, the draft and its tag stay, and no machine sees them. What to do:

- **A hiccup** (network, runner) in a job after `release-please`, or in that job before the tag exists: "Re-run failed
  jobs". Never "Re-run all jobs": that run finds no new release and builds nothing.
- **The workflow was wrong:** repair it on main, then start `release.yml` by hand with the tag
  (`gh workflow run release.yml -f tag=vX.Y.Z`). It builds that tag again with main's workflow.
- **The `release-please` job failed although the tag and the draft exist:** don't re-run it, start `release.yml` by hand
  with the tag. If the release pull request still has the label `autorelease: pending`, change it to
  `autorelease: tagged` before the next merge (make that label if it is missing), or the next run makes the same release
  again.
- **The `release-please` job is refused (403) and there is no tag or draft:** main's workflow files changed after the
  release pull request was merged, and every later run fails the same way. Make both with your own `gh` login, which
  needs the `workflow` scope, where `<n>` is that pull request and `notes.md` the text under the newest heading of
  `CHANGELOG.md`:

  ```sh
  sha=$(gh pr view <n> --json mergeCommit -q .mergeCommit.oid)
  gh api 'repos/{owner}/{repo}/git/refs' -f ref=refs/tags/vX.Y.Z -f sha="$sha"
  gh api 'repos/{owner}/{repo}/releases' -f tag_name=vX.Y.Z -f name=vX.Y.Z -f target_commitish="$sha" -F draft=true -F body=@notes.md
  ```

  Then `gh pr edit <n> --remove-label 'autorelease: pending' --add-label 'autorelease: tagged'`
  and start `release.yml` by hand with the tag.

- **The code was wrong:** merge the repair as `fix:`, merge the next release pull request, and delete the old draft.

The run builds web-mcp, ado-mcp and http-runner from the tag, packs the installer (`installer.tgz`), attaches both to the
draft and publishes it, the GitHub release npx and the installer download from, then moves the `release` branch to it
(never back): the tag plus one `Distribution vX.Y.Z` commit, which adds the native distributions that `publish` built
(`release-branch`, whose checkout keeps the write token, runs no `npm ci`, so it gets them as the `native` artifact) and
removes `.github/workflows`, because GitHub refuses the workflow's token a push that brings other workflow files than main's.
Between the pack and the `native` tar, `scripts/place-binaries.mjs` writes each binary into the `libexec/` of the
Claude Code package that carries it: our three servers from the run's build (checked against their `.sha256` files),
agent-browser downloaded at its `tools.json` pin and sha256-checked. A missing file or a mismatch fails the
release. `installer.tgz` and the Codex packages hold no binaries (ADR 0018).
Tags carry sources only. The installer points the marketplace at that branch (`RELEASE_BRANCH`, `core/release.ts`), so
Claude Code's marketplace auto-update brings plugin updates, binaries included, without a rerun; Codex's binaries still
come from the installer. Removing a plugin from the marketplace is enough to retire it on Claude Code: the installer uninstalls installed
plugins of ours that the manifest no longer lists. Codex removes only the names in `RETIRED` (`core/codex.ts`), and
what a plugin left on disk (data folders, uv tools) needs a cleanup in `steps/leftovers.ts`.
