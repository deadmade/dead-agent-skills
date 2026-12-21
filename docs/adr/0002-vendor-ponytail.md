# Vendor ponytail as a pack instead of pointing at its repository

ponytail's plugin brings more than skills: since v5 also hooks that run in every session and subagent, a band above the
prompt, settings and a task ledger. Installed as a plugin, its hooks would run in every session, also when no conductor
runs. The conductors only need its text.

So its skills are copied into `plugins/flows/packs/ponytail/` and read by path (ADR 0015). A pack read by path has no
hooks, no settings and no band, and Claude Code lists none of its skills. The copy also shows what changes: as a pinned
marketplace entry, the weekly sync PR was two changed lines, a tag and a commit, merged after a glance. Now the PR holds
the real diff, with upstream's release notes or, without any, its commit subjects.

superpowers is vendored the same way, for the same reasons. `tools/upstream-sync/src/adapters/release.ts` copies both
from upstream's newest stable release.

## Consequences

- **Upstream fixes ship with our releases**, not on upstream's own day.
- **The sync fails on parts it doesn't know.** A new `plugin.json` component or default component folder upstream stops
  it until someone decides how it fits.

Look at this again if Claude Code can install a plugin's skills without its hooks and without listing them.
