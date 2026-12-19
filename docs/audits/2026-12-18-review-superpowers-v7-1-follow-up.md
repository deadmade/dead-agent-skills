# Review: superpowers-v7-1-follow-up

branch: t3/design-feature-issue-232 ← origin/main (merge-base dccfd01a), 6 files, +36 −7 in 5 step files plus 12 lines
in GLOSSARY.md, 5 commits + uncommitted (GLOSSARY.md, the run folder)

Intent: `docs/features/superpowers-v7-1-follow-up/spec.md`, `plan.md` and flow.md's `Picked:` lines. Called inline by
/implement (native execution; pstack `interrogate` offered and declined by the user).

Checks: `npm test` on 445ccc7a (tree: ` M GLOSSARY.md`, `?? docs/features/superpowers-v7-1-follow-up/`): repo passed;
node 645 pass, 8 fail, 18 skipped. All 8 pre-existing: 7 fail the same way on the merge-base in a scratch worktree
(`node --test` on `scripts/flows-uses.test.mjs`, `plugins/flows/tests/glance.test.mjs`,
`tools/installer/system/files.test.ts`, `tools/installer/system/harness-setup.test.ts`: the `writeDeps … byte for byte`
CRLF/LF assertion and 6 `EPERM … symlink`); the 8th, `migration revalidates symlink` (`tools/installer/steps/codex.test.ts`,
untouched by this branch), is the same `EPERM … symlink` error, not run on the base.

Lenses: correctness (sonnet, neutral brief: the tree has uncommitted and untracked files), lean (opus), docs (sonnet);
skipped tests (prose only, no source or tests), security and risk (no input parsing, interface, config or hot path),
naming-domain/pattern/meaning (prose adds no names). Verifier: one fresh agent (sonnet).

## Findings

| #   | severity | where                                    | finding                                                                                                                     | evidence                                                                                                                                                  | fix (recommended)                                             | bucket      |
| --- | -------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------- |
| 1   | low      | `plugins/flows/steps/close.toml:17`      | "That last stop comes after a local merge" is untrue for a confirmed discard, which also runs finishing's Step 6 stop        | confirmed: finishing-a-development-branch SKILL.md Step 6 "Runs for Option 1 and confirmed discards"; already flow.md Parking lot (final review)          | "after a local merge or a confirmed discard"                  | worth doing |
| 2   | low      | `GLOSSARY.md` (Deferred minor)           | the entry's last sentence restates `deviations.toml`'s copy rule and goes stale when that step changes                       | plausible: the sentence names deviations.toml's behaviour; no recorded decision on its wording                                                            | cut the entry to its definition                               | worth doing |
| 3   | low      | `plugins/flows/steps/builder-brief.toml:17` | a 203-character line in a paragraph wrapped at 120                                                                       | confirmed: line length counted; already flow.md Parking lot (final review)                                                                                 | rewrap                                                        | worth doing |
| 4   | low      | `plugins/flows/steps/worktree.toml:19`   | ragged wrap ("committed. Move the")                                                                                         | confirmed: line read; already flow.md Parking lot (final review)                                                                                          | reflow the paragraph                                          | worth doing |

Dropped: 0.

- Settled: `execute.toml:20-23` closing-sections paragraph and its markers are text the spec doesn't need — D9
  (`docs/features/superpowers-v7-1-follow-up/plan.md:131`), D8 (`plan.md:128`)
- Settled: `builder-brief.toml:17` parenthetical "(task-brief ends the header early …)" duplicates the rule — D10
  (`plan.md:133`)
- Settled: GLOSSARY.md "Plan header" entry has no step reader — flow.md Artifacts (`flow.md:33`), plan review F4
  (`flow.md:130`)

- Gate 3, review-code: report approved: 2026-12-18

Picks: 1, 2, 3, 4

Fixed 2026-12-18: 1
Fixed 2026-12-18: 2
Fixed 2026-12-18: 3
Fixed 2026-12-18: 4

Fix check: one fresh agent (haiku), PASS 4 / FAIL 0 (nit: worktree.toml:19 could take one more word; left as is).

## Tasks

- Fix 1-4: base cdc357f6, untracked at start: this audit file and the run folder; files clean (close.toml, GLOSSARY.md, builder-brief.toml, worktree.toml; +8 −8); `node scripts/test.mjs --strict repo` passed after the fixes

## Rulings

## Parking lot

## Deviations

## Skipped

- tests, security, risk, naming lenses: not triggered by a prose-only diff (see Lenses above).
- pstack `interrogate`: offered, the user declined (2026-12-18).

## Run verdict
