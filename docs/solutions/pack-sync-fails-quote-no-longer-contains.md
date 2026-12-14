# A pack sync fails with "no longer contains" from check-repo

- **Seen:** 2026-12-14, the weekly `sync.yml` job for superpowers v7.1.0 (issue #227), step "Repo checks":
  `✗ plugins/flows/steps/run-rules.toml:41: superpowers/skills/brainstorming/SKILL.md no longer contains "..."`.
- **Cause:** upstream rewrote a sentence that an `<!-- overrides <pack>/<path>: "..." -->` marker in flows quotes;
  `checkOverrides` (`scripts/flows-uses.mjs`) fails the job before it opens the sync PR. The sentences the markers
  missed mattered more: v7.1.0 added brainstorming paths that build on a chat yes ("If the whole change fits in a
  message", "A new standalone thing that fits in one file", "If I were designing this myself"), which no quote covered.
- **Fix:** reproduce locally on Node 26: `node tools/upstream-sync/src/cli.ts apply <source>`, then
  `node scripts/test.mjs --strict repo`. Requote each marker to the new sentence, or drop it when upstream now says
  what flows wanted. Then read the pack's whole diff against the conductors that run it, and override the new
  behaviour with markers of its own. Ship the sync and the flows changes in one PR (as #152 did): a requoted marker fails on a
  `main` that still has the old pack.
- **Spot it next time:** the sync job's last step after the repo checks is the skill scan, so also run it on the synced
  tree (`uvx --from cisco-ai-skill-scanner==<pin> skill-scanner scan-all ...`, the three paths in `package.json`'s
  `scan-skills`) before concluding the quotes are the whole failure.
