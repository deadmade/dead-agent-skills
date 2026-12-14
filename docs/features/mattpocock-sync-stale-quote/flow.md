---
flow: fix
phase: finish
now: Waiting for you: pick how the branch ends.
---

# mattpocock-picks sync stale quote: flow

## Request

Run the fix flow for GitHub issue #216 in deadmade/dead-agent-skills: the weekly sync of `mattpocock-picks` fails
(today's run: https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330). Scope: only the
mattpocock-picks sync; keep the change to harden-all.md minimal (a sibling run for security-audit edits it too).

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/216
- Failing run: https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330
- Review: [2026-12-14-review-mattpocock-sync-stale-quote.md](../../audits/2026-12-14-review-mattpocock-sync-stale-quote.md)

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report approved, Picks: none: 2026-12-14
- Gate 3, fix: Decide: 2026-12-14

## Skipped

- rust checks: cargo not on PATH here; the change touches no Rust. Accepted 2026-12-14.
- pstack interrogate: offered by /review-code, declined by the user 2026-12-14. Accepted.

## Grounding

- Code path: `sync.yml` → `node tools/upstream-sync/src/cli.ts apply mattpocock-picks` → `node scripts/test.mjs --strict repo`
  → `checkOverrides` (`scripts/flows-uses.mjs`), which fails when a sentence an `<!-- overrides … -->` marker quotes
  is gone from its pack (verified, source).
- The one marker on `improve-codebase-architecture`: `plugins/flows/skills/review-code/references/harden-all.md:41`,
  under `## Fix (per pick)` (lines 37–41). Nothing else in flows quotes or describes that skill's grilling step
  (verified, `rg`). Blast radius: /review-code's harden-all Fix step only; `review-code/SKILL.md:6` `uses:` lists
  `mattpocock-picks:improve-codebase-architecture, mattpocock-picks:grilling` (not domain-modeling).
- git log: harden-all.md last touched by #222 (2026-12-10, rename); the marker itself is older. Not a local regression:
  the trigger is upstream's text.
- Upstream: mattpocock/skills, synced to `dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf`. No bug upstream: a rewording.
- Other upstream changes in this sync (grilling, domain-modeling, handoff, setup-matt-pocock-skills, teach,
  `teach/GLOSSARY-FORMAT.md` deleted): no flows marker or description depends on them (`rg` over flows' skills,
  steps and references; only the domain-modeling pack's own link to its own `GLOSSARY-FORMAT.md` remains, which
  exists).

## Findings

Reproduction (measured, 2026-12-14, node 26.14.0, on origin/main 45961064):

```
node tools/upstream-sync/src/cli.ts apply mattpocock-picks   # Sync mattpocock-picks to dc4eb4d…
node scripts/test.mjs --strict repo
✗ plugins/flows/skills/review-code/references/harden-all.md:41: mattpocock-picks/skills/improve-codebase-architecture/SKILL.md no longer contains "Once the user picks a candidate, call the Skill tool with "grilling" to walk the decision tree with them"
repo    failed   5.1 s
```

Same single failure as the CI run; nothing else behind it.

Cause (verified, the sync's diff): upstream merged its two Skill calls into one sentence.

```
- Once the user picks a candidate, call the Skill tool with "grilling" to walk the decision tree with them: constraints, …
+ Once the user picks a candidate, call the Skill tool twice, for "grilling" and "domain-modeling". Walk the decision tree with them: constraints, …
- Side effects happen inline as decisions crystallize; call the Skill tool with "domain-modeling" to keep the domain model current as you go:
+ Side effects happen inline as decisions crystallize:
```

The marker quotes the old first sentence, so `checkOverrides` fails. Because the pack and the marker must change
together (a marker quoting the new sentence fails on main's old pack), the fix lands with the sync's own output in
one branch.

## Options

### Fix

Picked: A, grilling and domain-modeling read by path, marker requoted, domain-modeling added to review-code's uses.

- **A (recommended):** commit the sync's output (tool-written, unedited) and, in harden-all.md, requote the marker to
  `Once the user picks a candidate, call the Skill tool twice, for "grilling" and "domain-modeling".` and say the
  pick runs grilling **and domain-modeling**, both read by path; add `mattpocock-picks:domain-modeling` to
  review-code's `uses:`. Follows upstream's new intent (design-feature already pairs the two). Files:
  `plugins/flows/packs/mattpocock-picks/**` (sync output), `harden-all.md` (lines 38–41),
  `review-code/SKILL.md` (`uses:`). Check: the sync + `node scripts/test.mjs --strict repo`.
- **B:** same, but keep grilling only: requote the marker, leave the text and `uses:` alone. Smallest diff
  (one line), but the marker then silently drops upstream's domain-modeling call, which flows never ran before
  either (it was a separate, unquoted Skill-tool call that fails on a pack).

Regression check (no unit test fits: the failure is a repo check over vendored text): the sync's output plus
`node scripts/test.mjs --strict repo`, failing before the harden-all change and passing after.

## Plan review

## Tasks

Task 1: base 36cd44e24723986b216bcbe82bacb6c27c09e7cd (the sync output uncommitted on 45961064), untracked at start: flow.md, sync-dc4eb4d.patch; files clean (harden-all.md, review-code/SKILL.md, README.md generated by `node scripts/flows-uses.mjs`)

- Fail first (measured): with the sync output only, `node scripts/test.mjs --strict repo` → `✗ …harden-all.md:41 … no longer contains …`, repo failed.
- After the fix (measured): `node scripts/test.mjs --strict repo` → `✓ repo checks passed`; `npm test` → repo passed, node passed, rust NOT RUN (cargo not on PATH; no Rust changed). Prettier check clean on the three changed Markdown files.

## Rulings

- 2026-12-14, Task 1: reformatted `plugins/catalog.json` with prettier after `node scripts/flows-uses.mjs` rewrote it unformatted (no content change, so it leaves the diff) — the treefmt hook would do the same — if wrong: none, the file is byte-identical to main. confirmed

## Parking lot

- `scripts/flows-uses.mjs`: writes `plugins/catalog.json` in JSON.stringify layout, not prettier's, so every run leaves a formatting-only diff until treefmt runs. Pick: follow-up.

## Deviations

## Walkthrough

| goal                                              | plan task | file:line                                                                                                                  | test                                                                                                                           |
| ------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| marker quotes a sentence upstream dc4eb4d removed | Task 1    | `plugins/flows/skills/review-code/references/harden-all.md:38-41`, `review-code/SKILL.md:6`, `plugins/flows/README.md:110` | sync apply + `node scripts/test.mjs --strict repo` (fails before, passes after; proven by a fresh agent in a scratch worktree) |

## Review

Verdict: ready, no verified findings (lenses combined: correctness neutral brief, lean, docs; 2 candidates dropped as pre-existing). Audit: [2026-12-14-review-mattpocock-sync-stale-quote.md](../../audits/2026-12-14-review-mattpocock-sync-stale-quote.md). Fixed: nothing.

Proof (Phase 5, fresh agent, scratch worktree of db5859f2): with the fix `✓ repo checks passed`; with the three files at base 36cd44e, the one `✗ …harden-all.md:41 … no longer contains …` line, nothing else. Worktree removed.

## Learned

Nothing worth keeping: that a marker fix ships with its sync output is already in `docs/components/packs.md` (The quote check); the catalog.json formatting is a Parking-lot line.

## Run verdict

Worked as a whole: yes; clean: yes (rust checks not run, but no Rust changed). By Decide's rules, 2026-12-14.
