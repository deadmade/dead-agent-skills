# Installer and packages follow-ups: plan

<!-- glance -->

```
Plan: Installer and packages follow-ups: plan · 6 tasks · ~395 lines · 38 files
 1  [1 The version an update r…]  [3 The unused parts]
 2  [2 A clean slate without e… ←1]
 3  [4 Claude Code uninstalls … ←2]
 4  [5 Codex's variables and A… ←4]
 5  [6 The paper search behind… ←5]

#  does                                                          files  adds                            size
1  The installer's summary says which version a plugin has aft…  6      the function `reachedVersion`…  ~125
2  The installer no longer tries to uninstall Claude Code's bu…  5      nothing new                     ~55
3  Deletes an address and a setting field nobody reads, and ma…  8      nothing new                     ~50
4  The marketplace file tells Claude Code to uninstall a plugi…  9      the key `forceRemoveDeletedPl…  ~35
5  Codex passes the user's proxy and folder variables to the s…  8      nothing new                     ~60
6  web-mcp's client for public hosts lets the user's own proxy…  2      nothing new                     ~70
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                        | what                                                                    | req |
| --------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------- | --- |
| entry point     | `tools/installer/install.ts:183`                             | hands the updates to `applyPlugins`                                     | R1  |
| module touched  | `tools/installer/steps/plugins.ts:74`                        | records what an update really reached                                   | R1  |
| module touched  | `tools/installer/core/plugins.ts:90`                         | reads the version an update reached from claude's answer                | R1  |
| module touched  | `tools/installer/core/plugins.ts:61`                         | `foreignPlugins` leaves out built-in plugins                            | R4  |
| module touched  | `tools/installer/core/settings.ts:180`                       | `resetSettings` keeps only dcg's commands                               | R5  |
| module touched  | `tools/installer/core/tools.ts:43`                           | `resolveTool` loses the release address and its `version`               | R7  |
| call site       | `scripts/place-binaries.mjs:29`                              | calls `resolveTool` without a version                                   | R7  |
| call site       | `tools/installer/steps/binaries.ts:15`                       | takes its arguments from `configureArgs`                                | R7  |
| module touched  | `tools/harness-compiler/src/targets/claude-code.ts:106`      | the marketplace file asks for the removal of dropped plugins            | R2  |
| module touched  | `tools/harness-compiler/src/targets/codex-antigravity.ts:39` | the variables every server gets in Codex                                | R3  |
| module touched  | `tools/harness-compiler/src/schema/manifest.ts:54`           | a setting no longer takes `env`                                         | R7  |
| must not change | `tools/installer/steps/plugins.ts:39`                        | a failed refresh is still a problem in the summary, and the run goes on | R1  |
| must not change | `tools/installer/core/plugins.ts:65`                         | the installer still removes retired plugins itself                      | R2  |
| must not change | `tools/installer/core/settings.ts:133`                       | the strip toggle still switches off the two built-in plugins it names   | R4  |
| must not change | `tools/installer/core/tools.ts:60`                           | agent-browser is still downloaded by address and checked by hash        | R7  |

### Flow

```flow
inst  @1,1  Installer                                {key}
cli   @2,1  claude plugin update
sum   @3,1  Summary | the version really reached     {new}
build @1,2  Package build                            {key}
mk    @2,2  Marketplace file
sess  @3,2  Session start | removes dropped plugins  {new}
cx    @2,3  Codex package
srv   @3,3  Plugin servers | proxy, data folder      {new}
inst -> cli
cli -> sum: answer    {new}
build -> mk
mk -> sess            {new}
build -> cx
cx -> srv: variables  {new}
```

### Files

```files
~ tools/installer/steps/plugins.ts  a true line per update
    ~ applyPlugins  records the version an update reached
~ tools/installer/steps/plugins.test.ts  the reached and the not reached version
~ tools/installer/core/plugins.ts  the reached version; built-in plugins are not ours to uninstall
    + reachedVersion  reads the version from claude's answer
    ~ foreignPlugins  skips ids of the builtin marketplace
~ tools/installer/core/plugins.test.ts  a built-in id, captured answers
+ tools/installer/core/fixtures/plugin-update.json  answers claude really gave
~ tools/installer/core/settings.ts  only dcg's commands survive a clean slate
    ~ hasDcgHook  shares its test for one command
    ~ resetSettings  filters inside an entry
~ tools/installer/core/settings.test.ts  an entry dcg shares
~ tools/installer/core/tools.ts  no address for our own servers
    ~ resolveTool  without version
~ tools/installer/core/tools.test.ts  without version and address
~ tools/installer/steps/binaries.ts  uses configureArgs
    ~ saveSelfConfigured  same arguments, one owner
~ scripts/place-binaries.mjs  calls resolveTool without a version
    ~ placeBinaries  one argument less
~ scripts/place-binaries.test.mjs  same call
~ tools/harness-compiler/src/targets/claude-code.ts  the removal key
    ~ claudeCode  marketplace gets the key
~ tools/harness-compiler/src/targets/codex-antigravity.ts  more variables for Codex
~ tools/harness-compiler/src/model.ts  a setting without env
    ~ ConfigField  loses env
~ tools/harness-compiler/src/schema/manifest.ts  a setting without env
    ~ parseManifest  env is an unknown field
~ tools/harness-compiler/test/build.test.ts  the key and the variable list
~ tools/harness-compiler/test/schema.test.ts  env on a setting fails
~ docs/components/installer.md  what the summary and a clean slate do
~ docs/components/harness-compiler.md  the key, Codex's variables
~ docs/components/web-mcp.md  which of its variables reach it in Codex
~ docs/components/http-runner.md  its folder variable in Codex
~ docs/components/ci.md  who uninstalls a retired plugin
~ AGENTS.md  what a removed or renamed plugin does
~ docs/history.md  the idea is done
~ GLOSSARY.md  who removes a retired plugin
~ README.md  dropped plugins, the Azure token prompt
~ plugins/shared/web-mcp/README.md  the variables in Codex
~ plugins/opt-in/mcp/http-runner/README.md  its folder in Codex, the old logins file
```

### Seams

- Whether an update reached its version: resolved in `tools/installer/steps/plugins.ts`, from the version `core/plugins.ts` reads out of the answer; never seen by `install.ts` or the summary, which gets finished lines.
- When a retired plugin goes: resolved in the marketplace file that `targets/claude-code.ts` writes and in the installer's own step; never seen by `plugins/` or the other two targets.
- Which of the user's variables a server gets in Codex: resolved in `targets/codex-antigravity.ts`; never seen by the plugins' sources, the servers or the Claude Code target.

### Decisions

- **D1** What does the summary say when a plugin did not reach the new version? → A problem line with its real version; updates are still tried after a failed refresh (the user)
- **D2** How does a dropped plugin leave a machine? → `forceRemoveDeletedPlugins: true` in Claude Code's marketplace file, no `renames` list; the installer keeps removing them too (the user)
- **D3** Which variables do the servers get in Codex? → The four proxy variables in both cases, `XDG_DATA_HOME`, `WEB_MCP_SEARCH_DIR`, `WEB_MCP_AGENT_BROWSER` and, added after the plan review, `HTTP_RUNNER_DIR`, for every server, as with the five of today (the user)
- **D4** What happens to the other six items? → Built as listed in the question (the user)
- **D5** Where does the reached version come from? → `newVersion` in the answer of `claude plugin update --json`, the same in 2.1.269, 2.1.334 and 2.1.358; an answer without one counts as not reached (my call)
- **D6** Does a dropped plugin need a release of its own before the key? → No: a plugin that still named the removed one kept loading on 2.1.358, so no rule is added (my call)
- **D7** Is an ADR needed? → No: the key is one line and can be taken out again (my call)
- **D8** What happens to http-runner's saved logins in Codex? → They move to the folder that `HTTP_RUNNER_DIR` or, on Linux, `XDG_DATA_HOME` names, as in Claude Code, and its README names the old file (the user)
- **D9** Where is the reached version read? → In `core/plugins.ts`, tested on captured answers, as `installer.md` asks (the user, with the plan review's other small corrections)
- **D10** Does the plugin list need a new check now that a missing name uninstalls? → No: `tools/installer/core/plugins.test.ts` fails when a plugin is missing (measured) (the user)

## Global Constraints

- Spec: [spec.md](spec.md). Work on the branch `installer-and-packages-follow-ups`; never push, never open a pull request.
- Whether an update reached its version: resolved in `tools/installer/steps/plugins.ts`, from the version `core/plugins.ts` reads out of the answer; never seen by `install.ts` or the summary, which gets finished lines.
- When a retired plugin goes: resolved in the marketplace file that `targets/claude-code.ts` writes and in the installer's own step; never seen by `plugins/` or the other two targets.
- Which of the user's variables a server gets in Codex: resolved in `targets/codex-antigravity.ts`; never seen by the plugins' sources, the servers or the Claude Code target.
- One implementation gets no interface; one caller gets no helper; no option nobody sets. `reachedVersion` is the one exception: `installer.md` wants a parser in `core/`, tested on captured output.
- No stack skill matches Tasks 1 to 5: they are TypeScript, JavaScript and Markdown. Task 6 is Rust: rust-skills `rust-best-practices`.
- Run commands from the repository root inside `nix develop` (Node 26). Run `npm run build:harnesses` before a single test, and only one build or `npm test` at a time.
- Format only the files you changed: `treefmt <files>`, by name.
- A commit message is one sentence with no co-author line. Stage files by name.
- Docs are in plain, short sentences like the text around them.

## Test seams

- `reachedVersion` (`core/plugins.ts`) on captured answers: catches a misread version, on Windows too. Misses a changed answer of a later `claude`.
- `applyPlugins` (`steps/plugins.ts`) with a fake `claude` on PATH: catches a wrong summary line. Misses a changed answer of the real `claude`; skipped on Windows, like the tests beside it.
- `foreignPlugins` (`core/plugins.ts`): catches a built-in plugin in the removal list. Misses built-ins that Claude Code would name differently.
- `resetSettings` and `hasDcgHook` (`core/settings.ts`): catch a foreign command that survives. Miss hook shapes dcg doesn't write today.
- `resolveTool` (`core/tools.ts`) and `placeBinaries` (`scripts/place-binaries.mjs`): catch a wrong archive name or a lost download address. Miss a renamed release asset.
- `buildTree` (`tools/harness-compiler`): catches a missing key or variable in the packages. Misses what Claude Code and Codex do with it; `npm run check:harnesses` starts the servers in Codex.
- `parseManifest` (`schema/manifest.ts`): catches a setting with `env`. Misses nothing the spec asks for.

## Review Focus

- The marketplace is already ahead of this installer: an update that reaches a newer version is a success and names that version (Task 1).
- The update's answer is empty, `null` or not JSON: a problem line, no crash (Task 1).
- Hook entries without a `hooks` list, or a `PreToolUse` without dcg: a clean slate doesn't crash and writes no empty `hooks` (Task 2).

## Tasks

### Task 1: The version an update really reached

**Does:** The installer's summary says which version a plugin has after an update, and lists a plugin that stayed behind as a problem.
**Delivers:** R1
**Depends on:** none
**Adds:** the function `reachedVersion` in `core/plugins.ts`, the fixture `core/fixtures/plugin-update.json`
**Size:** ~125

**Files:**

- Create: `tools/installer/core/fixtures/plugin-update.json`
- Modify: `tools/installer/core/plugins.ts`
- Modify: `tools/installer/steps/plugins.ts`
- Modify: `docs/components/installer.md`
- Test: `tools/installer/core/plugins.test.ts`
- Test: `tools/installer/steps/plugins.test.ts`

**Interfaces:**

- Produces: `reachedVersion(out: string): string | undefined` in `core/plugins.ts`.

- [ ] **Step 1: Write the fixture.** These are answers Claude Code 2.1.358 gave on 2026-12-26 for a test plugin; keep them as they are:

```json
{
  "_source": "Answers of `claude plugin update a@tmk --json` (Claude Code 2.1.358, 2026-12-26, a test marketplace), both with exit 0. up_to_date: the marketplace copy could not be refreshed and 2.0.0 was out. updated: after a refresh.",
  "up_to_date": {
    "command": "update",
    "outcome": "ok",
    "plugin": "a@tmk",
    "pluginId": "a@tmk",
    "scope": "user",
    "message": "a is already at the latest version (1.0.0).",
    "updateOutcome": "up_to_date",
    "oldVersion": "1.0.0",
    "newVersion": "1.0.0"
  },
  "updated": {
    "command": "update",
    "outcome": "ok",
    "plugin": "a@tmk",
    "pluginId": "a@tmk",
    "scope": "user",
    "message": "Plugin \"a\" updated from 1.0.0 to 2.0.0 for scope user. Restart to apply changes.",
    "updateOutcome": "updated",
    "oldVersion": "1.0.0",
    "newVersion": "2.0.0"
  }
}
```

- [ ] **Step 2: Write the failing tests.** In `core/plugins.test.ts`, `reachedVersion reads the version claude names after an update`: `'1.0.0'` for the stringified `up_to_date`, `'2.0.0'` for `updated`, and `undefined` for `''`, `'not json'`, `'null'` and `'{}'`. A comment here and at the "names no version" row below says that these are assumed shapes, never seen. In `steps/plugins.test.ts`, move the fake-`claude` setup of `commands` into a helper that takes the script's body and an async action, so both groups share it. The fake prints an answer with `echo '<JSON.stringify(answer)>'`: only its own folder is on PATH, so `cat` isn't there. Then add, each with `{ skip: NO_SCRIPTS }`, calls of `applyPlugins({ install: [], remove: [], retired: [], updates: [{ id: 'a@tmk', from: '1.0.0', to }], removedBefore: false })`:

| test                                                              | `to`    | fake `claude`               | `done`                        | `failures`                                                                |
| ----------------------------------------------------------------- | ------- | --------------------------- | ----------------------------- | ------------------------------------------------------------------------- |
| an update that reached its version is done                        | `2.0.0` | prints `updated`, exit 0    | `updated a@tmk 1.0.0 → 2.0.0` | none                                                                      |
| an update that stayed behind is a problem, though claude exits 0  | `2.0.0` | prints `up_to_date`, exit 0 | none                          | `a@tmk is still at 1.0.0; this release has 2.0.0`                         |
| an update that got only part of the way names where it is         | `3.0.0` | prints `updated`, exit 0    | none                          | `a@tmk is still at 2.0.0; this release has 3.0.0`                         |
| an update to a newer version than this release has names that one | `1.5.0` | prints `updated`, exit 0    | `updated a@tmk 1.0.0 → 2.0.0` | none                                                                      |
| an update whose answer names no version is a problem              | `2.0.0` | prints nothing, exit 0      | none                          | `a@tmk: claude named no version after the update; this release has 2.0.0` |
| an update that fails keeps claude's error                         | `2.0.0` | `echo offline >&2; exit 1`  | none                          | `updated a@tmk 1.0.0 → 2.0.0: offline`                                    |

The stayed-behind test also spies on `process.stdout.write` (`t.mock.method`, which still writes) and asserts that the progress line says `failed`, not `done`.

- [ ] **Step 3: Run them.** `npm run build:harnesses && node --test tools/installer/core/plugins.test.ts tools/installer/steps/plugins.test.ts`. Expected: `core/plugins.test.ts` fails on the missing export; in `steps/plugins.test.ts` every new test fails except the first and the last.
- [ ] **Step 4: Implement.** `reachedVersion` returns the answer's `newVersion` and never throws. In `applyPlugins`, change the `updates` loop only: call `claude(undefined, 'plugin', 'update', u.id, '--json')` inside `progress` and judge the answer there, so that a plugin that stayed behind prints `failed` with its problem on the progress line too. Reached means `version === u.to || newer(version, u.to)` (`newer` from `core/release.ts`). When the command itself failed, `record` it with today's label. The other loops keep `run`.
- [ ] **Step 5: Run the tests again** with the same command. Expected: all pass.
- [ ] **Step 6: Document.** In `docs/components/installer.md`, after "It then updates our installed plugins …", say: `claude plugin update` exits 0 when the marketplace copy has nothing newer, so the summary goes by the `newVersion` in its answer (`reachedVersion`), and a plugin that stayed behind is a problem line.
- [ ] **Step 7: Check and commit.** `npm run typecheck` exits 0. Commit: `fix(installer): name the version an update really reached in the summary`

### Task 2: A clean slate without errors and leftovers

**Does:** The installer no longer tries to uninstall Claude Code's built-in plugins, and a clean slate keeps only dcg's own hook command.
**Delivers:** R4, R5
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~55

**Files:**

- Modify: `tools/installer/core/plugins.ts`
- Modify: `tools/installer/core/settings.ts`
- Modify: `docs/components/installer.md`
- Test: `tools/installer/core/plugins.test.ts`
- Test: `tools/installer/core/settings.test.ts`

- [ ] **Step 1: Write the failing tests.** In `plugins.test.ts`, add `'cc-plugin-telemetry@builtin'` to the installed ids of `foreign plugins and marketplaces spare ours and the official plugins we use`; the expected list stays `['playwright@claude-plugins-official', 'x@y']`. In `settings.test.ts`, add:

```ts
test("a clean slate keeps dcg's command, not the one beside it", () => {
  const dcg = { type: 'command', command: '/home/me/.local/bin/dcg' };
  const other = { type: 'command', command: 'fmt.sh' };
  const reset = (PreToolUse: unknown) => resetSettings({ hooks: { PreToolUse } } as Settings, {}).hooks;
  assert.deepEqual(reset([{ matcher: 'Bash', hooks: [other, dcg] }]), {
    PreToolUse: [{ matcher: 'Bash', hooks: [dcg] }],
  });
  assert.deepEqual(reset([{ matcher: 'Edit' }, { matcher: 'Bash', hooks: [dcg] }]), {
    PreToolUse: [{ matcher: 'Bash', hooks: [dcg] }],
  });
  assert.equal(reset([{ matcher: 'Edit', hooks: [other] }]), undefined);
});
```

- [ ] **Step 2: Run them.** `npm run build:harnesses && node --test tools/installer/core/plugins.test.ts tools/installer/core/settings.test.ts`. Expected: the changed test and the new one fail.
- [ ] **Step 3: Implement.** `foreignPlugins` also leaves out ids whose `marketOf(id)` is `'builtin'`; its comment says that Claude Code can't uninstall them. In `settings.ts`, take the test of one command out of `hasDcgHook` into an unexported `isDcg`, and let `resetSettings` keep each entry that has a dcg command, with its other fields and only its dcg commands. `hasDcgHook` keeps its signature. `STRIP_PLUGINS` stays.
- [ ] **Step 4: Run the tests again** with the same command. Expected: all pass, the `dcg-hooks.json` cases included.
- [ ] **Step 5: Document.** In `installer.md`, the sentence on a clean slate says that it keeps dcg's own command and drops one that shares its entry, and one more sentence says that built-in plugins (`…@builtin`) can't be uninstalled and are left out of the removal.
- [ ] **Step 6: Check and commit.** `npm run typecheck` exits 0. Commit: `fix(installer): leave built-in plugins alone and keep only dcg's own hook command at a clean slate`

### Task 3: The unused parts

**Does:** Deletes an address and a setting field nobody reads, and makes the installer use the arguments its test checks.
**Delivers:** R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~50

**Files:**

- Modify: `tools/installer/core/tools.ts`
- Modify: `tools/installer/steps/binaries.ts`
- Modify: `scripts/place-binaries.mjs`
- Modify: `tools/harness-compiler/src/model.ts`
- Modify: `tools/harness-compiler/src/schema/manifest.ts`
- Test: `tools/installer/core/tools.test.ts`
- Test: `scripts/place-binaries.test.mjs`
- Test: `tools/harness-compiler/test/schema.test.ts`

**Interfaces:**

- Produces: `resolveTool(name: string, platform: string, arch: string, tools = TOOLS): Asset | undefined`, with `Asset.url?: string` set for github tools only.

- [ ] **Step 1: Change the tests.** Drop the version argument from every `resolveTool` call in both test files. In `release tool: the archive built for this machine`, replace the assertion on `win.url` with `assert.equal(win.url, undefined)`. In `schema.test.ts`, add `{ description: 'd', config: { token: { type: 'string', title: 'T', env: 'TOKEN' } } }` to the `bad` list of the manifest test.
- [ ] **Step 2: Run them.** `npm run build:harnesses && node --test tools/installer/core/tools.test.ts scripts/place-binaries.test.mjs tools/harness-compiler/test/schema.test.ts`. Expected: failures in `tools.test.ts` and `schema.test.ts`. `place-binaries.test.mjs` still passes here; it fails after Step 3 when `place-binaries.mjs` keeps its old call.
- [ ] **Step 3: Implement.** Remove `version` and the release `url` from `resolveTool`, the `RELEASES` import, and the sentence on `version` in its comment. `placeBinaries` calls it without a version, and its comment on the missing version goes. Remove `env` from `ConfigField` and from `parseManifest`'s field list and copy; a server's `env` stays. `saveSelfConfigured` calls `claude(JSON.stringify(values), ...configureArgs(plugin))`.
- [ ] **Step 4: Run the tests again** with the same command plus `tools/installer/core/config.test.ts`. Expected: all pass.
- [ ] **Step 5: Check and commit.** `npm run typecheck` exits 0, and `git grep -n "RELEASES" tools/installer` names only `core/release.ts`, and `git grep -n "values-stdin" tools/installer` only `core/config.ts` and its test. Commit: `refactor: drop the installer's unused download address and the unused env field of a setting`

### Task 4: Claude Code uninstalls retired plugins

**Does:** The marketplace file tells Claude Code to uninstall a plugin this repository no longer ships.
**Delivers:** R2
**Depends on:** Task 2
**Adds:** the key `forceRemoveDeletedPlugins` in Claude Code's marketplace file
**Size:** ~35

**Files:**

- Modify: `tools/harness-compiler/src/targets/claude-code.ts`
- Modify: `docs/components/harness-compiler.md`
- Modify: `docs/components/installer.md`
- Modify: `docs/components/ci.md`
- Modify: `docs/history.md`
- Modify: `AGENTS.md`
- Modify: `GLOSSARY.md`
- Modify: `README.md`
- Test: `tools/harness-compiler/test/build.test.ts`

- [ ] **Step 1: Write the failing test.** In `the neutral sources compile to the native distribution and its marketplace`, add `assert.equal(cc('marketplace.json').forceRemoveDeletedPlugins, true);`.
- [ ] **Step 2: Run it.** `npm run build:harnesses && node --test tools/harness-compiler/test/build.test.ts`. Expected: that test fails.
- [ ] **Step 3: Implement.** `marketplace()` in `claude-code.ts` writes `forceRemoveDeletedPlugins: true` after `owner`, with a comment: Claude Code then uninstalls a plugin that is no longer listed, at its next start.
- [ ] **Step 4: Run the test again** with the same command, then `claude plugin validate .` (not `.claude-plugin`). Expected: pass, and no "Unknown field" warning. Read the output: `npm test` runs this command too, but a warning doesn't fail it.
- [ ] **Step 5: Document.**
  - `harness-compiler.md`, at `plugins/catalog.json` under **The neutral form**: once a plugin is taken out of the catalogue or renamed, Claude Code uninstalls the old name at its next start after it refreshed its marketplace copy; plugins from managed settings stay. Seen on Claude Code 2.1.358. `tools/installer/core/plugins.test.ts` fails when a plugin is missing.
  - `ci.md`, the sentence "Removing a plugin from the marketplace is enough to retire it": Claude Code uninstalls it at its next start after it refreshed its marketplace copy, or the installer does; plugins from managed settings stay.
  - `AGENTS.md`, the rule on renaming a plugin: Claude Code uninstalls the old name at its next start after it refreshed its marketplace copy, except where managed settings installed it. Don't call the rename case measured; only a dropped plugin was tried.
  - `installer.md`: the installer still removes retired plugins itself, because a run comes before the next start.
  - `README.md`, the bullet on the `release` branch under **What the installer does**: at its next start after such an update, Claude Code also uninstalls plugins this repository no longer offers, those dropped in earlier releases included; plugins from managed settings stay.
  - `docs/history.md`: delete the row on `forceRemoveDeletedPlugins` from **Ideas that still apply**. `main` has rewritten this table since, so expect a merge conflict there: delete the row in `main`'s table.
  - `GLOSSARY.md`: **Retired plugin** is already changed in the working tree and committed here. It reads: "A plugin of ours that the marketplace no longer lists, which machines may still have installed. Claude Code uninstalls it at its next start after it refreshed its marketplace copy, or the installer does, whichever comes first. One from managed settings stays."
- [ ] **Step 6: Check and commit.** `npm run typecheck` exits 0. Commit: `feat: let Claude Code uninstall a plugin this repository no longer ships`

### Task 5: Codex's variables and Antigravity's token prompt

**Does:** Codex passes the user's proxy and folder variables to the servers, and the README says that Antigravity shows the Azure token while it is typed.
**Delivers:** R3, R6
**Depends on:** Task 4
**Adds:** nothing new
**Size:** ~60

**Files:**

- Modify: `tools/harness-compiler/src/targets/codex-antigravity.ts`
- Modify: `docs/components/harness-compiler.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/http-runner.md`
- Modify: `plugins/shared/web-mcp/README.md`
- Modify: `plugins/opt-in/mcp/http-runner/README.md`
- Modify: `README.md`
- Test: `tools/harness-compiler/test/build.test.ts`

- [ ] **Step 1: Change the test.** In `the same sources compile to a package Codex installs`, `env_vars` of plugin `b` is:

```ts
[
  'TOKEN',
  'WEB_MCP_CHROME',
  'WEB_MCP_SEARCH_DIR',
  'WEB_MCP_AGENT_BROWSER',
  'HTTP_RUNNER_DIR',
  'DISPLAY',
  'WAYLAND_DISPLAY',
  'XAUTHORITY',
  'XDG_RUNTIME_DIR',
  'XDG_DATA_HOME',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'ALL_PROXY',
  'NO_PROXY',
  'http_proxy',
  'https_proxy',
  'all_proxy',
  'no_proxy',
];
```

- [ ] **Step 2: Run it.** `npm run build:harnesses && node --test tools/harness-compiler/test/build.test.ts`. Expected: that test fails.
- [ ] **Step 3: Implement.** Rename `BROWSER_VARS` to `PASSED_VARS` and give it these names in this order, without `TOKEN`. Correct the comment at `env_vars`: Codex passes a server only basics such as `HOME`, `PATH` and `LANG`, so the browser, screen, folder and proxy variables are named here.
- [ ] **Step 4: Run the test again** with the same command, then `npm run check:harnesses` (it needs `cargo`). Expected: pass; Codex and Antigravity `ok`, opencode skipped where it isn't installed. The check sets proxy variables itself, and Codex now hands them to the servers for the first time: when it fails, look there first.
- [ ] **Step 5: Document.**
  - `harness-compiler.md`, the **Codex** bullet: the new list, and the corrected sentence on what Codex passes by itself.
  - `web-mcp.md`, the sentence "In Codex only `WEB_MCP_CHROME` of these reaches the server": `WEB_MCP_CHROME`, `WEB_MCP_SEARCH_DIR` and `WEB_MCP_AGENT_BROWSER` of these do; `WEB_MCP_FALLBACK_MS` and `WEB_MCP_PAPERS_MS` still don't.
  - `http-runner.md`, where it names `HTTP_RUNNER_DIR`: it reaches the server in Codex too, by the list in `codex-antigravity.ts`.
  - `plugins/shared/web-mcp/README.md`, under **Configuration**: in Codex, `WEB_MCP_CHROME`, `WEB_MCP_SEARCH_DIR`, `WEB_MCP_AGENT_BROWSER`, `XDG_DATA_HOME` and the proxy variables reach the server from the shell that started Codex. When `WEB_MCP_SEARCH_DIR`, or on Linux `XDG_DATA_HOME`, names another folder than the default, web-mcp in Codex now uses that folder's browser profile, so logins made only in Codex have to be made again. Use an absolute path for `WEB_MCP_SEARCH_DIR`: where a relative one ends up depends on the harness.
  - `plugins/opt-in/mcp/http-runner/README.md`, under **Where typed values live**: Codex passes `HTTP_RUNNER_DIR`, `XDG_DATA_HOME` and the proxy variables on too. When `HTTP_RUNNER_DIR`, or on Linux `XDG_DATA_HOME`, names another folder than the default, logins typed only in Codex before this release are asked for again. The old `logins.json` stays in the default folder; delete it only when no other program still runs http-runner without that variable. Use an absolute path: where a relative one ends up depends on the harness.
  - `README.md`, under **Azure DevOps**: Antigravity can't hide the token, so it is readable on the screen while you type it, and it is saved as plain text in `~/.gemini/config/config.json`.
- [ ] **Step 6: Check everything and commit.** `git grep -nE 'In Codex only|passes only .HOME' -- docs/components tools/harness-compiler/src` finds nothing. `npm test` and `npm run typecheck` exit 0. Commit: `fix: pass the proxy and folder variables to the servers in Codex`

### Task 6: The paper search behind a proxy named by an internal host

**Does:** web-mcp's client for public hosts lets the user's own proxy host through, so the paper search works behind a company proxy.
**Delivers:** R3
**Depends on:** Task 5
**Added:** 2026-12-31, by the user's decision "A proxy named by a private host".
**Adds:** nothing new
**Size:** ~70

**Files:**

- Modify: `tools/web/web-mcp/src/fetch.rs`
- Test: `tools/web/web-mcp/tests/papers.rs`

- [ ] **Step 1: Write the failing tests.** In `tests/papers.rs`, over stdio: with `HTTP_PROXY=http://localhost:<port>` a paper search gets its answers through a proxy on the loopback address. In `fetch.rs`'s own tests, on the resolver of the public-only client: a private name that is not a proxy host is refused although a proxy host is let through.
- [ ] **Step 2: Run them.** `cargo nextest run -p web-mcp`. Expected: the paper search test fails with "error sending request".
- [ ] **Step 3: Implement.** The public-only resolver also accepts private addresses for the host names that stand in `http_proxy`, `https_proxy` and `all_proxy` (both cases, the names `proxied` reads). A value may lack its scheme (`proxy.company:8080`); names compare without case. Everything else stays refused, and what `fetch` checks before a request stays as it is. Keep the change small: pull request #293 changes this file too.
- [ ] **Step 4: Check.** `node scripts/test.mjs rust`, `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all -- --check`. Commit: `fix(web-mcp): search papers behind a proxy that is named by an internal host`
