Note (2026-12-01): the names below predate plan review round 1. `bin/run.mjs` is now `libexec/run-binary.mjs` (built from `tools/harness-compiler/src/runtime/run-binary.mjs`), `binPath`/`agentBrowserPath` are now `binOverride`/`agentBrowserOverride`, and Codex is out of scope: ignore its slices except where the plan keeps Codex working. The line numbers still hold on origin/main a68d5555.

{
"summary": "Map every file, symbol, test and fixture the ship-binaries plan must touch on origin/main",
"agentCount": 6,
"logs": [],
"result": {
"maps": [
{
"key": "release",
"report": "**Slice: release pipeline and repo checks.** Paths are relative to `…/scratchpad/ground`.

## 1. FILES

- **`.github/workflows/release.yml`**
  - In `publish`, insert one step between "Pack the installer" (134-138) and "Native distributions" (141-142): `node scripts/place-binaries.mjs dist`.
    - It must come after `npm pack` (prepack builds the trees), or `installer.tgz` would carry ~100 MB of binaries.
    - It needs no token. Use `fetch` in the script: `gh` would need `GH_TOKEN`, which only the Publish step has.
  - The notes at 158-164 must change. They say the installer "installs this release's binaries" and "the installer downloads yours/it" for `web-mcp-*`, `ado-mcp-*` and `http-runner-*`. Reword that the plugins on `release` carry the binaries. Also fix the header comment (3-9) and the artifact comment (122).
  - `paths` (13-26): add the exact files `scripts/place-binaries.mjs` and `scripts/run-binary.mjs`. A change to either must release; the shim ships inside the release distribution. Don't use a glob such as `scripts/place-binaries*`, which would also match the test. `tools/installer/assets/codex-run.mjs` already triggers via `tools/**`.
  - `release-branch` (170-205) and the `native.tar` artifact (141-148) need no change. Only `bin/` files are added to the trees before the tar.
- **`.github/workflows/crates-build.yml`**: no change. Archives are `<crate>-<target>.zip|tar.gz` plus `.sha256`, flat inside (7z at 70, `tar -C … $CRATE` at 72). The artifact is `${crate}-${target}` (79). `download-artifact` with `merge-multiple` (123-126) puts them flat in `dist/`.
- **`scripts/place-binaries.mjs` (new)**
  - Reuse `resolveTool(name, platform, arch, version)` and `TOOLS` from `tools/installer/core/tools.ts:51,43`. For `release` tools it gives the `dist/` file name (63), and for `github` tools the url, `digest`, `exe` and `raw` (67-77).
  - Reuse `sha256Of` and `sha256Matches` from `tools/installer/core/binaries.ts:32,35`.
  - Iterate `Object.keys(TOOLS.targets)` (`win32-x64`, `linux-x64`).
  - The destination name is `name` on linux and `name.exe` on win32 (`exeName`, `tools.ts:47`; `toolPath` at 99 also exists).
  - Copy `scripts/run-binary.mjs` to `bin/run.mjs`.
- **`scripts/run-binary.mjs` (new)**: the shim. It spawns with stdio inherited and passes the exit code back.
- **`tools/installer/assets/tools.json`** and **`tools/installer/core/tools.ts`**
  - `GithubTool` (`tools.ts:15-22`) has no `plugin` field, only `ReleaseTool` does (8-12). Add `plugin?: string` for uv (`headroom-trim`) and agent-browser (`web-mcp`).
  - The release-tool `key: "binPath"` (json 10, 15, 20) goes stale after the rename to `binOverride`.
- **Packaging**: `package.json` needs no change. `files` (21-28) already ships `tools/installer/assets/`, so `codex-run.mjs` is included and `scripts/` stays out. `scripts/ci-changes.mjs` and `scripts/check-repo.mjs` need no change (see tests and gotchas).

## 2. TESTS

**Pinned by existing tests**

- `scripts/repo-scripts.test.mjs:55-110` "releases require plugin/tool changes or shared build inputs".
  - It lists the paths that must trigger (67-86) and the ones that must not (87-99).
  - Add the two new scripts to the first list. Keep `place-binaries.test.mjs` and `scripts/ci-changes.mjs` untriggering.
- `scripts/repo-scripts.test.mjs:34-40` pins `git add -f \\.claude-plugin \\.agents\\/plugins` and `HEAD:refs/heads/release`. Leave those lines alone.
- `scripts/repo-facts.test.mjs:20-30` requires every `setup-node` step to use `node-version-file: package.json`.
- `tools/installer/core/tools.test.ts:100-113` pins crates-build.yml text:
  - the matrix `target: X, archive: Y`;
  - `"$RUNNER_TEMP/dist/$name.${archive}"`;
  - `name=$CRATE-$TARGET`;
  - `sha256sum "$f" > "$f.sha256"`.
- Tests that break through the `binPath` rename in `tools.json` (installer slice):
  - `tools.test.ts:87` (`key: 'binPath'`);
  - `tools.test.ts:115-123` (`userConfig[r.key]`).
- `tools/upstream-sync/src/application.test.mjs:195-240` writes `tools.json` through `syncPin` (`context.ts:100`). It keeps unknown fields, so adding `plugin` is safe.

**New tests**

- `scripts/place-binaries.test.mjs` and `scripts/run-binary.test.mjs` are picked up by the node suite's glob `{scripts,tools}/**/*.test.{ts,mjs}` (`scripts/test.mjs:13`). Only `npm test`, `node scripts/test.mjs node` and `test.yml` run it, on ubuntu and windows.
- `layoutProblems` (`test.mjs:41`, run by check-repo) fails any test no suite runs.
- Fixtures go in `scripts/fixtures/` (it exists, with `ci-pr122-paths.json`).
- Beyond the unit tests, add a repo test over the real `tools.json` and `plugins/catalog.json`:
  - every tool's `plugin` exists in the catalog;
  - uv's plugin has the `claude-code` target.

## 3. FIXTURES/CONFIG/DOCS

- `docs/components/ci.md:26-32` "How a release is built": add the placement step, and fix "the binaries still come from the installer (ADR 0006)".
- `AGENTS.md:194`: the release branch now also carries `bin/`, and a local build has none.
- `README.md:75`: "rerun the installer for new web-mcp binaries" is no longer true.
- `docs/adr/0006-release-on-every-merge.md:18` and `docs/adr/0010-release-only-distributions.md`: amend through the new ADR 0018.
- Comments at `scripts/release.mjs:3`, `tools/installer/core/release.ts:7-9,27` and `tools.ts:6-7`.
- `tools/upstream-sync/src/sources.ts:87,105`: the sync PR bodies say "The installer downloads this…".
- `docs/components/{web-mcp,http-runner,mcp-azure}.md` ("the installer downloads it and sets `binPath`") and `docs/components/installer.md:10`.

## 4. GOTCHAS

- **Zip extraction on the runner.** Windows archives are `.zip`, and ubuntu's GNU `tar` cannot read zips. The installer's `tar -xf` (`net.ts:24-26,74`) works only through Windows' bsdtar. On the runner, use `unzip` or `7z`, or a small Node zip reader. uv's win32 archive holds `uv.exe` at its root. uv's linux archive holds `uv-x86_64-unknown-linux-musl/uv`.
- **Keep scratch files out of `dist/`.** The publish step runs `gh release create … dist/*` (157), so anything left there is uploaded. Use `$RUNNER_TEMP`.
- **Exec bits.**
  - `tar -cf` keeps modes, and `tar -xf` as non-root under umask 022 keeps 0755.
  - Raw agent-browser written by `fetch` is 0644, so `chmodSync(…, 0o755)` the linux file (as `net.ts:83` does).
  - Modes are meaningless on Windows, so skip any mode assertion there. The node suite runs on windows-latest.
- **Carrying plugins by target.**
  - headroom-trim is `["claude-code"]` only (`catalog.json:109`), so it has no `.agents/plugins/headroom-trim`.
  - web-mcp, mcp-azure and http-runner are in both trees.
  - Decide per tree from the catalog's `targets`, and fail on a missing dir that should exist.
- **A bad pin fails after the tag exists.** Placement runs after the `version`, `check` and `binaries` jobs. A sha256 mismatch fails `publish`, so no release and no branch move, but the tag stays (nextVersion counts past it). Sync PRs get no `test.yml`, so a bad pin shows up only on the next merge's release.
- **Routing.**
  - `scripts/*` routes to node only (`ci-changes.mjs:58`), which is right.
  - Putting the scripts under an unknown `tools/<x>/` would select everything (65-67).
  - Changing `ci-changes.mjs` or `test.mjs` selects everything (49-50).
- **Local builds.** `build()` deletes and replaces both owned trees (`emit/commands.ts:17-20`), so a local placement does not survive `check-repo` or `build:harnesses`.
- **Style.** Node stdlib only, no `enum`, and imports name the `.ts` file. This is not typechecked: `tsconfig` includes only `tools/installer/**/*.ts`, so `.mjs` files are not checked.
- **Sizes.** The binaries are well under GitHub's 100 MB file limit (uv ~19 MB, agent-browser ~23 MB compressed).
- **Optional extras.**
  - Mark `bin/` files binary in `.gitattributes`.
  - Add `grep -qx package/tools/installer/assets/codex-run.mjs packed.txt` to `test.yml:73-79`."
    },
    {
    "key": "compiler",
    "report": "**Slice: tools/harness-compiler plus the three MCP plugins** (all paths relative to `ground`)

**1. FILES**

- `tools/harness-compiler/src/targets/claude-code.ts`
  - `substitute` (l.13-14) is the only token rewrite. It handles `${config.`→`${user_config.` and `${project.dir}`→`${CLAUDE_PROJECT_DIR}`. Add `.replaceAll('${plugin.root}', ROOT)`.
  - `ROOT` (l.11) already holds `${CLAUDE_PLUGIN_ROOT}`; the hooks use it too, so reuse it.
  - `mcp()` (l.16-32) runs `substitute` on `command`, `args`, `headers` and `env`, so one change covers all four.
- `tools/harness-compiler/src/targets/codex.ts`: no change, and Codex must stay without MCP emission.
  - It writes no `.mcp.json`; `build.test.ts:78` asserts that. The spike found Codex auto-starts package-declared servers, which would double-register with the installer's `codex mcp add`.
- `tools/harness-compiler/src/templates/codex.ts`
  - `mcpSettings` (l.8-15) copies `server.args` verbatim into `codex-mcp.json` for `MCP_SETTINGS` (l.5, includes mcp-azure). Once mcp-azure has shim args, the Codex package would ship raw `${plugin.root}` and `${config.binOverride}`. Skip args that contain `${`.
  - `integrationSetup` (l.18-46) tells users `codex mcp add … -- web-mcp|ado-mcp|http-runner` (l.22, 24, 25). Its prose says "Put the … release binary on PATH" and "Install agent-browser separately" (l.31, 36, 38). That is now stale for the launcher path, so the builder must decide the wording. It stays true as the hand-installed fallback.
  - `packageReadme` (l.48-55) and `setupSkill` (l.58) reuse that text.
- `tools/harness-compiler/src/schema/manifest.ts` (optional but recommended)
  - Tokens are not validated today: `mcpServers` goes through `string()`/`strings()` only (l.79-105), and `strings` rejects empty strings.
  - Add a check there (config is parsed first, l.58) that only `${config.<declared key>}`, `${project.dir}` and `${plugin.root}` appear. It would catch a typo in the `binPath`→`binOverride` rename and a stray `${CLAUDE_PLUGIN_ROOT}`.
- `tools/harness-compiler/src/model.ts`: `McpServer` (l.61-67) needs no change. A shared token list could be exported from here.
- `tools/harness-compiler/src/lint.ts` and `src/lint-allowlist.json`: no change.
  - `PHRASES` (l.17-28) already bans `CLAUDE_PLUGIN_ROOT`; `${plugin.root}` passes.
  - headroom-trim is already allowlisted (allowlist l.18-21).
- `plugins/shared/web-mcp/plugin.json`
  - `config.binPath` (l.8-13) becomes `binOverride` with an empty default; `agentBrowserPath` (l.14-19) becomes `agentBrowserOverride`, also empty.
  - `mcpServers.web` (l.22-27) becomes `command: "node"` with `args: ["${plugin.root}/bin/run.mjs","web-mcp","${config.binOverride}"]`.
  - `env.WEB_MCP_AGENT_BROWSER` points at `${config.agentBrowserOverride}`.
  - `description` l.2 ends "Needs the web-mcp binary and agent-browser", which is no longer true.
- `plugins/opt-in/mcp/mcp-azure/plugin.json`
  - `config.binPath` (l.21-26) and `mcpServers.ado.command` (l.30) change as above, with the `ado-mcp` name.
  - `description` l.2 says "through the ado-mcp release binary".
- `plugins/opt-in/mcp/http-runner/plugin.json`
  - `config.binPath` (l.8-13) and `mcpServers.http.command` (l.17) change as above.
  - `description` ends "Needs the http-runner binary".
- `plugins/catalog.json`: no change.
  - Entries are web-mcp l.52-57, mcp-azure l.73-78, http-runner l.80-85, headroom-trim l.105-110.
  - The catalog schema (`schema/catalog.ts`) has no field for binaries.
  - The compiler never sees `bin/`.

**2. TESTS**

- Pinned and unaffected:
  - `test/build.test.ts:70`: fixture `${config.token}`→`${user_config.token}`.
  - `build.test.ts:78`: no Codex `.mcp.json`. Keep it.
  - `build.test.ts:197-200`: serena `.mcp.json` and `codex-mcp.json` args.
- Pinned in another workspace and breaks without the `mcpSettings` filter:
  - `tools/installer/steps/codex.test.ts:~117-121`, test "Codex MCP settings come from each plugin definition…". It asserts `deepEqual(read('mcp-azure'), { envVars: ['ADO_ORG_URL','ADO_PAT','ADO_PROJECT_DIR'] })` with no `args`.
  - That fixture builds the real tree through `buildTree`. Its l.264 and l.287 tests also read compiler output.
- `test/lint.test.ts:103`: "the repository plugins/ tree is agent-neutral" lints the new `plugin.json` and READMEs. `lint.test.ts:31` pins the `CLAUDE_PLUGIN_ROOT` ban; keep it.
- New tests go in `test/build.test.ts` and `test/schema.test.ts`.
  - **Fixture build:** a server with `args: ['${plugin.root}/bin/run.mjs','x','${config.token}']` and `env: {P:'${project.dir}'}`. Assert the Claude `.mcp.json` shows `${CLAUDE_PLUGIN_ROOT}`, `${user_config.token}` and `${CLAUDE_PROJECT_DIR}`.
  - **Real tree:** `.claude-plugin/{web-mcp,mcp-azure,http-runner}/.mcp.json` start through `node … run.mjs <name> ${user_config.<override>}`. Also assert `.agents/plugins/mcp-azure/codex-mcp.json` has no `args`, and that no `bin/` exists after a build.
  - **Schema (if you add validation):** a `${CLAUDE_PLUGIN_ROOT}` or an undeclared `${config.x}` is rejected.
- Runner: `scripts/test.mjs:13` globs `{scripts,tools}/**/*.test.{ts,mjs}`, so new files in `tools/harness-compiler/test/` run automatically. `check-repo` fails on any test no suite runs. There is no coverage floor for the compiler (`NODE_FLAGS` l.49-56 cover `tools/installer/**` only).

**3. FIXTURES / CONFIG / DOCS**

- `tools/installer/assets/tools.json:10,15,20`: `"key": "binPath"` for web-mcp, ado-mcp and http-runner. It is read by `core/tools.ts:7-11`, and `core/tools.test.ts:87` pins it. `core/config.ts:13-15` skips that key in `configPrompts`, so a visible `binOverride` must not be prompted. This is the installer slice; flagging the link.
- Plugin READMEs:
  - `plugins/shared/web-mcp/README.md:126-146` ("Install", "installer … sets `binPath`", "always points `binPath` at its own copy", the agent-browser copy and `agentBrowserPath`) and l.150 ("`WEB_MCP_AGENT_BROWSER` (the `agentBrowserPath` userConfig…)"). l.172-174 ("Place the release binary on PATH…").
  - `plugins/opt-in/mcp/mcp-azure/README.md:83-95` ("downloads `ado-mcp` … `binPath` included", "always points `binPath`…") and l.113-118 ("Re-run the installer … sets `binPath`").
  - `plugins/opt-in/mcp/http-runner/README.md` never mentions binPath or the installer. Add the one-line "set `binOverride` to try a checkout build" (grill Q8).
- `docs/components/web-mcp.md:7` and `docs/components/http-runner.md:13-14` say the installer downloads it and sets `binPath`. `docs/components/mcp-azure.md:9-10` says the installer "downloads the binary and saves both, `binPath` included".
- `docs/components/harness-compiler.md` and `AGENTS.md` (Multiple agents, l.170-189) never list the neutral tokens. Add one line for `${config.x}`, `${project.dir}` and `${plugin.root}`.
- `README.md:38-41` (Codex setup text "the release binary it needs") and `README.md:75` ("rerun the installer for new web-mcp binaries").
- ADR text and GLOSSARY (ADR 0018 draft, 0012, 0006 and 0008 amendments) are in the spec; I did not review them.

**4. GOTCHAS**

- `${PLUGIN_ROOT}` already exists as a Markdown-only token (`transforms/text.ts:31-32`). Do not confuse it with the new `${plugin.root}` for `mcpServers`.
- **Lint bans in unallowlisted plugins** (`lint.ts:17-28`, `i` flag on some): `CLAUDE_PLUGIN_ROOT`, `CODEX_HOME`, `~/.claude`, `~/.codex`, `claude plugin|mcp` (so "Claude plugin cache" in a README fails), and `codex plugin|mcp`.
  - `NATIVE_FILE` (l.31) also bans file names `claude-*` and `codex.*` in `plugins/`.
  - The shim (`scripts/run-binary.mjs`) and `codex-run.mjs` live outside `plugins/`, which is fine.
  - Those phrases are fine in `templates/codex.ts`.
- Plugin READMEs are not copied into the dist (`build.ts:74-77` copies only LICENSE/NOTICE/UPSTREAM/COPYING/THIRD_PARTY). The Codex package README is generated by `packageReadme`.
- `build()` (`emit/commands.ts:12-26`) deletes and replaces `.claude-plugin` and `.agents/plugins`, so any `bin/` is wiped by a local rebuild. This matches the spec: placement runs after the build, in `release.yml` only.
- Claude `userConfig` is emitted verbatim from `config` (`claude-code.ts:53`), so `default: ""` goes through as is. `check-repo.mjs:66-75` runs `claude plugin validate` on it.
- web-mcp's `var()` (`tools/web/web-mcp/src/config.rs:53`) filters empty env values. An empty `WEB_MCP_AGENT_BROWSER` already counts as unset, but the fallback at l.86 is the hardcoded `"agent-browser"`.
- TypeScript: erasable syntax only, imports name `.ts`, Node 26. `tools/harness-compiler/tsconfig.json` includes only `src/**`, so the tests are not type-checked there.
- Never hand-edit `.claude-plugin/` or `.agents/plugins/`. Rebuild with `npm run build:harnesses` before running installer tests that read the built tree."
  },
  {
  "key": "installer-claude",
  "report": "**Slice: installer, Claude Code side.** Paths are relative to the `ground` checkout. `.claude-plugin/` is generated, so run `npm run build:harnesses` before running a single test file.

**1. FILES**

- `install.ts`
  - Imports at :59, :68 and :11.
  - Calls: `applyBin` ×3 at :298-301, `installAgentBrowser` at :304 and `configureAgentBrowser` at :344. Remove the `applyBin` calls and `configureAgentBrowser`, and change `installAgentBrowser`. Add the old-bin cleanup and the node failure line. Steps that read an install path must stay after `applyPlugins` (:290).
  - `HANDOFF['mcp-azure']` (:132) still says "it downloads the ado-mcp binary". That text is stale.
  - `installUv` (:315), `prepareTrimServer` (:316), `installSerena` (:317) and `uninstallGraphify` with `toolPath(BIN_DIR,'uv')` (:333) stay.
  - `missingBinaries` (:352) and the exit at :379.
- `steps/binaries.ts`
  - `applyBin` (:14) loses `ensureTool` and `toolOfPlugin`. It shrinks to the `claude plugin configure --values-stdin` save of mcp-azure's `selfValues`, so rename it.
  - `WEB_MCP`, `MCP_AZURE` and `HTTP_RUNNER` stay.
- `steps/agent-browser.ts`
  - `installAgentBrowser(binDir=BIN_DIR)` (:14) stops calling `ensureTool`. It takes the shipped path, `toolPath(join(installPath,'bin'),'agent-browser',platform)`. Its return type is `{path?, works}`.
  - `useAgentBrowser` (:32) and `windowWorks` (:44) stay. The `--with-deps` gate at :22 uses `tool.changed`, which no longer exists. Gate it on `findChromeForTesting(homedir(), platform) === undefined` (`system/browser.ts:11`), Linux only.
  - Delete `configureAgentBrowser` (:57).
  - `codex.ts:242` calls this function with `join(base,'bin')`, and the `io.browser` seam is typed `typeof installAgentBrowser` (`codex.ts:43`, `codex.test.ts:54`).
- `steps/uv.ts`
  - `installUv` (:27) and the `OFF` text (:23) stay.
  - The header comment (:1-2) is stale: "launcher looks first" is no longer true.
  - `prepareTrimServer` already re-reads `installed_plugins.json` (:39).
- `steps/tools.ts`
  - `ensureTool` keeps only the github/uv path. Drop `pin = VERSION`, the `toolAdvice` branch in `fail` (:34) and the release wording.
  - Codex still calls it for uv (`codex.ts:297`).
- `core/tools.ts`
  - `ReleaseTool.key` (:8-12) and `GithubTool` (:15). Add `plugin?: string` to `GithubTool`.
  - `resolveTool` release branch (:60-66).
  - `toolAdvice` (:103) and `toolOfPlugin` (:110) become dead, unless `steps/config.ts:43` still uses the key.
  - `Asset.raw` and `Asset.sha256` (:33-40) die if the installer stops downloading agent-browser and release archives.
  - `planTool` and `toolPath` stay.
- `assets/tools.json`
  - The release entries' `"key": "binPath"` (:10, :15, :20) become `binOverride` or are dropped.
  - Add `"plugin"` to `uv` (headroom-trim) and `agent-browser` (web-mcp).
  - The sync adapter `tools/upstream-sync/src/adapters/pins.ts` is byte-preserving, so extra fields are safe.
- `core/config.ts:13`, `steps/config.ts:43`
  - `configPrompts` must still drop the override key, `binOverride` after the rename. Otherwise the installer prompts for it, and `selfValues` gets `binOverride` filled with the URL.
- `core/options.ts:116-119`
  - `unavailable()` reads release entries through `resolveTool`. If that branch goes, test `TOOLS.targets[platform-arch]` instead.
- `core/binaries.ts`
  - Add a pure `nodeProblem(onPath)`, modelled on `windowProblem` (:39). The `BINARIES` table (:6) only feeds the non-failing "Missing on PATH" note.
  - `sha256Of` (:32) is used only by `downloadBin`'s sidecar branch. It dies unless `place-binaries.mjs` reuses it.
- `system/net.ts:57-95`
  - `downloadBin` keeps the uv `digest` path.
  - The `.sha256` sidecar branch (:60-63) and the `raw` branch (:72) are dead.
- `system/files.ts` and `context.ts`
  - Add a cleanup helper for `BIN_DIR` (`context.ts:12`).
  - Delete `web-mcp`, `ado-mcp`, `http-runner` and `agent-browser`, with `.exe`, plus `.old-<pid>` (`files.ts:28`) and `.tmp-<pid>` (`net.ts:80`) leftovers. Keep `uv`.
  - `remove()` (`context.ts:47`) throws on a busy Windows exe, so catch EBUSY/EPERM, or rename aside.

**Plugin cache folder.** Two sources work.

- `claude plugin list --json` rows carry `installPath`. I measured this on 2.1.332. `PluginRow` (`core/plugins.ts:21`) lacks the field. `rows` at `install.ts:145` is read before `applyPlugins`, so it is stale.
- `installed_plugins.json` through `pluginInstallPath` (`core/plugins.ts:93`), re-read after `applyPlugins`.
- I recommend the second: it is tested and has a fixture. Note `install.ts:282` reads it before `applyPlugins`, so re-read it.

**Node check.** Use `which('node')` (`proc.ts:29`) and `failures.push(...)`; the run then exits 1 (`install.ts:379`).

**2. TESTS**

- `core/tools.test.ts`
  - :84 `toolAdvice, toolOfPlugin and pypiSpec` pins `key:'binPath'`.
  - :115 `each release tool's plugin.json declares its userConfig key` reads the generated manifest.
  - :11 and :26 pin the release `resolveTool`; :35 pins the github `resolveTool`.
  - :78 pins `toolPath` with `web-mcp`.
  - :100 `crates-build.yml packs the archive names resolveTool builds`.
  - :130 `the shipped manifest is complete`; add a check that `plugin` names a catalog plugin.
- `steps/tools.test.ts`
  - :61, :70 and :79 are release tools.
  - :89 is the agent-browser download.
  - :103 expects the `toolAdvice` text at :110.
  - The uv tests (:31-59, :115) stay.
- `core/config.test.ts`
  - :19, :41 and :46 pass `'binPath'`.
  - :16 reads the generated mcp-azure userConfig.
- `steps/config.test.ts:11`
  - Runs real `toolOfPlugin` and expects `{ado_org_url, ado_pat}` only.
- `core/options.test.ts`
  - :63 and :78, message `no web-mcp build for linux-ia32`.
- `system/net.test.ts`
  - :62 and :73 use the `.sha256` sidecar form.
- `core/binaries.test.ts`
  - `checksum lines` pins `sha256Of`.
- `core/settings.test.ts:129`
  - Data only, a stale `binPath` in `pluginConfigs`.
- `modules.test.ts`
  - Loads every non-test `.ts` except `install.ts`, so deleted or new modules need no edit.
- `steps/agent-browser.ts`, `binaries.ts` and `uv.ts` have no tests today.
- New tests go in the `*.test.ts` beside each file in `core/`, `system/` and `steps/`.
  - The runner is `scripts/test.mjs`: the `node` suite globs `{scripts,tools}/**/*.test.{ts,mjs}`.
  - `layoutProblems` flags any test not covered by a suite.
- Coverage floor
  - Line coverage 84, at `scripts/test.mjs:55`, over `tools/installer/**` excluding tests.
  - `scripts/test.test.mjs:253` pins that value.
  - It is not in `package.json` or `flake.nix`. `package.json`'s `test` is `node scripts/test.mjs`.
  - Raise it, never lower it.
  - `install.ts` is not loaded, so it is uncounted.

**3. FIXTURES/CONFIG/DOCS**

- Fixtures
  - `core/fixtures/` has `installed_plugins.json`, `codex-mcp-list.json` and `dcg-hooks.json`.
  - There is no captured `plugin list --json`. AGENTS.md says to test parsers against captured output, so add one if the cleanup or path code parses `plugin list --json`.
  - `system/fixtures/fake-*.zip` and `fake-*.tar.gz` serve the net tests.
- Docs
  - `README.md:75` says "rerun the installer for new web-mcp binaries".
  - `GLOSSARY.md:86-100`, "Tool" and "Our copy".
  - `docs/components/installer.md` and `docs/components/headroom-trim.md:25`.
  - `docs/components/web-mcp.md:7`, `mcp-azure.md:10` and `http-runner.md:14`.
  - ADR 0012 (all of it), ADR 0008 lines 9 and 11, and ADR 0006.
  - READMEs: `web-mcp/README.md:130-146` and :150, `mcp-azure/README.md:84,93-94,117`, `headroom-trim/README.md:17`.
  - `docs/solutions/agent-browser-install-never-retried.md`: its lesson is to run `agent-browser install` every run, not only after a download. Keep that.

**4. GOTCHAS**

- Erasable TS syntax only; imports name the `.ts` file; no runtime dependencies.
- Start programs only through `proc.ts` (`which`, `startSync`). `which` skips relative PATH entries and, on Windows, accepts only `.exe`, `.com`, `.cmd` and `.bat`.
- The installer passes `~/.claude/bin/uv` as its own uv (`install.ts:333`, `codex.ts:316`). Cleanup must keep `uv`.
- The `release` branch carries bin/ only after the Distribution commit. A just-run installer may find an `installPath` with no `bin/agent-browser`. Fail with a summary line, not an exception.
- `outdated()` (`core/plugins.ts:159`) updates a plugin only when its version differs from `shipped`, which comes from the installer's own tarball.
- Old `binPath` values survive `--clean` (`core/settings.ts:212`). They are harmless once the key is unread.
- Whether `which('node')` on npx's PATH equals the PATH Claude Code sees is unverified.
- Codex's `steps/codex.ts` shares `ensureTool`, `downloadBin`, `installAgentBrowser`, `resolveTool` and `toolPath`. Any signature change here breaks `codex.ts` and `codex.test.ts` too."
  },
  {
  "key": "installer-codex",
  "report": "**FILES** (all under `tools/installer/` unless noted)

- `steps/codex.ts`
  - `hidden` (93-98): drop the PATH lookup and the hardcoded `['web-mcp','mcp-azure','http-runner']` / `k==='mcp-azure'?'ado-mcp'` mapping, here and at 233, 251 and 274. Use `toolOfPlugin` (`core/tools.ts:110`) and platform support alone. Codex gets no override (grill Q2).
  - Marketplace (165-175): `catalog = base/marketplace-${VERSION}`, `cpSync`, and `run('plugin','marketplace','add', catalog)` become `run('plugin','marketplace','add', REPO, '--ref', RELEASE_BRANCH)`.
  - The `.agents/plugins/marketplace.json` guard (166) stays, because the installer still reads from its own package.
  - `readCodexMcp(catalog,…)` (51), `settings` (173) and `packaged` (320) must read `source` (`io.source ?? PKG`). No local copy exists any more.
  - Binary blocks (232-259, 273-281): delete `find`, `resolveTool`, `downloadBin` and the `--env WEB_MCP_AGENT_BROWSER`. Replace with `configure(c, ['--','node', launcher, <plugin>, <tool>])`. The `mcpEnvironment` env_vars edit for mcp-azure (282-288) stays, because the launcher inherits the env.
  - Write the launcher once before the configures: `writeAtomic(join(base,'run.mjs'), asset('codex-run.mjs'))`. `asset()` is `context.ts:25`.
  - Add a `find('node')` check after 61. A failure line names the fix (`failures`, exit 1).
  - Add cleanup before `save(true)` (396). It removes `base/marketplace-<semver>` and `base/bin/<semver>`.
  - Add the Chrome install: after `plugin add web-mcp` (225-230), run `agent-browser install` on the shipped file.
  - `CodexIO`: remove `download` (42). `browser` (43) now takes a path.
- `core/codex.ts`: add pure helpers with tests. Candidates are the newest-version pick, `launcherArgs`, a `semver`-dir filter for cleanup, and the shipped-file path. `CodexState` (4-8) may gain optional fields. `save()` (195-203) must write them, since it rewrites state whole.
- `core/agents.ts:27`: `CODEX_MARKETPLACE` is also the cache folder name. The launcher can't import it, so it holds a literal. Pin it with a test, as `core/release.test.ts:11-21` does for `marketplace.json`.
- `core/release.ts:10-14`: add the Codex form (`REPO`, `--ref`, `RELEASE_BRANCH`). `marketplaceArg()` is the Claude `repo@ref` form.
- `core/tools.ts:15-22`: `GithubTool` has no `plugin` field. Add it for agent-browser (`web-mcp`) and uv (`headroom-trim`). `toolOfPlugin` and `options.ts:118` filter on `source==='release'`, so they are unaffected.
- `steps/agent-browser.ts:14-41`: `installAgentBrowser(binDir)` ends in `ensureTool`. It needs a shipped-path variant that calls `useAgentBrowser(path, deps)` (32); `deps` is only offered after a download (22).
- New `assets/codex-run.mjs`: stdlib only, with no import from the installer.
  - Derive CODEX_HOME from `import.meta.dirname/..`, because Codex filters the server env.
  - Scan `plugins/cache/dead-agent-skills/<plugin>/` for the newest version, using its own semver compare.
  - Spawn `bin/<tool>[.exe]` with inherited stdio and cwd.
  - Pass the plugin as an argument, so a new tool needs no launcher change.

**TESTS** (`steps/codex.test.ts`)

- 96-116, "Codex configures MCP using native CLI…": lines 103-105 assert `/tools/web-mcp`, `/tools/ado-mcp` and `/tools/http-runner` in the add calls. Assert the `node <launcher> <plugin> <tool>` argv instead.
- 251-272, "Codex downloads the ado-mcp release when absent from PATH": the premise is gone. Replace it with "no download, add goes through the launcher".
- 273-295, "Codex keeps a PATH agent-browser on a platform with no pinned build": delete.
- 412-469, "migration revalidates package" (line 454): it writes into `marketplace-${VERSION}/…`, which no longer exists. Write into `f.source/.agents/plugins/dead-skills/rules.md` instead.
- 505-530, `offered()`: the `webMcpOnPath` argument becomes dead. The tests at 532-552 stay valid.
- Fixture (20-57): `io.which` already answers `node`.
- New tests go in the same file:
  - the marketplace add uses `[REPO,'--ref','release']`
  - the launcher is written, and the home path with spaces is registered
  - the migration cleans stale `marketplace-<v>` and `bin/<v>` but keeps `bin/uv`
  - a missing `node` gives one failure line
- `core/codex.test.ts` takes the pure helpers. `core/release.test.ts` takes the Codex args.
- Launcher test: put it outside `assets/`. `package.json` `files` ships all of `tools/installer/assets/`, and its `.js` test exclusion doesn't cover an `.mjs` test. Spawn it against a temp CODEX_HOME cache tree.
- Runners: `scripts/test.mjs:12` globs `{scripts,tools}/**/*.test.{ts,mjs}`. The coverage floor is 84 over `tools/installer/**` (`scripts/test.mjs:46`).

**FIXTURES, CONFIG, DOCS**

- Capture real fixtures in `core/fixtures/`.
  - `codex-mcp-list.json` holds only a `streamable_http` entry (Codex 0.167.0).
  - Add a stdio entry with node and args.
  - Add a `codex plugin marketplace list --json` capture for the local-to-git move.
  - AGENTS.md wants captured output for parsers.
- `GLOSSARY.md:96-100` ("Our copy" names the Codex PATH-first lookup).
- `docs/adr/0012…:30-32`, and `0010…:5-8` ("Codex gets the copy inside installer.tgz"). Both are superseded by ADR 0018 rather than edited.
- `README.md:38-41` and `:50-51` (state folder; add the launcher).
- `tools/harness-compiler/src/templates/codex.ts:22-38` (setup skills say "put the binary on PATH"). This is the compiler slice.
- AGENTS.md "Multiple agents" and the "binaries still come from the installer" line in "Versions and releases".

**GOTCHAS**

- Erasable-syntax TS only, and imports name `.ts`. Importing an `.mjs` from `.ts` fails typecheck (TS7016), because `tsconfig` has no `allowJs` and includes only `*.ts`. Duplicate the version-pick logic in `core/` and the launcher, and test both.
- Spawn only through `system/proc.ts`. `codex.cmd` on Windows goes through `cmdArg` (`proc.ts:48`), which rejects `% ! & | < > ^ "`.
- The marketplace name is `dead-agent-skills` (`targets/codex.ts:80`). The cache path is `<CODEX_HOME>/plugins/cache/dead-agent-skills/<plugin>/<ver>/`. The folder is named after the plugin version (`targets/codex.ts:72`), which I did not verify against Codex.
- Cleanup of `base/bin` must not touch `uv(.exe)`. The serena path (297) and the graphify cleanup (316) use it. Delete only semver-named directories, skip symlinks as 169 does, and tolerate EBUSY on Windows.
- `base/bin/agent-browser` is also obsolete. The spec doesn't list it.
- The Windows fallback in the spec reuses `<CODEX_HOME>/dead-agent-skills/bin/<version>/`. A cleanup of that name would delete it, so keep cleanup one-time or give the fallback another folder.
- Stale env: the old web-mcp entry carries `WEB_MCP_AGENT_BROWSER=<old path>`, which breaks the "old path never wins" anti-goal. Verify that `codex mcp add` replaces env. Otherwise `mcp remove` first, which is safe for components in `state.mcp`.
- Unmeasured Codex behaviour:
  - Does re-adding an existing marketplace under a git source work, or is a `remove` or `upgrade` needed?
  - Does `plugin add` pick up the newest release branch?
  - Does the cache copy keep the `+x` bit?
- The rules fingerprint (332-337) now reads the installer package, but the hooks run from Codex's cache. A version skew only fails closed (no removal offer).
- `state.json` records `version` (written only at `save(true)`, which makes an interrupted run retry), `selected` (plugins we installed) and `mcp` (MCP entries we own). `codexPlan.install` (`core/codex.ts:61`) re-adds every plugin when `previous.version !== VERSION`."
  },
  {
  "key": "runtime",
  "report": "FILES, TESTS, FIXTURES/CONFIG/DOCS and GOTCHAS for the runtime-consumer slice follow. Paths are relative to the `ground` checkout (origin/main a68d5555). I did not run any tests, because node is not on PATH here.

## 1. FILES

**(a) web-mcp**

- `tools/web/web-mcp/src/config.rs`
  - `Config.agent_browser: String` (l.38) is set at l.86: `var("WEB_MCP_AGENT_BROWSER").unwrap_or_else(|| "agent-browser".into())`.
  - `var` (l.53) already drops empty strings, so an empty `${config.agentBrowserOverride}` reads as unset.
  - Add a pure helper beside `project_dir` (l.96) and `search_dir` (l.103). It takes the override, then `current_exe().parent()/agent-browser{EXE_SUFFIX}` if that file exists (as an absolute string), then the bare `"agent-browser"` for PATH.
  - Keep the type `String`. `main.rs:84`, `examples/botcheck.rs:64` and the `Config` literal in `fetch.rs:1011` depend on it.
  - Update the doc comment at l.45-48.
- `tools/web/browser-core/src/browser.rs:277-283` and `883-898` (`Browser::new`, `resolve_in`) already accept an absolute path, so they need no change.
- Message wording:
  - `browser.rs:71` (`Missing`) says "Install it with the web-mcp installer, or put agent-browser on PATH".
  - `profile.rs:406` and `profile.rs:423` say "run `agent-browser install`".
  - agent-browser will no longer be on PATH, so these need rewording to point at the installer. The spec lists this under Open.

**(b) headroom-trim**

- `plugins/opt-in/headroom-trim/hooks/launcher.mjs`
  - `findUv({config,path,platform,isFile})` (l.54-60) gets a `root` argument. Its first candidate becomes `p.join(root,'bin',name)`, then the existing `config/bin`, then absolute PATH entries.
  - `main` already reads `root = env.CLAUDE_PLUGIN_ROOT` (l.115). `launch.mjs:12` passes `process.env`. The call at l.136 must pass `root`.
  - The "uv not found" log text at l.137 and the comment at l.53 need rewording.

## 2. TESTS

**Rust**

- `config.rs` tests (l.116-157) have no agent_browser test. Add a helper unit test there using a temp dir and `EXE_SUFFIX`.
- Existing integration tests should not break, because they all set `WEB_MCP_AGENT_BROWSER`:
  - `common/mod.rs:243-246` defaults it to the fake.
  - `browser.rs:21`, `238` and `771` set it.
  - `rows.rs:257` sets a non-empty `/nonexistent/agent-browser`, which wins.
  - `mcp.rs:10` (`lists_five_tools`) sets none. Only `fake-agent-browser` sits beside `target/debug/web-mcp`, and that name differs, so there is no hit.
  - Unit tests use `fake_agent_browser()` (`browser.rs:910`, `fetch.rs:1092`) or a literal.
- Pinned strings:
  - `search.rs:1136` (`missing_chrome_explains_install`) needs "WEB_MCP_CHROME" and "agent-browser install".
  - `rows.rs:259` needs "did not render" and "agent-browser".
- A sibling end-to-end test is awkward because `common/mod.rs:226` hardcodes `CARGO_BIN_EXE_web-mcp`. Prefer the unit test.
- Runner: `cargo build --locked -p web-mcp --bin fake-agent-browser`, then `cargo test -p web-mcp --locked` (`crates.yml`). It is not part of `npm test`.

**Node** (`plugins/opt-in/headroom-trim/hooks/launcher.test.mjs`)

- The `findUv` test (l.89-114) passes no `root`. Either make `root` optional or update it. l.108 (`isFile: () => true`, expecting the `cfg` bin) would flip to the root candidate if `root` is passed.
- `main spawns detached…` (l.226-250) uses `setup()` with `isFile: () => true`. The shipped uv now wins, so l.231-232 and l.249 must expect `join(root,'bin','uv')`.
- `main without uv` (l.202) still passes.
- New cases: root-first on linux and win32, fallback when root has no uv, and `main` choosing the shipped uv.
- Runner: `scripts/test.mjs:12` glob `plugins/**/*.test.mjs`.

## 3. FIXTURES / CONFIG / DOCS

- **Sync PR text:** `tools/upstream-sync/src/sources.ts:87` and `:105` say "The installer downloads this version for web-mcp users" and "…this uv for headroom-trim users". No test pins them.
- **Component docs:**
  - `web-mcp.md:7` (installer downloads, `binPath`) and `:155` (env knobs: add the beside-exe fallback).
  - `mcp-azure.md:9-11`, `http-runner.md:13-14`.
  - `headroom-trim.md:11` (uv lookup order) and `:24-28` ("ours always runs", PATH uv ignored).
  - `installer.md:10-12` (`tools.json` is now also read by the release script).
  - `ci.md:26-32` (add the placement step; drop "binaries still come from the installer (ADR 0006)").
- **ADRs:**
  - 0006: `:18-20`. `:36` still mentions tui-review, which is stale.
  - 0008: `:7-13` and `:28-29` ("Rust binaries still need an installer rerun").
  - 0012: rules at `:8-13`, consequences at `:24-33`, plus a "partly superseded" note.
  - 0010: `:7` and `:36` ("Codex gets the copy inside `installer.tgz`").
  - New ADR is 0018, since 0017 is the highest.
- **GLOSSARY.md:**
  - `:86-89` (Tool: "installer puts on a machine").
  - `:91-94` (Tool manifest).
  - `:96-100` (Our copy).
  - Add Shipped tool.
- **README.md:**
  - `:41` is already stale: no README carries `codex mcp add`.
  - `:49` ("handles binaries").
  - `:75` ("rerun the installer for new web-mcp binaries") becomes false.
  - `:83` (Node on PATH) should now cover the Claude MCP shim too.
- **Plugin docs:**
  - `plugins/shared/web-mcp/README.md:130-133`, `:137-142` and `:150`.
  - `plugins/opt-in/mcp/mcp-azure/README.md:84`, `:93-95` and `:117-118`.
  - `plugins/opt-in/headroom-trim/README.md:17-19`.
  - `plugins/opt-in/headroom-trim/plugin.json:2` ("Needs uv, which the installer downloads").
- **THIRD_PARTY.md:128-138:** `:135` "Nothing is vendored. The installer downloads uv" becomes false. The web-mcp section (`:128-131`) lists only the cookies extension.
- **Licences:**
  - uv: `THIRD_PARTY.md:135-136` records "MIT or Apache-2.0, at its option". Both licences require the notice to travel with binary copies.
  - `tools.json` extracts only the uv binary (`inner`), so any LICENSE file in the archive is dropped today. Whether the archive holds one at pin 0.13.10 can't be read from the repo.
  - agent-browser: no licence is recorded anywhere in the repo. It must be read from `vercel-labs/agent-browser`; I recall Apache-2.0, unverified.
  - Our binaries: `Cargo.toml:9` says MIT, but there is no LICENSE file in the repo. That gap is pre-existing.
  - Precedent: `THIRD_PARTY.md:94-96` and `:106` put LICENSE and NOTICE beside redistributed content. Recommend notices beside the binaries.
  - `tools/harness-compiler/src/emit/build.ts:75-77` copies any `LICENSE*`, `NOTICE*`, `COPYING*` or `THIRD_PARTY*` file in a plugin's source root into its package. Notices can be authored in `plugins/shared/web-mcp/` and `plugins/opt-in/headroom-trim/` with no compiler change.

## 4. GOTCHAS

- **Clippy:** the workspace sets `pedantic = warn` (`Cargo.toml:51-52`) and CI runs `-D warnings`. Docs need backticks and `# Errors`. Use `std::env::consts::EXE_SUFFIX` for the Windows `.exe`.
- **Exec bit:** the launcher checks only `isFile`. A shipped uv without +x fails with EACCES, which is logged with no fallback to `~/.claude/bin/uv`. The Distribution commit must keep the mode.
- **Lint:** `lint.ts:17-28` bans `CLAUDE_PLUGIN_ROOT`, `~/.claude` and `claude plugin` in `plugins/`. `plugins/opt-in/headroom-trim` is allowlisted (`lint-allowlist.json:19`). The web-mcp, mcp-azure and http-runner READMEs are not, so don't write those strings there.
- **Placement:** the compiler never copies `bin/`. The catalog `resources` for these plugins are `[]` or `["server"]`, so the placement script owns it. `headroom-trim` is `claude-code`-only (`catalog.json:105-110`), so uv lands only in the Claude tree.
- **Folder cleanup:** old version folders are deleted 14 days after replacement. The detached `uv run` server and the agent-browser daemon run out of a version folder, which is the Windows risk the spec already names.
- **Env name:** keep `WEB_MCP_AGENT_BROWSER` as the env name. `botcheck` runs from `target/debug/examples`, so it only gets the PATH fallback."
  }
  ],
  "critic": "**Completeness critic: additions and corrections.** Paths are relative to `ground`.

**Missed cross-slice interactions**

1. **`bin/` lands on Claude Code's Bash PATH.** `docs/features/ado-mcp/flow.md:263` records that "A plugin's `bin/` folder is on the Bash tool's PATH (plugins/components, 'Executables')." No report names this.
   - Shipping into `bin/` puts headroom-trim's pinned `uv` ahead of, or beside, the user's own `uv` in Bash.
   - It also lets the model run `agent-browser` directly, which bypasses web-mcp's reply guards (ADR 0017).
   - It exposes `web-mcp`, `ado-mcp` and `http-runner` there too.
   - The plan should measure this, or the placement should use a folder other than `bin/`. That choice is the builder's, since the spec only says the shim lives in `bin/`.
2. **The exec bit in Claude's plugin cache is unmeasured.** The spike used `--plugin-dir` (spec:200, 209), which never copies anything into `~/.claude/plugins/cache/...`. Only the Codex report raised this. Suggested fix: when the target is not executable, the shim (and headroom's `findUv` path, `launcher.mjs:54-59`) does `chmodSync(0o755)` before spawning.
3. **The `node` check would always pass.** `which` reads `process.env.PATH` (`system/proc.ts:28-38`), and the installer itself runs on node under npx, so `which('node')` nearly always succeeds. On NixOS, the measured failure was Claude Code's PATH, not the installer's. The check needs a different source, such as the login shell's PATH; a plain `which('node')` is not enough.
4. **Bare or absolute `node` in Codex registration.** `steps/codex.test.ts:33` stubs `which` as `/tools/<name>`. If the builder registers `which('node')`'s absolute path, a NixOS `/nix/store/...-nodejs` path dies on the next garbage collection. Choose bare `node`, or a stable profile path, deliberately.
5. **Manifests and placement must ship in the same release.** `release.yml`'s `paths` (13-26) excludes `.github/workflows/**`. A PR that changes only the workflow does not release. A PR that switches the three `plugin.json` files to the shim releases at once, and with auto-update it breaks every MCP server if placement isn't in that same tag. Land them in one PR. Add a `repo-scripts.test.mjs` assertion that the placement step sits after `npm pack` and before `tar -cf` (pattern: `repo-scripts.test.mjs:34-40`).
6. **Pre-commit runs the node suite.** `flake.nix:58` runs `scripts/test.mjs repo node` on every commit touching `scripts/` (85). So `place-binaries.test.mjs` must not use the network: use local fake archives and an injected fetch.
7. **Codex setup prose doesn't use `args` for the three servers.** The compiler report's worry about raw `${plugin.root}` leaking into setup text holds only for `codex-mcp.json` (`templates/codex.ts:8-15`, via `MCP_SETTINGS`, which contains mcp-azure only). `integrationSetup` hardcodes `-- web-mcp`, `-- ado-mcp` and `-- http-runner` (22-25), so the shim args never appear in that text. The text is still stale.

**Missed docs**

- `AGENTS.md:165`: the `uv` and `agent-browser` pin syncs run with `scan: false` (`tools/upstream-sync/src/sources.ts:94`). Those binaries are now committed to the release branch, so the note needs a reason, or scanning should be reconsidered.
- `docs/components/headroom-trim.md:11` gives the uv lookup order as `<CONFIG>/bin` then PATH. The runtime report cited only :24-28.
- `tools/installer/steps/agent-browser.ts:1-4,28` and `steps/uv.ts:1-3` have header comments that will be stale. The installer report flagged uv.ts only.
- `plugins/shared/web-mcp/plugin.json:10,16` and `mcp-azure/plugin.json:24`: besides the rename, the `description` texts ("Default: … on PATH") and the bare-name `default`s must change.

**Corrections**

- Wrong line numbers:
  - The coverage floor is `scripts/test.mjs:55`, not :46 (Codex report).
  - The node glob is at :13, not :12 (Codex and runtime reports).
  - `layoutProblems` is at :42, not :41.
- AGENTS.md's claim that the coverage floor is in `package.json` and `flake.nix` is out of date. The installer-claude report is right that it lives only in `scripts/test.mjs`.
- `.gitattributes` has no `* text=auto` (whole file, 1-8), so git won't convert the binaries' line endings. Adding `bin/** binary` is optional hardening, as the release report said, not a required fix.
- `release.yml:183-200`: each Distribution commit is a child of the tag and is force-pushed, so earlier binary blobs drop out of the branch's history. Clone size stays at one version's binaries; nothing to change.
- Codex report: `steps/codex.test.ts:266` (inside the 251-272 test) asserts the `dead-agent-skills/bin/<VERSION>` path. The spec's Windows fallback folder `<CODEX_HOME>/dead-agent-skills/bin/<version>/` reuses that name, which supports the report's cleanup warning.

**Missed test**

- `tools/installer/steps/codex.test.ts:78`, `:338` and `:357` run the full flow against `f.source` (fixture `steps/codex.test.ts:20-57`, `browser` stub at 54). Each passes through the local `marketplace add` at `codex.ts:171`, so all three change when that call becomes the git form. Only 96, 251, 273 and 412-469 were named."
  },
