# dead-agent-skills

Personal skills, flows and MCP integrations for Claude Code and Codex. The native marketplaces
(`.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`) sit beside the generated packages they load (`.claude-plugin/<name>/` and `.agents/plugins/<name>/`).
The marketplaces and packages are gitignored on `main` and committed only on the `release` branch (ADR 0010).
Authored plugins live under `plugins/`, grouped by install layer. The optional npx installer in `tools/installer/` sets up a machine from them. README.md is the user-facing description;
keep it, plugin READMEs and plugin/marketplace `description`s true to what the code does.

The default branch is `main`. Feature branches and PRs target `main`; releases are cut from `main`. A PR title needs a
type, such as `fix: …` (check `typed-title`).

## Layout

- `plugins/` is grouped by how a plugin gets installed. Two plain plugins sit at the top: `default/` (the bundle, dead-skills, on every machine)
  and `flows` (the conductors). Below them are `shared/` (what flows pulls in) and `opt-in/` (extras
  nothing else depends on; `opt-in/mcp/` holds the MCP configs, `opt-in/implementation/` the language and database
  plugins). `shared`, `opt-in` and its two subfolders are `GROUPS` folders (`scripts/plugin-dirs.mjs`, which nests them):
  every other folder under them is a plugin and keeps its plugin's name. A plugin sits with whatever pulls it in; web-mcp
  is pulled in by the dead-skills bundle as well as flows and shop, and lives in `shared/`. Moving a folder doesn't touch installs (they key on the
  plugin `name`); renaming a plugin does.
- `plugins/default/`: the dead-skills bundle. It carries the global rules
  (`rules.md`, a SessionStart hook), Context7 (`mcpServers` in `plugin.json`) and the `bpmn` skill, whose scripts run
  npm packages from a user cache folder: only `draw.mjs` places boxes, only `arrows.mjs` draws arrows, only `convert.mjs`
  checks the process file and writes BPMN from it (ADR 0020). It depends on web-mcp (`plugins/catalog.json`), so every
  install gets it. night-city, mcp-basic and notify were plugins of
  their own until 0.3.0; the installer retires them.
- `plugins/flows/`: the conductor skills (`/design-feature`, `/research-feature`, `/implement`, `/fix`, `/upgrade`,
  `/refactor`, `/review-code`, `/understand`, `/explain`, `/learn`, `/evaluate`, `/tidy`, `/tutor`), plus `flows:diagrams`, the only
  skill in it that loads on its own. Each conductor except `/tidy` and `/tutor` runs other plugins' skills in order; the rules the conductors share live
  once in `plugins/flows/steps/*.toml`, composed into each conductor at build time. Keep Claude-only names out of flows'
  steps, skills and references (`harness-compiler lint`). Read `docs/components/flows.md` before changing it.
- `plugins/flows/packs/`: the vendored skill packs the conductors run, read by path; nothing there loads on its own.
  Don't hand-edit a pack to get past a failing sync. Where a conductor or step changes a pack's rule, it quotes the
  sentence in an `overrides` marker, and check-repo fails when the sentence is gone. Read `docs/components/packs.md`
  before changing or syncing a pack.
- `plugins/shared/web-mcp/` (Rust, `tools/web/web-mcp/`): a stdio MCP server with `search`, `fetch`, `browser`, `rows` and
  `lookup`, built for Windows and Linux x64 only. Read `docs/components/web-mcp.md` before changing it.
- `plugins/opt-in/mcp/mcp-azure/` (Rust, `tools/ado-mcp/`): a stdio MCP server for one Azure DevOps Server collection and
  PAT. A new write tool goes in `WRITES` in `tools.rs`; a new read tool needs `read_only_hint` and a `READS` entry in
  `tests/mcp.rs`. Read `docs/components/mcp-azure.md` before changing it.
- `plugins/opt-in/mcp/http-runner/` (Rust, `tools/http-runner/`): a stdio MCP server with two fixed tools that runs VS Code
  REST Client `.http` files and returns real replies with their secrets masked. Read `docs/components/http-runner.md`
  before changing it.
- `plugins/opt-in/mcp/mcp-github/`: an MCP server config only.
- `plugins/opt-in/shop/`: a text-only skill for buying decisions and price checks on Kleinanzeigen and Geizhals through
  web-mcp's `rows`, on both harnesses. Picking it brings web-mcp.
- Atlassian (a `plugins/catalog.json` entry with no folder) is Codex-only (`targets: ["codex"]`): its upstream repo ships most
  skills twice (`skills/` and `skills/v1/`), which the Claude marketplace rejects as duplicate names. Claude Code users
  connect Atlassian through the official connector. It is the only url-sourced entry, deliberately unpinned. Because it is
  Codex-only, it never reaches `shippedVersions`, which reads a pinned url entry's version from its `ref` for the Claude
  marketplace only.
- `plugins/opt-in/implementation/`: the vendored language and database plugins (rust-skills, csharp-skills, postgres).
  Their notes are in `docs/components/packs.md`.
- `tools/`: the installer, the harness compiler, upstream-sync and four Rust packages in one root Cargo workspace:
  `web-mcp`, `ado-mcp`, `http-runner` and `browser-core`. The root `Cargo.toml` owns all dependency versions,
  package metadata, Clippy settings and the release profile; members inherit them and select their own features.
  There is one root `Cargo.lock` and `target/`. Use `-p <package>` to build or test one member. Nothing in the
  plugins reaches into the crates at runtime. `scripts/cargo-workspace.mjs` (run by check-repo) rejects local
  dependency versions, nested workspaces and extra lockfiles in CI. Incompatible upstream transitive versions
  may coexist; direct dependency versions must be declared only in `[workspace.dependencies]`.
- `tools/web/browser-core/` (Rust library): the agent-browser driver, the one browser window and the search folder's profile slots, split out of
  `web-mcp`, its only consumer. It names no search or fetch code. Read `docs/components/browser-core.md` before changing it.
- `tools/installer/`: the optional TypeScript installer. `install.ts` only runs the flow; new logic goes into `core/` (pure
  decisions) or `system/` (OS access) with a test next to it. No runtime npm dependencies. Node runs the `.ts` files as
  they are, so code uses only erasable syntax and imports name the `.ts` file. Programs start through `system/proc.ts`, never by
  bare name. What retired plugins left on a machine (headroom-trim's data folder, serena's and graphify's uv tools, the
  old uv copy) is cleaned by `steps/leftovers.ts`. Read `docs/components/installer.md` before changing it.
- `tools/upstream-sync/`: private TypeScript workspace for upstream vendoring, run with `npm run sync -- list`, `preview <source>`
  or `apply <source>`. Read `docs/components/packs.md` before changing it.
- `scripts/`: repository validation, placing the release binaries and flow dependency generation; upstream syncing lives
  in `tools/upstream-sync/`. It also holds the tutor leak test (`tutor-leaks.mjs`), run by hand: it is billed, needs a
  login and is not part of `npm test` (only its unit tests are).

## Vendored content: don't edit

`treefmt.toml`'s `excludes` lists every vendored path (`docs/vendor-a-pack.md` is the checklist for adding one).
`tools/upstream-sync/src/adapters/*.ts` and `sources.ts` copy these paths from upstream (the weekly `sync.yml` opens the PRs),
and every sync overwrites them. To change one, change its sync script's transform, not the vendored files. A sync skips
these hand-written exceptions: `plugin.json` for csharp-skills, rust-skills and postgres, and the
`*-skills` plugins' `evals/`. ponytail and superpowers vendor no manifest at all (a pack is a plain resource folder; the compiler never
loads one as a plugin). `tob-picks` is CC BY-SA 4.0; THIRD_PARTY.md has every pack's actual license.
When what's vendored or its license changes, update THIRD_PARTY.md.

## Dependency updates

Dependabot (`.github/dependabot.yml`, weekly, one grouped PR per entry) keeps GitHub Actions, the root npm packages, the root `Cargo.lock` (workspace dependency versions included), and the `package-lock.json` of the diagrams and bpmn skills current. The root Cargo entry ignores `reqwest` and `azure_core` on purpose: they move only together with `azure_devops_rust_api` (see `docs/components/mcp-azure.md`). These are bumped by hand, because Dependabot can't read them: the Nix inputs (`flake.lock`), the bpmn skill's `bpmn-auto-layout` (an alpha; look at the sample diagrams before and after), the `cisco-ai-skill-scanner` pin in the `scan-skills` script, and the Mermaid and marked versions the diagrams page loads from a CDN (constants in `plugins/flows/skills/diagrams/scripts/render.mjs`). The installer's `assets/tools.json` pins and the vendored packs have their own weekly `sync.yml`.

## Versions and releases

Everything ships as one version, recorded in `package.json` and `package-lock.json`, the root `Cargo.toml` workspace version
and all four local package entries in `Cargo.lock`. The build stamps this version into the marketplaces and generated
plugin manifests. README.md's installer command carries no version (it names `latest/`); `newerInstaller` is how a
stale cached run of it hands over to a newer release.
`check-repo.mjs` fails on drift. Never bump by hand: release-please does, in its release pull request.

On every merge to `main`, `release.yml` refreshes one release pull request with the next version and its notes, both read
from the types in the merged titles: `feat` and a breaking change (`!`) raise the middle number while we are on 0.x,
`fix`, `perf` and `revert` the last one, the other types release nothing by themselves. The user releases by clicking "Approve
workflows to run" on it and merging it; the release stays a draft until its binaries and the installer are attached
(ADR 0022). When the build of a release fails, re-run only its failed jobs, or start `release.yml` by hand with the tag
after a repair in the workflow, or when the `release-please` job failed although the tag and the draft exist; a repair in
the code needs a new release. Never "Re-run all jobs". `docs/components/ci.md` has every case and its commands.
`main`'s `package.json` names the last release, so `node tools/installer/install.ts` from a checkout downloads that
release's binaries.

The `release` branch carries the binaries in the Claude Code packages' `libexec/` (`scripts/place-binaries.mjs` in
`release.yml`, ADR 0018), and each server's `command` is that binary's path, `${plugin.root}/libexec/<name>`, with no
extension and no node. A local build has no binaries, so a local folder marketplace, which runs plugins from that
folder, can't start their servers. Codex still gets its binaries from the installer.

Read `docs/components/ci.md` for how a release is built and published.

## Checks

- In a fresh clone, run `npm ci` before committing, because check-repo and the compiler, which the pre-commit hook runs, import `smol-toml`.
- `npm test` is the one list of what runs (`package.json`'s `test` script; `claude plugin validate`, inside
  `check-repo.mjs`, is skipped when `claude` isn't on PATH). The installer tests run with a line-coverage floor
  (`--test-coverage-lines` in that script; raise it, never lower it), and `tools/installer/modules.test.ts`
  loads every module so none hides from it. `system/` tests use the real OS: Windows-only cases skip elsewhere. Parsers of what other tools write test against captured output in `core/fixtures/`,
  not shapes we assume. A test for a bug not fixed yet is marked `todo`, so it shows failing without blocking.
- Run `npm ci` once, then `npm run typecheck`, which is also one list: `tsc --noEmit` over `tools/installer/` (sources and tests,
  strict), then the harness-compiler's and upstream-sync's own `typecheck`.
- Rust, from the root: `cargo build --locked -p web-mcp --bin fake-agent-browser`, then
  `cargo test --workspace --locked`, `cargo clippy --workspace --all-targets --locked -- -D warnings`, and
  `cargo fmt --all -- --check`. Use `-p web-mcp` or another member instead of `--workspace`
  for independent checks. The workspace policy is `scripts/cargo-workspace.mjs`, tested by `scripts/cargo-workspace.test.mjs`.
  CI lints with latest stable Rust and separately checks the selected packages with the workspace's declared `rust-version` (1.97).
- On Windows, run cargo from PowerShell, not Git Bash: Git Bash's `/usr/bin/link` shadows MSVC's `link.exe`, so
  linking fails.
- `flows:diagrams`' checker installs into one user cache folder (`dead-agent-skills/diagrams-node`) shared by every
  checkout: running its tests in a worktree whose `package.json` or `outline.mjs` differs reinstalls the cache for all
  of them, so the next run elsewhere reinstalls again (minutes, about 350 MB).
- On Windows without symlink rights (no Developer Mode), every node test that creates a symlink without a
  win32 skip fails with `EPERM ... symlink` (glance's symlinked-folder test and several installer tests; the number
  changes as tests are added, so no count is kept here). That's the machine, not your change: compare with the base
  commit in a scratch worktree before chasing them.
- On Windows with `core.autocrlf=true`, `npm ci` rewrites `tools/harness-compiler/src/cli.ts` to LF (npm links it as
  the `harness-compiler` bin), so it shows as modified with no content change: `git checkout --` it, don't commit it.
  In such a checkout `scripts/flows-uses.test.mjs`' "writeDeps … byte for byte" test also fails (writeDeps writes LF,
  the checkout has CRLF): that is the checkout, not your change.
- The pre-commit hook runs the node tests with `GIT_DIR` and `GIT_INDEX_FILE` set: code that runs git on a repository
  it creates drops every `GIT_*` variable, or its commits land on the current branch and its `git init` sets
  `core.bare` in the main checkout.
- browser-core's `profile::tests` that write a fake browser and start it at once (`helium_gets_a_wrapper`,
  `browser_order_is_env_then_newest_cft_then_helium_then_chromium`) can fail once in a full parallel `cargo test`
  (likely Linux "text file busy"): rerun `cargo test -p browser-core` before chasing it.
- Don't share `CARGO_TARGET_DIR` between worktrees: a test binary keeps the `CARGO_MANIFEST_DIR` of the worktree that
  built it, and web-mcp's integration tests start whichever server binary was built last.
- `nix develop` (or direnv) gives the toolchain and installs the pre-commit hooks (treefmt, merge conflicts, JSON,
  check-repo, installer and scripts tests, end-of-file; vendored paths excluded). Enter it only from the repo root:
  if it starts in a subfolder, its hook setup treats that folder as the repo and uninstalls the pre-commit hook. The hook config is generated, so a commit touching `plugins/flows/packs/` or
  `plugins/flows/agents/` needs `nix develop` re-entered once to pick up their excludes.
  A new worktree has no `.pre-commit-config.yaml` (it is generated and untracked), so its first commit fails until
  `nix develop` runs in that worktree. treefmt's hook fails on any file it changes: run `treefmt` on the files you
  changed (never a folder: it reformats files you didn't touch), then `npm run build:harnesses`, then stage.
- Without nix (plain Windows), format only the files you changed with prettier and `treefmt.toml`'s options:
  `npx prettier@3 --write --no-config --print-width 120 --single-quote <files>`; the next treefmt run may still
  differ if nix pins another prettier.
- `nix fmt` formats everything per `treefmt.toml` (alejandra, prettier for js/ts/json/md/yaml, rustfmt, taplo for TOML).
  Formatter options live in `treefmt.toml`; flow steps use `#:schema ./step.schema.json` for editor validation.
  Without the nix shell (no `treefmt` on PATH, as on Windows), run
  `npx -y prettier@3 --write --no-config --print-width 120 --single-quote <files>` on the files you changed: treefmt's
  prettier settings; TOML then goes unformatted.
- Run `npm run build:harnesses` (and `npm test`, which builds) in one process at a time: two at once, subagents
  included, fail on Windows with `EPERM` renaming `.native-build-*` and can leave `.claude-plugin/` missing until a
  rebuild.
- `npm run scan-skills` (needs `pipx`) runs Cisco's skill-scanner, pinned in `package.json`, over every skill under `plugins/`,
  the composed flows conductors in `.claude-plugin/flows/skills/` and the vendored i-have-adhd skill in
  `tools/installer/assets/`; it fails on a high or critical finding. A
  finding judged benign gets a scoped suppression with its reason in `.github/skill-scanner.yaml`. `sync.yml` runs it before opening each sync PR except the `agent-browser` pin bump (`scan: false` in `sources.ts`): it changes a binary, not skills. Those binaries ship on the `release` branch with their licence files, so a bump's review checks the plugin's `LICENSE-*` file still matches upstream.
- Component checks: the ado-mcp server tests are in its `docs/components/` page.

Read `docs/components/ci.md` before changing a workflow, renaming a `test.yml` job or relying on what CI runs.

## Multiple agents

`plugins/` is agent-neutral: no `.claude-plugin`, `.codex-plugin`, `.mcp.json`, native hook files, install instructions
or harness paths. Each local plugin has a neutral `plugin.json` (description, author, dependencies, `config`, `mcpServers`,
`lsp`, `instructions`, `hooks`) and, if it has hooks, a neutral `hooks/hooks.json` (events such as `session.started`,
`tool.completed`; tools such as `file.write`); a flows skill can instead carry a skill hook in its SKILL.md frontmatter
(`docs/components/harness-compiler.md`). `mcpServers` strings use neutral tokens: `${config.<key>}`,
`${project.dir}` and `${plugin.root}` (the installed plugin's folder, Claude Code only; `docs/components/harness-compiler.md`). `plugins/catalog.json` lists the plugins, their source, resources,
dependencies and targets. The one script under `plugins/` that reads a harness's native hook input is
`plugins/flows/skills/tutor/scripts/write-block.mjs`, because only Claude Code ever runs it: Codex drops `/tutor`'s
skill hook.

`tools/harness-compiler/` is the one tool that turns these sources into `.agents/plugins/` (Codex) and `.claude-plugin/` plus both marketplaces. Read `docs/components/harness-compiler.md` before changing it or adding a harness.
Commands: `npm run build:harnesses` (`harness-compiler build`, which exits 1 on a built-text problem after writing),
`harness-compiler validate` and `lint` (fails when `plugins/` carries harness-specific files or wording outside
`src/lint-allowlist.json`). Author, build, review the generated output, then commit only the sources.
Shared handlers must not learn native event or manifest shapes. Required unsupported hooks fail the build; optional ones
are reported and omitted. Never edit `.claude-plugin/` or `.agents/plugins/` by hand.
Keep Claude marketplace IDs and the legacy executable alias stable even though the GitHub repository has moved to a
new slug: `package.json`'s `repository` owns the slug for the installer and the build; `LOOKUP_UA` in
`tools/web/web-mcp/src/api.rs` and README.md repeat it by hand.
Flow behavior is shared; each built conductor carries its host's wording through the `{{adapter}}` and other tokens in
`tools/harness-compiler/src/templates/hosts/`.
Without subagents the main session does delegated work (searching, exploring) itself; independent checks are skipped and
recorded as not checked, never replaced by a review in the main session or claimed as passed.

`.agents/plugins/` and `.claude-plugin/` are gitignored build output (ADR 0010): change sources and rebuild rather
than editing them. Both native marketplaces work directly from the `release` branch (`@release`, `--ref release`),
without the installer or a build; a `main` checkout has them only after a build. check-repo builds them first, so
`npm test` and the pre-commit hook always read a fresh tree; run `npm run build:harnesses` yourself before a single
test file that reads them (the installer's `core/*.test.ts`), before
`node tools/installer/install.ts`, and after checking out an older commit that still tracked them (git deletes them
on the way back). Sync PRs and release commits carry sources only.

## Docs

- `docs/components/`: how one part works and what changing it can break.
- `docs/adr/`: decisions hard to reverse or surprising without context. A new one takes the next free number.
- `docs/solutions/`: solved problems someone may hit again.
- `docs/features/<slug>/`: a conductor run's working files. Once a run is finished and nothing links to its folder, move
  what lasts to one of the folders above and delete the folder; git keeps the history.
- `docs/audits/`: `/review-code` reports.
- `docs/vendor-a-pack.md`: the checklist for adding a vendored pack.
