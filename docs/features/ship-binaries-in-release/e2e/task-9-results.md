# Task 9 results: end to end on Linux (measured 2026-12-01, branch ship-binaries-in-release at e3fe1131)

Every path below is under the worktree root unless absolute. Scratch is in `docs/features/ship-binaries-in-release/e2e/`
(1.4 GB; it holds a nested scratch git repo `mkt-git/`, so never `git add` the folder). `git status --short` after the
run: only `?? docs/features/ship-binaries-in-release/`; no tracked file changed, nothing committed in the project.

| Step                    | Result                                                                      | One line                                                                                                                                         |
| ----------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 build + place         | PASS                                                                        | build exit 0, cargo exit 0, placement exit 0 with all 10 files listed; uv and agent-browser pins matched                                         |
| 2 stdio via shim        | PASS                                                                        | web-mcp 5 tools, http-runner 2 tools, ado-mcp exits 1 with "ADO_ORG_URL is not set"                                                              |
| 3 sibling agent-browser | PASS (second attempt)                                                       | with a Chrome stand-in, the answer is agent-browser's own error, not the missing-agent-browser text                                              |
| 4 Claude Code           | PASS (with a deviation)                                                     | web-mcp and http-runner connected through `<cache>/libexec/run-binary.mjs` from a git-sourced marketplace; the old `binPath` values were ignored |
| 5 headroom-trim         | PASS                                                                        | "started" names `<root>/libexec/uv`, and `/proc/<pid>/cmdline` and `exe` match; the pid was stopped                                              |
| 6 installer, Codex      | PASS on a v0.6.69-stamped copy; FAIL as written (not caused by this branch) | the branch's own copy is 0.6.0 and asks for v0.6.0 assets, which have no http-runner                                                             |

## Step 1: build and place

- `nix develop -c npm run build:harnesses`: **exit 0**. The last line was `Updated both native distributions and repository marketplaces.`
  After the build, each of `.claude-plugin/{web-mcp,mcp-azure,http-runner}/libexec/` held only `run-binary.mjs` (1280 B).
  `.claude-plugin/headroom-trim/libexec/` did not exist yet.
- `nix develop -c cargo build --locked --release -p web-mcp`: **exit 0**, `Finished release profile [optimized] target(s) in 8m 47s`.
  This is a glibc build. The musl build was not checked.
- `gh release download v0.6.69 -p 'web-mcp-*' -p 'ado-mcp-*' -p 'http-runner-*' -D e2e/dist`: **exit 0**, 12 files (6 archives and 6 `.sha256`).
- The Linux web-mcp archive held a single member, `web-mcp`, at the top level (`runner/runner 22251144`). I repacked it
  with `target/release/web-mcp` as `web-mcp` at the top level and regenerated the sidecar:
  `509577056091bf1ebfb8942cfb911156875ae3472cfc7fd5df354bd08911fdad  web-mcp-x86_64-unknown-linux-musl.tar.gz`
  (two spaces, as in the original sidecar). The original archive is saved as `e2e/web-mcp-linux-release-original.tar.gz`.
- `nix develop -c node scripts/place-binaries.mjs docs/features/ship-binaries-in-release/e2e/dist`: **exit 0**, verbatim:
  ```
  .claude-plugin/web-mcp/libexec/web-mcp.exe
  .claude-plugin/web-mcp/libexec/web-mcp
  .claude-plugin/mcp-azure/libexec/ado-mcp.exe
  .claude-plugin/mcp-azure/libexec/ado-mcp
  .claude-plugin/http-runner/libexec/http-runner.exe
  .claude-plugin/http-runner/libexec/http-runner
  .claude-plugin/web-mcp/libexec/agent-browser.exe
  .claude-plugin/web-mcp/libexec/agent-browser
  .claude-plugin/headroom-trim/libexec/uv.exe
  .claude-plugin/headroom-trim/libexec/uv
  ```
- Sanity checks:
  - `cmp target/release/web-mcp .claude-plugin/web-mcp/libexec/web-mcp` found them identical.
  - `libexec/uv --version` printed `uv 0.13.10 (x86_64-unknown-linux-musl)`, and `libexec/agent-browser --version` printed `agent-browser 0.45.0`.
  - The `.exe` files start with `MZ`.
  - The Linux files are mode 755 and the `.exe` files 644.
- **PASS.** Owner if it breaks: Task 3.

## Step 2: initialize and tools/list over stdio through the shim

Script: `e2e/step2.sh`, run with `nix shell nixpkgs#nodejs -c bash …`. The client is `e2e/mcp-client.mjs`. Log: `e2e/step2.log`.

- `node .claude-plugin/web-mcp/libexec/run-binary.mjs web-mcp ""`:
  - `serverInfo {"name":"web-mcp","version":"0.6.0"}`
  - `tools/list: 5 tools: browser, fetch, lookup, rows, search`
  - Child exit `{"code":0}` after stdin closed.
- `node .claude-plugin/http-runner/libexec/run-binary.mjs http-runner ""`:
  - `serverInfo {"name":"http-runner","version":"0.6.69"}`
  - `tools/list: 2 tools: generate, run`
  - Child exit 0.
- `node .claude-plugin/mcp-azure/libexec/run-binary.mjs ado-mcp ""`:
  - `stderr: Error: ADO_ORG_URL is not set: configure it with /plugin configure mcp-azure`
  - Child exit `{"code":1}`. The shim passed the exit code through.
- **PASS** (all as the plan expects).

## Step 3: browser tool with `WEB_MCP_AGENT_BROWSER=''`

The environment was isolated with `env -i`:

- PATH held only node's nix-store bin, so there was no agent-browser and no browser on PATH.
- `HOME=e2e/home3`, `WEB_MCP_SEARCH_DIR=e2e/search3`, `WEB_MCP_PROJECT_DIR=e2e/proj3`.
- The call was `tools/call browser {"session":"e2e","action":"snapshot"}`.

The two runs:

- **Attempt 1** (`e2e/step3.sh`, `e2e/step3.log`). The answer was
  `no browser for search: set WEB_MCP_CHROME, rerun the installer (it runs `agent-browser install`), or install Helium or Chromium`.
  It is not the missing-agent-browser text, but it proves nothing about the sibling: `profile.rs:423` raises it before
  agent-browser is started.
- **Attempt 2** (`e2e/step3b.sh`, `e2e/step3b.log`) added `WEB_MCP_CHROME=/run/current-system/sw/bin/true` as a Chrome stand-in, so web-mcp gets as far as running agent-browser. Verbatim answer:
  ```
  Session name 'web-mcp-968567-window' is too long. Socket path would be 176 bytes (max 103).
  Use a shorter session name or set AGENT_BROWSER_SOCKET_DIR to a shorter path.
  ```
  - This is agent-browser's own error.
  - The only agent-browser this process could reach is the sibling: PATH held none, and the override was empty.
  - `e2e/home3/.agent-browser/` was created, which is that agent-browser writing to the HOME it was given.
  - The sampler (`e2e/step3-ps.log`) didn't catch the process, because it exited too quickly.
- **PASS.** Surprising: the socket path is too long only because of the deep scratch HOME. With a normal HOME it would
  get as far as the Chrome launch. The cookie extension was downloaded from its pinned GitHub release URL into `e2e/search3/extensions/`.

## Step 4: Claude Code in an isolated `CLAUDE_CONFIG_DIR`

`claude` 2.1.332. No sign-in was needed for `plugin marketplace add`, `plugin install` or `mcp list`. The debug log
showed `[claudeai-mcp] Disabled: API-key auth precedence active`. `--debug-file` is a global option: the form
`claude mcp list --debug-file …` fails with `error: unknown option '--debug-file'`, so I ran `claude --debug-file <log> mcp list`.

**4a: directory marketplace, as the plan wrote it** (`e2e/cc-config`)

- Setup:
  - `claude plugin marketplace add <worktree root>`: exit 0, source `{"source":"directory"}`.
  - The three installs: exit 0 each.
  - Install notes: "2 userConfig options not yet set" for web-mcp, 1 for http-runner, and "3 … (2 required)" for mcp-azure.
  - I seeded `pluginConfigs.<id>.options.binPath` (and `agentBrowserPath` for web-mcp) with `/nonexistent/e2e/.claude/bin/...`. This is the same shape as the real settings.json (`options.binPath`).
- Run 1, `claude --debug-file e2e/cc-no-node-on-path.log mcp list` from the session shell, which has no node:
  `plugin:web-mcp:web: node …/run-binary.mjs web-mcp  - ✘ Failed to connect — ENOENT: Executable not found in $PATH: "stdio"`.
  http-runner failed the same way.
  - This is a real-world note: with no `node` on PATH, Claude Code's error names `"stdio"` and not `node`.
  - This is the case Task 8's `nodeProblem` line exists for.
- Run 2, the same command under `nix shell nixpkgs#nodejs -c …`: **exit 0**, both `✔ Connected`.
  - The command shown was `node <worktree>/.claude-plugin/web-mcp/libexec/run-binary.mjs web-mcp` (the empty override arg shows as a double space).
  - A directory-source marketplace runs plugins from the **source folder**, not the cache, even though
    `installed_plugins.json` lists `installPath` in the cache. Log: `e2e/cc-directory-source.log`.

**4b: git-sourced marketplace, which is what the release branch is** (`e2e/cc-config-git`, `e2e/step4git.sh`)

This variant is a deviation from the plan, needed to reach the cache path.

- The scratch repo:
  - I made `e2e/mkt-git`, a scratch git repo on branch `release` holding a copy of the built and placed `.claude-plugin/`.
  - The commit was `--no-verify` and lives only in that nested repo.
- How the CLI was made to clone it:
  - The CLI accepts only `owner/repo`, `https://…` or `./path`.
  - `file://` is rejected. `http://` dumb transport fails with `dumb http transport does not support shallow capabilities`.
  - `git://` is rejected by the CLI, and when rewritten to it the clone fails with `fatal: transport 'git' not allowed`.
  - What worked: `claude plugin marketplace add https://e2e.invalid/mkt.git`, with a process-scoped git rewrite (`GIT_CONFIG_*`: `url.file://<e2e>/mkt-git.insteadOf=https://e2e.invalid/mkt.git`). Output: `Clone complete, validating marketplace… ✔ Successfully added marketplace`.
- Setup:
  - The three installs: exit 0.
  - I seeded the same old `binPath`/`agentBrowserPath` values.
- `nix shell nixpkgs#nodejs -c bash e2e/step4git.sh list`, that is `claude --debug-file e2e/cc.log mcp list`. **exit 0**, verbatim:
  ```
  plugin:web-mcp:web: node <e2e>/cc-config-git/plugins/cache/dead-claude-skills/web-mcp/0.6.0/libexec/run-binary.mjs web-mcp  - ✔ Connected
  plugin:http-runner:http: node <e2e>/cc-config-git/plugins/cache/dead-claude-skills/http-runner/0.6.0/libexec/run-binary.mjs http-runner  - ✔ Connected
  ```
- What `e2e/cc.log` shows:
  - `MCP server "plugin:http-runner:http": Successfully connected (transport: stdio) in 45ms`, serverVersion http-runner 0.6.69.
  - `MCP server "plugin:web-mcp:web": Successfully connected (transport: stdio) in 50ms`, serverVersion web-mcp 0.6.0, which is the branch build.
  - Both `MCP server process exited cleanly` after the SIGINT.
  - `Plugin MCP server error - generic-error: Plugin option "ado_org_url" isn't set`: Claude Code doesn't start mcp-azure at all while its required option is unset, so it isn't listed.
  - The log itself doesn't print the spawned command. The `<cache>/libexec/run-binary.mjs` path comes from `mcp list`'s own output line.
- The git round trip kept the exec bit: the cache's `web-mcp`, `agent-browser`, `http-runner` and `ado-mcp` are `-rwxr-xr-x`, the `.exe` files `-rw-r--r--`.
- **PASS** for the expectation:
  - Connected, started through `<cache>/libexec/run-binary.mjs`.
  - The seeded `binPath` was not used, because the override arg was empty.
- Caveat: 4a shows a directory marketplace (`--plugin-dir`/local checkout) runs from the source folder instead.

## Step 5: headroom-trim launcher

The plan names `hooks/launcher.mjs`, but that file is only a module with no entry. Running it
(`bash e2e/step5.sh launcher`) exits 0 and does nothing: no `launcher.log` was written. The hook's real entry is
`hooks/launch.mjs` (hooks.json runs `node ${CLAUDE_PLUGIN_ROOT}/hooks/launch.mjs 47811`), so I ran that.

- Command: `CLAUDE_PLUGIN_ROOT=<abs>/.claude-plugin/headroom-trim CLAUDE_PLUGIN_DATA=<e2e>/headroom-data CLAUDE_CONFIG_DIR=<e2e>/cc-config node <root>/hooks/launch.mjs 47897`.
  Port 47897 was checked free first. Nothing listened on 47811 either; it was not touched.
- **exit 0**. The `launcher.log` line, verbatim:
  `2026-12-01T14:37:36.588Z started /home/deadmade/projects/dead-claude-skills/.claude/worktrees/ship-binaries-in-release/.claude-plugin/headroom-trim/libexec/uv pid 973152 (0.6.0, server.log has its output)`
- `/proc/973152/cmdline`: `<root>/libexec/uv run --locked --project <root>/server python <root>/server/server.py --port 47897 --data <e2e>/headroom-data --lock-hash cda07161… --version 0.6.0`.
  `/proc/973152/exe` is `<root>/libexec/uv`.
- `curl http://127.0.0.1:47897/health` → `{"ok": true, "lock": "cda07161…", "version": "0.6.0"}`. The child was `<e2e>/headroom-data/venv/bin/python …` (pid 973275).
- Stop: `kill -TERM 973152` stopped uv 973152 and python 973275 within 5 s. Nothing listened on 47897 afterwards.
- **PASS.** Surprising: the shipped uv 0.13.10 didn't reuse the user's uv cache for five wheels. `server.log` shows
  `Downloading ast-grep-cli (8.3MiB) … litellm (26.6MiB) … pydantic-core (2.1MiB) … botocore (15.4MiB) … headroom-ai (15.2MiB)`
  from PyPI, about 68 MB, into the shared `~/.cache/uv`. The first session start after the switch to the shipped uv may
  therefore take a download (it reused CPython 3.13.18 from `~/.local/share/uv/python`). That PyPI download went past
  the "GitHub releases only" rule; it is the launcher's own `uv run --locked`, which the step can't avoid.

## Step 6: the branch's installer, Codex only, isolated home

Safety review before running:

- `install.ts` with `--agents=codex` runs `applyCodex()` and exits before any Claude Code step: no `claude` call and no `hostNode`.
- `applyCodex` writes only under `CODEX_HOME`, plus `tmpdir()` for download staging and `homedir()` for `agent-browser install`.
- So the run used `env -i` with HOME, USERPROFILE, CODEX_HOME, CLAUDE_CONFIG_DIR, `XDG_*` and TMPDIR all under `e2e/home6*` (`e2e/run6.sh`).

Further measures:

- **npx was kept off PATH.** PATH was `e2e/bin6` (node only), `/run/current-system/sw/bin` and `/run/wrappers/bin`.
  Without that, `newerInstaller` sees latest v0.6.69 > the branch's 0.6.0 and hands over to the released installer via npx.
- **The Chrome download was blocked.** `HTTPS_PROXY=http://127.0.0.1:9` blocks `agent-browser install`'s Chrome for Testing download, which is not a GitHub release; Node's fetch ignores the proxy, since there is no `NODE_USE_ENV_PROXY`.
- **The prompts were driven deliberately through a pty** (`e2e/pty-drive.py`, steps in `e2e/steps6.json`):
  - It picked mcp-azure and http-runner (Integrations) and web-mcp (Tools), then Apply.
  - It answered `y` to `Download agent-browser 0.45.0 (upstream's release binary) to <CODEX_HOME>/dead-agent-skills/bin/agent-browser?`.
  - It answered `n` to `Also install the browser system packages (agent-browser install --with-deps, runs sudo)?`.
- The real `~/.codex` was not touched: its mtime of 15:19 is before the first run at 15:24.

**Run A: the branch as it is** (`bash e2e/run6.sh step6-runA.log steps6.json`). **exit 1**. The summary, verbatim:

```
agent-browser: installed 0.45.0 at <e2e>/home6/.codex/dead-agent-skills/bin/agent-browser
ERROR: agent-browser: `<e2e>/home6/.codex/dead-agent-skills/bin/agent-browser install` failed (exit 1)
ERROR: Codex: no release at https://github.com/deadmade/dead-agent-skills/releases/download/v0.6.0/http-runner-x86_64-unknown-linux-musl.tar.gz yet
```

- `config.toml` got `dead-skills` (the context7 url) and `web-mcp` with `command = "<e2e>/home6/.codex/dead-agent-skills/bin/0.6.0/web-mcp"` and
  `WEB_MCP_AGENT_BROWSER = "<e2e>/home6/.codex/dead-agent-skills/bin/agent-browser"`.
- http-runner and mcp-azure were not registered.
- Cause: the branch's `package.json` is 0.6.0, because main lags the tags, and the v0.6.0 release has no http-runner or ado-mcp assets.
- This is pre-existing behaviour of a local checkout, the same on `main`, and not owned by a task of this plan.
- The agent-browser install failure is my proxy block (`Failed to fetch version info: … googlechromelabs.github.io … Connection refused`), not a defect.

**Run B: a copy stamped as the release** (`e2e/pkg669/`: `tools/installer`, `.agents`, `plugins/catalog.json` and
`package.json` with `"version": "0.6.69"`, which is what the release's installer.tgz carries; `bash e2e/run6b.sh step6-runB.log steps6.json`). **exit 1**, only because of the blocked browser download. Summary, verbatim:

```
agent-browser: installed 0.45.0 at <e2e>/home6b/.codex/dead-agent-skills/bin/agent-browser
Codex: dead-skills, web-mcp, mcp-azure, http-runner configured at v0.6.69; restart Codex to load changes
ERROR: agent-browser: `<e2e>/home6b/.codex/dead-agent-skills/bin/agent-browser install` failed (exit 1)
```

`e2e/home6b/.codex/config.toml`:

```
[mcp_servers.dead-agent-skills-web-mcp]
command = "<e2e>/home6b/.codex/dead-agent-skills/bin/0.6.69/web-mcp"
[mcp_servers.dead-agent-skills-web-mcp.env]
WEB_MCP_AGENT_BROWSER = "<e2e>/home6b/.codex/dead-agent-skills/bin/agent-browser"
[mcp_servers.dead-agent-skills-http-runner]
command = "<e2e>/home6b/.codex/dead-agent-skills/bin/0.6.69/http-runner"
[mcp_servers.dead-agent-skills-mcp-azure]
env_vars = ["ADO_ORG_URL","ADO_PAT","ADO_PROJECT_DIR"]
command = "<e2e>/home6b/.codex/dead-agent-skills/bin/0.6.69/ado-mcp"
```

The files are `bin/0.6.69/{web-mcp 22M, http-runner 9.6M, ado-mcp 12M}` and `bin/agent-browser 23M`.

**Verdict:** PASS on run B. Codex's servers are registered with absolute paths to downloaded binaries, as before.
agent-browser now comes from `ensureTool` into `<CODEX_HOME>/dead-agent-skills/bin/`. As written, the step FAILs
on a local checkout because of the version lag (run A). That failure is not caused by this branch.

## Extra: sizes of placed files (GitHub: 50 MiB = 52,428,800 B warns, 100 MiB = 104,857,600 B refuses)

| File                                                                            |           Bytes |       MiB | vs 50 MiB warn |  gzip -6 bytes |
| ------------------------------------------------------------------------------- | --------------: | --------: | -------------- | -------------: |
| headroom-trim/libexec/uv                                                        |      44,788,240 |      42.7 | under (85%)    |     18,746,469 |
| headroom-trim/libexec/uv.exe                                                    |      32,770,864 |      31.3 | under          |     15,302,755 |
| web-mcp/libexec/web-mcp.exe                                                     |      23,172,608 |      22.1 | under          |      9,164,652 |
| web-mcp/libexec/agent-browser                                                   |      22,935,512 |      21.9 | under          |      9,919,391 |
| web-mcp/libexec/agent-browser.exe                                               |      22,651,904 |      21.6 | under          |      9,787,058 |
| web-mcp/libexec/web-mcp (branch glibc build; v0.6.69's musl one was 22,251,144) |      22,218,536 |      21.2 | under          |      9,211,676 |
| mcp-azure/libexec/ado-mcp.exe                                                   |      12,190,208 |      11.6 | under          |      4,483,728 |
| mcp-azure/libexec/ado-mcp                                                       |      11,625,224 |      11.1 | under          |      4,720,786 |
| http-runner/libexec/http-runner.exe                                             |      10,217,472 |       9.7 | under          |      4,069,412 |
| http-runner/libexec/http-runner                                                 |       9,578,472 |       9.1 | under          |      4,145,677 |
| 3 × run-binary.mjs                                                              |       3 × 1,280 |       0.0 | —              |        3 × 662 |
| **All libexec/ files**                                                          | **212,152,880** | **202.3** | —              | **89,553,590** |

- No file reaches the 50 MiB warning. The largest is uv for Linux, at 42.7 MiB (85% of the warning).
- A uv pin bump that grows it by about 7 MiB would start the push warnings.
- In git, the committed scratch tree (`e2e/mkt-git/.git/objects`, loose objects, the whole `.claude-plugin/`) is 123 MB.
- Each release whose Rust binaries change adds about 36 MB of compressed blobs for web-mcp, ado-mcp and http-runner on two platforms.
- uv and agent-browser blobs repeat only when their pins move, since git deduplicates identical content.

## Processes started, each stopped

- cargo build (background task bc3adfuaw): exited 0 by itself.
- MCP servers from Steps 2 and 3:
  - Step 2: shim pids 966728, 966944 and 967305.
  - Step 3: two web-mcp runs, pids 968059 and 968558.
  - All exited when stdin closed (ado-mcp exited 1 on its own).
- `claude mcp list` servers, three runs: Claude Code sent SIGINT, and the log says `MCP server process exited cleanly`.
- Installer runs (explore ×2, run A, run B) under the pty driver: all exited, codes 0, 0, 1 and 1.
- agent-browser process sampler (background task bzzl9ldzh): finished on its own.
- `python3 -m http.server 47893` (pid 971667): killed. `pgrep` found it gone, and nothing listens on 47893.
- `git daemon` on 127.0.0.1:47894 (background task boz8fg1pl): SIGTERM, exit 143. No process matches `port=47894`, and nothing listens there.
- headroom-trim uv 973152 and its python 973275: SIGTERM to 973152; both are gone and nothing listens on 47897.
- Final sweep: `ps` found no process whose args contain the e2e folder or the worktree's `.claude-plugin`, no
  agent-browser process, and none of the ports 47893, 47894 or 47897 open.

## Not checked

- The musl build of the branch's web-mcp (glibc only here).
- A real browser launch through the shipped agent-browser: the Chrome download was blocked on purpose, and Step 3
  stopped at agent-browser's socket-length error.
- mcp-azure connecting in Claude Code, because it needs `ado_org_url` and `ado_pat`.
- Claude Code's exact spawn argv: its debug log doesn't print it, so the path shown comes from `mcp list`'s own output.
- Windows (Task 10).
- `agent-browser install`'s browser download in the installer.
- The installer's Claude Code side, which wasn't part of this step.
