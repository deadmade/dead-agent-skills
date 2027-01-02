# dead-agent-skills

Personal skills, flows and MCP servers for Claude Code, and for Codex, Antigravity and opencode. The sources are in
`plugins/`. A build turns them into `.claude-plugin/` (Claude Code's marketplace and packages) and `.agents/` (the other
three's, ADR 0027), both gitignored on `main` and committed only on the `release` branch (ADR 0010). The installer in
`tools/installer/` sets up a machine for Claude Code.

Branches and pull requests target `main`. A pull request title needs a type (`fix: …`, `feat!: …`); it decides the next
version. Keep README.md, the plugin READMEs and the `description`s true to what the code does.

## Layout

**Before you change a part, read its page in `docs/components/`** (after the arrow).

- `plugins/default/`: dead-skills, the bundle every machine gets: the global rules (`rules.md`, a SessionStart hook),
  with web-mcp and diagrams as its dependencies.
- `plugins/flows/`: the conductors (`/design-feature`, `/fix`, …). The rules they share are in `steps/*.toml` →
  `flows.md`. A new conductor has to be listed by hand in several places: **A new conductor** in `flows.md`.
- `plugins/flows/packs/`: vendored skill packs that the conductors read by path → `packs.md`
- `plugins/shared/web-mcp/` and `tools/web/web-mcp/`: MCP server (Rust) with `search`, `fetch`, `browser` and `rows`.
  The bundle, flows and shop depend on it → `web-mcp.md`
- `plugins/shared/diagrams/`: everything that draws, with the libraries it ships: BPMN pictures (`diagrams:bpmn`), spec,
  plan and gate pages (`diagrams:pages`). The bundle and flows depend on it → `diagrams.md`
- `tools/web/browser-core/`: Rust library, web-mcp's browser window and profiles → `browser-core.md`
- `plugins/opt-in/mcp/mcp-azure/` and `tools/ado-mcp/`: MCP server (Rust) for one Azure DevOps Server collection →
  `mcp-azure.md`
- `plugins/opt-in/mcp/http-runner/` and `tools/http-runner/`: MCP server (Rust) that runs `.http` files →
  `http-runner.md`
- `plugins/opt-in/mcp/second-brain/`: the remote MCP server of my second brain (OAuth login), no code here
- `plugins/opt-in/shop/`: a text-only skill for buying decisions and price checks through web-mcp's `search`,
  `rows` and `browser`.
- `plugins/opt-in/implementation/`: vendored language and database skills (rust-skills, csharp-skills, postgres) →
  `packs.md`
- `tools/installer/`: the optional installer (TypeScript) → `installer.md`
- `tools/harness-compiler/`: the build, from `plugins/` to `.claude-plugin/` and `.agents/` → `harness-compiler.md`
- `tools/upstream-sync/`: copies vendored content from upstream → `packs.md`
- `tools/theme/theme.json`: the **Theme** every page and picture uses; `node scripts/theme-copies.mjs` writes its copies
  (ADR 0024)
- `scripts/`: repository checks, the list of tests (`test.mjs`), release binaries, flows' dependencies, the check
  that the released servers start in Claude Code on Windows (`check-plugin-servers.mjs`), the check in the
  other harnesses (`check-harnesses.mjs`). `tutor-leaks.mjs` is billed and run by hand → `ci.md`, `flows.md`
- `stryker.config.mjs` and `.cargo/mutants.toml`: what mutation testing changes and leaves out → `mutation-testing.md`
- `.github/workflows/`: checks, releases, the weekly sync and harness check. Some job names in them are required checks
  → `ci.md`

Rules:

- A plugin's folder says how it gets installed: `default/` on every machine, `shared/` pulled in by others, `opt-in/`
  picked. A new plugin needs an entry in `plugins/catalog.json`: without one it doesn't ship, and no check says so. An
  opt-in one also needs its opencode block in README.md.
- Moving a plugin's folder doesn't touch installs, but search the repository for its old path (`catalog.json`,
  `treefmt.toml`, `upstream-sync`, `lint-allowlist.json`). Renaming a plugin or the marketplace
  (`dead-claude-skills`; `dead-agent-skills` in Codex) breaks installs: they are keyed on these names. `package.json`'s
  `repository` owns the GitHub name; README.md repeats it by hand. Claude Code uninstalls a removed or renamed plugin's
  old name at its next start after it refreshed its marketplace copy, except where managed settings installed it. The
  plugin's saved settings, secret, data and entry in a project's `.claude/settings.json` go too, and the new name is not
  installed.
- The Rust crates are one Cargo workspace. Dependency versions go only in the root `Cargo.toml`'s
  `[workspace.dependencies]`; no check enforces it.

## Neutral sources

`plugins/` names no harness, because every package is built from it (ADR 0023, 0027). What a harness needs goes into its
target in `tools/harness-compiler/src/targets/`, opencode's into `src/emit/opencode.ts`. `harness-compiler lint` checks
most of it.

- Write `plugin.json` and `hooks/hooks.json` in the neutral form that `harness-compiler.md` describes, with
  `${config.<key>}`, `${project.dir}` and `${plugin.root}`. No `.claude-plugin`, `.mcp.json`, native hook file, harness
  path or install command.
- Claude-only wording for flows goes into `tools/harness-compiler/src/templates/hosts/`; its sources write a
  `{{token}}`. The other harnesses get this wording too. T3 Code's wording for /factory is there as well (`t3-code.md`,
  a token in `claude-code.ts`); T3 Code is no build target.
- One script reads Claude Code's own hook input: `plugins/flows/skills/tutor/scripts/write-block.mjs`.
- Never edit `.claude-plugin/`, `.agents/plugins/` or `.agents/opencode/`. Change the source, run
  `npm run build:harnesses`, read the result, commit the source.

## Vendored content: don't edit

`treefmt.toml`'s `excludes` lists every vendored path, and the weekly `sync.yml` overwrites them. To change one, change
its adapter in `tools/upstream-sync/src/adapters/`, also when a sync fails. Hand-written, although the rest of their
folder is not: the `plugin.json` of rust-skills, csharp-skills and postgres, `plugins/flows/agents/tidy.md` and
`plugins/flows/agents/tidy-docs.md`.

When what is vendored or its license changes, update THIRD_PARTY.md. For a new pack, follow `docs/vendor-a-pack.md`.

## Dependency updates

Renovate and the weekly sync open pull requests for most things. Update these by hand:

- the Nix inputs (`flake.lock`), which also update cargo-mutants
- `reqwest` and `azure_core`, only together with `azure_devops_rust_api` (`mcp-azure.md`)
- `bpmn-auto-layout` of the diagrams plugin: an alpha, so look at sample diagrams before and after
- Mermaid 13 and tree-sitter-c-sharp 0.25, which need other code first (`diagrams.md`)
- `plugins/shared/diagrams/licences.txt`, after every update of `mermaid`, `bpmn-js` or `bpmn-auto-layout`: no check
  says that it is stale
- the `cisco-ai-skill-scanner` version in `package.json`, the Claude Code version in `test.yml` and
  `sync.yml`, and the `cargo-nextest` version in `crates.yml`
- the cookie extension in `tools/web/browser-core/src/profile.rs` (address and sha256)

## Versions and releases

Everything ships as one version. Never change it by hand: release-please does, in its release pull request, and the user
releases by merging that one (ADR 0022). When a release fails, read `ci.md` before touching anything, and never use
"Re-run all jobs".

## Checks

- `npm ci` once in a fresh clone or worktree, also before a commit: the hook needs its packages.
- `npm test` runs the repository checks (with a build), the Node tests and the Rust tests; `node scripts/test.mjs node`
  runs one of `repo`, `node` and `rust`. It skips the Rust tests without `cargo` or `cargo-nextest`
  (`cargo install --locked cargo-nextest` without Nix), and `claude plugin validate` without `claude`.
- `npm run typecheck`
- After changing a target or a server: `npm run check:harnesses` (needs `cargo`) tries the packages in Codex, opencode
  and Antigravity against a fake model and skips one that isn't on PATH (`ci.md`). For a missing opencode:
  `nix develop -c nix shell nixpkgs#opencode -c npm run check:harnesses`.
- Rust lints: `cargo clippy --workspace --all-targets --locked -- -D warnings` and `cargo fmt --all -- --check`.
  stdout is the MCP channel, so `print!`/`println!` are denied (`print_stdout`); `unsafe` needs an `#[expect]` with its
  reason. Dependencies: `cargo deny check` (`deny.toml`; a new licence in the tree fails it).
- One crate's tests, `cargo nextest run -p <crate>`; doctests are `cargo test --doc -p <crate>`. browser-core's tests
  need web-mcp's fake-agent-browser: build it once with `cargo build --locked -p web-mcp --bin fake-agent-browser`, or
  add `-p web-mcp`, which also runs web-mcp's tests.
- After changing a skill: `npm run scan-skills` (needs `pipx`; `ci.md`). `nix develop` doesn't have it:
  `nix shell nixpkgs#pipx -c npm run scan-skills`.
- Mutation testing, on demand only: `npm run mutate:node` and `npm run mutate:rust` → `mutation-testing.md`.
- A test for a bug that isn't fixed yet is marked `todo`.

Traps:

- Run one build or `npm test` at a time, subagents included: each replaces `.claude-plugin/` and the packages in
  `.agents/`, and two can leave them missing.
- Build before you run `tools/installer/install.ts` or a single test that reads `.claude-plugin/` (the installer's
  `core/*.test.ts`, `scripts/tutor-leaks.test.mjs`, `tools/harness-compiler/test/build.test.ts`: that one needs a fresh
  build, without placed binaries), and after checking out an old commit that still tracked the folder: git deletes it on
  the way back.
- `lib/` is made by the build: after `npm ci` and before a single test of the diagrams plugin or `lint.test.ts`, run
  `npm run build:harnesses`.
- A local build has no binaries, so its MCP servers don't start (ADR 0018).
- `nix develop` gives the tools and installs the commit hook. Start it only from the repository root: from a subfolder
  it uninstalls the hook. Run it once in a new worktree, where a commit fails without it, and after changing `flake.nix`
  or `treefmt.toml`'s `excludes`.
- Format only the files you changed: `treefmt <files>`, never a folder. Without a file it formats the whole repository,
  so check that a list built by a script isn't empty. Without Nix: `cargo fmt` for Rust,
  `npx -y prettier@3 --write --no-config --print-width 120 --single-quote <files>` for JS, TS, JSON, Markdown and YAML.
- Never edit `plugins/shared/diagrams/scripts/theme.mjs` or `tools/http-runner/src/theme.css`: change
  `tools/theme/theme.json` and run `node scripts/theme-copies.mjs`.
- Never edit the diagrams plugin's `scripts/glance.mjs`: change `plugins/flows/scripts/glance.mjs` and copy it over.
- The commit hook sets `GIT_DIR` and `GIT_INDEX_FILE` for the tests. Code that runs git on a repository of its own must
  drop every `GIT_*` variable, or it commits to this one. `GIT_CEILING_DIRECTORIES` may stay: it names no repository.
- Short of disk: start from an empty `target/` and set `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0` and
  `CARGO_PROFILE_TEST_DEBUG=0` on every cargo call and on `npm test`. A call without them builds it all again, larger.
- Don't share `CARGO_TARGET_DIR` between worktrees: tests then run the other worktree's binaries and fixtures.
- Flow text that tells an agent to use something (a definition, a run's flow.md) must also hand it over: reviewers get
  only what the text says they get (`plan-review.md`, review-code's "Lenses are independent"). No check notices it.
- Windows: run cargo from PowerShell, because Git Bash's `link` hides the linker.
- Windows without Developer Mode: tests that create a symlink fail with `EPERM`. That is the machine, not your change.
- Windows with `core.autocrlf=true`: `npm ci` rewrites `tools/harness-compiler/src/cli.ts` to LF. Undo it with
  `git checkout -- tools/harness-compiler/src/cli.ts`, don't commit it.

## Docs

- `docs/components/`: how one part works and what a change can break.
- `docs/adr/`: decisions that are hard to undo or surprising. A new one takes the next free number; a check fails on a
  number used twice.
- `docs/solutions/`: solved problems that can come back.
- `docs/features/<slug>/`: a conductor run's working files. When the run is finished and nothing links to its folder,
  move what lasts to one of the folders above, give the run a line in `docs/history.md` and delete the folder; git keeps
  it.
- `docs/history.md`: one line per finished run, the verdicts on tools and the ideas that still apply.
- `docs/audits/`: where `/review-code` and `/audit-prompts` write their reports. The ones before 0.7.0 are only in git (`docs/history.md`).
- `docs/stop-table.md`: which questions /factory's supervisor may answer itself in this repository. Only the user changes a
  line.
- `docs/vendor-a-pack.md`: the checklist for a new pack.
- `REVIEW.md`: what Claude Code's `/code-review` must check here. It reads the copy on `origin/main`, so a
  change counts only once merged. A new rule that no check enforces belongs there too.
