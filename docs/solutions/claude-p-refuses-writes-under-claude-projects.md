# claude -p refuses to write under ~/.claude/projects even with --add-dir

- **Seen:** 2026-12-18, trying /flows:tidy end to end in print mode (`docs/features/tidy-prompt-audit/flow.md`,
  Task 5): `mkdir` and the Write tool on `~/.claude/projects/<project>/files-backup-<time>/` were refused as a
  "sensitive file", with that folder passed in `--add-dir` and `Bash(mkdir *)`, `Bash(cp *)` allowed. /tidy then
  stopped before any change, as its step 6 requires.
- **Cause:** Claude Code guards its own configuration folder; an allowlist or `--add-dir` doesn't lift the guard.
  Interactively, each such write asks for permission instead. /tidy's backups (memory and files) both landed there until
  2027-01-01. The same run's shadow pre-check also needed `Bash(printenv *)` to read `$CLAUDE_CONFIG_DIR`, or it refused
  the instruction audit.
- **Fix:** /tidy backs up into the checkout's `.tidy-backups/` since 2027-01-01; not yet tried in print mode. To measure
  the apply path, the run used `--dangerously-skip-permissions` on a throwaway copy of the seeded project only.
- **Spot it next time:** in a print-mode trial, read the result event's `permission_denials` before reading the reply.
