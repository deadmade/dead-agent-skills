# The harness compiler

`tools/harness-compiler/`. The rules for authoring plugins are in AGENTS.md, under Multiple agents.

`tools/harness-compiler/` is the one tool that turns these sources into `.agents/plugins/` (Codex) and `.claude-plugin/`
plus both marketplaces: `schema/` validates, `load.ts` builds the plugin list, `targets/<id>.ts` is one emitter per
harness (event and tool maps, manifest, MCP, LSP, marketplace, and on Codex the per-conductor invocation policy:
`agents/openai.yaml` with `allow_implicit_invocation: false`, written from `disable-model-invocation: true`),
`transforms/` rewrites shipped Markdown per target (`rules.ts` holds the per-file edits for vendored text), `templates/`
holds all harness-specific prose, `runtime/` is the shared hook runner copied into packages. Adding a harness touches
more than one file: a new `targets/<id>.ts` emitter and a `templates/hosts/<id>.ts` for its wording, at least.

Neutral tokens in a plugin's `mcpServers` strings (`command`, `args`, `env`, `headers`):

- `${config.<key>}`: a value of the plugin's `config`, `${user_config.<key>}` on Claude Code.
- `${project.dir}`: the project folder, `${CLAUDE_PROJECT_DIR}` on Claude Code.
- `${plugin.root}`: the installed plugin's folder, `${CLAUDE_PLUGIN_ROOT}` on Claude Code only; Codex settings drop args that hold it.

A flows skill can carry its own hook: a one-line `hooks: '<JSON array>'` in its SKILL.md frontmatter, single-quoted so
the formatter leaves it, holding neutral hooks like `hooks/hooks.json` (`renderSkillHooks` in `targets/hooks.ts`, run on
each composed `skills/<name>/SKILL.md` by `build.ts`). Claude Code gets the native skill hook, which runs only once the
skill is invoked; Codex has no skill-scoped hooks, so the line is dropped with a diagnostic. A skill hook takes script
hooks only, foreground: a `handler`, `command` or `http` hook (a handler's runtime isn't copied for skills), a
`background` one or one with `timeoutSeconds` (neither can deny), or a second `hooks` line fails the build, as does a hook whose `script` is not in the built plugin (`tests/` and
`*.test.*` don't ship), because each would let every tool run.
The host token `{{write-block}}` carries the per-host sentence about what a refused call means.

Don't `import` a JSON file in `tools/harness-compiler/src` (compose reads `steps/step.schema.json` with `readFileSync`):
the installer's catalog test compiles the compiler with `tsc --outDir`, which emits the JSON there and breaks the test.

`tools/installer/core/agents.ts` holds host metadata for the installer; `tools/installer/steps/codex.ts` uses Codex's
native plugin and MCP commands, respecting CODEX_HOME.
