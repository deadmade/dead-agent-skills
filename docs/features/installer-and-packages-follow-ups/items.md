# installer-and-packages-follow-ups: the parked items

The parked follow-ups of the installer and of the packages the build makes for Claude Code, Codex and Antigravity.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. dg-14

- **What:** When the installer cannot refresh the marketplace copy (for example offline), it reports that failure, but its summary still says "updated <plugin> <old> → <new>" for plugins that in fact stayed at the old version, because `claude plugin update` exits 0 with "already at the latest version".
- **Source:** `docs/features/diagrams-one-place/flow.md`
- **Kind and size:** bug, small
- **Seen:** tools/installer/steps/plugins.ts:36-39 records only the failed refresh and goes on; :91-100 records `updated ${u.id} ${u.from} → ${u.to}` whenever the command exits ok (tools/installer/system/proc.ts:119-120, context.ts:39-42), without reading the version the update reached. plugins.test.ts:42-45 tests only that the refresh failure is listed. The audit's finding 1 evidence shows the exit-0 "already at the latest version (0.6.96)" answer.
- **Files:** `tools/installer/steps/plugins.ts`, `tools/installer/steps/plugins.test.ts`, `tools/installer/install.ts`, `docs/components/installer.md`
- **Note:** Two ways: read the version from `claude plugin update --json`'s answer (or list again) and record what was really reached; or, after a failed refresh, skip the updates and say so. addMarketplaces returns nothing today, so the second needs its result passed to applyPlugins (install.ts:80, :183). The exact JSON of `claude plugin update --json` must be looked at with a real `claude` (CI pins 2.1.319); the existing test fakes `claude` with a shell script and is skipped on Windows. Build before running the installer's tests (AGENTS.md traps).

## 2. hs-31

- **What:** The installer's `resolveTool` still builds a download address for the project's own servers (web-mcp, ado-mcp, http-runner). Nothing reads that address since the installer stopped downloading them; only the file name is used.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** cleanup, small
- **Seen:** tools/installer/core/tools.ts:52-58 builds `url = ${RELEASES}/v${version}/${file}` for `source === 'release'`. The only non-test caller, scripts/place-binaries.mjs:28-31, passes '' as version ('a release tool's archive is read from dist by its file name, never from its URL') and reads `asset.url` only for github tools (:58). tools/installer/core/tools.test.ts:12-19 still asserts the unused url.
- **Files:** `tools/installer/core/tools.ts`, `tools/installer/core/tools.test.ts`, `scripts/place-binaries.mjs`, `scripts/place-binaries.test.mjs`, `docs/components/installer.md`
- **Note:** Removing it also removes the `version` parameter and the RELEASES import in tools.ts; `Asset.url` becomes optional or github-only. tools.test.ts:63-72 ('crates-build.yml packs the archive names resolveTool builds') still needs the file name.

## 3. hs-32

- **What:** With 'clean slate' or 'strip defaults', the installer also tries to uninstall Claude Code's own built-in plugins (ids ending in `@builtin`). They cannot be uninstalled, so the summary shows 7 errors.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** bug, small
- **Seen:** tools/installer/core/plugins.ts:61-62 `foreignPlugins` keeps every installed id whose marketplace is not ours and that is not managed, with no exception for `builtin`; tools/installer/steps/plugins.ts:64-66 runs `claude plugin uninstall` for each. The test tools/installer/core/plugins.test.ts:55 has no `@builtin` case. The right switch for built-ins already exists in tools/installer/core/settings.ts:134 (`STRIP_PLUGINS`, disabled through enabledPlugins).
- **Files:** `tools/installer/core/plugins.ts`, `tools/installer/core/plugins.test.ts`, `docs/components/installer.md`
- **Note:** Check with the installed `claude plugin list --json` how built-in rows look before fixing (claude is on PATH here). The same list feeds the review screen (tools/installer/install.ts:147-150), so the fix also removes them from what the user is shown as 'to remove'. Whether the other built-ins should be disabled instead is a separate question; the parked line only wants the failing uninstalls gone.

## 4. hs-33

- **What:** A clean slate keeps dcg's hook in settings.json, but it keeps the whole hook entry. When dcg shares that entry with another command, the other command survives the clean slate too.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** bug, small
- **Seen:** tools/installer/core/settings.ts:180-182: `out.hooks = { PreToolUse: settings.hooks!.PreToolUse!.filter((e) => hasDcgHook({ hooks: { PreToolUse: [e] } })) }` filters entries, not the commands inside an entry. The test tools/installer/core/settings.test.ts:115-138 only has an entry holding dcg alone.
- **Files:** `tools/installer/core/settings.ts`, `tools/installer/core/settings.test.ts`, `docs/components/installer.md`
- **Note:** Keep the entry's matcher and only its dcg commands. A test for the unfixed bug is marked `todo` by this repository's rule, so write test and fix together. The fixtures in tools/installer/core/fixtures/dcg-hooks.json (what dcg's installers really write) must still pass.

## 5. hs-34

- **What:** The installer's `configureArgs` (the arguments for saving plugin settings over stdin) is called only by its test. The real step writes the same arguments out itself, so the test guards nothing.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** tools/installer/core/config.ts:66 defines `configureArgs`; `git grep configureArgs` finds only tools/installer/core/config.test.ts:5, :67-68 besides old run notes. tools/installer/steps/binaries.ts:15 spells `'plugin', 'configure', plugin, '--values-stdin'` by hand.
- **Files:** `tools/installer/core/config.ts`, `tools/installer/core/config.test.ts`, `tools/installer/steps/binaries.ts`
- **Note:** Two ways, same result for users: let steps/binaries.ts call `configureArgs` (then the test guards the secret-on-stdin rule), or delete function and test. The first keeps the guard and is the smaller risk.

## 6. hc-3

- **What:** Let the Claude Code marketplace file tell Claude Code to uninstall plugins this repository no longer ships (`forceRemoveDeletedPlugins`). Today a dropped plugin stays on a machine until someone runs the installer.
- **Source:** `docs/history.md`
- **Kind and size:** feature, small
- **Seen:** The key is nowhere in the code: `git grep -i forceRemoveDeletedPlugins` hits only docs/history.md:107. The marketplace object written by tools/harness-compiler/src/targets/claude-code.ts:106-121 has $schema, name, description, metadata, owner and plugins only. Removal is still the installer's: tools/installer/core/plugins.ts:65-67 (`retiredPlugins`), tools/installer/steps/plugins.ts:101-103, GLOSSARY.md:129-131 ('The installer uninstalls it'). The earlier run planned it as its own later pull request and never built it (git show 6b36ede1:docs/features/remove-headroom-serena/flow.md:134,165).
- **Files:** `tools/harness-compiler/src/targets/claude-code.ts`, `tools/harness-compiler/test/build.test.ts`, `docs/components/harness-compiler.md`, `docs/components/installer.md`, `GLOSSARY.md`, `README.md`, `tools/installer/core/plugins.ts`
- **Note:** The old plan also set `renames` (to null) with it. Risks its plan review named: the installer's own leftover cleanup must not depend on the `retired` list, because Claude Code empties it before a rerun (measured then on Claude Code 2.1.334); and a plugin that depends on a force-removed one may fail to load, so the removal must ship after the release that drops the dependency. Check the key against the current marketplace schema first (test.yml pins Claude Code 2.1.319). Real proof needs a release on a machine that still has a dropped plugin, so that part is the user's.

## 7. hs-24

- **What:** In Codex, the plugin's servers do not receive the user's proxy variables or `XDG_DATA_HOME`, because Codex passes only HOME, LANG and PATH and the package names just five extra variables. Behind a proxy the servers cannot reach the network, and a user with `XDG_DATA_HOME` set gets another browser profile folder than in Claude Code.
- **Source:** `docs/features/other-harnesses/flow.md`
- **Kind and size:** bug, small
- **Seen:** tools/harness-compiler/src/targets/codex-antigravity.ts:39 `BROWSER_VARS = ['WEB_MCP_CHROME', 'DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'XDG_RUNTIME_DIR']` and :62 `env_vars: [...settings..., ...BROWSER_VARS]`. No proxy name, no XDG_DATA_HOME. The servers read more: tools/web (grep of `var("…")`) reads XDG_DATA_HOME, WEB_MCP_SEARCH_DIR, WEB_MCP_AGENT_BROWSER, WEB_MCP_PAPERS_MS, WEB_MCP_FALLBACK_MS, LOCALAPPDATA; ado-mcp reads ADO_TIMEOUT_MS. docs/components/harness-compiler.md:31-34 lists the same five.
- **Files:** `tools/harness-compiler/src/targets/codex-antigravity.ts`, `tools/harness-compiler/test/build.test.ts`, `docs/components/harness-compiler.md`, `plugins/shared/web-mcp/README.md`
- **Note:** Decide the list once: HTTP_PROXY, HTTPS_PROXY, ALL_PROXY, NO_PROXY (and lower case), XDG_DATA_HOME, and probably the documented WEB_MCP_* overrides (WEB_MCP_SEARCH_DIR, WEB_MCP_AGENT_BROWSER) and ADO_TIMEOUT_MS, which have the same problem but are not in the parked line. build.test.ts:112 asserts the exact list. On Windows, LOCALAPPDATA and SystemRoot may be affected too; not measurable here. `npm run check:harnesses` after the change (needs cargo).

## 8. hs-35a

- **What:** The harness compiler accepts an `env` field on a plugin setting (meant as 'the environment variable that carries this setting where the harness has no prompt'), but nothing reads it and no plugin sets it.
- **Source:** `docs/features/slim-0-7-0/flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** tools/harness-compiler/src/model.ts:57 `env?: string;` on ConfigField; tools/harness-compiler/src/schema/manifest.ts:54 allows it and :64 copies it. `git grep '\.env\b' -- tools/harness-compiler/src` shows no reader of a field's env (only the servers' env at manifest.ts:104, claude-code.ts:28, codex-antigravity.ts:48). plugins/opt-in/mcp/mcp-azure/plugin.json:7-21 (the only config) has no `env`.
- **Files:** `tools/harness-compiler/src/model.ts`, `tools/harness-compiler/src/schema/manifest.ts`, `tools/harness-compiler/test/schema.test.ts`
- **Note:** After removal an `env` on a setting fails the build as an unknown field, which is the repository's rule. Check schema.test.ts for a case that uses it.

## 9. hs-3

- **What:** Find out whether Antigravity can hide the Azure access token while the user types it into the plugin's settings prompt. Its validator accepts any extra field, so validating a package does not answer it.
- **Source:** `docs/features/other-harnesses/flow.md`
- **Kind and size:** question, small
- **Seen:** tools/harness-compiler/src/targets/codex-antigravity.ts:47-51 and :63-68: a setting goes into Antigravity's `variables` with only `name`, `title`, `description`; the source's `sensitive: true` (plugins/opt-in/mcp/mcp-azure/plugin.json:19) is not passed on. README.md:218-219 only says the token is saved as plain text.
- **Files:** `tools/harness-compiler/src/targets/codex-antigravity.ts`, `tools/harness-compiler/test/build.test.ts`, `docs/components/harness-compiler.md`, `README.md`
- **Note:** Research first (Antigravity's plugin docs for a secret/password field in mcp_config.json variables). `agy` is on PATH on this machine, but the prompt appears in its interactive /plugin screen, so the final look at whether the input is masked may need the user. If no such field exists, the result is one sentence in README.md and the item closes.
