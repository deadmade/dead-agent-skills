# A full disk empties the file a script was rewriting (flow.md at 0 bytes)

- **Seen:** 2026-12-21, `docs/features/flow-factory-2/flow.md`: a Python edit (`open(path, 'w').write(text)`) ended with
  exit code 120 and left the file at 0 bytes. `df -h /` showed 0 MB free (187 of 198 GB used) while four agents were
  fetching pages.
- **Cause:** opening a file for writing empties it before the first byte is written, and the write then failed for lack
  of space. The space was held by `~/.t3/worktrees` (41 GB), `.claude/worktrees` (26 GB), `target/` (17 GB) and
  `/tmp/claude-1000` (6.7 GB), measured that evening.
- **Fix:** the file came back from T3 Code's own checkpoint, a commit under
  `refs/t3/orchestration-v2/checkpoints/<thread>/ordinal/<n>` (`git for-each-ref refs/t3`, then
  `git show <commit>:<path>`), and the edits made after that checkpoint were replayed from the session transcript
  (`~/.claude/projects/<project>/<session>.jsonl`). From then on every rewrite of a run file went to `<file>.tmp`, was
  checked for its size, and replaced the file with `os.replace`. Nothing was committed, so git itself had no copy.
- **Spot it next time:** run `df -h /` before starting several agents that fetch pages or build, and treat exit code
  120 from a Python one-off as a failed write. A run file that only exists uncommitted has no other backup than the
  host's checkpoints.
