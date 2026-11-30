**Source check (2026-11-30, three independent checkers):** 36 [source] claims confirmed (some with caveats), 0 not
supported, 0 couldn't open; 6 corrected below (rust-analyzer's lookup order, NixOS scope, "hit" → "can hit", Codex npm source, home-manager claims
limited to `programs.claude-code`). Uncited [inferred] lines are marked as such.

**Gaps:** no postmortem found on corporate proxies or git bloat from committed binaries (evidence below is indirect). Zed: only API signatures read, so its integrity practice is unverified. mason.nvim, rustup, gh and winget not researched. GitHub's docs opened cover REST limits only, not release-asset downloads. Not stated in any doc: whether a SessionStart hook finishes before a stdio MCP server spawns; Claude Code's default MCP startup timeout (30 s comes from a blog); a Codex plugin-root variable for MCP configs.

## Constraints from the docs

- Auto-update copies a new cache dir only when the computed version changes (git SHA if `version` is omitted); no install step runs, except Node dependencies (lockfile, registry packages, no scripts, 60 s, package manager from PATH). [Versions](https://code.claude.com/docs/en/plugins/loading.md#versions-and-updates), [Node deps](https://code.claude.com/docs/en/plugins/loading.md#nodejs-package-dependencies)
- `${CLAUDE_PLUGIN_DATA}` survives updates; `${CLAUDE_PLUGIN_ROOT}` changes per version; both substitute in MCP `command`, `args`, `env`. [Variables](https://code.claude.com/docs/en/plugins/manifest-reference.md#environment-variables)
- Plugin sources include `archive` (https zip, `sha256` mismatch refused) and `command` (re-runs each session; admins can disable). [archive](https://code.claude.com/docs/en/plugins/marketplace-reference.md#archive-plugin-source), [command](https://code.claude.com/docs/en/plugins/marketplace-reference.md#command-plugin-source)
- Codex: stdio `startup_timeout_sec` defaults to 10 s. [MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) Plugin hooks get `PLUGIN_ROOT`/`PLUGIN_DATA` but are skipped until the user trusts them. [Hooks](https://developers.openai.com/plugins/build/plugins#bundled-mcp-servers-and-lifecycle-hooks) One report: plugin `.mcp.json` relative paths resolve against the process cwd. [#22842](https://github.com/openai/codex/issues/22842)
- Unauthenticated GitHub REST: 60 requests/hour per IP. [Limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#primary-rate-limit-for-unauthenticated-users)

## 1. Binary ships inside the versioned package

**Shape:** per-platform package carries the binary; the host picks it. rust-analyzer's VS Code extension tries `server.path`, then a rustup toolchain override, then PATH (dev builds only), and finally the bundled `server/rust-analyzer(.exe)` ([bootstrap.ts](https://raw.githubusercontent.com/rust-lang/rust-analyzer/master/editors/code/src/bootstrap.ts)); `vsce --target` builds the per-platform VSIX ([docs](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#platform-specific-extensions)).
**Good at:** version match by construction, no runtime network. [inferred]
**Costs:** on NixOS rust-analyzer copies the binary and patchelfs it through `nix-build` ([bootstrap.ts](https://raw.githubusercontent.com/rust-lang/rust-analyzer/master/editors/code/src/bootstrap.ts)). Here the binary would sit in the `release` branch: marketplace clones time out at 120 s by default ([troubleshooting](https://code.claude.com/docs/en/plugins/troubleshooting.md#git-clone-timed-out-after-120s)) and LFS files arrive as pointers ([docs](https://code.claude.com/docs/en/plugins/host-marketplace.md#keep-plugin-files-out-of-git-lfs)). [source]
**Bad fit:** a release per merge makes history grow with every binary. [inferred]

## 2. Lazy fetch into a data dir, pinned by the plugin

**Shape:** a hook or launcher compares a pinned version/hash with `${CLAUDE_PLUGIN_DATA}` and downloads on a miss; Claude's docs show this for npm ([components](https://code.claude.com/docs/en/plugins/components.md#install-dependencies-into-the-data-directory)). esbuild keeps a sha256 table in `package.json`, requires `--version` to equal the package version, and offers `ESBUILD_BINARY_PATH` ([node-install.ts](https://raw.githubusercontent.com/evanw/esbuild/main/lib/npm/node-install.ts)).
**Good at:** works with git auto-update; no new publishing channel. [inferred]
**Costs:** first-run latency against 30 s ([blog](https://contextbolt.com/blog/claude-code-mcp-failed-to-connect/)) and 10 s timeouts. [source] Windows needs tricks to replace a running exe ([self-replace](https://raw.githubusercontent.com/mitsuhiko/self-replace/main/README.md)), and Claude Code kills a Windows server's process tree 300 ms after closing stdin ([MCP](https://code.claude.com/docs/en/mcp.md#how-claude-code-stops-a-stdio-server)). esbuild comments that antivirus makes cleanup fail with EBUSY; Claude Code's own cache move can fail while "a scanner" reads files ([troubleshooting](https://code.claude.com/docs/en/plugins/troubleshooting.md)). Zed's `download_file` has no hash parameter ([docs.rs](https://docs.rs/zed_extension_api/latest/zed_extension_api/fn.download_file.html)).
**Bad fit:** Codex before hooks are trusted [source]; networks that block GitHub; on NixOS, dynamically linked upstream binaries unless patched or nix-ld (all four Linux downloads here are musl builds, `tools/installer/assets/tools.json:4,30,47`, so this applies to Chrome for Testing, not to them) ([blog](https://blog.kaorubb.org/en/posts/nixos-fix-could-not-start-dynamically-linked-executable/)). [inferred]

## 3. A package manager owns fetch and integrity

**Shape:** per-platform npm packages as `optionalDependencies` (esbuild's primary path, [node-install.ts](https://raw.githubusercontent.com/evanw/esbuild/main/lib/npm/node-install.ts)); Claude Code's cache-time dependency install would fetch them for a git-sourced plugin. Scoop's bucket CI bumps url and hash, but the user still runs `scoop update` ([wiki](https://github.com/ScoopInstaller/Scoop/wiki/App-Manifest-Autoupdate)). uv updates itself only when standalone-installed; package-manager copies update through the manager ([blog](https://pydevtools.com/handbook/how-to/how-to-upgrade-uv/)).
**Good at:** the lockfile pins version and integrity; no custom downloader. [inferred]
**Costs:** needs npm on PATH and a reachable registry [source]; `npx`/`uvx` first runs can exceed the startup timeout ([blog](https://contextbolt.com/blog/claude-code-mcp-failed-to-connect/)). [source] Claude's docs do not say it filters optional dependencies by platform. [inferred]
**Bad fit:** Codex: it documents an `npm` plugin source (downloaded without lifecycle scripts, [plugins](https://developers.openai.com/plugins/build/plugins)) but no install of that package's dependencies. [inferred]

## 4. Declarative Nix

**Shape:** home-manager's `programs.claude-code` and `programs.codex` accept plugins and marketplaces as packages or fetchers; `mutableSettings` leaves marketplace timestamps and auto-update flags to the app ([claude-code](https://home-manager.dev/manual/unstable/options/home-manager/programs/claude-code.html), [codex](https://nix-community.github.io/home-manager/options/home-manager/programs/codex.html)).
**Good at:** Nix-built binaries avoid the dynamic-linker failure; one flake pin gives lockstep. [inferred]
(`mutableSettings` keeping auto-update flags is confirmed for `programs.claude-code` only.)
**Costs:** MCP values land in the world-readable store [source, `programs.claude-code` page; the codex page doesn't say]; a Nix-pinned plugin trades away git auto-update. [inferred]
**Bad fit:** Windows and the work machine. [inferred]

## Reading across

No source covers all three machine classes; approach 4 fits NixOS, 2 or 3 the others. [inferred]
