---
flow: fix
phase: finish
now: Waiting for you: pick how the branch ends.
---

# security-audit weekly sync fails: flow

## Request

Run the fix flow for GitHub issue #228 in deadmade/dead-agent-skills: the weekly sync of `security-audit` fails
(run https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330). Scope: only the security-audit sync;
keep the change to `harden-all.md` minimal (a sibling run for mattpocock-picks edits it too). Commit on the branch;
no push or PR without asking.

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/228
- Failing run: https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330
- Scan of the synced pack: scratchpad `scan.json` (not kept)

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report: 2026-12-14
- Gate 3, fix: decide: 2026-12-14

## Skipped

- Windows run of the new symlink test (it skips on win32): not run here; accepted 2026-12-14 at Decide.

## Grounding

- `tools/upstream-sync/src/adapters/simple.ts:33-52`: the security-audit adapter copies upstream's whole
  `skills/security-audit/` folder unchanged (`cpSync` recursive). No filter, so every file upstream adds ships.
- `.github/workflows/sync.yml:73-78`: the job runs `Repo checks`, then `Skill scan` (`npm run scan-skills`, fails on
  high or critical). The run stopped at Repo checks, so the scan never ran there.
- Only flows reader of the pack: `plugins/flows/skills/review-code/references/harden-all.md:10-22` (guidance mode;
  domain files' **When to use this file**, **Core discipline**, **Universal moves**, **Validation rules**;
  `VALIDATION-AND-REPORTING.md`'s **Candidate-verifier prompt**; `report-schema.json`'s three branches). No flows
  file names any `.cjs`/`.py` script of the pack (verified: `rg` over flows' skills, steps, references).
- Upstream: c1c8a8c → 101fdc4 is 6 commits, the main one "Rebuild the skill around a scripted unit review"
  (measured: GitHub compare API). The pack goes from 22 files to 75 (1.8 MB): new diff-review, unit-review,
  delegate, deps scripts and prompts.
- Blast radius: the quote marker is stripped at build; the pack is read by path, so dropping or keeping files affects
  only the hardening pass and install size.

## Findings

Proof (fresh agent, scratch worktrees, 2026-12-14): before the fix (4596106 + sync to 101fdc4), repo checks exit 1 with the Guidance-mode line and the scan exits 1 with Critical 80. With the fix (snapshot e4335665 + the same sync), repo checks print `✓ repo checks passed` and the scan exits 0 with Critical 0 and High 0. The re-synced pack equals the checkout's byte for byte.

After the fix (measured, same machine): `npm run sync -- apply security-audit` → 101fdc4, no `.cjs`/`.py` in the pack; `node scripts/test.mjs --strict repo` → `✓ repo checks passed`; scan of the pack → `[OK] security-audit`, Critical 0, High 0. `npm test` exit 0; `npm run typecheck` exit 0; the three `scan-skills` scans (plugins, .claude-plugin/flows/skills, tools/installer/assets) exit 0, Critical 0, High 0.

Reproduction (measured, node 26.14, on origin/main 45961064 with `npm run sync -- apply security-audit`):

1. `node scripts/test.mjs --strict repo`:

   ```
   ✗ plugins/flows/skills/review-code/references/harden-all.md:21: security-audit/skills/security-audit/SKILL.md no longer contains "Guidance mode: For security questions, focused reviews, methodology, triage, or investigation of specific findings, use only the relevant parts of this skill."
   repo    failed   4.9 s
   ```

   Same line as CI. With only that quote changed (hypothesis edit, reverted): `✓ repo checks passed`.

2. The failure behind it: `skill-scanner==2.3.2 scan-all plugins/flows/packs/security-audit --policy
.github/skill-scanner.yaml --fail-on-severity high` → exit 1, `Critical: 80`, `[FAIL] security-audit`.
   On HEAD's pack (before the sync): exit 0, `Critical: 0`. The 80 are `COMMAND_INJECTION_JS_CHILD_PROCESS` in
   21 new `.cjs` files (scripts and their tests: `execFileSync("git", [...])`, `spawn` of `opencode`/agent CLIs in
   `delegate/run-agents.cjs`) and `COMMAND_INJECTION_EVAL` in `delegate/omp-source.test.py:11` (`exec(compile(...))`)
   and `diff-review/build-packet.test.cjs` (fixture strings). Mediums (not failing): `fetch` to OSV/registries in
   `deps/scan-deps.cjs`.

**Cause** (verified against the synced files): upstream rebuilt the skill (commit "Rebuild the skill around a
scripted unit review"):

- It extended the Guidance mode sentence: "...use only the relevant parts of this skill: [ATTACK-CLASSES.md](...)
  lists the class documents...". The quoted sentence no longer ends at "this skill.", so the quote check fails. The
  meaning harden-all relies on (guidance mode: no full audit, no output directory, no artifacts) still holds.
- It added ~50 scripts the adapter copies unchanged; the skill scan, the next step of the job, fails on them.

Everything else harden-all names is still there (verified): domain files keep their four headings, the
candidate-verifier sentence and `report-schema.json`'s `confirmed`/`needs_validation`/`rejected`.

## Options

### Fix

Picked: A, vendor only what flows reads (Markdown and JSON), and update the quote.

Both options update the quote at `harden-all.md:21` to the sentence's new form (one line; the sibling run edits
line 41).

- **A. Vendor only what flows reads.** The adapter copies upstream's Markdown and JSON files (prompts and schemas,
  subfolders included) and drops the `.cjs`/`.py` scripts and their tests and CI examples. Touches
  `tools/upstream-sync/src/adapters/simple.ts` (+ its test if one covers it), `harden-all.md:21`,
  `.github/skill-scanner.yaml` (drop the now-unneeded security-audit suppression), THIRD_PARTY.md and
  `docs/components/packs.md` ("vendored unchanged" → the filter), the re-synced pack. Scan passes with no new
  suppression; the pack ships no process-spawning or network code flows never runs. Cost: SKILL.md links to scripts
  that aren't there (guidance mode, the only mode flows uses, links only `.md` files); the existing validators go too.
- **B. Vendor all and suppress.** Keep the copy unchanged; add `.github/skill-scanner.yaml` suppressions for
  `security-audit` on ~22 files (two rules), each read and judged benign. Touches `harden-all.md:21`,
  `.github/skill-scanner.yaml`, the re-synced pack. Cost: every flows install carries ~50 scripts (agent launcher,
  OSV fetcher) nothing runs; each upstream script added later fails the sync again until someone suppresses it.
- **C. Pin upstream at c1c8a8c.** Smallest diff, but stops following upstream; not recommended.

Recommendation: **A**. Flows uses only guidance mode; shipping scripts nobody runs is install weight and scan noise,
and a filter keeps future upstream script additions from breaking the sync.

Regression check: the reproduction itself (sync apply, then `node scripts/test.mjs --strict repo` and the skill scan
on the pack), since both failures are checks, not code behaviour; plus an adapter test if A.

## Plan review

## Tasks

Task 1: base 4596106489ff4aa19d6bfc9852e3c05996aee433, untracked at start: docs/features/security-audit-sync/flow.md, files clean

## Rulings

2026-12-14, Task 1: the adapter filter keeps directories, so `deps/` and the two `examples/` folders land empty on disk (git does not track them) — one-line filter, no cleanup code — an empty folder in a local checkout. confirmed
2026-12-14, Task 1: no adapter unit test (simple.ts has none); the regression check is the reproduction (sync apply, repo checks, skill scan) — matches the gate's Options text — a later filter change is caught only by the weekly sync. confirmed

- 2026-12-14, Fix 2: refusing a symlink fails mid-copy after `rmSync(DEST)`, so the pack is left half-written — same as any failed `apply` (packs.md says so) — a local run needs a `git checkout` of the pack. confirmed
- 2026-12-14, Fix 2: the test fixture has no `.yml`/`.py`, so a filter admitting those passes the test — the weekly skill scan catches `.py` — a `.yml` would ship unnoticed. confirmed

## Parking lot

- `.github/workflows/sync.yml:73-78` (a check, from /learn): run `Skill scan` even when `Repo checks` fails (`if: !cancelled()` on the scan step), so one CI run shows both failures; it must fail on run 49289494330's state, where the scan never ran. Follow-up.
- `harden-all.md:10-11`: "never its six-phase audit" → "never a full audit" (review finding 4). Follow-up.
- `harden-all.md:14-20`: pass the repo threat-model sections to hunters and verifiers (review finding 5). Follow-up.
- `AGENTS.md:160-163`: one clause that a pack gaining unused scripts is filtered in its adapter (review finding 6). Drop.
- `harden-all.md`: upstream added a Diff review mode for reviewing one change; /review-code's security lens could use it. Follow-up.
- `harden-all.md`: upstream's new rule "Before launching agents, tell the user how many, the model, and the expected
  time, then wait for approval" may apply to the hardening pass's hunters; no quote marker overrides it. Drop.

## Deviations

### Fix 2 needs a test file outside its Files list

Status: decided 2026-12-14: add `tools/upstream-sync/src/adapters/simple.test.mjs` with the symlink refusal and the Markdown/JSON-only filter tests. Confirmed.

simple.ts had no test file; the siblings test the same refusal beside their adapter.

## Walkthrough

| goal                                                  | plan task | file:line                                                      | test                                                   |
| ----------------------------------------------------- | --------- | -------------------------------------------------------------- | ------------------------------------------------------ |
| upstream lengthened the quoted Guidance mode sentence | Task 1    | `plugins/flows/skills/review-code/references/harden-all.md:21` | `node scripts/test.mjs --strict repo` (checkOverrides) |
| upstream added scripts the skill scan flags critical  | Task 1    | `tools/upstream-sync/src/adapters/simple.ts:49`                | sync apply + skill scan of the pack                    |

## Review

Audit: [docs/audits/2026-12-14-review-security-audit-sync.md](../../audits/2026-12-14-review-security-audit-sync.md). Verdict: 1 to fix before merge. Picks 1, 2, 3, all fixed and passed a fresh fix check; 4-6 parked.

## Learned

- `docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md`: the hidden second failure and how to spot it (written).
- Parking lot: `sync.yml` scan-step change (a check, parked).

## Run verdict

Worked as a whole: yes; clean: yes (one deviation decided by the user and one round of review fixes, which don't count). By Decide's rules, 2026-12-14.
