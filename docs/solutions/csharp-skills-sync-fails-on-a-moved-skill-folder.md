# csharp-skills sync fails: `upstream plugins/…/skills/<name>/SKILL.md not found`

- **Seen:** 2026-12-14, weekly `sync.yml` run for csharp-skills (issue #229):
  `upstream plugins/dotnet-test/skills/mtp-hot-reload/SKILL.md not found`.
- **Cause:** dotnet/skills 24b8e911 merged 24 dotnet-test skills into 5 and left `mtp-hot-reload/` holding only a
  README.md that points to its new home; the adapter (`tools/upstream-sync/src/adapters/csharp.ts`, skill collection
  in `run()`) failed on any skill folder without SKILL.md. Two more failures were queued behind it: the trimmed
  upstream `msbuild` skill named "the binlog MCP tools" (the `BINLOG_MCP` guard), and the library fell to 87 against
  the floor of 90 in `sources.ts`.
- **Fix:** `isMovedStub` skips a README-only folder and reports `moved: <plugin>/<name>`; a REWRITES entry cuts the
  msbuild clause; the floor is 80. Branch `fix-csharp-skills-sync`.
- **Spot it next time:** a large upstream reshuffle breaks the sync several times in a row, so fix one failure, rerun,
  repeat. Rerun with `apply`, not `preview`: `preview`'s checkout under /tmp has no `node_modules`, so it stops at the
  harness build with `Cannot find package 'smol-toml'` after the adapter has passed. Run `apply <source>` in a scratch
  `git worktree` of `git stash create` with the checkout's `node_modules` symlinked in.
