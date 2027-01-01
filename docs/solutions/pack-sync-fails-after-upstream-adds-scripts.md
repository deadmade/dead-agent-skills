# A pack sync fails "no longer contains" and, behind it, the skill scan

- **Seen:** 2026-12-14, `sync (security-audit)` in `sync.yml` (issue #228): `✗ …/harden-all.md:21: security-audit/…/SKILL.md
no longer contains "Guidance mode: …"`. Once the quote was fixed locally, `skill-scanner` found 80 critical
  `COMMAND_INJECTION_JS_CHILD_PROCESS`/`_EVAL` findings on the same synced pack.
- **Cause:** upstream rebuilt the skill around scripts. It lengthened the quoted sentence and added about 50
  `.cjs`/`.py` files. `tools/upstream-sync/src/adapters/simple.ts` copied the folder unchanged. The job then ran `Repo
checks` before `Skill scan`, so CI showed only the first failure.
- **Fix:** the adapter keeps only `.md`/`.json` files and refuses symlinks (flows reads the pack in guidance mode and runs
  none of its scripts). The quote was updated, and `sources.ts` then checked for `report-schema.json`, and now for the
  headings of `diff-review/instructions.host.md`. Branch `t3/fix-security-audit-sync`.
- **Spot it next time:** `sync.yml` runs the skill scan also after failed `Repo checks`, so read both steps. When
  upstream adds code flows never runs, filter it in the adapter rather than suppressing each finding.
