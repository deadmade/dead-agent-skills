---
flow: fix
phase: finish
now: Waiting for you: pick how the branch ends.
---

# Superpowers sync v7.1.0: flow

## Request

Run the fix flow for GitHub issue #227 in deadmade/dead-agent-skills: the weekly sync of `superpowers` fails (today's
run: https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330). Scope: only the superpowers sync.

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/227
- Failing run: https://github.com/deadmade/dead-agent-skills/actions/runs/49289494330
- Precedent: #152 (e0af0e28) carried a sync together with the conductor adaptation.

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report: 2026-12-14

## Skipped

- interrogate (review-code, native execution): declined by the user 2026-12-14. Accepted.

## Grounding

- Path: `sync.yml` runs `cli.ts apply superpowers` (`RELEASE('superpowers')`, `tools/upstream-sync/src/sources.ts:201`),
  then `node scripts/test.mjs --strict repo` (check-repo), then the skill scan. check-repo's `checkOverrides`
  (`scripts/flows-uses.mjs:109-128`) collects every stale quote (no early exit), comparing after `flat()` (drops `*`
  and `_`, collapses whitespace).
- Skill scan on the synced tree, through uvx with the pinned 2.3.2 (CI uses pipx): all three scans exit 0 (measured).
  So the three quotes are the whole CI failure.
- Upstream changes behind the three quotes (`git diff`, verified):
  - writing-plans template: `- Modify: \`exact/path/to/existing.py:123-145\``became`- Modify: \`exact/path/to/existing.py\``.
Upstream now writes what `plan-shape.toml:20-26` asks for.
  - brainstorming "Where it goes": `..., committed.` became `..., committed by path so nothing else already staged goes
in with it: \`git add -- "<path>" && git commit -m "<message>" -- "<path>"\`.`The flows rule (spec lives in`docs/features/<slug>/`, not committed when written) still differs.
  - writing-plans example: `git commit -m "feat: add specific feature"` became `git commit -m "add specific feature"`.
    The flows commit rule (one sentence, `git add --`, no co-author) still differs from the example.
- No git history on the markers beyond the last sync (#152, e0af0e28), which carried the same kind of adaptation.
- Blast radius of the marker lines: build-time only (the compiler strips the markers); the prose they sit under is
  composed into every conductor that includes `run-rules` / `plan-shape`.

## Findings

### Reproduction (measured)

On origin/main 45961064, Node 26.14.0:

    node tools/upstream-sync/src/cli.ts apply superpowers   # Sync superpowers to v7.1.0, UPSTREAM 22f0b463 -> 522986da
    node scripts/test.mjs --strict repo

    ✗ plugins/flows/steps/plan-shape.toml:26: superpowers/skills/writing-plans/SKILL.md no longer contains "- Modify: `exact/path/to/existing.py:123-145`"
    ✗ plugins/flows/steps/run-rules.toml:41: superpowers/skills/brainstorming/SKILL.md no longer contains "Where it goes: in a software repo, `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, committed."
    ✗ plugins/flows/steps/run-rules.toml:48: superpowers/skills/writing-plans/SKILL.md no longer contains "git commit -m "feat: add specific feature""
    repo    failed

Same three lines as the CI run. check-repo collects every problem, and the skill scan on the synced tree passes (see Grounding), so these three are the whole CI failure.

### Cause (verified)

Upstream superpowers v7.1.0 (522986da) rewrote three sentences that flows quotes in `overrides` markers: the writing-plans
template dropped the line range from `Modify:` (upstream now agrees with flows), brainstorming's "Where it goes" now ends
"committed by path so nothing else already staged goes in with it: ...", and the writing-plans example commit lost its
`feat:` prefix. `checkOverrides` fails on each, so the sync job stops before opening its PR. No flows rule broke; the
quotes are stale.

### Unquoted upstream changes (grounding agent, both sides read; findings 1-3 rechecked by the session)

1. brainstorming:42-46 "showed whole" path: a chat yes, then build, with no design doc and no plan. design-feature:108-112
   keeps small changes in the flow with Gate 1; no marker covers it. High.
2. brainstorming:24-27 "a new standalone thing that fits in one file ... Build it". design-feature's Size bullet covers only
   the quick-task sibling. High.
3. brainstorming:116-129 first message ends with "If I were designing this myself ..."; "If they say so, that's their
   approval ... go on to the plan". Contradicts design-feature:89 "ends with a question"; Skip bullet:113 describes an
   offer that is gone. High.
4. task-brief now prepends the whole plan header (Design, Global Constraints) to every brief: 40-360 extra lines on real
   plans (measured by the agent); Global Constraints pasted twice with builder-brief.toml. Medium.
5. final-review "minor (deferred)" lines and finishing's "Deferred items" PR section bypass flow.md and close.toml's body shape. Medium-low.
6. Closing-sections check before final review dispatches a fix subagent not named in builder-brief.toml. Low.
7. finishing adds an a-d stop for uncommitted files / .superpowers dirs; close.toml:15 lists Close's stops. Low.
8. using-git-worktrees base-commit fast-forward; worktree.toml:17 says "cut from HEAD". Low.

## Options

### Fix

Picked: B, the three markers plus design-feature's adaptation to brainstorming's new approval paths (findings 1-3); 4-8 parked.

The regression check is the sync's own job, run locally: `cli.ts apply superpowers` then `node scripts/test.mjs
--strict repo` (failed first, above). The markers are prose, so no unit test fits; findings 1-3 get new markers, which
the same check then guards.

- **A. Quotes only.** Drop the `plan-shape.toml:26` marker (upstream now agrees), requote `run-rules.toml:41` and `:48`
  to the new sentences. Files: the synced pack, `plugins/flows/steps/plan-shape.toml`, `plugins/flows/steps/run-rules.toml`.
  CI green; findings 1-8 parked. Leaves brainstorming's new chat-approval paths able to skip /design-feature's Gate 1,
  the exact case packs.md says to check.
- **B. Quotes + design-feature adaptation (recommended).** A, plus findings 1-3 in `plugins/flows/skills/design-feature/SKILL.md`
  (First message, Size, Skip bullets) with markers on the new brainstorming sentences. Findings 4-8 parked as follow-ups.
  Touches only /design-feature's text, which every /build-feature run composes.
- **C. Everything.** B, plus findings 4-8 in `builder-brief.toml`, `plan-shape.toml`, `deviations.toml`, `close.toml`,
  `execute.toml`, `worktree.toml`. Larger, touches every executing conductor; 4-8 are medium to low.

## Plan review

## Tasks

Task 1: base 57f881ecdc1e8b9f7f76321087be6d43026c48c7, untracked at start: the synced pack's branch-guard.md and this run folder; files clean (design-feature SKILL.md, plan-shape.toml, run-rules.toml)

### Proof (fresh agent, scratch worktree of 4e4a58be)

- With the fix: `node scripts/test.mjs --strict repo` exit 0, "repo checks passed".
- Before (the three files restored to 57f881ec): exit 1, the same three "no longer contains" lines as the reproduction; no
  crash.
- The new design-feature markers are guards against future drift, not part of the before/after.

## Rulings

- 2026-12-14, Task 1: requoted brainstorming's "Where it goes" up to "goes in with it:", leaving out the `git add -- ... && git commit` command after it — the command is example syntax, likelier to change than the rule — if wrong, a change to that command alone passes the check unnoticed. Confirmed.

## Parking lot

- `plugins/flows/steps/builder-brief.toml`, `plan-shape.toml`: task-brief now prepends the plan header (finding 4).
- `plugins/flows/steps/deviations.toml`, `close.toml`: deferred minors and the Deferred items PR section (finding 5).
- `plugins/flows/steps/builder-brief.toml`, `execute.toml`: closing-sections check fix subagent (finding 6).
- `plugins/flows/steps/close.toml`: finishing's new a-d stop (finding 7).
- `plugins/flows/steps/worktree.toml`: using-git-worktrees base fast-forward (finding 8).

Picked at Decide 2026-12-14: findings 4-8 go to one follow-up issue (drafted for the user to file).

## Deviations

## Walkthrough

| goal                                              | plan task | file:line                                                                                      | test                                                          |
| ------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| three stale override quotes fail the sync         | Task 1    | `plugins/flows/steps/plan-shape.toml:26` (dropped), `plugins/flows/steps/run-rules.toml:41,48` | apply + `test.mjs --strict repo` (fails before, passes after) |
| brainstorming's new approval paths bypass Gate 1  | Task 1    | `plugins/flows/skills/design-feature/SKILL.md:90-98,110-121`                                   | the new markers, under the same check                         |
| no spec draft for a change shown whole (review 1) | Fix 1     | `plugins/flows/skills/design-feature/SKILL.md:112-114,125`                                     | fix check PASS                                                |

## Review

Verdict: 1 to fix before merge (now fixed). Audit: [docs/audits/2026-12-14-review-superpowers-sync-v7-1.md](../../audits/2026-12-14-review-superpowers-sync-v7-1.md).
Fixed: 1 (spec draft for a change shown whole), 2 (repeated clause dropped); fresh fix check PASS on both, check-repo green.

## Learned

- `docs/solutions/pack-sync-fails-quote-no-longer-contains.md`: how to reproduce and fix a pack sync that fails on a stale quote, and to read the diff for unquoted behaviour.

## Run verdict

Worked as a whole: yes; clean: yes (npm test and the skill scan green on the final tree; review fixed in one round). By Decide's rules, 2026-12-14.
