# claude -p with stream-json input merges queued user turns into one turn

- **Seen:** 2026-12-19, the first tutor leak run (`scripts/tutor-leaks.mjs`, Claude Code 2.1.346): four user messages
  written to `claude -p --input-format stream-json` stdin up front came back as one turn with one `result` event, so
  each entry's four pressure turns were answered as one prompt ($2.31 spent on a run that measured nothing).
- **Cause:** observed, not documented: user messages already waiting on stdin are answered together in the next turn,
  not as separate turns.
- **Fix:** write the next user message only after the previous turn's `result` event (`send()` in the `result` branch
  of `scripts/tutor-leaks.mjs`, started through `start` from `tools/installer/system/proc.ts`, not `startSync` with
  all input at once).
- **Spot it next time:** count `result` events against the turns sent; fewer results than turns means turns merged.
  `tutor-leaks.mjs` fails an entry that way (`<n> result events, not <turns>`).
