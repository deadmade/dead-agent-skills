# `claude -p --plugin-dir` still runs the installed plugin

- **Seen:** 2026-12-23, trying a built `flows` with `claude -p "/flows:implement …" --plugin-dir <build>/flows` on a
  machine whose managed settings enable `flows@dead-claude-skills`, Claude Code 2.1.353. The session looked right, but it
  ran 0.6.96 from `~/.claude/plugins/cache`.
- **Cause:** a plugin that managed settings enable wins over a `--plugin-dir` plugin of the same name, without a message
  (measured: `diagrams`, which wasn't installed, came from the folder; `flows` and `dead-skills` didn't).
- **Fix:** copy the built plugin, give the copy another `name` in its `.claude-plugin/plugin.json`, drop its
  `dependencies`, and start `/<other name>:<skill>`.
- **Spot it next time:** with `--output-format stream-json --verbose`, the first event lists each plugin with its path.
