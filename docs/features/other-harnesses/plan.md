# Other harnesses

<!-- glance -->

```
Plan: Other harnesses · 10 tasks · ~1530 lines · 57 files
 1  [1 The web server saves in…]  [2 The Azure server finds …]  [3 The new package, as Cod…]
 2  [4 Antigravity's extras ←3]  [5 opencode's settings file ←3]  [9 The browser works in Co… ←3]
 3  [6 Releases publish both p… ←3,5]  [7 One command that tries … ←1,4,5]
 4  [8 Say how to use it ←1,2,4,5,6,7]
 5  [10 The servers stop asking… ←1,2,8]

#   does                                                          files  adds                            size
1   The web tools save pages into the project the harness names…  9      `archive::Archives` (`new`, `…  ~260
2   The Azure DevOps server reads the project and repository fr…  6      `ctx::with_call_folder`, the …  ~110
3   The build also writes a package Codex can install.            10     `targets/codex-antigravity.ts…  ~220
4   The new package also installs in Antigravity, with your rul…  2      nothing new                     ~110
5   The build writes one settings file that points opencode at …  5      `emit/opencode.ts` (`opencode…  ~80
6   A release puts the new package, with the server programs, o…  3      nothing new                     ~25
7   `npm run check:harnesses` installs the packages into each h…  3      `scripts/check-harnesses.mjs`…  ~360
8   The README and the project's notes describe the three harne…  7      `docs/adr/0027-a-second-packa…  ~160
9   Codex passes the plugins' servers what a browser window nee…  3      nothing new                     ~25
10  Both servers lose the question to the harness that none ans…  9      nothing new                     ~180
```

<!-- /glance -->

## Design

One more build target writes a folder per plugin that Codex and Antigravity each install with their own small files; one
more step writes opencode's settings file, which points at the same skill folders. Both are built from `plugins/`, never
from another package. Nothing in `plugins/` changes.

### Wiring map

| kind            | where                                                     | what                                                             | req                |
| --------------- | --------------------------------------------------------- | ---------------------------------------------------------------- | ------------------ |
| entry point     | `tools/harness-compiler/src/emit/build.ts:25`             | builds every plugin once per target                              | R1                 |
| call site       | `tools/harness-compiler/src/emit/build.ts:38`             | composes flows; the new target gets Claude's wording             | R1                 |
| module touched  | `tools/harness-compiler/src/targets/index.ts:4`           | lists the new target                                             | R1                 |
| module touched  | `tools/harness-compiler/src/model.ts:2`                   | names the targets                                                | R1                 |
| new file        | `tools/harness-compiler/src/targets/codex-antigravity.ts` | manifests, server lists, rules, hook, agent headers, marketplace | R1, R3, R6, R7, R8 |
| module touched  | `scripts/place-binaries.mjs:22`                           | puts the programs into both packages                             | R5                 |
| module touched  | `.github/workflows/release.yml:106`                       | packs what the release branch gets                               | R5                 |
| module touched  | `.github/workflows/release.yml:162`                       | commits it to the release branch                                 | R5                 |
| module touched  | `tools/web/web-mcp/src/config.rs:45`                      | the project folder, and the home fallback                        | R2                 |
| module touched  | `tools/web/web-mcp/src/main.rs:95`                        | opens the archive once at start today                            | R2                 |
| module touched  | `tools/web/web-mcp/src/archive.rs:96`                     | the archive under a project                                      | R2                 |
| module touched  | `tools/web/web-mcp/src/tools.rs:426`                      | reads the folder Codex or Antigravity names                      | R2                 |
| module touched  | `tools/ado-mcp/src/tools.rs:297`                          | reads the folder Codex or Antigravity names                      | R6                 |
| module touched  | `tools/ado-mcp/src/ctx.rs:207`                            | reads the clone's remote from the project folder                 | R6                 |
| module touched  | `README.md:12`                                            | how to install in each harness                                   | R9                 |
| new file        | `tools/harness-compiler/src/emit/opencode.ts`             | opencode's settings file                                         | R1, R2, R3, R6, R8 |
| new file        | `docs/adr/0027-a-second-package-for-other-harnesses.md`   | replaces "Claude Code only"                                      |                    |
| new file        | `scripts/check-harnesses.mjs`                             | tries each harness against a fake model                          | R10                |
| new file        | `.github/workflows/harnesses.yml`                         | runs it weekly on the newest versions                            | R10                |
| module touched  | `package.json:8`                                          | names the command                                                | R10                |
| must not change | `tools/harness-compiler/src/targets/claude-code.ts:58`    | what Claude Code's packages contain                              | R4                 |
| must not change | `tools/harness-compiler/src/lint.ts:17`                   | the sources in `plugins/` name no harness                        |                    |
| must not change | `plugins/catalog.json:1`                                  | plugin names; installs are keyed on them                         | R4                 |
| must not change | `tools/installer/core/release.ts:11`                      | the release branch Claude Code reads                             | R4                 |
| must not change | `package.json:23`                                         | the installer ships only the Claude packages                     | R4                 |

### Flow

```flow
src     @1,1  plugins/ | unchanged
build   @2,1  Build | one more target          {key}
claude  @3,1  Claude package | as today
cc      @4,1  Claude Code
pkg     @2,2  New package | from plugins/       {new}
codex   @3,2  Codex                            {new}
agy     @2,3  Antigravity                      {new}
oc      @1,2  opencode                         {new}
src -> build
build -> claude
claude -> cc: installs
build -> pkg                                   {new, hot}
pkg -> codex: installs                         {new}
pkg -> agy: installs                           {new}
pkg -> oc: reads                               {new}
```

### Files

```files
+ tools/harness-compiler/src/targets/codex-antigravity.ts  writes the new package
+ tools/harness-compiler/src/emit/opencode.ts  writes opencode's settings
~ tools/harness-compiler/src/targets/index.ts  lists the new target
~ tools/harness-compiler/src/emit/commands.ts  replaces only the two folders it owns
~ tools/harness-compiler/src/transforms/text.ts  what Markdown writes for the plugin folder
~ tools/harness-compiler/src/targets/target.ts  what a target can now differ in
~ tools/harness-compiler/src/targets/hooks.ts  works with a target that writes its own hook
~ tools/harness-compiler/src/emit/build.ts  builds both
~ tools/harness-compiler/src/model.ts  target names
~ tools/harness-compiler/test/build.test.ts  what each package holds, and Claude's unchanged
~ scripts/place-binaries.mjs  programs in both
+ scripts/check-harnesses.mjs  tries the three harnesses
+ .github/workflows/harnesses.yml  runs it weekly
~ package.json  the command
~ .github/workflows/release.yml  publishes both
~ .gitignore  the new output on main
~ tools/web/web-mcp/src/config.rs  project folder and fallback
~ tools/web/web-mcp/src/main.rs  no archive fixed at start
~ tools/web/web-mcp/src/archive.rs  one per project
~ tools/web/web-mcp/src/tools.rs  reads the folder the harness names
~ tools/web/web-mcp/src/fetch.rs  uses the call's archive
~ tools/web/web-mcp/src/search.rs  uses the call's archive
~ tools/web/web-mcp/src/papers.rs  uses the call's archive
~ tools/web/web-mcp/tests/mcp.rs  where files land
~ tools/web/web-mcp/tests/common/mod.rs  calls with extra data
~ tools/ado-mcp/tests/ctx.rs  the named folder decides the project
~ tools/ado-mcp/tests/common/mod.rs  a client that names its workspace
~ tools/ado-mcp/src/api.rs  its test settings
~ scripts/place-binaries.test.mjs  both packages
~ docs/components/mcp-azure.md  where it looks for the clone
~ docs/components/ci.md  the new workflow
~ tools/ado-mcp/src/config.rs  project folder
~ tools/ado-mcp/src/tools.rs  reads the folder the harness names
~ tools/ado-mcp/src/ctx.rs  uses it
+ docs/adr/0027-a-second-package-for-other-harnesses.md  the decision
~ docs/components/harness-compiler.md  two targets
~ docs/components/web-mcp.md  where files go
~ AGENTS.md  no longer Claude Code only
~ README.md  install per harness
```

### Package layout

On the release branch, beside the unchanged `.claude-plugin/`:

```text
.agents/
  plugins/
    marketplace.json              Codex's list
    dead-skills/
      .codex-plugin/plugin.json   Codex's manifest (skills, hook)
      .antigravity-plugin/        Antigravity's manifest
      skills/bpmn/SKILL.md        both, and opencode
      rules.md                    opencode
      hooks/                      Codex
      rules/AGENTS.md             Antigravity
    flows/
      .codex-plugin/  .antigravity-plugin/
      skills/<flow>/SKILL.md      both, and opencode
      skills/<flow>/agents/openai.yaml   Codex: only you start it
      packs/ references/ scripts/ both, and opencode
      agents/                     headers Antigravity accepts
    web-mcp/                      .codex-plugin/ (its server), .antigravity-plugin/, mcp_config.json, libexec/
    mcp-azure/                    as web-mcp
    <the other plugins>/
  opencode/
    opencode.json                 skill folders, rules, servers, one command per flow
```

### Seams

- Project folder: resolved in one place per server (the folder sent with the call, else `CLAUDE_PROJECT_DIR`, else the folder it started in unless that is the plugin's own, else your home folder); never seen by the build or `plugins/`.
- Harness differences: resolved in the new build target and the opencode step; never seen by `plugins/`.
- Azure settings: resolved in the new build target, which names the variables; never seen by `ado-mcp`, which keeps reading `ADO_ORG_URL` and `ADO_PAT`.

### Decisions

- **D1** Where do web pages go outside Claude Code? → In the project in Codex and opencode; in Antigravity in a folder in your home directory (your picks). Measured: Codex sends the folder with each call; Antigravity 1.5.13 speaks MCP 2026-07-28 with our servers, in which a server can't ask for the workspace (decided 2026-12-23: leave it).
- **D2** How does the Azure server get its address and token? → Codex's manifest names the two variables to pass on (measured: without that neither arrives, with it all tools list); Antigravity asks you when you turn the plugin on (measured), and saves the token as plain text in its own config file. Codex also names five variables the web server's browser needs (decided 2026-12-23, Task 9).
- **D3** Do releases publish the package? → Yes, on the `release` branch (your pick).
- **D4** What stays untouched? → The skill texts; the servers and agents are fixed (your pick).
- **D5** Which format? → Each harness's own small file, side by side in one folder per plugin, and no Agent Plugins files. Measured on Codex 0.179.0: with them it sends only the first 8,000 bytes of a skill, without them all of it, and rules, web tools and flow hiding still work. Antigravity reads them only behind a setting. This replaces your 2a.
- **D6** Where does the package sit and what is it called? → `.agents/plugins/`, marketplace `dead-agent-skills`, as 0.6 had it, so an old Codex install can move over (inferred).
- **D7** How do flows stay user-started in Codex? → A small file beside each flow, as 0.6 had; the flow's text is untouched.
- **D8** The programs are in both packages: about 140 MB more in a checkout of the release branch. Accept? → Yes; git stores identical files once, so the download barely grows (inferred).
- **D9** How is Antigravity tested? → With a made-up API key and a fake model (measured on 1.5.13). Its normal window was tried in a throwaway home (its terms accepted with your OK, data sharing off): a tool call learns your project, and typing a skill's name starts it. The weekly check uses the one-shot mode.
- **D10** How does opencode get the files? → You clone the `release` branch to `~/.local/share/dead-agent-skills` and point `OPENCODE_CONFIG` at the shipped settings file, which loads beside your own, so nothing is merged by hand. Measured: `~/` works for skills and rules, `{env:HOME}` for the server command.
- **D11** Is the Azure server on in opencode from the start? → No, it isn't in the shipped file: you add its block from the README, because your own file can't override the shipped one (measured).
- **D12** When are the long flows cut? → Later, as its own step (your pick).
- **D13** How are the harnesses tested when they change? → One command with a fake model, run weekly on GitHub too. It can't judge how a real model follows a flow. How GitHub installs Antigravity is still to be checked.
- **D14** Antigravity has no search tool of its own (measured). What do the helper agents that are limited to reading get? → Reading files and the shell, so "changes nothing" rests on their instructions there.
- **D15** What is in opencode's shipped settings? → `dead-skills`, `web-mcp` and `flows` (your pick). Every other plugin you add with a block from the README; your file's entries add up with the shipped ones (measured).
- **D16** Is any package built from another one? → No: the new package comes from `plugins/`, like Claude Code's, with the same build code (your pick).

## Global Constraints

- Project folder: resolved in one place per server (the folder sent with the call, else `CLAUDE_PROJECT_DIR`, else the folder it started in unless that is the plugin's own, else your home folder); never seen by the build or `plugins/`.
- Harness differences: resolved in the new build target and the opencode step; never seen by `plugins/`.
- Azure settings: resolved in the new build target, which names the variables; never seen by `ado-mcp`, which keeps reading `ADO_ORG_URL` and `ADO_PAT`.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- `.claude-plugin/` comes out byte for byte as before (R4). Nothing under `plugins/` changes.
- For Rust, load rust-skills `rust-best-practices`. The few lines that read the call's folder are written once in each server; no shared crate.
- Start from `origin/main`; line numbers were read at c36c7282, so find the named symbol. The smaller-flows run also changes `emit/build.ts`: whichever merges second rebases.
- Run one build or `npm test` at a time. Format only changed files. A commit message is one sentence, with no co-author lines.

## Test seams

- `buildTree(root, out)`: catches a wrong or missing file in a package; misses whether a harness accepts it.
- `build(repo)`: catches the build removing files it doesn't own; misses the files' contents.
- The `web-mcp` binary over stdio: catches where files land; misses what each harness really sends.
- The `ado-mcp` binary over stdio against its fake server: catches which clone decides the project; misses the same.
- `placeBinaries(…)`: catches a package without its program; misses the release workflow itself.
- `npm run check:harnesses`: catches what each installed harness does with the built packages; misses a real model's behaviour.

## Review Focus

- A harness names a folder that doesn't exist, or something that isn't a `file://` address: the next source is used, no error (Task 1).
- No project is named and there is no home folder to fall back on: the call fails, and nothing is written into the plugin's folder (Task 1).
- A project path with spaces or non-ASCII letters: saved there, not in a folder with `%20` in its name (Task 1).
- Two projects ask one server for the same page at once: each gets its own copy (Task 1).
- The repository already has its own `.agents/` files: the build leaves them alone (Task 3).
- A helper agent names a tool the Antigravity mapping doesn't know: the build fails, because an unknown name can hang that agent (Task 4).
- A helper agent's text points at a file through a variable Antigravity doesn't fill: it names the folder in words (Task 3).

## Tasks

### Task 1: The web server saves into the right project

**Does:** The web tools save pages into the project the harness names, and never into the plugin's own folder.
**Delivers:** R2
**Depends on:** none
**Adds:** `archive::Archives` (`new`, `current`), `Archive::shown`, `archive::with_call_folder`, `config::default_folder`, the `codex/sandbox-state` server capability
**Size:** ~260

**Files:**

- Modify: `tools/web/web-mcp/src/archive.rs`
- Modify: `tools/web/web-mcp/src/config.rs`
- Modify: `tools/web/web-mcp/src/main.rs`
- Modify: `tools/web/web-mcp/src/tools.rs`
- Modify: `tools/web/web-mcp/src/fetch.rs`
- Modify: `tools/web/web-mcp/src/search.rs`
- Modify: `tools/web/web-mcp/src/papers.rs`
- Test: `tools/web/web-mcp/tests/mcp.rs`
- Test: `tools/web/web-mcp/tests/common/mod.rs`

**Interfaces:**

- Produces: nothing a later task compiles against. Task 7 relies on the behaviour.

- [ ] **Step 1: Write the failing unit test** in `config.rs` for
      `pub fn default_folder(env_dir: Option<PathBuf>, cwd: PathBuf, exe: Option<&Path>, fallback: Option<&Path>) -> Option<(PathBuf, bool)>`
      (the folder, and whether replies must give whole paths). The rule: `env_dir` when set; else `cwd`, unless it is the
      plugin's own folder (`exe`'s parent is named `libexec` and `cwd` starts with that parent's parent) or a filesystem
      root; else `fallback`, with whole paths; else `None`. With `exe = /p/web-mcp/libexec/web-mcp`, `fallback = /h/s`:

```rust
assert_eq!(f(Some("/proj"), "/p/web-mcp"), Some(("/proj".into(), false)));
assert_eq!(f(None, "/proj"), Some(("/proj".into(), false)));
assert_eq!(f(None, "/p/web-mcp"), Some(("/h/s".into(), true))); // the plugin's own folder
assert_eq!(f(None, "/p/web-mcp/libexec"), Some(("/h/s".into(), true)));
assert_eq!(f(None, "/"), Some(("/h/s".into(), true)));
assert_eq!(without_fallback(None, "/p/web-mcp"), None);
assert_eq!(without_fallback(None, "/proj"), Some(("/proj".into(), false)));
```

- [ ] **Step 2: Run it** `cargo test -p web-mcp --bin web-mcp default_folder`. Expected: does not compile.
- [ ] **Step 3: Write the failing integration tests** in `tests/mcp.rs`, against a `Fixture` page. Add to `tests/common`
      `pub fn call_params(&mut self, params: Value) -> Value` (a `tools/call` with the params as given), and a way to start
      with client capabilities and without `CLAUDE_PROJECT_DIR`.
  - `the_folder_codex_names_wins`: started in project A, `fetch` with
    `_meta: {"codex/sandbox-state": {"sandboxCwd": <file URL of B>}}` → `B/.web/<run>/pages` exists and `A/.web` doesn't.
  - `the_clients_workspace_is_used_without_a_project_variable`: no variable, capability `{"roots": {}}`, the test answers
    the server's `roots/list` with the file URL of B → the page is under `B/.web`.
  - `an_unusable_folder_is_skipped`: `sandboxCwd` of `"nonsense"`, then of a folder that doesn't exist → under `A/.web`.
  - `a_folder_with_spaces_is_decoded`: B is named `my pröject` → the page is under it.
  - `an_empty_workspace_list_falls_back`: `roots/list` answers with no roots, no `CLAUDE_PROJECT_DIR` → under the start
    folder.
  - `a_client_that_never_answers_still_gets_its_page`: it declares `roots` and ignores the request → the reply arrives,
    saved under the start folder.
  - `a_project_that_cannot_hold_web_says_so`: the named folder has a file called `.web` → the reply is an error naming
    that path, and nothing is saved elsewhere.
  - `two_projects_get_their_own_copy`: both calls for one URL sent together (`requests`) → `A/.web` and `B/.web` each
    hold the page, and each reply's `.web/…` path exists under its own project.
  - In the initialize reply, `capabilities.experimental["codex/sandbox-state"]` is an object.
- [ ] **Step 4: Run them.** Expected: FAIL.
- [ ] **Step 5: Implement.**
  - `archive.rs`: a `tokio::task_local!` holding the call's folder;
    `pub async fn with_call_folder<F: Future>(dir: Option<PathBuf>, f: F) -> F::Output`;
    `pub struct Archives` with `pub fn new(default: Option<(PathBuf, bool)>) -> Self` and
    `pub fn current(&self) -> io::Result<Archive>` (one `Archive` per folder, opened on first use; an error saying no
    project folder is known when there is neither a call folder nor a default);
    `pub fn shown(&self, rel: &Path) -> String` on `Archive`: `.web/<rel with />`, or the absolute path when
    `full_paths`. Nothing is opened at startup.
  - `main.rs`: `Ctx.archive` becomes `Ctx.archives`, built from `default_folder(cfg.project, current_dir, current_exe, cfg.search_dir)`.
    `Config.project` becomes `Option<PathBuf>` (`CLAUDE_PROJECT_DIR`, unset: `None`).
  - Every `ctx.archive` use takes `ctx.archives.current()?`. Every reply that writes `.web/…` uses `shown`
    (`tools.rs`, `search.rs`, `fetch.rs`).
  - `fetch.rs` `get`: the spawned load runs inside `with_call_folder` with the caller's folder (a task-local doesn't cross
    `tokio::spawn`), and the `inflight` key also holds the archive's `.web` path.
  - `tools.rs`: write `get_info` by hand (tools capability plus `experimental: {"codex/sandbox-state": {}}`, name
    `web-mcp`) and `call_tool`, which picks the folder and runs `self.router.call` inside `with_call_folder`. The folder is the
    first of: `context.meta`'s `codex/sandbox-state.sandboxCwd`; else, only when `CLAUDE_PROJECT_DIR` is unset and the
    client declared `roots`, the first root of `context.peer.list_roots()` (`#[allow(deprecated)]`, 2 s timeout), asked at each call: Antigravity's list is still empty at startup (measured).
    Both are
    `file://` addresses, read with `Url::to_file_path`, and count only when the folder exists.
- [ ] **Step 6: Run**
      `cargo build --locked -p web-mcp --bin fake-agent-browser && cargo test -p web-mcp && cargo clippy -p web-mcp --all-targets --locked -- -D warnings`.
      Expected: PASS.
- [ ] **Step 7: Commit** `git commit -m "feat(web-mcp): save pages into the project the calling harness names"`.

### Task 2: The Azure server finds the clone you are in

**Does:** The Azure DevOps server reads the project and repository from the folder the harness names.
**Delivers:** R6
**Depends on:** none
**Adds:** `ctx::with_call_folder`, the `codex/sandbox-state` server capability
**Size:** ~110

**Files:**

- Modify: `tools/ado-mcp/src/config.rs`
- Modify: `tools/ado-mcp/src/ctx.rs`
- Modify: `tools/ado-mcp/src/tools.rs`
- Modify: `tools/ado-mcp/src/api.rs`
- Test: `tools/ado-mcp/tests/ctx.rs`
- Test: `tools/ado-mcp/tests/common/mod.rs`

- [ ] **Step 1: Write the failing tests** in `tests/ctx.rs`, with `ADO_PROJECT_DIR` set to an empty folder and a clone
      of the fixture's remote (`clone_of(&own_remote(&fx))`) named by the call. `tests/common` first gets what it lacks: client
      capabilities are always `{}` and `ado()` always sets `ADO_PROJECT_DIR`; add a way to set both.
  - `the_folder_codex_names_decides_the_project`: a `pr_list` call with that `_meta` asks the clone's `vsts/info`.
  - `the_clients_workspace_decides_it_too`: without `ADO_PROJECT_DIR`, capability `roots`, the test answers `roots/list`
    with the clone → the same request.
- [ ] **Step 2: Run** `cargo test -p ado-mcp --test ctx`. Expected: FAIL (`no project`).
- [ ] **Step 3: Implement.** `Config.project_dir` becomes `Option<PathBuf>` (`ADO_PROJECT_DIR`, unset: `None`; `api.rs`'s
      test config follows). `ctx.rs` holds a task-local folder and `project_dir()`: the call's folder, else
      `cfg.project_dir`, else the working directory; lines 133 and 207 use it. `tools.rs`: the capability in `get_info`, and
      a `call_tool` that picks the folder as Task 1 Step 5 does, with `ADO_PROJECT_DIR` in place of `CLAUDE_PROJECT_DIR`.
      In `config.rs` the "is not set" and "not a URL" messages say
      `set it in the plugin's settings (Claude Code: /plugin configure mcp-azure) or as an environment variable`.
- [ ] **Step 4: Run** `cargo test -p ado-mcp && cargo clippy -p ado-mcp --all-targets --locked -- -D warnings`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "feat(mcp-azure): read the project from the folder the calling harness names"`.

### Task 3: The new package, as Codex installs it

**Does:** The build also writes a package Codex can install.
**Delivers:** R1, R3, R6, R8
**Depends on:** none
**Adds:** `targets/codex-antigravity.ts` (`codexAntigravity: Target`), optional `Target.pluginRootIn` and `Target.renderSkillHooks`
**Size:** ~220

**Files:**

- Create: `tools/harness-compiler/src/targets/codex-antigravity.ts`
- Modify: `tools/harness-compiler/src/targets/target.ts`
- Modify: `tools/harness-compiler/src/targets/hooks.ts`
- Modify: `tools/harness-compiler/src/targets/index.ts`
- Modify: `tools/harness-compiler/src/model.ts`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/emit/commands.ts`
- Modify: `tools/harness-compiler/src/transforms/text.ts`
- Modify: `.gitignore`
- Test: `tools/harness-compiler/test/build.test.ts`

**Interfaces:**

- Produces: `codexAntigravity: Target` with `id: 'codex-antigravity'`, `pluginsDir: '.agents/plugins'`,
  `marketplaceFile: '.agents/plugins/marketplace.json'`, `manifestFile: '.codex-plugin/plugin.json'`.
  `TargetId = 'claude-code' | 'codex-antigravity'`. `target.ts`: `events`, `tools` and `pluginRoot` become optional (this
  target writes its one hook itself), plus `pluginRootIn?(file: string): string` and
  `renderSkillHooks?(skill: string): string`.

- [ ] **Step 1: Keep a copy of today's output:** `npm run build:harnesses && cp -r .claude-plugin <scratch>/claude-before`.
- [ ] **Step 2: Write the failing tests** in `build.test.ts`. Extend `fixture()`'s plugin `a` with a conductor skill
      (`disable-model-invocation: true`), an agent file and a second file that both hold `${CLAUDE_PLUGIN_ROOT}`, and plugin
      `b` with a server `{command: '${plugin.root}/libexec/x', env: {TOKEN: '${config.token}', DIR: '${project.dir}'}}` and
      its `config.token`. Assert under `.agents/plugins`:
  - `a/.codex-plugin/plugin.json`: `name`, `version`, `description`, `skills: './skills/'`,
    `hooks: './hooks/hooks.json'`, and under `mcpServers` the URL server as `{url}`; its `oauth` is not carried
    over (signing in is a non-goal). A header holding `${config.…}` is left out; any other header fails the
    build, since nothing has one.
  - `a/hooks/hooks.json`: `{hooks:{SessionStart:[{hooks:[{type:'command', command:'node "${PLUGIN_ROOT}/hooks/p.mjs"'}]}]}}`;
    the `tool.completed` hook is not in it.
  - `b/.codex-plugin/plugin.json`: `mcpServers` is `{s:{command:'./libexec/x', cwd:'.', env_vars:['TOKEN']}}`.
  - No plugin folder holds a `plugin.json` or an `mcp.json` at its top.
  - `a/skills/<conductor>/agents/openai.yaml` is `policy:\n  allow_implicit_invocation: false\n`; a plain skill has none.
  - `marketplace.json`: name `dead-agent-skills`, `interface.displayName` the same, each entry
    `{name, source:{source:'local', path:'./.agents/plugins/<name>'}, policy:{installation:'AVAILABLE', authentication:'ON_USE'}, category:'Productivity'}`.
  - A skill's `${CLAUDE_PLUGIN_ROOT}/x` reads `../../x`. An agent file's reads `<flow-root>/x`, and its body gains one
    line: "`<flow-root>` is the flows plugin folder: two levels above the skill that sent you; in Antigravity
    `~/.gemini/config/plugins/flows`." No built `.md` under `.agents` holds `PLUGIN_ROOT}`.
  - A built conductor has no `hooks:` frontmatter line.
  - `build(root)` leaves a file `root/.agents/agents/mine.md` in place.
  - The test `a build reports an unresolved node path` expects one problem per target, not one in all.
- [ ] **Step 3: Run** `node --test tools/harness-compiler/test/build.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** as asserted. `build.ts` uses `target.renderSkillHooks` when present, else the shared one, and
      passes `target.pluginRootIn?.(file)` to `transformMarkdown`, which defaults to `${CLAUDE_PLUGIN_ROOT}` and replaces
      both spellings. `commands.ts` creates each `pluginsDir`'s parent and replaces only the `pluginsDir`. Add
      `/.agents/plugins/` to `.gitignore`.
- [ ] **Step 5: Run** the test again, then `npm run typecheck && npm run build:harnesses && diff -r <scratch>/claude-before .claude-plugin`.
      Expected: PASS, and no difference.
- [ ] **Step 6: Commit** `git commit -m "feat: build a plugin package that Codex can install"`.

### Task 4: Antigravity's extras

**Does:** The new package also installs in Antigravity, with your rules, servers and helper agents.
**Delivers:** R1, R3, R6, R7, R8
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~110

**Files:**

- Modify: `tools/harness-compiler/src/targets/codex-antigravity.ts`
- Test: `tools/harness-compiler/test/build.test.ts`

- [ ] **Step 1: Write the failing tests.** Give the fixture `rules.md` as a resource of `a`, and an agent with
      `tools: Read, Grep, Glob, Write` and `model: opus`. Assert:
  - `<p>/.antigravity-plugin/plugin.json` is `{name, version, description}`.
  - `a/mcp_config.json`: the URL server is `{serverUrl}`.
  - `b/mcp_config.json`: `{command:'./libexec/x', cwd:'${PLUGIN_ROOT}', env:{TOKEN:'${TOKEN}'},
variables:[{name:'TOKEN', title, description}]}` with title and description from `config.token`.
  - `a/rules/AGENTS.md` equals `rules.md`.
  - The agent's header reads `tools:\n  - read_file\n  - run_command\n  - write_file` and no `model:` line; its body is
    unchanged.
  - An agent naming `tools: WebSearch` makes the build throw, naming the agent and the tool.
- [ ] **Step 2: Run** the test. Expected: FAIL.
- [ ] **Step 3: Implement.** Tool mapping: `Read`→`read_file`, `Write`→`write_file`, `Grep` and `Glob`→`run_command`,
      each once. Other header keys stay as they are (`agy` takes `color`), and an agent without
      `tools` gets none. `model` stays only when it is `inherit`, `flash_lite`, `flash` or `pro`. Rules come from a plugin whose
      `resources` include `rules.md`.
- [ ] **Step 4: Run** the test, `npm run build:harnesses`, then for each folder in `.agents/plugins/`:
      `agy plugin validate <folder>`. Expected: PASS; no agent rejected. A warning about `hooks/hooks.json` is expected:
      that file is Codex's. Warnings about long skills are expected until the flows are shorter.
- [ ] **Step 5: Commit** `git commit -m "feat: make the new package install in Antigravity"`.

### Task 5: opencode's settings file

**Does:** The build writes one settings file that points opencode at your flows, rules and web tools.
**Delivers:** R1, R2, R3, R8
**Depends on:** Task 3
**Adds:** `emit/opencode.ts` (`opencodeSettings`)
**Size:** ~80

**Files:**

- Create: `tools/harness-compiler/src/emit/opencode.ts`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/emit/commands.ts`
- Modify: `.gitignore`
- Test: `tools/harness-compiler/test/build.test.ts`

**Interfaces:**

- Produces: `opencodeSettings(plugins: Plugin[], pluginsDir: string): object`, over the plugins whose `source` is not under
  `plugins/opt-in/`. Written to `.agents/opencode/opencode.json`.

- [ ] **Step 1: Write the failing test.** With `B = '~/.local/share/dead-agent-skills/.agents/plugins'`, and a fixture
      plugin `c` under `plugins/opt-in/` with a skill and a server:
  - `skills` is `['B/a/skills']`: only plugins that have skills, and never `c`.
  - `instructions` is `['B/a/rules.md']`.
  - `mcp.servers` for a URL server: `{type:'remote', url}`; for a stdio one:
    `{type:'local', command:['{env:HOME}/.local/share/dead-agent-skills/.agents/plugins/b/libexec/x'], codemode:false}`.
    `c`'s server is absent.
  - `commands[<conductor>]` is `{description: <the skill's description>, template: 'Load the <name> skill with the skill
tool and follow it for: $ARGUMENTS'}`; a plain skill has none.
- [ ] **Step 2: Run** the test. Expected: FAIL.
- [ ] **Step 3: Implement** as asserted, with `$schema: 'https://opencode.ai/config.json'`. Add `/.agents/opencode/` to
      `.gitignore`; `commands.ts` replaces that folder too.
- [ ] **Step 4: Run** the test, then in a throwaway `HOME` with the build copied to `B` and `OPENCODE_CONFIG` set to the
      real file: `opencode debug config --standalone`. Expected: it lists the file as a source, without an error.
- [ ] **Step 5: Commit** `git commit -m "feat: write opencode settings for the new package"`.

### Task 6: Releases publish both packages

**Does:** A release puts the new package, with the server programs, on the release branch.
**Delivers:** R4, R5
**Depends on:** Task 3, Task 5
**Adds:** nothing new
**Size:** ~25

**Files:**

- Modify: `scripts/place-binaries.mjs`
- Modify: `.github/workflows/release.yml`
- Test: `scripts/place-binaries.test.mjs`

- [ ] **Step 1: Change the tests** so `setup()` makes both `.claude-plugin/<p>` and `.agents/plugins/<p>`: each binary is
      in both `libexec/` folders, both paths are in the returned list, and a missing folder in either tree throws.
- [ ] **Step 2: Run** `node --test scripts/place-binaries.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement:** `placeBinaries` writes into both trees. In `release.yml`, the tar at line 106 packs
      `.claude-plugin .agents`, and line 162 is `git add -f .claude-plugin .agents`.
- [ ] **Step 4: Run** the test and `npm pack --dry-run`. Expected: PASS, and no `.agents/` path in the installer's files.
- [ ] **Step 5: Commit** `git commit -m "ci: publish the new package on the release branch"`.

### Task 7: One command that tries the three harnesses

**Does:** `npm run check:harnesses` installs the packages into each harness and reports what broke.
**Delivers:** R10
**Depends on:** Task 1, Task 4, Task 5
**Adds:** `scripts/check-harnesses.mjs`, `.github/workflows/harnesses.yml`, the npm script `check:harnesses`
**Size:** ~360

**Files:**

- Create: `scripts/check-harnesses.mjs`
- Create: `.github/workflows/harnesses.yml`
- Modify: `package.json`

- [ ] **Step 1: Write the script.** `node scripts/check-harnesses.mjs [codex|opencode|antigravity …] [--web-mcp <file>] [--strict]`;
      no name means all three. A harness not on `PATH` is `skipped`, or a failure with `--strict`. It copies `.agents/` into a
      new `HOME` under `~/.cache/check-harnesses/` (Codex warns about one in `/tmp`) at
      `.local/share/dead-agent-skills/.agents`, puts `--web-mcp` (default `target/debug/web-mcp`) into the copy's
      `web-mcp/libexec/` and the `ado-mcp` beside that file into `mcp-azure/libexec/`, and runs each harness there in an empty project folder, with no other environment than it needs. One
      local server answers as the model for all three and serves the page to fetch. Ways in, all measured on Codex 0.179.0,
      opencode 2.3.0 and `agy` 1.5.13:
  - Codex: `config.toml` with a `model_providers` entry, `wire_api = "responses"`; `codex plugin marketplace add <home>/.local/share/dead-agent-skills`,
    `codex plugin add <name>@dead-agent-skills`; `codex exec --skip-git-repo-check --dangerously-bypass-hook-trust` with a
    model name it doesn't know (a real one defers server tools). A server's tools arrive as
    `{type:'namespace', name:'mcp__<server>', tools}`, and a call names both `namespace` and `name`.
  - opencode: a user file with a provider `@opencode/ai/providers/openai-compatible`, `OPENCODE_CONFIG` at the shipped
    file, `opencode run --standalone`; the model loads a long skill with the `skill` tool.
  - Antigravity: `~/.gemini/antigravity-cli/settings.json` `{"modelProvider":"gemini"}`, `GEMINI_API_KEY=fake`,
    `GOOGLE_GEMINI_BASE_URL`; `agy plugin install <folder>`; `agy -p … --add-dir <project> --dangerously-skip-permissions`;
    a web call is `call_mcp_tool` with `ServerName: 'web-mcp_web'`, `ToolName: 'fetch'`, `Arguments`, `toolAction`,
    `toolSummary`; `agy plugin validate <folder>` names rejected agents and skills over its size limit.

  Per harness it prints `ok` or `FAIL` for:
  - every plugin installs (opencode: the shipped file loads);
  - its skills are found, and no conductor is on the model's list (measured in all three);
  - a line of `rules.md` reaches the model;
  - the web tools are offered, and a fetched page is under the project's `.web/` (Antigravity: under the home fallback, `~/.local/share/web-mcp/.web/`, decided 2026-12-23) with no `.web` inside a plugin;
  - Antigravity: every tool an agent header names is among the tool names `agy` sends (`validate` accepts unknown ones);
  - Azure, in Codex and opencode: with `ADO_ORG_URL=https://localhost/x` and `ADO_PAT=x` its tools are offered. In
    opencode the script writes this into its user file, and Task 8 copies it into the README:
    `mcp.servers.ado = {type:'local', command:['{env:HOME}/.local/share/dead-agent-skills/.agents/plugins/mcp-azure/libexec/ado-mcp'], codemode:false, environment:{ADO_ORG_URL:'{env:ADO_ORG_URL}', ADO_PAT:'{env:ADO_PAT}'}}`.

  A flow that arrives cut is a `note` with both lengths, not a failure. Exit 1 on any `FAIL`.

- [ ] **Step 2: Run** `cargo build -p web-mcp -p ado-mcp && npm run build:harnesses && node scripts/check-harnesses.mjs`.
      Expected: codex, opencode and antigravity all `ok`.
- [ ] **Step 3: See it fail.** Delete `.agents/plugins/dead-skills/rules/AGENTS.md` and `.agents/plugins/dead-skills/hooks/`,
      run again. Expected: `FAIL` for the rules in antigravity and codex, exit 1. Rebuild.
- [ ] **Step 4: Add** `"check:harnesses": "cargo build -p web-mcp -p ado-mcp && npm run build:harnesses && node scripts/check-harnesses.mjs"`
      and the workflow: weekly (`cron: '0 6 * * 2'`) and by hand, `permissions: contents: read`, actions pinned as in
      `test.yml`, the Rust setup as in `crates.yml`; it installs `@openai/codex@latest` and `@opencode/cli@latest` with npm
      and Antigravity with `curl -fsSL https://antigravity.google/cli/install.sh | bash` (into `~/.local/bin`), then runs the
      script with `--strict`.
- [ ] **Step 5: Commit** `git commit -m "ci: check weekly that Codex, opencode and Antigravity still take the plugins"`.
      The workflow can only be run once it is on `main`: after the merge, start it once by hand and read its log.

### Task 8: Say how to use it

**Does:** The README and the project's notes describe the three harnesses.
**Delivers:** R6, R9
**Depends on:** Task 1, Task 2, Task 4, Task 5, Task 6, Task 7
**Adds:** `docs/adr/0027-a-second-package-for-other-harnesses.md`
**Size:** ~160

**Files:**

- Modify: `README.md`
- Create: `docs/adr/0027-a-second-package-for-other-harnesses.md`
- Modify: `docs/components/harness-compiler.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/mcp-azure.md`
- Modify: `docs/components/ci.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: README,** a section "Codex, Antigravity and opencode" after Install, and the first paragraph no longer
      says Claude Code only. Per harness, install and update:
  - Codex: `codex plugin marketplace add deadmade/dead-agent-skills@release`, `codex plugin add <name>@dead-agent-skills`.
    Update: `codex plugin marketplace upgrade`, `codex plugin add` again, then restart open sessions. An install from 0.6 moves over (same
    name); someone who added the release branch before this removes that marketplace first (Codex then read Claude's
    list, `dead-claude-skills`).
  - Antigravity and opencode: `git clone -b release https://github.com/deadmade/dead-agent-skills ~/.local/share/dead-agent-skills`.
    Update the clone with `git fetch origin release && git reset --hard origin/release`, never `git pull`: every release
    rewrites that branch. Antigravity: `agy plugin install <clone>/.agents/plugins/<name>`, again after an update (it
    copies). opencode: `npm install -g @opencode/cli` and
    `export OPENCODE_CONFIG=~/.local/share/dead-agent-skills/.agents/opencode/opencode.json`.
  - opencode, more plugins: one block per opt-in plugin to paste into your own file (a `skills` path, a server entry); the
    Azure block names `ADO_ORG_URL` and `ADO_PAT` as `{env:…}`.
  - Install `dead-skills`, `web-mcp` and `flows` together in Codex and Antigravity; nothing pulls them in there. Azure:
    `ADO_ORG_URL` and `ADO_PAT`, that commands the agent runs may be able to read them, and that Antigravity saves the
    token as plain text in `~/.gemini/config/config.json`. In Antigravity fetched pages are saved in
    `~/.local/share/web-mcp/.web/`, not in the project, and an Azure question has to name the project and repository. What
    doesn't work yet: the spec's non-goals.

  Run each command once against a local build (a clone made from a branch that holds it), and paste each block into a
  throwaway user file and see opencode offer it, before writing it down.

- [ ] **Step 2: ADR 0027:** a second package for other harnesses, replacing 0023's "Claude Code only" while keeping its
      neutral sources; built from `plugins/`, not from Claude's; each harness's own files, and no Agent Plugins files (Codex
      cuts their skills at 8,000 bytes); opencode gets a settings file; Antigravity picks MCP 2026-07-28, in
      which a server can't ask for the workspace, so pages go to the home folder there and Azure needs the project named (the
      user's choice, 2026-12-23; the weekly check notices a change); release checkouts grow by about 140 MB on every machine.
- [ ] **Step 3: Component pages and AGENTS.md:** the new target and the opencode step, the folder order in both servers,
      the new workflow, and "Only Claude Code is built for" made true. `CLAUDE.md` needs no change.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "docs: describe using the plugins in Codex, Antigravity and opencode"`.

### Task 9: The browser works in Codex

**Does:** Codex passes the plugins' servers what a browser window needs, so search and the browser work there.
**Delivers:** R2
**Depends on:** Task 3
**Added:** 2026-12-23, by the user's decision "In Codex, search and the browser don't work".
**Adds:** nothing new
**Size:** ~25

**Files:**

- Modify: `tools/harness-compiler/src/targets/codex-antigravity.ts`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `docs/components/harness-compiler.md`

Codex 0.179.0 passes a plugin's server only `HOME`, `LANG` and `PATH` (measured), so web-mcp finds neither the browser nor the
screen. A name in `env_vars` whose variable is unset does no harm (measured).

- [ ] **Step 1: Test** through `buildTree(root, out)`: every command server in a `.codex-plugin/plugin.json` has `env_vars` with
      its settings first, then `WEB_MCP_CHROME`, `DISPLAY`, `WAYLAND_DISPLAY`, `XAUTHORITY`, `XDG_RUNTIME_DIR`. Extend the test
      that already compares the Codex manifest. Run it; expected: FAIL.
- [ ] **Step 2: Name them** for every command server in the Codex half of `server()`, with a one-line why. Antigravity's half
      and a `url` server stay as they are.
- [ ] **Step 3: harness-compiler.md:** the Codex bullet about `env_vars` says that these five are always named, and why.
- [ ] **Step 4: Run** `npm run build:harnesses`, look at the web-mcp, mcp-azure and http-runner manifests, then
      `node scripts/test.mjs repo node`. Expected: PASS, and `.claude-plugin/` unchanged.
- [ ] **Step 5: Commit** `git commit -m "fix: let web search and the browser work in Codex"`.

### Task 10: The servers stop asking for a workspace

**Does:** Both servers lose the question to the harness that none answers today.
**Delivers:** R2, R6
**Depends on:** Task 1, Task 2, Task 8
**Added:** 2026-12-23, by the user's decision "The servers ask harnesses for their workspace, and none answers".
**Adds:** nothing new
**Size:** ~180

**Files:**

- Modify: `tools/web/web-mcp/src/tools.rs`
- Modify: `tools/web/web-mcp/tests/mcp.rs`
- Modify: `tools/web/web-mcp/tests/common/mod.rs`
- Modify: `tools/ado-mcp/src/tools.rs`
- Modify: `tools/ado-mcp/tests/ctx.rs`
- Modify: `tools/ado-mcp/tests/common/mod.rs`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/mcp-azure.md`
- Modify: `docs/adr/0027-a-second-package-for-other-harnesses.md`

The order becomes: the folder Codex sends with the call, else `CLAUDE_PROJECT_DIR` or `ADO_PROJECT_DIR`, else the folder the
server started in unless that is `/` or the plugin's own (web-mcp), else the home folder (web-mcp).

- [ ] **Step 1: Remove** `roots/list`, its time limit and everything only it needs from both servers, with the tests and test
      helpers only it needs. The tests for the folder Codex sends stay, the one for an unusable folder too.
- [ ] **Step 2: Docs:** the folder order on both component pages, and what ADR 0027 says about Antigravity naming the project.
- [ ] **Step 3: Run** `cargo nextest run -p web-mcp -p browser-core -p ado-mcp` and clippy in the Nix shell. Expected: PASS.
- [ ] **Step 4: Commit** `git commit -m "refactor: stop asking harnesses for their workspace"`.
