# claude -p --safe-mode lists a --plugin-dir plugin but loads none of its skills

- **Seen:** 2026-12-01, a $0.06 probe for the doc-vs-code eval's isolation: `claude -p --safe-mode --plugin-dir <flows
build>` listed flows under `plugins` in the init event, but its `skills` and `agents` held only the built-ins.
  Installed plugins were listed the same way, also without skills.
- **Cause:** safe mode keeps plugin skills and agents from loading, whatever adds the plugin. flows also refuses to
  load while its `dependencies` (the bundle's core plugins) are missing.
- **Fix:** `--setting-sources project,local` (no user settings, so no installed plugins, user hooks or output style)
  plus `--plugin-dir` on a temporary copy of the flows build with `dependencies` removed from its `plugin.json`
  (the doc-vs-code eval's `run.mjs`, commit 447f007b; the eval is no longer in the tree, see commit 01284180).
- **Spot it next time:** before paying for a run, read the init event's `skills` and `agents` lists, not only
  `plugins`, and stop a run whose skill is missing from them.
