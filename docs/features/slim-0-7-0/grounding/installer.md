# Installer grounding for 0.7.0

Read at 559c7380. Paths without a folder prefix are under `tools/installer/`. Line counts are sums of `file:line` ranges, whole lines only; imports and half-changed lines are not counted, so real diffs are a little larger. "First tag" and "last tag" come from `git tag --contains` and `git show <tag>:…`. Runtime statements are inferred from reading unless marked measured.

## Answer first

|                                            | lines today | go with the "remove" rows below |
| ------------------------------------------ | ----------: | ------------------------------: |
| Installer source (`*.ts`, no tests)        |        3456 |                             660 |
| Installer tests (`*.test.ts`) and fixtures |  3557 + 208 |                            1134 |
| Codex rules hook, outside the installer    |             |                       up to 177 |

Four things to know before planning:

1. **Releases are blocked now, by an installer test (measured).** See "Blocker" below. 0.7.0 would hit it too.
2. **Run the 0.6.x installer on every machine before 0.7.0 is published.** After that, an old 0.6.x installer hands over to 0.7.0 on its own (`install.ts:75-86`), so the cleanups can no longer be run online.
3. **This machine's Codex is still on 0.6.25 (measured).** `codex plugin list --json` shows dead-skills, flows, web-mcp, graphify and hallmark at 0.6.25. So the Codex cleanups have never run here.
4. **Plugin retirement must stay.** 0.7.0 drops plugins itself. Codex's version of it is broken: it can never remove hallmark.

## Blocker: no release since v0.6.95

- Measured with `gh run view 50482138847 --log-failed` and `50480380663`: both fail on one test, "Codex offers shop when web-mcp has a build for the platform" (`steps/codex.test.ts:623-632`).
- The error is `no release at …/download/v0.6.96/web-mcp-x86_64-unknown-linux-musl.tar.gz yet`.
- Cause: the test says web-mcp is not on PATH (`:626`) and its helper sets no fake `download` (`:579-609`). So `steps/codex.ts:230-236` downloads for real. In a release run the version is the one being released, which does not exist yet.
- It began when web-mcp joined the bundle (f7c4261f, #245). All later release runs failed or were cancelled.
- Fix: pass `true` for `webMcpOnPath`, or set `f.io.download`. If the test is dropped as unnecessary, the block goes with it.
- In a normal checkout the same test downloads a real release binary, so it needs the network (inferred).

## How the installer works

### Who calls it

| caller                                                                                      | what it uses                                                           |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| A user: `npx --allow-remote=root …/releases/latest/download/installer.tgz` (`README.md:66`) | `package.json:17-20` `bin`, then `install.js`                          |
| A checkout: `node tools/installer/install.ts` after `npm run build:harnesses`               | the same flow                                                          |
| `release.yml:134-140`                                                                       | `npm pack`; `prepack` builds both distributions and runs `tsc`         |
| `test.yml:59-80`                                                                            | packs it, runs it without a terminal, expects "Run this in a terminal" |
| `scripts/test.mjs:6`, `scripts/check-repo.mjs:14`                                           | import `system/proc.ts`                                                |
| `scripts/place-binaries.mjs:8-9`                                                            | imports `core/binaries.ts` and `core/tools.ts`                         |
| `tools/upstream-sync/src/sources.ts:75-88`, `:249-251`                                      | writes `assets/tools.json` and `assets/i-have-adhd/`                   |

So `proc.ts`, `sha256Of`, `sha256Matches`, `TOOLS` and `resolveTool` have users outside the installer.

### Layers

| folder       | job                                                                                |
| ------------ | ---------------------------------------------------------------------------------- |
| `install.ts` | the flow, top to bottom; runs on import, so tests skip it (`modules.test.ts:2`)    |
| `context.ts` | paths, version, and the shared `done` and `failures` lists that become the summary |
| `core/`      | pure decisions                                                                     |
| `system/`    | files, processes, network                                                          |
| `steps/`     | one file per thing applied                                                         |
| `ui/`        | `view.ts` is pure (state in, lines out); `ui.ts` runs it on the terminal           |

### Flow

```text
terminal check, system certificates                       install.ts:67-73
newer release? run that one instead and exit              :75-86
which agents? --agents= or ask                            :88-93
  codex picked -> applyCodex(), errors become one line    :94-100
  claude-code not picked -> summary, exit                 :101-105
add/move our marketplace, add Anthropic's                 :124-128
read installed plugins, built manifest, settings.json     :129-178
screens until apply or quit                               :235-248
clean slate: type "clean", back up                        :252
remove foreign plugins, install/uninstall/update, prune   :256-285
save mcp-azure's settings over stdin                      :286
agent-browser install, from web-mcp's libexec/            :290-301
write output style, then settings.json after a yes        :310-316
dcg toggle, delete old binaries, node check               :318-328
clean slate delete, old files, summary                    :329-365
```

### Codex step (`steps/codex.ts`)

1. Find `codex`; read `state.json` and `codex plugin list --json` (`:67-94`).
2. Show the same screens with Codex's options (`:107-149`).
3. Copy `.agents` to `<codex home>/dead-agent-skills/marketplace-<version>` and add it as a marketplace (`:157-164`).
4. Remove, then add plugins (`:196-222`).
5. Find or download each server binary into `bin/<version>` and run `codex mcp add` (`:229-288`).
6. Clean leftovers, offer the old rules-block removal, save state as complete (`:289-366`).

### State

| where                                            | who writes it                                                      | why                                          |
| ------------------------------------------------ | ------------------------------------------------------------------ | -------------------------------------------- |
| `~/.claude/settings.json`                        | `steps/settings.ts:45`                                             | merged keys                                  |
| `~/.claude/output-styles/i-have-adhd.md`         | `steps/output-style.ts:21`                                         | the style                                    |
| `~/.claude/plugins/installed_plugins.json`       | Claude Code; read only                                             | finds web-mcp's folder and the `auto` flags  |
| `<codex home>/dead-agent-skills/state.json`      | `steps/codex.ts:187-195`                                           | version, plugins, which MCP entries are ours |
| `<codex home>/dead-agent-skills/rules-hook.json` | the Codex hook, `tools/harness-compiler/src/runtime/run.mjs:46-59` | read only by the rules migration             |
| `<config>.dead-backup-<time>/`                   | `steps/clean.ts:12`, `:29`                                         | clean slate only                             |

Claude Code has no state file of ours. There is no backup or migration of the Codex state file; only the clean slate makes a backup.

Nothing deletes old `marketplace-<version>` and `bin/<version>` folders (`steps/codex.ts:160`, `:234`, `:251`, `:274`). Every Codex run on a new release leaves a full copy behind.

## Compatibility pieces to remove

`src` and `test` are lines that go. "Needed by" is the range of releases that wrote the thing.

| #   | piece                                             | needed by                 |           src | test | verdict                              |
| --- | ------------------------------------------------- | ------------------------- | ------------: | ---: | ------------------------------------ |
| 1   | headroom-trim, serena, graphify and uv leftovers  | v0.6.6 to v0.6.73         |           151 |  260 | remove                               |
| 2   | Codex `RETIRED` name list                         | v0.6.7 to v0.6.73         |            14 |   63 | remove the list, keep a general rule |
| 3   | Night City and ccstatusline keys in settings.json | v0.1.0 to v0.6.74         |             8 |   64 | remove                               |
| 4   | Codex Night City theme                            | v0.6.7 to v0.6.74         |            47 |  264 | remove                               |
| 5   | Codex managed rules block migration               | no tagged release         |           145 |  143 | remove                               |
| 6   | Old binaries in `~/.claude/bin`                   | v0.4.0 to v0.6.70         |            45 |   80 | remove                               |
| 7   | Old concise output style                          | v0.6.26 to v0.6.81        |            15 |    4 | remove                               |
| 8   | Old `rules/dead-claude-skills.md`                 | before v0.1.0             |             3 |    0 | remove                               |
| 9   | Old sandbox keys                                  | v0.1.0 to v0.5.0          |             7 |    8 | remove                               |
| 10  | "No pack is still installed" check                | up to v0.5.0              |            28 |   15 | remove                               |
| 11  | feature-flow and self-review select flows         | v0.2.0 to v0.5.0          |             3 |    0 | remove                               |
| 12  | `auto` flag reinstall                             | up to v0.6.95             |             9 |    0 | remove                               |
| 13  | Same plugin from another marketplace              | before v0.1.0             |            10 |   10 | remove                               |
| 14  | Marketplace re-pin                                | v0.1.2 to v0.6.28         |            26 |   30 | remove                               |
| 15  | Old executable name                               | before the rename, v0.6.7 |             1 |    0 | remove                               |
| 16  | Claude Code older than 2.1.285                    | not our version           |            11 |   13 | remove                               |
| 17  | Version from a pinned url plugin                  | up to v0.5.0              | 0 (1 changes) |   17 | remove                               |
| 18  | Adopt a Context7 entry we did not record          | no version                |            21 |   54 | remove                               |

### What each one is, and what breaks

**1. Leftovers.** `steps/leftovers.ts` (all 88), `core/tools.ts:128-134`, `core/plugins.ts:102-104` (`pluginDataDir`), `system/net.ts:4`, `:35-54` (`stopLocalServer`), `system/files.ts:78-96` (`removeAll`), `install.ts:54`, `:276-277`, `:308`, `steps/codex.ts:30`, `:42-43`, `:289-294`. Tests: `steps/leftovers.test.ts` (154), `core/tools.test.ts:89-97`, `core/fixtures/uv-tool-list.txt`, `core/plugins.test.ts:216-222`, `system/net.test.ts:86-112`, `system/files.test.ts:51-78`, `steps/codex.test.ts:51`, `:174-189`, `:223-236`.
Breaks: a machine that skipped v0.6.74 to v0.6.95 keeps the uv tools, the uv copy and headroom-trim's folder. They are dead files.
`removeAll` serves pieces 1 and 6, so it goes only with both.

**2. `RETIRED`.** `core/codex.ts:10-11`, `:50`, `:54-55`; `steps/codex.ts:197-206`. Tests: `core/codex.test.ts:33-43`, `steps/codex.test.ts:155-173`, `:190-222`.
The list holds only graphify and serena. hallmark also shipped for Codex, left the catalog in 5be455a1, and is missing from the list. This machine has hallmark installed, and no rerun would remove it.
Replace it with "installed from our marketplace and not in the catalog". `installedCodex` already returns only names from our marketplace (`core/codex.ts:37`), so nothing foreign is at risk. Keep "a failed removal of a retired plugin does not stop the step" (`:201-205`). Tests at `core/codex.test.ts:31` and `:37` use the name `foreign` and need rewording. Net saving is small.

**3. Claude Code settings.** `core/settings.ts:102-109`. Tests: `core/settings.test.ts:56-66`, `:69-121`.
Breaks: an old `custom:dead-skills:night-city` theme or a `ccstatusline` status line stays until you delete it.

**4. Codex theme.** `core/codex.ts:83-96`, `system/harness-setup.ts:24-50`, `steps/codex.ts:223-228`. Tests: `system/harness-setup.test.ts:1-183`, `core/codex.test.ts:44-68`, `steps/codex.test.ts:502-557`.
Breaks: `theme = "night-city"` and its file stay. v0.6.25 installed the theme file on every run, and this machine ran it, so check here.

**5. Rules block.** `core/rules-migration.ts` (40), `core/codex.ts:59-71` (`managedRules`, called only by a test), `system/harness-setup.ts:1-23`, `steps/codex.ts:2-4`, `:295`, `:298`, `:301-364`. Tests: `core/rules-migration.test.ts` (41), `core/agents.test.ts:42-57`, `steps/codex.test.ts:1`, `:419-490` (12 generated tests), `system/harness-setup.test.ts:184-196`.
No tagged installer ever wrote the block. v0.6.6 has no Codex step. v0.6.7, the first with one, already has `managedRules` without a caller in `steps/codex.ts`. Only a build from the branch behind #96 could have written it.
With it goes the hook side, up to 177 lines: the receipt and block detection in `tools/harness-compiler/src/runtime/run.mjs:11-62`, `runtime/codex.mjs:17-23`, `plugins/default/hooks/rules.mjs` (15), `plugins/default/hooks/rules.test.mjs:1-35`, `tools/harness-compiler/test/runtime.test.mjs:204-274`. The hook must still print the rules, and one short test of that should stay.
`plugins/catalog.json:5` and `adapters/handlers` in `run.mjs:7-10` name `rules.mjs`, so change them together. Also `tools/harness-compiler/src/templates/codex.ts:48` and `README.md:83-87`.
Breaks: nothing, unless `~/.codex/AGENTS.md` holds `<!-- dead-agent-skills:start -->`. Then the rules load twice.

**6. Old binaries.** `core/tools.ts:100-127`, `install.ts:288-289`, `:319-326`, `steps/binaries.ts:10`, `context.ts:11`, `steps/codex.ts:60-64` (PATH lookup that ignores `~/.claude/bin`). Tests: `core/tools.test.ts:103-143`, `steps/codex.test.ts:259-297`.
Keep `pluginInstallPath` and `shippedToolPath`: they find the shipped agent-browser.
Breaks: old binaries stay on disk. If `~/.claude/bin` is on PATH, Codex could register an old server from there.

**7. Concise style.** `install.ts:108-110`, `:332-333`, `context.ts:44-49` (`remove`, also used by 8), `core/settings.ts:119`, `:122-124`. The rule becomes `if (outputStyleInPlace) out.outputStyle ??= 'i-have-adhd'`. Tests: `core/settings.test.ts:44-45`, `:48-49`.
Our own file shipped v0.6.26 to v0.6.59; the built-in `Concise` was set v0.6.60 to v0.6.81.
Breaks: a machine still on `Concise` keeps it.

**8. Rules file.** `install.ts:107`, `:334-335`. v0.1.0 already only deletes it. Breaks: nothing.

**9. Sandbox keys.** `core/settings.ts:8`, `:54-55`, `:145-148`. Tests: `core/settings.test.ts:132-139`.
This also deletes sandbox settings you turn on yourself today, on every run. Removing it is a fix.

**10. Packs check.** `core/plugins.ts:89-94`, `steps/plugins.ts:88-89`, `:96`, `:103`, `:124-138`, `install.ts:274-275`, `:284`. Tests: `core/plugins.test.ts:100-114`.
Breaks: nothing; the general retirement below still uninstalls them. Each run saves one `claude plugin list`.

**11. feature-flow.** `install.ts:170-172`. Breaks: a v0.5.0 machine must tick flows itself.

**12. `auto` flag.** `install.ts:265-273`. Both cases in its comment are past: web-mcp is now a dependency of dead-skills (`plugins/catalog.json:6`), so prune keeps it. Breaks: nothing once dead-skills is updated; updates run before the prune (`steps/plugins.ts:109-123`).

**13. Duplicates.** `core/plugins.ts:77-80`, `steps/plugins.ts:70`, `:75-79`. Tests: `core/plugins.test.ts:66-75`.
strip-defaults removes foreign copies without it. Breaks: no warning when the same plugin name is installed from a second marketplace.

**14. Re-pin.** `core/release.ts:16-26`, `steps/settings.ts:49-60`, `steps/plugins.ts:31`, `:37-38`. Tests: `core/release.test.ts:29-45`, `:47-59`.
It covers entries pinned to a tag (v0.1.2 to v0.6.0), the old repository name (until v0.6.28), or a hand-added marketplace without `@release`.
Breaks: on such a machine Claude Code refuses the add and the installer exits (`steps/plugins.ts:39-40`). Change that message to say `claude plugin marketplace remove dead-claude-skills` first. A fresh install has no entry and is not affected (`core/release.ts:21`).
Keep it if you plan to rename the repository again.

**15. Alias.** `package.json:19`, `README.md:48`, `AGENTS.md:188`. Breaks: only a typed `dead-claude-skills`; npx runs the package's own name.

**16. Old Claude Code.** `core/config.ts:35-36`, `:41`, `:46`, `:48`, `:70-75`, and the `--version` call in `steps/config.ts:26`. Tests: `core/config.test.ts:59-61`, `:68-77`, and the `old` cases in `steps/config.test.ts:12`. This machine runs 2.1.353 (measured).
The `{ installed: [...] }` reading of `claude plugin list` (`install.ts:129-133`, `steps/plugins.ts:131`) can go too: 2.1.353 prints a plain array (measured). Breaks: nothing on current Claude Code.

**17. Url version.** `core/plugins.ts:112`, test `core/plugins.test.ts:164-180`. The only url plugin is Atlassian, unpinned and Codex-only (`plugins/catalog.json:75-85`).

**18. Context7 adoption.** `core/codex.ts:14-29`, `steps/codex.ts:175-179`. Tests: `core/codex.test.ts:8-25`, `steps/codex.test.ts:331-348`, `core/fixtures/codex-mcp-list.json`.
It exists since v0.6.32 for a lost `state.json`. It also helps someone who ran the hand command from the Codex README (`tools/harness-compiler/src/templates/codex.ts:48`). It covers one of six servers.
Breaks: in that case the step stops with "already exists outside this install"; run `codex mcp remove dead-agent-skills-dead-skills` once.

## Dead or needless code that is not about old versions

| piece                                                                                            | where                                                                                                               | src | test | verdict |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | --: | ---: | ------- |
| `bulk`, `configEnv`, `configDir`, `configureArgs`, `diagnostics`: set but never read by the flow | `core/options.ts:12,70,76`, `core/agents.ts:8-9,16-17,23-24`, `core/config.ts:76-77`, `core/catalog.ts:11-16,49-55` |  24 |   10 | remove  |
| "Missing on PATH" list for jq and python3                                                        | `core/binaries.ts:5-19`, `install.ts:337-338,352-358`                                                               |  24 |   14 | remove  |
| Second validation of our own `catalog.json`                                                      | `system/catalog.ts:9-43`, `system/catalog.test.ts:10-37`                                                            |  35 |   28 | remove  |
| Test that compiles and loads the packed installer                                                | `system/catalog.test.ts:38-63`                                                                                      |   0 |   26 | remove  |
| Options that depend on other options                                                             | `core/plugins.ts:69-76`, `install.ts:145-150,193-196,222`, `steps/codex.ts:115-119`, `ui/view.ts:33,133-140`        |  33 |   31 | remove  |

- **jq and python3:** the list ties them to dead-skills, which uses neither (`rg` over `plugins/default` finds none). Only paper-lookup's scripts in flows use python3. Without the list you no longer get that hint.
- **Catalog validation:** the compiler already checks the same file (`tools/harness-compiler/src/schema/catalog.ts`). A broken file then fails the build, not the installer.
- **Packed test:** `test.yml:59-80` packs the real tarball and loads every module. The local test is the only one that also runs on Windows or before a push (inferred).
- **Option dependencies:** every dependency in `plugins/catalog.json` is dead-skills or web-mcp, both always installed. So the map is always empty today. You would need it again if web-mcp leaves the bundle.

## Looks like compatibility, but keep it

| piece                                                                            | why                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `newerInstaller` (`core/release.ts:29-39`, `install.ts:75-86`)                   | npx caches by URL. Without it, `latest/` keeps running the first installer it fetched. It is also how 0.6.x copies reach 0.7.0.                                                                                   |
| `retiredPlugins` and prune (`core/plugins.ts:85-87`, `steps/plugins.ts:119-123`) | The only thing that uninstalls plugins 0.7.0 drops. `steps/leftovers.ts:2` mentions `forceRemoveDeletedPlugins`, but our marketplace never sets it (`tools/harness-compiler/src/targets/claude-code.ts:106-124`). |
| `state.json` and its `version`                                                   | Says which MCP entries are ours, and retries an interrupted run.                                                                                                                                                  |
| `outdated` and "never downgrade" (`core/plugins.ts:118-128`)                     | Normal updates. See the options below.                                                                                                                                                                            |
| `replaceBin`'s `.old-<pid>` (`system/files.ts:41-76`)                            | Windows cannot replace a running exe.                                                                                                                                                                             |
| `rename` retries (`system/files.ts:16-28`)                                       | Virus scanner or editor holding the file on Windows.                                                                                                                                                              |
| `trustSystemCerts` (`system/net.ts:14-22`)                                       | HTTPS inspection at work.                                                                                                                                                                                         |
| `??=` and "user's value wins" in `mergeSettings`                                 | Normal reruns.                                                                                                                                                                                                    |
| `"<path>"` in the dcg hook match (`core/settings.ts:57-63`)                      | An older dcg format, one regex branch. Not worth a change.                                                                                                                                                        |
| Marketplace id `dead-claude-skills` (`core/release.ts:5`)                        | The old name, but it is the live id. Changing it means reinstalling every plugin and entering saved settings again. No lines saved.                                                                               |

## Optional features, not compatibility

Lines overlap where features share code.

| feature                               |                      src | test | what you lose                                                                          | verdict                        |
| ------------------------------------- | -----------------------: | ---: | -------------------------------------------------------------------------------------- | ------------------------------ |
| Codex support in the installer        |                      867 | 1258 | Installing Codex by hand: marketplace commands, binaries, `codex mcp add`              | owner decides                  |
| Clean slate (danger zone)             |                      104 |   87 | Reset of `~/.claude` with backup                                                       | owner decides, lean remove     |
| strip-defaults (danger zone)          |                       37 |   33 | One tick that removes foreign plugins and Anthropic defaults                           | owner decides                  |
| dcg toggle                            |                       58 |   77 | dcg itself stays installed; toggle becomes one command in the README                   | owner decides                  |
| web-builtins-off as a choice          |                       31 |   28 | The choice. Could always be on when the browser works                                  | owner decides                  |
| Updates page and update run           |                       38 |   59 | Immediate updates; `autoUpdate: true` (`core/settings.ts:139`) already updates plugins | owner decides                  |
| mcp-azure prompts                     |                      157 |  156 | `/plugin configure` in Claude Code asks instead                                        | follows the mcp-azure decision |
| Login-shell node check                |                       45 |   81 | The warning that hooks have no node                                                    | owner decides                  |
| "No build for this platform" handling |                       28 |  113 | Clear text on macOS and ARM, which you don't use                                       | owner decides, lean remove     |
| Night City colours in the screens     |                       20 |    7 | Own colours; also `THIRD_PARTY.md:153-158`                                             | owner decides                  |
| Output style step                     | 28 + 350 assets and sync |  152 | i-have-adhd on new machines                                                            | keep                           |
| agent-browser step                    |                          |      | Chrome for web-mcp, your most used server                                              | keep                           |

Notes:

- **Codex.** The count includes pieces 2, 4, 5 and 18, so don't add them. After it, the installer downloads nothing: `downloadBin`, `replaceBin` and `steps/tools.ts` serve only Codex. The last session here is 2026-11-22 and the plugins are at 0.6.25.
- **strip-defaults stays on.** It starts ticked when the settings show it (`install.ts:168`), and then every run removes any foreign plugin you added since.
- **skill-creator** is the only plugin offered from Anthropic's marketplace. It is the reason `install.ts` adds that marketplace for everyone (`steps/plugins.ts:42-52`).
- **A larger cut is possible.** Since v0.6.71 the plugins carry their binaries, so the marketplace alone works on Claude Code. Only the installer does settings keys, the style, Chrome, dcg and Codex.

## Docs that change with it

| file                             | lines                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `docs/components/installer.md`   | `:7`, `:17-20`, `:32-56`, `:68-71`. Line 44 says the Night City cleanup "stays in for good"; that rule is withdrawn |
| `README.md`                      | `:45-48`, `:63-64`, `:74-76`, `:83-87`                                                                              |
| `AGENTS.md`                      | `:24-25`, `:65-66`, `:188-189`                                                                                      |
| `docs/components/ci.md`          | `:35-38`                                                                                                            |
| `docs/components/packs.md`       | `:8-9`                                                                                                              |
| `docs/components/flows.md`       | `:70`                                                                                                               |
| `plugins/default/README.md`      | "The installer removes old installs of both"                                                                        |
| `GLOSSARY.md`                    | "Retired plugin"                                                                                                    |
| `docs/adr/0008`, `docs/adr/0016` | 37 + 47 lines, about uv and serena, both gone. `0016:17` and `0018:40,69` refer to 0012 and 0008                    |

## Order and risks

1. Fix or drop the blocking test.
2. Run the newest 0.6.x installer on each machine, Windows included, for both agents. v0.6.95 is the newest release.
3. Then publish 0.7.0.
4. After 2, check by hand: hallmark on Codex (`codex plugin remove hallmark@dead-agent-skills`), and `~/.codex/AGENTS.md` for our block.

- The test floor is 85% of lines over `tools/installer/**` (`scripts/test.mjs:48-51`). Deleting well-tested files can lower the percentage. Not measured.
- `core/fixtures/installed_plugins.json` (112 lines) serves one test of `pluginInstallPath`; two entries would do.
- `scripts/repo-facts.test.mjs:71` excepts `release.test.ts` for the old repository name; drop that with piece 14.

## Not checked

- Windows machines.
- Whether this machine's Codex still has the Night City theme or old binaries; I did not read your home folder.
- Claude Code's own behaviour on a mismatched marketplace entry; taken from the comment at `core/release.ts:16-18`.
