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

The repo's rulesets live in its GitHub settings (Settings → Rules), not in the repo: main takes squash or rebase PRs
once `test.yml`'s three jobs pass (admins bypass it, which `npm run release` pushed to main needs), and only admins move
or delete a `v*` tag. Creating one stays open, since `release.yml` tags each merge with the workflow's token, but
releases only come from a push to main: `release.yml` has no tag trigger, so a tag pushed any other way publishes
nothing. Renaming a `test.yml` job or matrix entry changes its check name: update the main ruleset's required checks.

`sync.yml` opens its PRs with the workflow's own token, which starts no other workflow, so `test.yml` doesn't run on a
sync PR: each job runs check-repo and, except for the agent-browser pin bump, the skill scan itself, and their PRs are merged
past the main ruleset's required checks with the admin bypass.

## How a release is built

Whichever way a release starts, the merge's run packs the installer (`installer.tgz`), builds web-mcp, ado-mcp and http-runner from the tag
and publishes the GitHub release npx and the installer download from, then moves the `release` branch to it (never
back): the tag plus one `Distribution vX.Y.Z` commit holding the native distributions that `publish` built
(`release-branch`, whose checkout keeps the write token, runs no `npm ci`, so it gets them as the `native` artifact).
Between the pack and the `native` tar, `scripts/place-binaries.mjs` writes each binary into the `libexec/` of the
Claude Code package that carries it: our three servers from the run's build (checked against their `.sha256` files),
agent-browser downloaded at its `tools.json` pin and sha256-checked. A missing file or a mismatch fails the
release. `installer.tgz` and the Codex packages hold no binaries; a change to the script releases (`paths`) (ADR 0018).
Tags carry sources only. The installer points the marketplace at that branch (`RELEASE_BRANCH`, `core/release.ts`), so
Claude Code's marketplace auto-update brings plugin updates, binaries included, without a rerun; Codex's binaries still
come from the installer. Removing a plugin from the marketplace is enough to retire it on Claude Code: the installer uninstalls installed
plugins of ours that the manifest no longer lists. Codex removes only the names in `RETIRED` (`core/codex.ts`), and
what a plugin left on disk (data folders, uv tools) needs a cleanup in `steps/leftovers.ts`. The release notes start at the release before this one (`--notes-start-tag`,
from `gh release list`): patch tags sit off main, and without a start tag GitHub's notes started at v0.6.0, the last
tag on main, and listed everything since.
