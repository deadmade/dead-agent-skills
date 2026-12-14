---
flow: fix
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# csharp-skills sync fails: flow

## Request

Run the fix flow for GitHub issue #229 in deadmade/dead-agent-skills: the weekly sync of `csharp-skills` fails (run
https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330). Fix it in tools/upstream-sync, not by editing
vendored files. Scope: only the csharp-skills sync. Commit on the branch; don't push or open a PR without asking.

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/229
- Failing run: https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330
- Upstream change: dotnet/skills 24b8e911 "Consolidate dotnet-test skills from 24 to 5 (#1445)", 2026-12-11
- Branch `fix-csharp-skills-sync`, base origin/main 45961064

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report: 2026-12-14
- Gate 3, fix: decide: 2026-12-14

## Skipped

- review-code risk lens: no migration, public interface, wire format or hot path.
- review-code interrogate: offered, skipped by the user.
- Both accepted by the user at Decide, 2026-12-14.

## Grounding

- Code path: `tools/upstream-sync/src/adapters/csharp.ts` `run()` step 2 (collect skills) fails on any upstream
  `skills/<name>/` folder without SKILL.md; step 6 fails when a library file still matches `BINLOG_MCP`;
  `tools/upstream-sync/src/sources.ts:100` `check` requires at least 90 library skills. Last adapter change e0af0e28
  (#152); last sync #217 (upstream 1f140e79) passed.
- Blast radius: `csharp.ts` is used only by `sources.ts` and `csharp.test.mjs`; the check only by the csharp-skills
  sync. No other adapter shares this code.
- Upstream: 24b8e911 merged 24 dotnet-test skills into 5 and left `plugins/dotnet-test/skills/mtp-hot-reload/` as a
  folder with only a README.md ("MTP hot reload has moved" to dotnet-test-runner). Upstream's msbuild skill was trimmed
  (c3409fce, #1425) and its new text names "the binlog MCP tools".

## Findings

Reproduction (measured, upstream HEAD 37a179da):

    npm run sync -- preview csharp-skills
    dropped: troubleshoot-binlog-mcp
    upstream plugins/dotnet-test/skills/mtp-hot-reload/SKILL.md not found

`dropped: troubleshoot-binlog-mcp` is intended (`DROPPED` in csharp.ts), not a symptom.

Cause (measured by temporary edits, each reverted): three failures stacked behind each other, all from this week's
upstream changes.

1. `mtp-hot-reload/` is a moved-skill stub (README.md only). The adapter treats every folder under `skills/` as a
   skill and fails on it.
2. With 1 skipped: `library/msbuild/SKILL.md still names the binlog MCP (upstream changed?)`. Line 25 of upstream's
   msbuild skill: "prefer the binlog MCP tools when available (overview and errors, then targeted searches);
   otherwise replay it with MSBuild." No rewrite covers it.
3. With 1 and 2 fixed, a full `apply` in a scratch worktree: `expected at least 90 library skills, found 87`
   (dotnet-test went 24 → 5: 24 removed, 5 added).

Not a symptom: `preview` alone also fails at the harness build with `Cannot find package 'smol-toml'`, because its
scratch checkout under /tmp has no node_modules. CI runs `apply`, which is unaffected; out of scope here.

## Options

### Fix

Picked: A, handle each change generally (README-only stub skipped and reported, msbuild rewrite, floor 80).

- **A (recommended): handle each change generally.** In `csharp.ts`, skip a skill folder that has no SKILL.md and
  only a README.md, reporting `moved: <plugin>/<name>` (any other SKILL.md-less folder still fails); add one REWRITES
  entry for `msbuild/SKILL.md` that cuts the "prefer the binlog MCP tools … otherwise" clause, leaving "replay it
  with MSBuild"; in `sources.ts` lower the floor from 90 to 80. Regression check: a full `apply csharp-skills` in a
  scratch worktree fails before, passes after; plus a unit test of the stub rule if it becomes an exported helper.
  Files: `tools/upstream-sync/src/adapters/csharp.ts`, `tools/upstream-sync/src/sources.ts`,
  `tools/upstream-sync/src/adapters/csharp.test.mjs`.
- **B: name the stub.** Add `mtp-hot-reload` to `DROPPED`, plus the same rewrite and floor. Smaller, but the next
  moved skill breaks the sync again.
- **C: skip every SKILL.md-less folder silently.** Least code; a broken upstream skill would vanish unnoticed.

## Plan review

## Tasks

Task 1: base 45961064, untracked at start: docs/features/csharp-skills-sync-fails/flow.md, files clean

Proof (fresh agent, scratch worktree of f90ab45d): unit test fails before on the missing isMovedStub export, apply fails before with the mtp-hot-reload error; with the fix both pass, apply syncs 37a179da with 87 skills.

Fix 1: base 869794c6, untracked at start: the flow folder and the audit file, files clean (THIRD_PARTY.md and sources.ts named by finding 3)

## Rulings

- 2026-12-14, Task 1: the regression test is a unit test of the exported isMovedStub; the full apply is the check that fails for the bug — run() has no unit-test harness — the stub rule wired wrongly into run() would pass the unit test (caught only by apply). confirmed
- 2026-12-14, Fix 1: isMovedStub takes the folder path instead of its listing, so a plain file is testable — none beyond a changed helper signature in this branch. confirmed

## Parking lot

- `tools/upstream-sync/src/application.ts`: `preview` fails at the harness build (no node_modules in its /tmp
  checkout). Pick: follow-up.

## Deviations

## Walkthrough

| goal                                                   | plan task     | file:line                                                 | test                                                       |
| ------------------------------------------------------ | ------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| README-only moved-skill folder is skipped and reported | Task 1, Fix 1 | tools/upstream-sync/src/adapters/csharp.ts:191, :250-254  | csharp.test.mjs:91; apply csharp-skills                    |
| msbuild binlog-MCP clause cut                          | Task 1        | tools/upstream-sync/src/adapters/csharp.ts:164            | apply csharp-skills (rewrite must match; BINLOG_MCP guard) |
| library floor fits the consolidated upstream           | Task 1        | tools/upstream-sync/src/sources.ts:101                    | apply csharp-skills (87 >= 80)                             |
| report lines documented                                | Fix 1         | tools/upstream-sync/src/sources.ts:107, THIRD_PARTY.md:84 | none (prose)                                               |

## Review

Verdict: ready (0 fix before merge, 3 worth doing, all picked and fixed; fresh fix check PASS on all three, apply exit 0). Audit: [docs/audits/2026-12-14-review-fix-csharp-skills-sync.md](../../audits/2026-12-14-review-fix-csharp-skills-sync.md).

## Learned

- Solutions note: [docs/solutions/csharp-skills-sync-fails-on-a-moved-skill-folder.md](../../solutions/csharp-skills-sync-fails-on-a-moved-skill-folder.md) (the cause, the stacked failures, and rerunning with apply in a scratch worktree since preview stops at the build).

## Run verdict

Worked as a whole: yes; clean: yes (checks green: npm test 660 pass, 0 fail; review ready; review fixes passed their first fix check). By Decide's rules, 2026-12-14.
