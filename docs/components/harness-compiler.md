# The harness compiler

`tools/harness-compiler/` turns `plugins/` into two sets of packages, each with its marketplace, and writes
`package.json`'s version into them: `.claude-plugin/` for Claude Code, and `.agents/plugins/` for Codex and Antigravity,
which opencode reads too (ADR 0027). It also writes `.agents/opencode/opencode.json`. A build replaces these three
folders and leaves anything else in `.agents/` alone. The rules for writing plugins are in AGENTS.md, under Neutral
sources.

- `npm run build:harnesses` builds. A problem in the built text fails the run, but the tree is written.
- `npx harness-compiler validate` checks the sources, `npx harness-compiler lint` looks for harness names in `plugins/`
  (`src/lint-allowlist.json` holds the exceptions). `npm test` runs both. Both stop with "Missing package resource
  diagrams/lib" in a checkout that was never built.

In `src/`: `libraries.ts` copies the diagrams plugin's libraries from `node_modules` into its `lib/`
([diagrams.md](diagrams.md)), `schema/` validates, `load.ts` builds the plugin list and checks its dependencies,
`targets/` has one file per set of packages (event and tool names, manifest, MCP, marketplace), `emit/opencode.ts`
writes opencode's settings, `transforms/` rewrites shipped Markdown (`rules.ts` holds the per-file edits for vendored
text), `templates/hosts/` holds the wording flows' tokens get, and `lint.ts` keeps harness names out of `plugins/`.

`libraries.ts` runs first in the `build` command and in `scripts/check-repo.mjs`, because `load.ts` needs the files. The
function `build()` doesn't call it, so its tests run without the diagrams plugin.

`templates/hosts/t3-code.md` is T3 Code's wording for /factory. T3 Code is no build target: the text reaches the skill
through the `run-workers` token in `claude-code.ts`.

## Codex, Antigravity and opencode

`targets/codex-antigravity.ts` writes one folder per plugin with both harnesses' own files in it:

- **Codex**: `.codex-plugin/plugin.json` with the servers inside, the session hook, and an `agents/openai.yaml` beside
  each conductor, so that only the user starts it. A server gets none of the user's variables unless `env_vars` names
  them. Every command server names its settings first, then always `WEB_MCP_CHROME`, `WEB_MCP_SEARCH_DIR`,
  `WEB_MCP_AGENT_BROWSER`, `HTTP_RUNNER_DIR`, `DISPLAY`, `WAYLAND_DISPLAY`, `XAUTHORITY`, `XDG_RUNTIME_DIR`,
  `XDG_DATA_HOME`, `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, `NO_PROXY`, `http_proxy`, `https_proxy`, `all_proxy` and
  `no_proxy`: Codex passes a server only basics such as `HOME`, `PATH` and `LANG`, so the browser, screen, folder and
  proxy variables are named here. An unset name does no harm.
- **Antigravity**: `.antigravity-plugin/plugin.json`, `mcp_config.json` (its `variables` are what it asks the user for)
  and `rules/AGENTS.md`, a copy of `rules.md`. The helper agents get Antigravity's tool names, and `run_command` for
  `Grep` and `Glob`, because it has no search tool. A tool without a name there stops the build: an unknown one can hang
  the agent.
- **Neither** fills a variable in Markdown, so the plugin's folder becomes a relative path, and `<flow-root>` in an
  agent.
- **No `plugin.json` at a plugin's top**: with an Agent Plugins file there, Codex sends only the first 8,000 bytes of a
  skill (ADR 0027).

An `env` value that is neither a setting nor the project folder stops the build, and so does a header without a setting.
A header with one is left out without an error, because the user signs in to such a server in the harness.

`emit/opencode.ts` lists the skill folders, rules and servers of the plugins outside `plugins/opt-in/`, and one command
per conductor. Its paths assume the clone in `~/.local/share/dead-agent-skills` that README.md names.
It leaves out every header and `env` value without an error, so a server that needs one can't ship there as it is.

Both sets get Claude Code's wording for flows. A further harness takes a new `Target` in `targets/`, listed in
`TARGETS`, and, for wording of its own, a file in `templates/hosts/` and `build.ts` picking it per target. After a
change here, run `npm run check:harnesses` (`ci.md`).

## The neutral form

- `plugins/catalog.json`: which plugins exist: `name`, `source`, `resources` (the files and folders that ship) and
  `dependencies`. Once a plugin is taken out of this list or renamed, Claude Code uninstalls the old name at its next
  start after it refreshed its marketplace copy (`forceRemoveDeletedPlugins` in its marketplace file). The plugin's
  saved settings, its saved secret, its data and its entry in a project's `.claude/settings.json` are deleted with it. A
  renamed plugin is not installed under its new name. Plugins from managed settings stay. Seen with a dropped plugin on
  Claude Code 2.1.358. `tools/installer/core/plugins.test.ts` fails when a plugin is missing.
- `plugin.json`: `description` (required), `author`, `homepage`, `license`, `keywords`, `dependencies`, `config` (values
  the user is asked for), `mcpServers`, and `hooks` (the path of the hook file).
- `hooks/hooks.json`: a list of hooks, each with an `event` (`session.started`, `tool.starting`, …) and one of `script`,
  `command` or `http`. A `tool.*` event can name `tools` (`shell`, `file.write`, `*`, …). `HOOK_EVENTS` and `HOOK_TOOLS`
  in `model.ts` are the whole lists, `schema/` has every field, and an unknown one fails the build.

Tokens in `mcpServers` strings (`command`, `args`, `env`, `headers`):

- `${config.<key>}`: a value of the plugin's `config`, `${user_config.<key>}` on Claude Code.
- `${project.dir}`: the project folder, `${CLAUDE_PROJECT_DIR}` on Claude Code.
- `${plugin.root}`: the installed plugin's folder, `${CLAUDE_PLUGIN_ROOT}` on Claude Code.

For Codex and Antigravity a setting goes by its variable's name (`ADO_PAT`), and the project folder is left out: the
servers look for it themselves (`web-mcp.md`). They get no `oauth`.

A `url` server can name a pre-registered OAuth client, `oauth: { clientId, callbackPort, scopes? }`, which ships as is
to Claude Code.

## Hooks in a skill

A flows skill can carry its own hook: a one-line `hooks: '<JSON array>'` in its SKILL.md frontmatter, single-quoted so
the formatter leaves it, holding neutral hooks like `hooks/hooks.json` (`renderSkillHooks` in `targets/hooks.ts`, run on
each composed `skills/<name>/SKILL.md` by `build.ts`). It becomes the native skill hook, which runs only once the
skill is invoked. A skill hook takes script
hooks only, foreground: a `command` or `http` hook, a `background` one (it can't deny) or one with `timeoutSeconds`, or a second `hooks` line fails the build, as does a hook whose `script` is not in the built plugin (`tests/` and
`*.test.*` don't ship), because none of them would guard anything.
The build sets `onFailure: "block"` on it, so a call is refused when the script crashes or `node` is missing.
The Codex and Antigravity package leaves the line out: nothing blocks edits there.
The host token `{{write-block}}` carries the per-host sentence about what a refused call means.
