# The harness compiler

`tools/harness-compiler/` turns `plugins/` into `.claude-plugin/`, the Claude Code packages and their marketplace, and
writes `package.json`'s version into them. The rules for writing plugins are in AGENTS.md, under Neutral sources.

- `npm run build:harnesses` builds. A problem in the built text fails the run, but the tree is written.
- `npx harness-compiler validate` checks the sources, `npx harness-compiler lint` looks for harness names in `plugins/`
  (`src/lint-allowlist.json` holds the exceptions). `npm test` runs both.

In `src/`: `schema/` validates, `load.ts` builds the plugin list and checks its dependencies, `targets/claude-code.ts`
writes the packages (event and tool names, manifest, MCP, marketplace), `transforms/` rewrites shipped Markdown
(`rules.ts` holds the per-file edits for vendored text), `templates/hosts/` holds the wording flows' tokens get, and
`lint.ts` keeps harness names out of `plugins/`.

`templates/hosts/t3-code.md` is T3 Code's wording for /factory. T3 Code is no build target: the text reaches the skill
through the `run-workers` token in `claude-code.ts`.

Claude Code is the only harness (ADR 0023, which also names the last commit that built for a second one). Adding one
takes at least a new `Target` in `targets/`, listed in `TARGETS`, its wording in `templates/hosts/`, `build.ts` picking
the wording per target, and `transforms/` deciding per target: `text.ts` writes Claude Code's root variable, `rules.ts`
drops the text meant for other hosts.

## The neutral form

- `plugins/catalog.json`: which plugins exist: `name`, `source`, `resources` (the files and folders that ship) and
  `dependencies`.
- `plugin.json`: `description` (required), `author`, `homepage`, `license`, `keywords`, `dependencies`, `config` (values
  the user is asked for), `mcpServers`, and `hooks` (the path of the hook file).
- `hooks/hooks.json`: a list of hooks, each with an `event` (`session.started`, `tool.starting`, …) and one of `script`,
  `command` or `http`. A `tool.*` event can name `tools` (`shell`, `file.write`, `*`, …). `HOOK_EVENTS` and `HOOK_TOOLS`
  in `model.ts` are the whole lists, `schema/` has every field, and an unknown one fails the build.

Tokens in `mcpServers` strings (`command`, `args`, `env`, `headers`):

- `${config.<key>}`: a value of the plugin's `config`, `${user_config.<key>}` on Claude Code.
- `${project.dir}`: the project folder, `${CLAUDE_PROJECT_DIR}` on Claude Code.
- `${plugin.root}`: the installed plugin's folder, `${CLAUDE_PLUGIN_ROOT}` on Claude Code.

A `url` server can name a pre-registered OAuth client, `oauth: { clientId, callbackPort, scopes? }`, which ships as is.

## Hooks in a skill

A flows skill can carry its own hook: a one-line `hooks: '<JSON array>'` in its SKILL.md frontmatter, single-quoted so
the formatter leaves it, holding neutral hooks like `hooks/hooks.json` (`renderSkillHooks` in `targets/hooks.ts`, run on
each composed `skills/<name>/SKILL.md` by `build.ts`). It becomes the native skill hook, which runs only once the
skill is invoked. A skill hook takes script
hooks only, foreground: a `command` or `http` hook, a `background` one or one with `timeoutSeconds` (neither can deny), or a second `hooks` line fails the build, as does a hook whose `script` is not in the built plugin (`tests/` and
`*.test.*` don't ship), because each would let every tool run.
The host token `{{write-block}}` carries the per-host sentence about what a refused call means.
