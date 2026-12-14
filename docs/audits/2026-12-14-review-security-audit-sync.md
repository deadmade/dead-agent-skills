# Review: security-audit-sync

branch: t3/fix-security-audit-sync ← origin/main (4596106), uncommitted: 5 source files, +10 −9, plus the re-synced
vendored pack (skipped as vendored)

Verdict: 1 to fix before merge
Lenses: correctness (neutral brief: uncommitted tree), lean, tests, docs, security, risk; skipped naming-* (no new
names).

## Findings

| #   | severity | where                                                             | finding                                                                                                                                                                                                                         | evidence                                                                                                                                                                                                                                       | fix (recommended)                                                                                                                                                           | bucket           |
| --- | -------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | low      | `THIRD_PARTY.md:19`, `docs/components/packs.md:30-32`             | The docs say only scripts are left out, but the filter keeps only `.md`/`.json`, which also drops 4 `.yml` CI examples. "Its SKILL.md still links them" is wrong: they are named in commands, not linked.                       | confirmed: upstream 101fdc4 has 30 `.cjs`, 2 `.py`, 4 `.yml`, 37 `.md`, 2 `.json`; `rg '\]\([^)]*\.(cjs\|py\|yml)'` on the pack finds no link                                                                                                  | State the filter's rule: "keeps its `.md` and `.json` files; the `.cjs`/`.py` scripts, their tests and the `.yml` CI examples are left out. Its Markdown still names them." | fix before merge |
| 2   | low      | `tools/upstream-sync/src/adapters/simple.ts:49`                   | The filter admits a symlink named `*.md` or `*.json`. An upstream link (`report-schema.json -> /etc/passwd`) would be vendored as a link. This is pre-existing: the old unfiltered copy did the same.                           | confirmed: the exact `cpSync` call on a fixture copied an absolute link, a relative link (rewritten to the runner's temp path) and a directory link. Other adapters `fail` on links (`write-spec.ts:33`, `i-have-adhd.ts:37`, `simple.ts:110`) | `const st = lstatSync(s); return st.isDirectory() \|\| (st.isFile() && /\.(md\|json)$/.test(s));`                                                                           | worth doing      |
| 3   | low      | `tools/upstream-sync/src/sources.ts:226`                          | No check notices if `report-schema.json`, which `harden-all.md:20` names bare, goes missing (a narrower filter, or an upstream rename).                                                                                         | confirmed: with the file deleted from a scratch copy, `checkPackPaths` and `checkOverrides` return `[]`; the source check asserts only SKILL.md                                                                                                | Add `exists(\`${d}/skills/security-audit/report-schema.json\`, { nonEmpty: true });` beside the SKILL.md check                                                              | worth doing      |
| 4   | low      | `plugins/flows/skills/review-code/references/harden-all.md:10-11` | "never its six-phase audit" now names only the opt-in audit; upstream's default full audit is the unit review. "in its guidance mode" still bars it.                                                                            | plausible: SKILL.md:51 (unit review the default), SKILL.md:49 (guidance mode: no full audit)                                                                                                                                                   | "never a full audit, output directory or ledger", or park it, since the sibling mattpocock run also edits harden-all.md                                                     | worth doing      |
| 5   | low      | `plugins/flows/skills/review-code/references/harden-all.md:14-20` | New upstream feature: read the repo's threat-model file in every mode, and hand its Principals/Not wanted/Validation sections to the verifier. The hardening pass passes none of it (behaviour unchanged from before the sync). | confirmed: SKILL.md:236, VALIDATION-AND-REPORTING.md:9, HUNTING.md:26; absent at HEAD                                                                                                                                                          | Parking lot: decide whether the hardening pass adopts it                                                                                                                    | worth doing      |
| 6   | low      | `AGENTS.md:160-163`                                               | The scan-skills bullet offers only suppressions, so the next pack that gains unused scripts would likely be suppressed, not filtered.                                                                                           | plausible: the bullet's text; packs.md now holds the rule                                                                                                                                                                                      | Append: "A pack whose upstream adds scripts flows never runs is filtered in its adapter instead (`docs/components/packs.md`)."                                              | worth doing      |

Dropped: 0.

- Gate 2, review-code: report: 2026-12-14

Picks: 1, 2, 3

Fixed 2026-12-14: 1
Fixed 2026-12-14: 2
Fixed 2026-12-14: 3

## Tasks

Fix 1: base 838b272222192c4e8ff2f04ae0e4b8058349b43b, untracked at start: docs/audits/2026-12-14-review-security-audit-sync.md, docs/features/security-audit-sync/flow.md, the re-synced pack files; files clean
Fix 2: base 838b272222192c4e8ff2f04ae0e4b8058349b43b, same untracked; deviation (a file not listed: simple.test.mjs), decided under Deviations in flow.md
Fix 3: base 838b272222192c4e8ff2f04ae0e4b8058349b43b, same untracked; files clean

## Rulings

- 2026-12-14, Fix 2: refusing a symlink fails mid-copy after `rmSync(DEST)`, so the pack is left half-written — same as any failed `apply` (packs.md says so); CI throws the checkout away — a local run needs `git checkout` of the pack.
- 2026-12-14, Fix 2: the fixture has no `.yml`/`.py`, so admitting those is not caught by the test — the weekly skill scan catches `.py`; a `.yml` would ship unnoticed.

## Parking lot

- `harden-all.md:10-11`: "never its six-phase audit" → "never a full audit" (finding 4).
- `harden-all.md:14-20`: pass the repo threat-model sections to hunters and verifiers (finding 5).
- `AGENTS.md:160-163`: one clause that a pack gaining unused scripts is filtered in its adapter (finding 6).

## Deviations

## Skipped

- naming-domain, naming-pattern, naming-meaning: the diff adds or renames no names.
- correctness via the built-in code-review: the tree is uncommitted, so the neutral brief ran.

## Run verdict
