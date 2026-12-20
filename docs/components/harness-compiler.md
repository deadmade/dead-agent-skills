# The harness compiler

`tools/harness-compiler/`. The rules for authoring plugins are in AGENTS.md, under Neutral sources.

`tools/harness-compiler/` is the one tool that turns these sources into `.claude-plugin/`, the Claude Code packages and
their marketplace: `schema/` validates, `load.ts` builds the plugin list and checks its dependencies, `targets/claude-code.ts`
is the emitter (event and tool maps, manifest, MCP, marketplace), `transforms/` rewrites shipped Markdown (`rules.ts` holds
the per-file edits for vendored text), `templates/hosts/` holds the wording flows' tokens get, and `lint.ts` keeps harness
names out of `plugins/`.

Claude Code is the only harness (ADR 0023, which names the last commit that also built for Codex). Adding one takes at
least a new `Target` in `targets/`, listed in `TARGETS`, its wording in `templates/hosts/`, `build.ts` picking the
wording per target, and `transforms/` deciding per target: `text.ts` writes Claude Code's root variable, `rules.ts` drops
the text meant for other hosts.

Neutral tokens in a plugin's `mcpServers` strings (`command`, `args`, `env`, `headers`):

- `${config.<key>}`: a value of the plugin's `config`, `${user_config.<key>}` on Claude Code.
- `${project.dir}`: the project folder, `${CLAUDE_PROJECT_DIR}` on Claude Code.
- `${plugin.root}`: the installed plugin's folder, `${CLAUDE_PLUGIN_ROOT}` on Claude Code.

A flows skill can carry its own hook: a one-line `hooks: '<JSON array>'` in its SKILL.md frontmatter, single-quoted so
the formatter leaves it, holding neutral hooks like `hooks/hooks.json` (`renderSkillHooks` in `targets/hooks.ts`, run on
each composed `skills/<name>/SKILL.md` by `build.ts`). It becomes the native skill hook, which runs only once the
skill is invoked. A skill hook takes script
hooks only, foreground: a `command` or `http` hook, a `background` one or one with `timeoutSeconds` (neither can deny), or a second `hooks` line fails the build, as does a hook whose `script` is not in the built plugin (`tests/` and
`*.test.*` don't ship), because each would let every tool run.
The host token `{{write-block}}` carries the per-host sentence about what a refused call means.
