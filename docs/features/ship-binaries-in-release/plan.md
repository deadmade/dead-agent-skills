# Ship plugin binaries in the release distribution: implementation plan

<!-- glance -->

```
Plan: Ship plugin binaries in the release distribution: implementation plan · 11 tasks · ~1310 lines · 73 files
 1  [1 Check whether an agent-…]  [2 The launch shim]  [3 Place the binaries at r…]
     [6 web-mcp finds agent-bro…]  [7 headroom-trim finds uv …]
 2  [4 The compiler maps `${pl… ←2]
 3  [5 The three servers start… ←4]
 4  [8 The installer's Claude … ←5]
 5  [9 End to end on Linux wit… ←3,5,6,7,8]  [11 Decisions and docs ←3,5,8]
 6  [10 Windows checks ←9]

#   does                                                          files  adds                            size
1   Reads agent-browser's last five releases to see whether a v…  1      nothing new                     ~10
2   A small Node script that each plugin starts its server thro…  3      `tools/harness-compiler/src/r…  ~120
3   Adds a release step that reads or downloads every tool bina…  13     `scripts/place-binaries.mjs` …  ~320
4   Teaches the build a neutral "this plugin's folder" token fo…  5      the neutral token `${plugin.r…  ~70
5   Switches web-mcp, mcp-azure and http-runner to start as `no…  11     config keys `binOverride` (we…  ~120
6   web-mcp uses the agent-browser next to its own executable w…  3      `fn agent_browser(explicit: O…  ~60
7   headroom-trim's session-start launcher uses the uv shipped …  4      an optional `root` on `findUv…  ~50
8   For Claude Code, the installer no longer downloads web-mcp,…  16     `nodeProblem` in `core/binari…  ~300
9   Builds the trees locally, places the last release's real bi…  1      nothing new                     ~40
10  Hands the user three checks to run on the Windows machine a…  1      nothing new                     ~20
11  Records the decision as ADR 0018 and updates the glossary; …  15     `docs/adr/0018-plugins-carry-…  ~200
```

<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On Claude Code, the `release` branch carries web-mcp, ado-mcp, http-runner, agent-browser and uv inside the
plugins that run them. A marketplace update then brings the matching binaries, with no installer rerun. Codex is
unchanged.

**Architecture:** `release.yml`'s publish job runs a placement script after `npm pack`. The script verifies each
binary's sha256 and writes it into the carrying plugin's `libexec/` folder in the Claude tree (`.claude-plugin/`). The
compiler's build copies a Node launch shim, `libexec/run-binary.mjs`, into each Claude package that starts a server
through it. Claude Code then starts each server as `node ${CLAUDE_PLUGIN_ROOT}/libexec/run-binary.mjs <name>
<override>`, which the compiler maps from a neutral `${plugin.root}`. The installer's Claude Code step stops downloading
the four tools; its Codex step keeps downloading them as today.

**Tech Stack:** Node 26 for repo scripts and the installer; the shim runs on any Node the hooks run on. Stdlib only, as
`.mjs` scripts and type-stripped `.ts`. Also GitHub Actions, Rust (web-mcp), the harness compiler and the Claude Code
2.1.332 CLI.

**Spec:** [spec.md](spec.md), approved at Gate 1 on 2026-11-30. Plan review round 1 reopened it for the binaries'
folder (`libexec/`), the shim's owner (the build) and the removal of Codex from scope. Grounding for this plan, with
file and line touch points on origin/main a68d5555: [plan-grounding.md](plan-grounding.md).

## Calls this plan makes inside the spec

- **The node check is `hostNode`.** On Linux it runs `$SHELL -lic 'command -v node'` (`/bin/sh` when `SHELL` is unset)
  with a clean environment: `HOME`, `USER`, `LOGNAME`, `SHELL` and `TERM` only. The installer runs on node, so its own
  PATH, and a login shell that inherits it, always finds node. That was _measured_ in plan review: `nix shell
nixpkgs#nodejs -c zsh -lic 'command -v node'` finds it, while `zsh -lic 'command -v node'` exits 1 on the NixOS
  machine. On Windows it is `which('node')`, a weak check: the installer's PATH there is usually the user's, so it
  rarely fails.
- **Old settings need no cleanup.** Claude Code ignores the saved `binPath` and `agentBrowserPath` without a warning,
  `plugin configure --values-stdin` included (_measured_ in plan review). The manifests stop reading them, so nothing
  in `mergeSettings` changes.
- **Licenses ride the build's existing copy.** `plugins/shared/web-mcp/LICENSE-agent-browser` (Apache-2.0, _verified_
  via GitHub's license API) and `plugins/opt-in/headroom-trim/LICENSE-uv-MIT` and `LICENSE-uv-APACHE` are copied into
  the packages by `tools/harness-compiler/src/emit/build.ts:75-77`.
- **No chmod in the shim.** A `100755` file in the marketplace clone stays `-rwxr-xr-x` in Claude Code's plugin cache
  (_measured_ on `flows/0.6.69/packs/superpowers/hooks/session-start`).
- **`codex-mcp.json` keeps no raw `args`.** mcp-azure's new `args` hold `${plugin.root}`, which nothing expands on
  Codex, and `tools/installer/steps/codex.test.ts:122` pins mcp-azure's settings without `args`. `mcpSettings`
  leaves out any `args` holding `${`.
- **Archives are read in Node.** Git Bash's GNU tar on the Windows CI job reads `C:\` as a host
  (`tools/installer/system/net.ts:24-26`), and a NixOS shell has no `unzip`. The placement script reads `.tar.gz`
  (gunzip plus a ustar walk) and `.zip` (stored and deflate entries) itself. The real uv zip is deflate, flags 0, no
  zip64 (_measured_ in plan review).
- **The Codex installer keeps its downloads.** `resolveTool`'s release branch, `downloadBin`'s sidecar and `raw`
  branches, `options.ts`'s `unavailable` and the release assets all stay, because `steps/codex.ts` still uses them.

## Global Constraints

- binary placement per plugin: resolved in the release placement script (from `tools.json`'s `plugin` field); never seen by the plugins' manifests, the compiler's targets or the installer.
- platform choice (`.exe` or not): resolved in `libexec/run-binary.mjs`; never seen by manifests, the compiler or the release workflow.
- which binary runs (shipped or hand-set): resolved in `libexec/run-binary.mjs` (from its override argument); never seen by the binaries, the installer or the release workflow.
- host plugin-root variable: resolved in `tools/harness-compiler/src/targets/claude-code.ts`; never seen by `plugins/` or `libexec/run-binary.mjs`.
- sibling binaries (agent-browser beside web-mcp): resolved in `tools/web/web-mcp/src/config.rs`; never seen by the shim, the manifests or the installer.
- pin integrity (sha256 of uv and agent-browser): resolved in the release placement script against `tools.json`; never seen by machines at runtime.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Rust (Task 6): load `rust-skills:rust-best-practices`. `override` is a reserved word in Rust: the parameter is
  `explicit`.
- Names: the binaries' folder is `libexec/`, never `bin/` (Claude Code puts `bin/` on the Bash tool's PATH, and
  claude.ai refuses a plugin that has one) and never `native/` (the **Native package** term). The shim is
  `run-binary.mjs`, called the **Launch shim**; **Launcher** alone is headroom-trim's.
- Node: stdlib only. `.ts` uses erasable syntax only, and imports name the `.ts` file. Installer code starts programs
  only through `tools/installer/system/proc.ts`. New installer logic goes in `core/` (decisions) or `system/` (OS
  effects) with a test beside it, never in a step.
- The shim must not use `import.meta.main`, which an older Node leaves undefined so the script silently does nothing.
  Guard the CLI by comparing `realpathSync(process.argv[1])` with `fileURLToPath(import.meta.url)`.
- The override keys are `binOverride` and `agentBrowserOverride`, empty by default, described as "Path to your own
  build. Empty: the shipped one."
- Tests never use the network (the pre-commit hook runs the node suite). Downloads are injected.
- **The fake binary.** A test's fake binary is a copy of `process.execPath`, named `fake` or `fake.exe`, given its
  script as its first argument: the shim is started as `run-binary.mjs fake "" <fake.mjs> [args…]`, so the copy runs
  `fake.mjs` as its main script, the later flags are the script's, and stdin stays free. A `NODE_OPTIONS` preload
  doesn't work: the copy then reads `--x` as its own option and stdin as a script (_measured_ in the fix check). What
  `fake.mjs` does is chosen by an env var (`FAKE_MODE`). Never use a `.cmd` file, which Node won't spawn without a
  shell.
- `.claude-plugin/` and `.agents/plugins/` are build output: never edit them; rebuild with `npm run build:harnesses`
  before a single installer test file that reads them.
- The coverage floor (`scripts/test.mjs:55`, 84) is raised when coverage rises, never lowered.
- The whole feature lands in one PR. A merge releases at once and auto-update reaches every machine, so the manifests
  must never ship without the placement that fills `libexec/`.
- Commits: one sentence, no co-author lines, `git add -- <paths>`.

## Test seams

- **`node tools/harness-compiler/src/runtime/run-binary.mjs <name> [override]`** (the shim as a CLI, against the
  fake binary): catches the override rule, the `.exe` choice, stdio and exit-code passthrough, and a signal reaching
  the child. Misses how Claude Code spawns and stops it (Tasks 9 and 10).
- **The harness compiler's `build`** (a fixture plugin, plus the real tree in `test/build.test.ts`): catches token
  mapping, where the shim is copied, that no build holds a binary, and that `codex-mcp.json` holds no raw tokens.
  Misses Claude Code's own expansion, which the spec's spike _measured_ and Task 9 rechecks.
- **`placeBinaries(options)` in `scripts/place-binaries.mjs`** (fake archives and an injected download): catches the
  names, the carrying plugins, sha256 failures, retries, a missing archive or plugin folder, both archive readers and
  modes. Misses the real GitHub URLs and the real archives' layout (Task 9 runs it on the last release's archives).
- **`scripts/repo-scripts.test.mjs` over `release.yml`'s text**: catches the step order (pack, place, tar) and the
  `paths` list. Misses whether the step works on the runner; that shows on the first release after merge.
- **Installer `core/` pure functions** (`nodeProblem`, `toolsInUse`, `retiredCopies`, `shippedToolPath`): catch the
  decisions. Miss the OS.
- **Installer `system/`, run against the real OS:** `hostNode` with a fake shell that records its environment with
  `export -p`, and `removeAll` in a temp folder. These catch the process and file behaviour. They miss Windows-only
  cases when run on Linux, where those cases skip.
- **`applyCodex(io)` with the `CodexIO` fake** (`steps/codex.test.ts`): catches that Codex still downloads and
  registers its binaries after the Claude-side changes. Misses Codex itself.
- **The web-mcp `config.rs` unit test** of the agent-browser lookup: catches the override, sibling and PATH order.
  Misses a real browser run.
- **headroom-trim's `findUv` and `main`** (`launcher.test.mjs`): catches the uv lookup order. Misses `uv run` itself.

## Review Focus

1. **A machine an older installer set up** has `binPath=~/.claude/bin/web-mcp` and
   `agentBrowserPath=~/.claude/bin/agent-browser` saved. After the update, the shipped binaries must run, because no
   manifest reads those keys. Pinned in Task 5: the real-tree test finds neither key in any built Claude manifest. Task
   9 starts the servers with the old keys seeded.
2. **An override with spaces or a Windows path** (`C:\Users\a b\web-mcp.exe`) must run as given, with no shell to
   split it. Pinned in Task 2.
3. **The host stops a server** by closing stdin or sending SIGTERM. The binary must exit with it, leaving no orphan.
   Pinned in Task 2 on Linux; Task 10 measures it on Windows.
4. **`node` on the installer's PATH but not on the PATH Claude Code sees** (the NixOS case) must give one failure line
   naming the fix, and exit 1. Pinned in Task 8: `hostNode` hands the shell a clean environment.
5. **The installer runs before the `release` branch carries this version.** It must leave old copies working and ask
   for a rerun. Pinned in Task 8 (`toolsInUse`, `retiredCopies`).
6. **Codex keeps working.** Its step still downloads and registers web-mcp, ado-mcp, http-runner and agent-browser.
   Pinned in Task 8 by the unchanged `steps/codex.test.ts` cases.

## Before merge (the user)

- **Node on the login PATH of every Linux machine.** On the NixOS machine, add `nodejs` to `home.packages`. Without it,
  the auto-update that follows the merge stops web-mcp, mcp-azure and http-runner there; today they run through
  absolute paths. This also repairs the node hooks that fail there now.
- **Run the Windows checks, Task 10,** on the Windows machine.

---

### Task 1: Check whether an agent-browser bump needs a new Chrome

**Does:** Reads agent-browser's last five releases to see whether a version bump changes the Chrome for Testing it installs, and records the answer.
**Depends on:** none
**Adds:** nothing new
**Size:** ~10

**Files:**

- Modify: `docs/features/ship-binaries-in-release/flow.md`

- [ ] **Step 1:** In `vercel-labs/agent-browser`, find where `agent-browser install` names its Chrome for Testing
      version or channel (`gh api` on the source at tag `v0.45.0`). Compare that line across the last five tags.
- [ ] **Step 2:** Record the answer under **Grounding**, _verified_, with the file and tags.
  - If the version is pinned and moves, ADR 0018's consequence stands: a bump needs an installer rerun, and web-mcp's
    missing-Chrome error (Task 6) says so.
  - If it follows a channel, edit that consequence in [adr-0018-draft.md](adr-0018-draft.md) to say a bump needs
    nothing.

### Task 2: The launch shim

**Does:** A small Node script that each plugin starts its server through. It runs the hand-set path when one is given, and otherwise the binary for this OS beside it.
**Depends on:** none
**Adds:** `tools/harness-compiler/src/runtime/run-binary.mjs` (exports `binaryPath`); `tools/harness-compiler/test/run-binary.test.mjs`; `tools/harness-compiler/test/fixtures/fake.mjs`
**Size:** ~120

**Files:**

- Create: `tools/harness-compiler/src/runtime/run-binary.mjs`
- Test: `tools/harness-compiler/test/run-binary.test.mjs`
- Create: `tools/harness-compiler/test/fixtures/fake.mjs`

**Interfaces:**

- Produces: the CLI `node <dir>/run-binary.mjs <name> [override] [args…]`, copied by Task 4 as
  `libexec/run-binary.mjs`; the args after the override go to the binary.
  `export function binaryPath(dir: string, name: string, override: string | undefined, platform: string): string`.

- [ ] **Step 1: Write the fake.** `test/fixtures/fake.mjs` is the script the fake binary runs (Global Constraints).
      By `FAKE_MODE`:
  - `echo`: copy stdin to stdout, then exit 3;
  - `wait`: write its pid to `$FAKE_PID_FILE` and wait forever;
  - `args`: print `JSON.stringify(process.argv.slice(2))` and exit 0.
- [ ] **Step 2: Write the failing tests** in `run-binary.test.mjs`. Every spawn case copies `process.execPath` to a
      temp `libexec/fake` (`fake.exe` on Windows) beside a copy of the shim, and starts the shim as
      `node <tmp>/libexec/run-binary.mjs fake <override> <fake.mjs> [args…]`, as Global Constraints says.
  - `binaryPath uses a non-empty override as given`: `binaryPath('/p/libexec', 'web-mcp', 'C:\\Users\\a b\\w.exe',
'win32')` returns `'C:\\Users\\a b\\w.exe'`.
  - `binaryPath treats an empty override as none`: `binaryPath('/p/libexec', 'web-mcp', '', 'linux')` returns
    `'/p/libexec/web-mcp'`. Passing `undefined` gives the same.
  - `binaryPath adds .exe on Windows`: `binaryPath('C:\\p\\libexec', 'ado-mcp', '', 'win32')` returns
    `'C:\\p\\libexec\\ado-mcp.exe'`.
  - `the shim passes stdio and the exit code`: `FAKE_MODE=echo`, override `""`. Write `ping` and close stdin. Expect
    stdout `ping` and exit code 3.
  - `the shim passes the remaining arguments`: `FAKE_MODE=args`, `run-binary.mjs fake "" <fake.mjs> --x y`. Expect
    `["--x","y"]`.
  - `the shim runs an override with spaces`: the fake sits in `<tmp>/a b/` and is passed as the override. Expect its
    output.
  - `a SIGTERM to the shim stops the child` (skipped on Windows): `FAKE_MODE=wait`. Send SIGTERM to the shim. Expect
    `process.kill(childPid, 0)` to throw within 2 s.
  - `a missing binary fails with its path`: no fake present. Expect a non-zero exit, and stderr naming the path.
  - `the shim runs when started through a symlink` (skipped on Windows): this pins the `realpathSync` guard.
- [ ] **Step 3:** Run `node --test tools/harness-compiler/test/run-binary.test.mjs` and expect it to fail, because the
      module is missing.
- [ ] **Step 4:** Implement `binaryPath` and the CLI in `run-binary.mjs`:
  - Take the folder from `dirname(fileURLToPath(import.meta.url))`.
  - Spawn with `stdio: 'inherit'`, no shell, and the arguments after the override.
  - Forward SIGINT and SIGTERM to the child.
  - Exit with the child's code, or `128 + signal number` when a signal killed it.
  - Guard the CLI as Global Constraints says.
- [ ] **Step 5:** Run the test and expect it to pass. Then run `node scripts/test.mjs node` and expect it to pass:
      `layoutProblems` sees the new test.
- [ ] **Step 6: Commit** the three files.

### Task 3: Place the binaries at release

**Does:** Adds a release step that reads or downloads every tool binary, checks its sha256, and writes it into the Claude package that carries it.
**Depends on:** none
**Adds:** `scripts/place-binaries.mjs` (exports `placeBinaries`) and its test; `scripts/fixtures/place/`; `GithubTool.plugin`; three license files; a `Place the binaries` step in `release.yml`
**Size:** ~320

**Files:**

- Create: `scripts/place-binaries.mjs`
- Test: `scripts/place-binaries.test.mjs`
- Create: `scripts/fixtures/place/` (small `.zip`, `.tar.gz` and `.sha256` files)
- Create: `plugins/shared/web-mcp/LICENSE-agent-browser`
- Create: `plugins/opt-in/headroom-trim/LICENSE-uv-MIT`
- Create: `plugins/opt-in/headroom-trim/LICENSE-uv-APACHE`
- Modify: `treefmt.toml`
- Modify: `tools/installer/assets/tools.json`
- Modify: `tools/installer/core/tools.ts`
- Modify: `tools/installer/core/tools.test.ts`
- Modify: `.github/workflows/release.yml`
- Modify: `scripts/repo-scripts.test.mjs`
- Modify: `THIRD_PARTY.md`

```files
+ scripts/place-binaries.mjs  verifies and writes each binary into the Claude package's libexec/
    + placeBinaries  the whole placement, injectable
~ tools/installer/core/tools.ts  github tools name their carrying plugin
    ~ GithubTool  plugin?: string
~ .github/workflows/release.yml  place between pack and tar; paths; notes
scripts/place-binaries.mjs uses tools/installer/core/tools.ts
```

**Interfaces:**

- Produces: in every carrying plugin folder of the Claude tree, `libexec/<tool>` (mode 0755) and `libexec/<tool>.exe`.
- Produces: `export async function placeBinaries(o: { dist: string; root: string; tools?: typeof TOOLS; download?: (url: string) => Promise<Buffer> }): Promise<string[]>`.
  It returns the written paths, relative to `root`.
- Produces: the CLI `node scripts/place-binaries.mjs <dist>`, with `root` set to the current folder.

- [ ] **Step 1: Make the fixtures.** In `scripts/fixtures/place/`, write small archives in the real assets' layout,
      each holding a short text file as the "binary": a `.tar.gz` per Linux release asset, a `.zip` per Windows one
      (one stored entry, one deflate entry across the set), each with its `.sha256` sidecar, and a uv `.tar.gz` and
      `.zip` with uv's inner paths. Add a ustar entry whose name uses the `prefix` field. A comment in the test names the
      command that made them.
- [ ] **Step 2: Write the failing tests** in `scripts/place-binaries.test.mjs`. Each test builds a temp `root` with
      `.claude-plugin/<p>/` folders, a temp `dist/` copied from the fixtures, and a tools manifest whose sha256 values
      match them.
  - `places each release tool in its Claude package`: it writes `.claude-plugin/web-mcp/libexec/web-mcp` and
    `…/web-mcp.exe`, and the same for ado-mcp (in `mcp-azure`) and http-runner. The Linux file has mode `0o755`; skip
    the mode check on Windows.
  - `places github tools from the injected download`: agent-browser's raw file lands in web-mcp's `libexec/`; uv's
    `inner` file, from both the `.tar.gz` and the `.zip`, lands in headroom-trim's. `download` is called with the
    `resolveTool` URLs.
  - `never writes into the Codex tree`: with `.agents/plugins/web-mcp/` present, it is unchanged afterwards.
  - `reads a ustar prefix name`: the entry named through `prefix` is found.
  - `retries a failed download`: `download` throws twice, then returns. The placement succeeds after three calls. A
    fourth failure in a row rejects.
  - `a sidecar mismatch fails and names the archive`: rejects with a message containing
    `web-mcp-x86_64-unknown-linux-musl.tar.gz`.
  - `a digest mismatch fails and names the tool`: rejects with `agent-browser`.
  - `a missing archive fails`: an empty `dist/` rejects with the expected file name.
  - `a missing entry fails`: a `.zip` without the expected inner path rejects with that path.
  - `a missing plugin folder fails`: with no `.claude-plugin/web-mcp`, it rejects with that path.
  - `writes nothing into dist`: `dist/`'s listing is the same afterwards.
- [ ] **Step 3:** Run `node --test scripts/place-binaries.test.mjs` and expect it to fail.
- [ ] **Step 4:** Add `plugin?: string` to `GithubTool` in `tools/installer/core/tools.ts`. In `tools.json`, add
      `"plugin": "web-mcp"` to agent-browser and `"plugin": "headroom-trim"` to uv. In `core/tools.test.ts` (`the
shipped manifest is complete`), assert that every tool's `plugin` names an entry in `plugins/catalog.json` whose
      `targets` include `claude-code`.
- [ ] **Step 5:** Implement `placeBinaries` in `scripts/place-binaries.mjs`. Import `TOOLS` and `resolveTool` from
      `tools/installer/core/tools.ts`, and `sha256Of` and `sha256Matches` from `core/binaries.ts`.
  - For each tool with a `plugin`, and each target in `TOOLS.targets`, resolve its asset.
    - Release tools read `dist/<file>` and its `.sha256` sidecar.
    - Github tools are downloaded, tried up to three times, and checked against `digest`.
  - Read each archive in Node:
    - `.tar.gz`: `zlib.gunzipSync`, then walk 512-byte ustar headers (name plus `prefix`, octal size, type `0` or
      NUL), skipping pax (`x`, `g`) and GNU long-name (`L`) headers' bodies but taking an `L` name for the next entry.
    - `.zip`: the central directory, stored and deflate entries through `zlib.inflateRawSync`; throw on anything else
      (zip64, encryption, another method).
    - `raw` assets are the binary itself.
  - Write into `.claude-plugin/<plugin>/libexec/`; throw when that plugin folder doesn't exist. Never touch
    `.agents/plugins/`.
  - `chmodSync(0o755)` the Linux file. Nothing is written into `dist/`.
- [ ] **Step 6:** Commit the license texts byte for byte:
  - agent-browser's `LICENSE` at tag `v0.45.0`, as `plugins/shared/web-mcp/LICENSE-agent-browser`;
  - uv's `LICENSE-MIT` and `LICENSE-APACHE` at tag `0.13.10`, as `plugins/opt-in/headroom-trim/LICENSE-uv-*`.

  Add the three paths to `treefmt.toml`'s `excludes`. In `THIRD_PARTY.md`, record both tools as redistributed on the
  `release` branch, replacing ":135 Nothing is vendored".

- [ ] **Step 7:** Run the tests and expect them to pass.
- [ ] **Step 8:** Change `release.yml`:
  - Add the step `Place the binaries`, with `run: node scripts/place-binaries.mjs dist`, between `Pack the installer`
    and `Native distributions`.
  - Add `scripts/place-binaries.mjs` to `paths`.
  - Rewrite the release notes: on Claude Code the plugins on the `release` branch carry the binaries; the `web-mcp-*`,
    `ado-mcp-*` and `http-runner-*` assets stay, because the installer's Codex step downloads them, and for an install
    by hand.
  - Fix the header comment and the artifact comment.
- [ ] **Step 9:** Extend `scripts/repo-scripts.test.mjs`:
  - Add a test, `release places binaries between pack and tar`: the index of `Place the binaries` falls between those
    of `npm pack` and `tar -cf`.
  - Add `scripts/place-binaries.mjs` to the must-release list, and `scripts/place-binaries.test.mjs` to the must-not
    list.
- [ ] **Step 10:** Run `node scripts/test.mjs repo node` and expect it to pass.
- [ ] **Step 11: Commit** the files above.

### Task 4: The compiler maps `${plugin.root}` and copies the shim

**Does:** Teaches the build a neutral "this plugin's folder" token for MCP servers. Claude gets `${CLAUDE_PLUGIN_ROOT}` and a copy of the shim; Codex's settings file never shows raw tokens.
**Depends on:** Task 2
**Adds:** the neutral token `${plugin.root}` (MCP `command`, `args`, `env` and `headers`); `libexec/run-binary.mjs` in Claude packages that start a server through it
**Size:** ~70

**Files:**

- Modify: `tools/harness-compiler/src/targets/claude-code.ts`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/templates/codex.ts`
- Test: `tools/harness-compiler/test/build.test.ts`
- Modify: `docs/components/harness-compiler.md`

```files
~ tools/harness-compiler/src/targets/claude-code.ts  maps the plugin-root token
    ~ substitute  ${plugin.root} becomes ROOT
~ tools/harness-compiler/src/emit/build.ts  copies the shim where a server starts through it
~ tools/harness-compiler/src/templates/codex.ts  no raw tokens in Codex settings
    ~ mcpSettings  drops args that hold ${
tools/harness-compiler/src/emit/build.ts uses tools/harness-compiler/src/runtime/run-binary.mjs
```

**Interfaces:**

- Consumes: `tools/harness-compiler/src/runtime/run-binary.mjs` (Task 2).
- Produces: in `plugins/*/plugin.json` `mcpServers` strings, `${plugin.root}` means the installed plugin's folder.
  A Claude package whose MCP strings contain `${plugin.root}/libexec/run-binary.mjs` gets that file.

- [ ] **Step 1: Write the failing test** in `build.test.ts`, `claude maps plugin.root and ships the shim`: a fixture
      server has `args: ['${plugin.root}/libexec/run-binary.mjs', 'x', '${config.token}']` and
      `env: { P: '${project.dir}' }`.
  - The Claude `.mcp.json` holds `'${CLAUDE_PLUGIN_ROOT}/libexec/run-binary.mjs'`, `'${user_config.token}'` and
    `'${CLAUDE_PROJECT_DIR}'`.
  - The package's `libexec/run-binary.mjs` equals the source file.
  - A fixture plugin without that string gets no `libexec/`.
  - The fixture's Codex package has no `libexec/`.
- [ ] **Step 2:** Run `node --test tools/harness-compiler/test/build.test.ts` and expect the new test to fail.
- [ ] **Step 3:** Make the build changes:
  - In `claude-code.ts`, add `.replaceAll('${plugin.root}', ROOT)` to `substitute`.
  - In `build.ts`, for the `claude-code` target only, copy `runtime/run-binary.mjs` to
    `<dest>/libexec/run-binary.mjs` when a server string of the plugin contains `${plugin.root}/libexec/run-binary.mjs`.
  - In `templates/codex.ts` `mcpSettings`, leave out `args` when any arg contains `${`.
- [ ] **Step 4:** Run the workspace tests and expect them to pass. Add `${config.<key>}`, `${project.dir}` and
      `${plugin.root}` (Claude Code only; Codex settings drop args that hold it), one line each, to
      `docs/components/harness-compiler.md`.
- [ ] **Step 5: Commit.**

### Task 5: The three servers start through the shim

**Does:** Switches web-mcp, mcp-azure and http-runner to start as `node <plugin>/libexec/run-binary.mjs <name> <override>`, and renames the path settings so values older installers saved are ignored.
**Depends on:** Task 4
**Adds:** config keys `binOverride` (web-mcp, mcp-azure, http-runner) and `agentBrowserOverride` (web-mcp), replacing `binPath` and `agentBrowserPath`
**Size:** ~120

**Files:**

- Modify: `plugins/shared/web-mcp/plugin.json`
- Modify: `plugins/opt-in/mcp/mcp-azure/plugin.json`
- Modify: `plugins/opt-in/mcp/http-runner/plugin.json`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `plugins/opt-in/mcp/mcp-azure/README.md`
- Modify: `plugins/opt-in/mcp/http-runner/README.md`
- Modify: `tools/installer/assets/tools.json`
- Modify: `tools/installer/core/tools.test.ts`
- Modify: `tools/installer/core/config.test.ts`
- Test: `tools/harness-compiler/test/build.test.ts`

**Interfaces:**

- Consumes: `${plugin.root}` and the copied shim (Task 4).
- Produces: `tools.json` release tools carry `"key": "binOverride"`, and `configPrompts` keeps skipping that key.

- [ ] **Step 1: Write the failing test** in `build.test.ts`, `the shipped servers start through the shim`, on the
      real tree:
  - `.claude-plugin/{web-mcp,mcp-azure,http-runner}/.mcp.json` each have `command: 'node'` and the `args`
    `['${CLAUDE_PLUGIN_ROOT}/libexec/run-binary.mjs', '<name>', '${user_config.binOverride}']`.
  - Each of those packages holds `libexec/run-binary.mjs`, and no `libexec/` holds anything else.
  - web-mcp's env has `WEB_MCP_AGENT_BROWSER: '${user_config.agentBrowserOverride}'`.
  - No built Claude manifest or `.mcp.json` contains `binPath` or `agentBrowserPath`.
  - `.agents/plugins/mcp-azure/codex-mcp.json` has no `args` key, and its `envVars` are unchanged.
- [ ] **Step 2:** Run it and expect a failure.
- [ ] **Step 3:** Edit the three `plugin.json` files with the key names, empty defaults and description text from
      Global Constraints. Each plugin `description` stops saying "Needs the … binary" and says it needs Node on PATH.
- [ ] **Step 4:** In `tools.json`, change the three release tools' `key` to `binOverride`. Update the values pinned in
      `core/tools.test.ts` (:87, :115), `core/config.test.ts` (:19, :41, :46).
- [ ] **Step 5:** In the three READMEs, replace the installer and `binPath` text. The new text says:
  - the binary ships with the plugin, and Node must be on PATH;
  - to try your own build, set `binOverride` (and `agentBrowserOverride`);
  - a build from a checkout has the shim but no binaries (grill Q8).

  Keep host-specific words out: lint bans `claude plugin`, `~/.claude` and `CLAUDE_PLUGIN_ROOT` in these folders.

- [ ] **Step 6:** Run `npm run build:harnesses`, then `npm test`, and expect a pass.
- [ ] **Step 7: Commit.**

### Task 6: web-mcp finds agent-browser beside itself

**Does:** web-mcp uses the agent-browser next to its own executable when no override is set. Its browser error messages stop telling the user to put agent-browser on PATH.
**Depends on:** none
**Adds:** `fn agent_browser(explicit: Option<String>, exe: Option<PathBuf>, is_file: impl Fn(&Path) -> bool) -> String` in `config.rs`
**Size:** ~60

**Files:**

- Modify: `tools/web/web-mcp/src/config.rs`
- Modify: `tools/web/browser-core/src/browser.rs`
- Modify: `tools/web/browser-core/src/profile.rs`

```files
~ tools/web/web-mcp/src/config.rs  agent-browser: override, then beside the exe, then PATH
    + agent_browser  the lookup order
    ~ from_env  uses agent_browser
~ tools/web/browser-core/src/browser.rs  missing agent-browser message
~ tools/web/browser-core/src/profile.rs  missing Chrome message
```

- [ ] **Step 1: Write the failing tests** in `config.rs`'s test module:
  - `agent_browser_prefers_the_override`: `Some("/x/ab")` returns `"/x/ab"`.
  - `agent_browser_ignores_an_empty_override`: `Some("")` behaves like `None`.
  - `agent_browser_uses_the_sibling`: with no override, exe `/p/libexec/web-mcp`, and `is_file` true for
    `/p/libexec/agent-browser{EXE_SUFFIX}`, it returns that path.
  - `agent_browser_falls_back_to_path`: with no override and no sibling, it returns `"agent-browser"`.
- [ ] **Step 2:** Run `cargo test --locked -p web-mcp config::` and expect it to fail.
- [ ] **Step 3:** Implement `agent_browser` beside `project_dir`, using `std::env::consts::EXE_SUFFIX`. `from_env`
      calls it with `var("WEB_MCP_AGENT_BROWSER")`, `std::env::current_exe().ok()` and `Path::is_file`. Update the doc
      comment at :45-48.
- [ ] **Step 4:** Reword the messages:
  - `browser.rs:71` ("Missing"): set `WEB_MCP_AGENT_BROWSER`, or rerun the installer. The message is shared by
    both hosts, so it never says the binary ships with the plugin.
  - `profile.rs:406,423`: rerun the installer, which runs `agent-browser install`.

  Keep the substrings that `search.rs:1136` and `rows.rs:259` pin.

- [ ] **Step 5:** Run `cargo build --locked -p web-mcp --bin fake-agent-browser`, `cargo test --locked -p web-mcp`,
      `cargo clippy --workspace --all-targets --locked -- -D warnings` and `cargo fmt --all -- --check`, and expect
      all four to pass.
- [ ] **Step 6: Commit.**

### Task 7: headroom-trim finds uv in its own plugin

**Does:** headroom-trim's session-start launcher uses the uv shipped in its plugin before any other.
**Depends on:** none
**Adds:** an optional `root` on `findUv`'s argument
**Size:** ~50

**Files:**

- Modify: `plugins/opt-in/headroom-trim/hooks/launcher.mjs`
- Test: `plugins/opt-in/headroom-trim/hooks/launcher.test.mjs`
- Modify: `plugins/opt-in/headroom-trim/README.md`
- Modify: `plugins/opt-in/headroom-trim/plugin.json`

```files
~ plugins/opt-in/headroom-trim/hooks/launcher.mjs  shipped uv first
    ~ findUv  root/libexec/uv(.exe) before config/bin and PATH
    ~ main  passes root
```

- [ ] **Step 1: Write the failing tests** in `launcher.test.mjs`:
  - `findUv prefers the plugin's own uv`: on linux, with `root: '/r'` and `isFile` always true, it returns
    `'/r/libexec/uv'`. On win32 it returns `'\\r\\libexec\\uv.exe'` (via `path.win32`).
  - `findUv falls back when the plugin has none`: with `isFile` false for the root path, it gives the old
    `config/bin` result.
  - `findUv without root`: the existing cases, unchanged, still pass with no `root` given.
  - Update `main spawns detached…` (:226-250) to expect `join(root, 'libexec', <uv or uv.exe>)`, chosen by
    platform the way the test already picks `uv.exe` at :231 (its `isFile` is always true, :196).
- [ ] **Step 2:** Run `node --test plugins/opt-in/headroom-trim/hooks/launcher.test.mjs` and expect it to fail.
- [ ] **Step 3:** Add an optional `root` to `findUv`'s argument as the first candidate when given, and pass
      `env.CLAUDE_PLUGIN_ROOT` from `main` (:136). Reword the comment at :53 and the "uv not found" log at :137.
- [ ] **Step 4:** Run the test and expect it to pass. Update the README's uv lines, and the `plugin.json` description
      that says "Needs uv, which the installer downloads", to say uv ships with the plugin.
- [ ] **Step 5: Commit.**

### Task 8: The installer's Claude Code step stops downloading the shipped tools

**Does:** For Claude Code, the installer no longer downloads web-mcp, ado-mcp, http-runner or agent-browser or saves their paths; it runs `agent-browser install` with the shipped copy, deletes its old copies once the shipped ones are there, and fails clearly when `node` isn't on Claude Code's PATH. Codex is unchanged.
**Depends on:** Task 5
**Adds:** `nodeProblem` in `core/binaries.ts`; `shippedToolPath`, `toolsInUse` and `retiredCopies` in `core/tools.ts`; `hostNode` in `system/proc.ts`; `removeAll` in `system/files.ts`
**Size:** ~300

**Files:**

- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/steps/binaries.ts`
- Modify: `tools/installer/steps/agent-browser.ts`
- Modify: `tools/installer/steps/tools.ts`
- Modify: `tools/installer/steps/uv.ts`
- Modify: `tools/installer/steps/codex.ts`
- Modify: `tools/installer/core/tools.ts`
- Modify: `tools/installer/core/binaries.ts`
- Modify: `tools/installer/system/proc.ts`
- Modify: `tools/installer/system/files.ts`
- Test: `tools/installer/core/tools.test.ts`
- Test: `tools/installer/core/binaries.test.ts`
- Test: `tools/installer/steps/tools.test.ts`
- Test: `tools/installer/steps/codex.test.ts`
- Test: `tools/installer/system/proc.test.ts`
- Test: `tools/installer/system/files.test.ts`

```files
~ tools/installer/install.ts  no Claude downloads; Chrome from the shipped file; gated cleanup; one node line
~ tools/installer/steps/binaries.ts  only mcp-azure's own settings are saved
    ~ applyBin  becomes saveSelfConfigured, with no download and no path
~ tools/installer/steps/agent-browser.ts  runs a given agent-browser; offers --with-deps when Chrome is missing
    ~ installAgentBrowser  takes a file path, downloads nothing
    - configureAgentBrowser  agentBrowserPath is gone
~ tools/installer/steps/tools.ts  no release-tool advice
    ~ ensureTool  github tools only
~ tools/installer/steps/codex.ts  downloads agent-browser itself, then installAgentBrowser
    ~ applyCodex  the agent-browser call site only
~ tools/installer/core/tools.ts  shipped paths, tools in use, retired copies
    + shippedToolPath  libexec/<name>(.exe) in a plugin folder
    + toolsInUse  installed plugins whose folder lacks the shipped file
    + retiredCopies  which bin entries are ours to delete
    - toolAdvice  no Claude downloads to advise on
~ tools/installer/core/binaries.ts  the node failure text
    + nodeProblem  failure line or nothing
~ tools/installer/system/proc.ts  node on the PATH the harness sees
    + hostNode  clean-env login shell on Linux, which on Windows
~ tools/installer/system/files.ts  deletes a list of paths
    + removeAll  tolerates a busy Windows exe
```

**Interfaces:**

- Consumes: `key: "binOverride"` (Task 5), so `configPrompts` still skips it.
- Produces:
  - `shippedToolPath(pluginDir: string, name: string, platform: string): string`;
  - `toolsInUse(installs: Record<string, string | undefined>, platform: string, isFile: (p: string) => boolean): string[]`,
    where `installs` maps each carrying plugin to its `installPath`, or `undefined` when it isn't installed. It
    looks only at the four names `retiredCopies` knows, never uv, so headroom-trim gets no rerun line;
  - `retiredCopies(entries: string[], platform: string, inUse: string[]): string[]`;
  - `nodeProblem(r: { path?: string; timedOut: boolean }, platform: string): string | undefined`;
  - `hostNode(platform: string, shell: string | undefined): { path?: string; timedOut: boolean }`;
  - `removeAll(paths: string[]): { removed: string[]; busy: string[] }`;
  - `installAgentBrowser(path: string | undefined): Promise<{ path?: string; works: boolean }>`.

- [ ] **Step 1: Write the failing tests.**
  - `core/tools.test.ts`:
    - `shippedToolPath`: `('/c/web-mcp/1.2.3', 'agent-browser', 'linux')` returns
      `'/c/web-mcp/1.2.3/libexec/agent-browser'`; on win32 it returns `…\\libexec\\agent-browser.exe`.
    - `toolsInUse`: with web-mcp installed and its folder holding `libexec/web-mcp` but not `libexec/agent-browser`,
      mcp-azure installed with an empty `libexec/`, and http-runner not installed, it returns
      `['agent-browser', 'ado-mcp']`.
    - `retiredCopies`, from the entries `['uv', 'web-mcp', 'web-mcp.old-12', 'ado-mcp', 'ado-mcp.tmp-9',
'agent-browser', 'http-runner', 'notes.txt']`:
      - with `inUse` `[]` on linux, it returns everything except `uv` and `notes.txt`;
      - with `inUse` `['ado-mcp']`, it keeps both `ado-mcp` and `ado-mcp.tmp-9` and returns the rest;
      - on win32, the same names with `.exe`.
  - `core/binaries.test.ts`, `nodeProblem`:
    - `{ timedOut: false }` on linux gives a text containing `node`, `NixOS` and `nodejs`;
    - `{ timedOut: true }` gives a different text that says the login shell took too long and names no install;
    - `{ path: '/x/node', timedOut: false }` gives `undefined`.
  - `system/proc.test.ts`, `hostNode` (skipped on Windows):
    - With `shell` set to a temp `sh` script that runs `export -p > <file>` (the path written into the script), prints
      `/x/node` and exits 0, it returns `{ path: '/x/node', timedOut: false }`. The names in the recorded `export -p`
      lines are a subset of `HOME`, `USER`, `LOGNAME`, `SHELL`, `TERM`, plus `PWD`, `OLDPWD` and `SHLVL`, which `sh`
      sets itself. (`env` isn't on PATH under a clean environment, so the script uses the builtin.)
    - With a script that exits 1, `path` is `undefined`.
    - With a script that sleeps past a short test timeout, `timedOut` is true.
    - With `shell` undefined, it runs `/bin/sh`.
  - `system/files.test.ts`, `removeAll`: in a temp folder, the listed files and folders are gone and `removed` lists
    them; a path that doesn't exist is neither removed nor busy.
  - `steps/tools.test.ts`: delete the release-tool advice cases; the uv and agent-browser download cases stay.
  - `steps/codex.test.ts`: the existing cases pass unchanged; the `browser` seam is still called with `<base>/bin` and
    still stands in for both the download and the install.
- [ ] **Step 2:** Run `npm run build:harnesses`, then `node --test` on those test files, and expect them to fail.
- [ ] **Step 3:** Implement the new functions at the signatures above.
  - `hostNode` on win32 returns `{ path: which('node'), timedOut: false }`. Elsewhere it runs
    `startSync(shell || '/bin/sh', ['-lic', 'command -v node'], { timeout: 10_000, env: <the five keys from
process.env> })`; `timedOut` is the `ETIMEDOUT` error, and `path` is the last non-empty stdout line that is an
    absolute path.
  - `nodeProblem` on win32 says to install Node and open a new terminal; its comment says the check is weak there.
  - `retiredCopies` knows the four shipped names (`web-mcp`, `ado-mcp`, `http-runner`, `agent-browser`), their
    `.exe` forms and their `.old-*` and `.tmp-*` leftovers; never `uv`.
- [ ] **Step 4:** Trim the Claude Code download paths:
  - `ensureTool` serves github tools only (uv for serena and `uv sync`; agent-browser for Codex): drop its
    release-tool branches (`steps/tools.ts:29`, `:34`, `:44`) and delete `toolAdvice`. `resolveTool`, `downloadBin`
    and `options.ts` stay as they are, for the Codex step.
  - Delete `configureAgentBrowser`.
  - `applyBin` becomes `saveSelfConfigured(plugin)`, which keeps only mcp-azure's
    `claude plugin configure --values-stdin` save.
  - `installAgentBrowser(path)` downloads nothing. With no path it only warns through `windowWorks`. On Linux, when
    `findChromeForTesting(homedir(), 'linux')` finds none, it offers `--with-deps` (runs sudo; default no) before
    `agent-browser install`.
  - In `steps/codex.ts:241-242`, keep the `io.browser` seam and the `resolveTool` check around it. Its default
    becomes a local function that runs `ensureTool('agent-browser', { binDir })` and passes the result's path to
    `installAgentBrowser`, so tests that stub `io.browser` never download or prompt.
- [ ] **Step 5:** Change `install.ts`:
  - Remove the three `applyBin` downloads (:298-301) and `configureAgentBrowser` (:344).
  - After `applyPlugins`, take each carrying plugin's `installPath` with `pluginInstallPath` (`core/plugins.ts:93`).
  - `inUse = toolsInUse(installs, platform, existsSync)`.
  - Call `installAgentBrowser` with agent-browser's `shippedToolPath` when that file exists, and with `undefined`
    otherwise.
  - For each tool in `inUse`, add the summary line "<plugin> doesn't carry its binary yet: rerun the installer once the
    release branch has this version." Its old copy stays.
  - `removeAll(retiredCopies(readdirSync(BIN_DIR), platform, inUse).map(n => join(BIN_DIR, n)))`, and list each `busy`
    file in the summary as "close Claude Code and rerun to delete".
  - Push `nodeProblem(hostNode(platform, process.env.SHELL), platform)` to `failures` once, here; the Codex step adds
    no node line.
  - Fix `HANDOFF['mcp-azure']` (:132) and the header comments of `steps/agent-browser.ts` and `steps/uv.ts`.
- [ ] **Step 6:** Run `npm run typecheck` and `npm test`, and expect a pass. If coverage rose, raise the floor at
      `scripts/test.mjs:55` and its pin at `scripts/test.test.mjs:253`.
- [ ] **Step 7: Commit.**

### Task 9: End to end on Linux with the last release's binaries

**Does:** Builds the trees locally, places the last release's real binaries in them, and starts every server the way Claude Code does, to measure that the pieces fit before the merge.
**Depends on:** Task 3, Task 5, Task 6, Task 7, Task 8
**Adds:** nothing new
**Size:** ~40

**Files:**

- Modify: `docs/features/ship-binaries-in-release/flow.md`

Where node is missing, run under `nix shell nixpkgs#nodejs`. Scratch goes in the run folder's `e2e/`, which is never
staged. No step needs a model answer, so no step needs Claude Code to be signed in.

- [ ] **Step 1:** Run `npm run build:harnesses`, `cargo build --locked --release -p web-mcp` (a glibc build, where the release ships musl: this run\n doesn't check the musl build), and
      `gh release download <latest tag> -p 'web-mcp-*' -p 'ado-mcp-*' -p 'http-runner-*' -D e2e/dist`. Replace the
      Linux web-mcp archive's binary with the branch's build (Task 6 isn't in the last release), regenerate its
      `.sha256`, then run `node scripts/place-binaries.mjs e2e/dist`. Expect exit 0 with every file listed. This
      downloads uv and agent-browser for real and checks their pins.
- [ ] **Step 2:** Send `initialize` and `tools/list` over stdio to
      `node .claude-plugin/web-mcp/libexec/run-binary.mjs web-mcp ""`, and expect five tools. Do the same for ado-mcp
      and http-runner; ado-mcp may answer with a configuration error naming `ADO_ORG_URL`, which still proves the
      binary ran.
- [ ] **Step 3:** With `WEB_MCP_AGENT_BROWSER=''`, call web-mcp's `browser` tool over stdio. Expect its answer not to
      be `browser.rs`'s missing-agent-browser text (a Chrome error is fine here); this shows it found the sibling.
      Record the text.
- [ ] **Step 4:** In an isolated `CLAUDE_CONFIG_DIR`, add the built `.claude-plugin` as a local marketplace and
      install web-mcp, mcp-azure and http-runner. Seed `settings.json` `pluginConfigs` with the old `binPath` and
      `agentBrowserPath` values pointing at nonexistent files. Run `claude mcp list --debug-file e2e/cc.log`. Expect
      web-mcp and http-runner connected, and the log to show each started through
      `<cache>/libexec/run-binary.mjs`.
- [ ] **Step 5:** headroom-trim: run `node <abs>/.claude-plugin/headroom-trim/hooks/launcher.mjs <port>` with
      `CLAUDE_PLUGIN_ROOT` set to the absolute `.claude-plugin/headroom-trim`, `CLAUDE_PLUGIN_DATA` set to
      `e2e/headroom-data`, and a free port other than 47811 (the live one). Expect `launcher.log`'s "started" line to
      name `<root>/libexec/uv`, and `/proc/<pid>/cmdline` to match. Stop that pid afterwards.
- [ ] **Step 6:** Run the branch's installer once in an isolated home with Codex selected, and expect Codex's servers
      registered with absolute paths to downloaded binaries, as today.
- [ ] **Step 7:** Record every result in flow.md under **Grounding**, _measured_. A failure goes back to the task that
      owns it.

### Task 10: Windows checks

**Does:** Hands the user three checks to run on the Windows machine and records the results: the shim starts the `.exe`, a stop leaves no orphan, and headroom-trim survives its old folder being deleted.
**Depends on:** Task 9
**Adds:** nothing new
**Size:** ~20

**Files:**

- Modify: `docs/features/ship-binaries-in-release/flow.md`

- [ ] **Step 1:** Hand the user these checks, with Task 9's `.claude-plugin/` tree (Windows files included) copied
      over and added as a local marketplace:
  - **(a)** `claude mcp list` shows web-mcp connected, and `tasklist` shows `web-mcp.exe` running under `node.exe`;
  - **(b)** start Claude Code with the built web-mcp, quit it, then `tasklist | findstr web-mcp`, expecting nothing;
  - **(c)** with headroom-trim's server running from version A's `libexec/uv.exe`, delete folder A as Claude Code's
    cleanup would, and record whether the delete fails or the server stops.
- [ ] **Step 2:** Record the results in flow.md, _measured_.
- [ ] **Step 3:** If (a) fails, or (b) leaves a `web-mcp.exe` behind, or (c) breaks the server, bring it to the user
      with options before the merge. None has a planned fix.

### Task 11: Decisions and docs

**Does:** Records the decision as ADR 0018 and updates the glossary; every doc that says the installer downloads the binaries for Claude Code is changed to say they ship with the plugin, and Codex stays installer-managed.
**Depends on:** Task 3, Task 5, Task 8
**Adds:** `docs/adr/0018-plugins-carry-their-binaries.md`
**Size:** ~200

**Files:**

- Create: `docs/adr/0018-plugins-carry-their-binaries.md`
- Modify: `docs/adr/0006-release-on-every-merge.md`
- Modify: `docs/adr/0008-python-through-installer-uv.md`
- Modify: `docs/adr/0010-release-only-distributions.md`
- Modify: `docs/adr/0012-installer-runs-its-own-copy-of-every-tool.md`
- Modify: `GLOSSARY.md`
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/components/ci.md`
- Modify: `docs/components/installer.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/mcp-azure.md`
- Modify: `docs/components/http-runner.md`
- Modify: `docs/components/headroom-trim.md`
- Modify: `tools/upstream-sync/src/sources.ts`

- [ ] **Step 1:** Write ADR 0018, "Plugins carry their binaries", from [adr-0018-draft.md](adr-0018-draft.md). Recheck
      its number against `docs/adr/` on origin/main. Add one status line to each of ADRs 0006, 0008, 0010 and 0012:
      "Amended by ADR 0018: <what>", or for 0012, "Superseded on Claude Code for the shipped tools by ADR 0018".
- [ ] **Step 2:** Apply [glossary-draft.md](glossary-draft.md) to `GLOSSARY.md`: **Shipped tool**, **Launch shim**
      and **Our copy**. Fix **Tool** (:86-89).
- [ ] **Step 3:** In `AGENTS.md`:
  - Its line that the harness-compiler workspace has its own `npm test` suite: it has only `typecheck`; its tests run
    from `scripts/test.mjs`.
  - "Versions and releases": the `release` branch carries the binaries in the Claude packages' `libexec/`; a local
    build has only the shim; Codex still gets its binaries from the installer.
  - The web-mcp and mcp-azure bullets: replace "the installer downloads it and sets `binPath`" (on Claude Code).
  - The headroom-trim bullet: the uv lookup order.
  - The pin syncs' `scan: false`: say why (they are binaries, not skills), and that a bump must check the license file.
  - "Multiple agents": the `${plugin.root}` token.
- [ ] **Step 4:** In `README.md`: :75, no rerun for new binaries on Claude Code (Codex still needs one); :83, Node on
      PATH runs the servers too. The Codex lines (:38-41, :49-51) stay.
- [ ] **Step 5:** Update the component docs listed above, using the lines in [plan-grounding.md](plan-grounding.md)
      (the "FIXTURES/CONFIG/DOCS" part of each slice; its old names are superseded as its note says). Update the sync
      PR bodies at `sources.ts:87,105` too: name the plugin that carries the tool, and ask for a check of its
      `LICENSE-*` file.
- [ ] **Step 6:** Run `treefmt` on the changed files, then `npm run build:harnesses` and `npm test`, and expect a pass.
- [ ] **Step 7: Commit.**
