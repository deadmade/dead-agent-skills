# CI, releases and the repository rulesets

`.github/workflows/` and the repository's GitHub settings.

Which checks run is decided by path rules in the workflows, not by a script:

- `test.yml` has none. Every pull request and every push to main runs all its steps: repo checks, Node tests, typecheck and
  installer package on Linux and Windows, and the skill scan. Its jobs are required, and a required check that a path
  rule skips stays pending and blocks the merge.
  npm's own cache (`npm config get cache`) is restored before `npm ci`; only main saves it, under
  `npm-<os>-<hash of package-lock.json>`. When the lockfile changed, the newest older one is restored. That one grows
  slowly, because npm never drops a package from it; a new key prefix empties it. `npm ci` brings about 520 MB, mostly
  the diagrams plugin's drawing libraries.
  The Node suite runs `--test-concurrency=6`. The lock test holds its file with `pwsh` where
  it is on PATH, which cut that one test from about 10 s to 2 s. The tests that draw use the Chrome or Edge on the
  runner image and don't skip on CI.
- `crates.yml` formats, lints and tests the whole Rust workspace on Linux and Windows, and `crates-build.yml` builds the
  three servers for both. On pull requests and pushes to main they start only when a path under `paths:` changes:
  the crates, the root Cargo files, `scripts/test.mjs` or the workflow itself (`crates.yml` also on `deny.toml`). Both use the newest stable Rust; nothing
  checks the `rust-version` that `Cargo.toml` declares. Neither is required, so a pull request
  they skip can merge; one where they fail can too, so look at them before merging. A crate in a new folder needs its
  path in all four lists.
- `release.yml` calls `crates-build.yml` with the tag, which always builds all three. A new server goes into its
  `matrix`.
- Rust caches are saved from main only. `crates.yml` and `crates-build.yml` also run on main every Monday and Friday, so
  no cache goes 7 days unused and Friday's run catches a Thursday Rust release. `crates-build.yml` also runs on pushes
  to main under the same `paths:`. Pull requests restore main's caches and save none; a failed run on main saves too.
  `crates-build.yml` uses the cache only when it builds the checked-out commit (`inputs.ref` empty): a release or a
  rebuilt tag restores no Rust cache and builds from cold. A release push runs `crates-build.yml` twice, by its push
  trigger and by `release.yml`'s call; only the push run uses the cache.
- `crates.yml` installs a pinned `cargo-nextest` before the cache step. `scripts/test.mjs rust` runs the workspace
  tests with `cargo nextest run` and the doctests with `cargo test --doc`; without nextest the suite is NOT RUN, which
  fails under `--strict`. Nextest builds web-mcp's fake-agent-browser with the tests.
- The root `Cargo.toml`'s `[profile.dev]` keeps line tables for our crates and no debug info for dependencies (a
  clean dev build -31 %, `target/` 10.6 to 3.9 GB, measured locally). `crates.yml` sets the cache `prefix-key: v1-rust`;
  the new prefix keeps the older, larger entries from being restored. `crates-build.yml`'s `v0-rust` entries are the
  current ones.
- `crates.yml`'s `deny` job runs `cargo deny check` (`deny.toml`: licences, RustSec advisories and yanked crates,
  sources). A new licence in the tree fails it until `deny.toml`'s `allow` names it. Locally: `cargo deny check`, with
  `cargo-deny` installed.
- `crates.yml`, `crates-build.yml` and `test.yml` cancel a pull request's older run when it gets a new push; every other
  run has a concurrency group of its own, so runs on main and release.yml's call are never cancelled.
- On a pull request, `crates-build.yml` builds for Windows only when a `Cargo.toml`, `Cargo.lock`, `.cargo/` or the
  workflow changes (its `plan` job); `crates.yml` already compiles and tests every Rust change there. Every other run
  builds both platforms.

`harnesses.yml` tries the built packages in the newest Codex, opencode and Antigravity every Tuesday, or when started by
hand; no pull request runs it. It calls `npm run check:harnesses -- --strict` (`scripts/check-harnesses.mjs`): each
harness gets the packages in a throwaway home and runs one prompt against a fake model in the script, without an
account. A change on their side shows as a failed run; how a real model follows a flow doesn't show. Locally the command
skips a harness that isn't on PATH, and `node scripts/check-harnesses.mjs codex` tries one, once `target/debug/` and
`.agents/` are built. It also compares the longest flow, whichever that is, with what reaches the model, and notes when
it arrives cut. When Antigravity no longer saves the page in the home folder, README.md, `web-mcp.md` and
`mcp-azure.md` are out of date.

The page that the fake model fetches is written by a script, so only a browser can read it. `WEB_MCP_CHROME` names that
browser: in the weekly run it is GitHub's Chrome, on a virtual screen. Without the variable the page is plain and the
check says that it didn't try the browser, which fails under `--strict`. The same holds on a machine without a pinned
agent-browser: pinned are Linux and Windows on x64. With a browser, a run needs GitHub: agent-browser once
per pin (kept in `~/.cache/check-harnesses/`, its sha256 checked before each run) and web-mcp's cookie extension once
per harness. So GitHub is open to everything the check starts, the harnesses too, and all other traffic ends at the fake
model. That is done with proxy variables, which hold back only programs that get and honour them.

A local run with `WEB_MCP_CHROME` leaves agent-browser's session files in `$XDG_RUNTIME_DIR/agent-browser`, a folder
that live sessions share. Without `DISPLAY` agent-browser starts an `Xvfb` of its own: the check ends it on Linux, but
its socket stays in `/tmp/.X11-unix`.

The second job of `harnesses.yml`, `plugin-servers`, runs `scripts/check-plugin-servers.mjs` on Windows: it installs the
plugins that carry a server of ours in the newest Claude Code, in an empty setup without an account, and fails when
`claude mcp list` doesn't show each server as connected. It takes the plugins from the `release` branch, the only
packages with binaries, so it checks the last release and not the branch it runs on. The exit code of `mcp list` says
nothing: it is 0 also when a server failed, so the script reads the lines. The limit: the marketplace is added as a
folder, so Claude Code starts the servers from that folder. An installed machine starts them from Claude Code's own
copy, which this job doesn't try. Locally: `node scripts/check-plugin-servers.mjs <folder>`, where the folder is a
checkout of `release`; rename the marketplace in it when your settings already name ours (see below).

`title.yml` (check `typed-title`) fails a pull request whose title has no type (`fix: …`, `feat(web-mcp)!: …`), because
the title becomes the commit on main that release-please reads. Editing the title runs it again. Automatic pull requests
get their type from `renovate.json5` (`semanticCommitType`) and `tools/upstream-sync/src/sources.ts` (`title`).

The repo's merge settings and rulesets live in its GitHub settings (Settings → General and Rules), not in the repo. Pull
requests merge by squash only, with the title as the whole commit message. main takes one once `test (ubuntu-latest)`,
`test (windows-latest)`, `skills` and `typed-title` pass (admins can bypass it), and only admins move or delete a `v*`
tag. Creating one stays open, since `release.yml` tags a release with the workflow's token; it has no tag trigger, so a
tag pushed any other way publishes nothing. Renaming one of those jobs or a matrix entry changes its check name: update
the main ruleset's required checks.

GitHub holds the checks of a pull request opened with the workflow's own token, which are the sync ones and the release
one: click "Approve workflows to run" on it, again after each refresh. Each sync job also runs check-repo and, except
for the agent-browser pin bump, the skill scan itself before it opens the PR, so a broken sync becomes a
`Sync <name> failing` issue, not a PR. The scan also runs after failed checks, so one run shows both. It reads the
packages the Sync step built; a build that fails there fails that step, and the scan stays skipped. `sync.yml` has no
cache access and names a Claude Code version.

The repository checks (`check-repo.mjs`) cover the files of other plugins that a flow names. The tests for decision
numbers, the Claude Code version and the paths in the documents are in the Node suite, so the weekly sync does not run
them: a sync that removes a file a page names still opens its pull request, which is red until the page is corrected.

`scripts/doc-paths.test.mjs` fails when a path in backticks names no file that git tracks and that is on disk, so
`git add` a new file first. It reads `docs/` without the run folders and review reports, our READMEs and the documents
at the top of the repository. A path ends like a file, or starts at a top folder and closes with `/` or is a `LICENSE`:
write a folder with its closing `/`. A short path passes when a file's path ends with it. A line number or range after
the path (`:4`, `:4-9`) is left off. Links, patterns, placeholders, paths inside a command, branch names that don't end
like a file and paths followed by another line form (`:4:2`, `:4,9`, `#L4`) are not read. Name a file that is gone by
its name alone, without a folder. A file that a build makes or another program owns goes into `MAY_BE_MISSING` in
`scripts/doc-paths.mjs`, and an entry no document needs fails too. A repository, branch or API name that ends like a
file is read too: write it without backticks or add it to that list.

## How a release is made

`release.yml` runs release-please on every push to main (ADR 0022).

1. **The number comes from the titles.** Pull requests merge as one commit with a typed title, and release-please reads
   the types since the last release: `feat` and a breaking change (`!`) raise the middle number while we are on 0.x,
   `fix`, `perf` and `revert` the last one. The other types release nothing by themselves and don't appear in the notes.
   For a number of your own, such as 1.0.0, set `release-as` in `release-please-config.json` and take it out after that
   release. It needs an unreleased change that shows in the notes; without one, the pull request that sets it needs a
   `feat:` title.
2. **One release pull request stays open** with the next version, `CHANGELOG.md` and every version line
   (`release-please-config.json`, `.release-please-manifest.json`). Every merge refreshes it, so its checks, which wait
   for your click, run on the newest main. The version lines on main name the last release until then.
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

The run's jobs, all from the tag:

- `binaries` (`crates-build.yml`) makes web-mcp, ado-mcp and http-runner for both platforms.
- `publish` packs the installer (`installer.tgz`, without binaries), then `scripts/place-binaries.mjs` writes each
  binary into the `libexec/` of the plugin that carries it, in both packages (ADR 0018, 0027): our three servers from
  this run, agent-browser downloaded at its `tools.json` pin, each checked against its sha256. A missing file or a
  mismatch fails the release. Then it attaches the installer and the servers to the draft and publishes it.
- `release-branch` moves the `release` branch, never back: the tag plus one `Distribution vX.Y.Z` commit, which adds
  `.claude-plugin/` and `.agents/` as `publish` built them and removes `.github/workflows/`, because GitHub refuses the
  workflow's token a push that brings other workflow files than main's. It holds the write token, so it runs no
  `npm ci`.

The installer points the marketplace at that branch (`RELEASE_BRANCH`, `core/release.ts`), so Claude Code's marketplace
auto-update brings plugin updates, binaries included, without a rerun. Removing a plugin from the marketplace is enough
to retire it: Claude Code uninstalls it at its next start after it refreshed its marketplace copy, or the installer
does. Plugins from managed settings stay.

## Trying a release's packages locally

A marketplace added as a local folder runs its plugins from that folder, not from Claude Code's copy. To see what a
machine gets from the `release` branch, serve the packages from git:

1. Build, put the binaries into the packages' `libexec/`, and commit `.claude-plugin/` in a scratch git repository.
2. Make git read that repository for an `https://` address, because Claude Code takes no `file://` one, and keep your
   own Claude Code settings out of it:

   ```sh
   export CLAUDE_CONFIG_DIR=<empty folder> GIT_CONFIG_COUNT=1
   export GIT_CONFIG_KEY_0=url.file://<repository>.insteadOf GIT_CONFIG_VALUE_0=https://local.invalid/mkt.git
   ```

3. `claude plugin marketplace add https://local.invalid/mkt.git`, then `claude plugin install <plugin>@<marketplace>`. A
   machine whose settings already name our marketplace refuses the name from another source: rename it in the scratch
   `marketplace.json`.
4. `claude --debug-file <log> mcp list` shows each server's path and, in a folder you trusted in Claude Code, whether it
   starts. The option goes before `mcp`.

## The skill scan

`npm run scan-skills` runs Cisco's skill-scanner, at the version `package.json` names, through `pipx`. It reads every
skill under `plugins/`, the built conductors in `.claude-plugin/flows/skills/` and the files they open in
`.claude-plugin/flows/references/` (so build first), and `tools/installer/assets/`, and fails on a high or critical
finding. `references/` holds no SKILL.md, which `scan-all` skips, so it is read with `scan --lenient`. A finding you
judge harmless gets an entry with its reason in `.github/skill-scanner.yaml`, limited to its skill and file.
