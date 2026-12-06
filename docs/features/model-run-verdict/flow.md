---
flow: feature
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# Model decides the Run verdict: flow

## Request

Hey lets remove the I can decide if a worklow run good to let the ai model just decide it on the criteria we already set!

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary: [GLOSSARY.md](../../../GLOSSARY.md) (**Run verdict** added)

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec approved: 2026-12-06. Reopened 2026-12-06: plan review finding 1 changed R1-R3 (clean and worked rules). 2026-12-06. Reopened 2026-12-06: review decisions "Clean rule" and "Worked rule" changed R1 (rework only; only relevant checks). 2026-12-06
- Gate 2, plan approved: 2026-12-06, execution: native
- Gate 3, review-code: report approved: 2026-12-06 (picks 1, 2, 3, 4)
- Gate 4, Decide: decisions confirmed: 2026-12-06

## Skipped

<!-- Phases the user chose to skip, and why. -->

- rust checks: NOT RUN in every `npm test` (no cargo on PATH); the diff touches no Rust.
- /review-code lenses tests, security, risk and the three naming lenses: skipped (Markdown and TOML prose only, no
  source, no code names; the plan review ran a naming angle).
- pstack `interrogate` (native execution): offered, the user declined (2026-12-06).
- All three rows accepted by the user at Decide, 2026-12-06.

## Grounding

<!-- What the code looks like where this lands: modules, entry points, conventions, file:line. -->

Run on the `design-feature` worktree (41 commits ahead, 1 behind `origin/main` c3852360); grep, verified.

- The Run verdict question lives in one shared step, `plugins/flows/steps/decide.toml:44-46` (`writes = ["Skipped",
"Run verdict"]`), composed into /fix, /implement, /refactor, /upgrade and /review-code. Decide asks it together with
  the commits question, after its gate.
- /research-feature asks it on its own: `plugins/flows/skills/research-feature/SKILL.md:129` ("3. **Run verdict.** Ask
  for it and record it").
- Templates name it the user's: `references/flow-template.md:100-102`, `references/build-template.md:85-87`,
  `skills/review-code/references/audit-template.md:45-47`, `skills/research-feature/references/research-template.md:65-67`;
  `review-code/SKILL.md:56` puts Decide's gate under it; `steps/state.toml:13` adds it to old runs on resume.
- Nothing reads it: no script, step, /learn, /tidy or ADR references a run's verdict (rg, verified). It is a record only.
- No written criteria exist for either answer. Past answers (33 flow.md files carry the section) used these reasons
  for `clean: no`: fix waves after the final review, tasks over their planned size, a deviation, review findings
  (even all fixed), a reopened gate (`design-feature`, `carrier-api-integration`, `change-map`, `adhd-output-style`).
  No run ever answered `worked as a whole: no`.
  Correction (plan review round 1, verified): review findings alone did not make a run unclean (conductor-repairs,
  cargo-bump-htmd-compile and mermaid-12-4-cdn-pin answered `clean: yes` with findings; only adhd-output-style counted
  them), and a pre-existing red check the user accepted still got `worked: yes` (change-map, refactor-web-mcp-browser).
- GLOSSARY.md has no **Run verdict** entry (only as an _Avoid_ under Adoption verdict and Page verdict).
- The installed conductor (flows 0.6.83) is /build-feature; this branch renames it /design-feature (ADR 0019,
  unmerged). `decide.toml`, `state.toml`, the audit and research templates are identical on both branches; the flow
  template moved to `plugins/flows/references/` and research-feature/SKILL.md changed 8 lines (`git diff --stat`,
  verified).

## Prior art

<!-- Approaches found, who uses them, key sources; source check: confirmed / not supported / couldn't open. -->

[prior-art.md](prior-art.md). Nobody ships a self-recorded run verdict; the near matches are code-graded rules over
recorded facts (SWE-bench, Inspect, `claude plugin eval`), model-graded rubrics (LangSmith, Braintrust, Claude Code
prompt hooks), a trained critic (OpenHands) and human-calibrated hybrids (Anthropic, OpenAI, Devin). Pitfall:
self-preference bias when a model grades its own work. Source check (fresh haiku agent): 18 links opened, 32
confirmed, 2 partly (corrected), 0 not supported, 0 couldn't open; 2 stale gaps removed, and the closing suggestion now
says the facts still come from the agent's own record.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

## Options

<!-- One `### <decision>` heading per decision, then `Picked: <the choice in plain words>`; below it, the options
offered and the recommendation. -->

### Criteria

Picked (superseded by Deviations "Clean rule" and "Worked rule"): write rules from the history of past answers (worked = Ready with green checks and review not blocked; clean =
no reopened gate, deviation, review finding or reopened decision). Rejected: Decide's table only (misses past reasons);
drop the verdict (smallest option; loses the record). Recommended: the pick.

### Research runs

Picked: drop the Run verdict from /research-feature. Rejected: same shape with research rules (recommended).

### Visibility

Picked: one line shown beside the commits question, no question asked. Rejected: silent.

### Base

Picked: the unmerged `design-feature` branch, commits directly on it (plan review finding 7). Rejected: `origin/main` (recommended, independent of the rename); a new branch cut from `design-feature`.

### Approach

Picked: A, the rules written in `decide.toml`, applied by the model; a missing fact gives `unknown: <what>`.
Rejected: B, a script parsing flow.md (fragile over prose); C, a model judging a rubric (self-grading opinion).

## Plan review

<!-- Round N: findings, the user's decision on each, what changed, fix checks, fresh-eyes rounds. -->

### Round 1 (2026-12-06)

Four fresh reviewers: Correctness (opus), Fit (sonnet), Simpler (fable), Naming (sonnet). No blocking finding;
duplicates merged (GLOSSARY.md in no task: three reviewers), none dropped.

1. should-fix, spec: review findings don't make a run unclean in the user's past answers (conductor-repairs,
   cargo-bump-htmd-compile, mermaid-12-4-cdn-pin answered `clean: yes` with findings; verified). Decided: clean = worked,
   no `Reopened` gate line, no Deviations entry; the findings and reopened-decision clauses dropped. Spec R1 edited
   (Gate 1 reopened for this item).
2. should-fix: the Checks row and a standalone review's Verdict live only in Decide's chat table. Decided: the rules
   read Decide's table plus the record.
3. should-fix: `worked` misjudged pre-existing red checks, skipped checks and `blocked: …`. Decided: no only for a red
   check this branch broke or a `blocked:` review that was done; `not checked` for a review not done, a skipped or
   unknown check, no documented checks, or a missing fact.
4. should-fix, naming: `unknown` clashes with a Checks state; bare "verdict" has three referents; author slot. Decided:
   `not checked: <what>`, "Run verdict line", `By Decide's rules, <date>.` / `By the user, <date>.`, glossary `_Avoid_`
   made symmetric (applied to GLOSSARY.md).
5. should-fix: GLOSSARY.md in no task. Decided: Task 1 lists and commits it.
6. should-fix: the seam excluded `state.toml`, which named the Run verdict. Decided: `state.toml` reworded to name no
   section; seam notes `review-code/SKILL.md:56`.
7. should-fix: no branch named. Decided (against the recommendation of a new branch): commits go directly on
   `design-feature`; `docs/features/pseudocode-in-specs/` and `.serena/` are never staged.
8. consider, all applied: Goal 1 says "after the gate, one question"; `npm test` before Task 1's commit; Task 1's
   anchor no longer crosses a line break; a correction-only answer gets the commits question again. Not asking on
   `not checked` diverges from prior-art's "fall back to asking" on purpose: the line is shown above the commits
   question and the user can correct it there.

Fix check 1 (fresh sonnet): PASS 1, 3, 5, 6, 7 and the consider items; FAIL 2 (a standalone /review-code's Verdict
is in neither Decide's table nor the audit file) and 4, minor (the plan's bare-"verdict" ban read as covering spec
prose). Edits: Task 1 Step 1b names the review's Verdict line in Decide's Review row (spec R1 says so; Size ~40 → ~48);
the constraint now covers new plugin text only. Fix check 2 (fresh haiku): PASS both. No shape change, so no
fresh-eyes round.

## Tasks

<!-- One line per task: `Task <N>: base <sha>`, untracked at start: <files or none>, then `files clean` or
`deviation` (see Deviations). -->

Baseline before any change (2026-12-06, f3f21613): `npm test` exit 0 (repo, node passed; rust NOT RUN, no cargo).

- Task 1: base 0900ac89 (stash snapshot; GLOSSARY.md already edited at design time), untracked at start:
  docs/features/model-run-verdict/, docs/features/pseudocode-in-specs/, .serena/. files clean (size 39 of ~48, adds
  nothing). `npm run build:harnesses` 0, the plan's `rg` checks as expected, `npm test` 0. Commit c5347797.
- Task 2: base c5347797, untracked at start: the same. files clean (size 17 of ~14, adds nothing).
  `npm run build:harnesses` 0, `rg "Run verdict"` over the built research-feature: no output, `npm test` 0 (rust NOT
  RUN). Commit 32e507f8.
- Task 3 (added after the review; Fix 1-4 folded in, same rule block): base 32e507f8, untracked at start: the run
  folder, docs/features/pseudocode-in-specs/, .serena/, docs/audits/2026-12-06-review-model-run-verdict.md. files
  clean (size 20 of ~20, adds nothing). `npm run build:harnesses` 0, `rg -c "the first that fits"` = 2 in each of the
  five built Decide conductors, `npm test` 0 (rust NOT RUN). Fix check 1 (sonnet): PASS 1, 2, 3, (a), (b); FAIL 4's
  neighbour ("deviations don't count" against "a decision reopened" counting). Fix check 2 (haiku): FAIL again
  ("Reopened gates" read as Decide's gate); went to the user, who picked naming the Gates line. Commit 3311b6e2.

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-06, Task 3: added "unless a no already fits" to the missing-fact rule and "the first that fits" to both
  answers (fix check 1 caveat) — the rules had no order between a fitting no and a missing fact — a missing fact could
  hide a known no. — confirmed (Decide, 2026-12-06)

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Finish. -->

- `plugins/flows/skills/diagrams/scripts/render.mjs:324`: the gate page sets `height: min(70vh, 34rem)`; T3's
  `html_preview` refuses any viewport unit, so gate pages can't show inline there (this run linked the file instead).
  A conductor/skill fix (from /learn). — follow-up (Decide, 2026-12-06)

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### Clean rule: rework only

Status: decided 2026-12-06: clean is no only when worked is no or the run had rework (a code fix that failed its fix
check, more than one round of fixes after a review, a task redone or split, a decision reopened at Decide); a
`Reopened` on a Gates line, other deviations and review findings fixed in one round don't count. Reopened plan review
round 1 item 1: the verifier found 9 of 9 spot-checked `clean: yes` runs carried a Reopened gate line or a deviation.
Added as Task 3. Confirmed at Decide, 2026-12-06.

### Worked rule: only relevant checks

Status: decided 2026-12-06: `not checked` only when a check that applies to the changed files was skipped or unknown.
Reopened plan review round 1 item 3: 5 of 5 spot-checked runs with a rust-not-run row were answered `worked: yes`.
Added as Task 3. Confirmed at Decide, 2026-12-06.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                                     | plan task | file:line                                                                                                         | test                                                                             |
| -------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1. Decide no longer asks; after its gate, one question   | Task 1    | `plugins/flows/steps/decide.toml:60`                                                                              | `rg "Run verdict\*\*, recorded"` over built skills: none; `npm test`             |
| 2. Rules over Decide's table and the record, facts named | Task 1    | `plugins/flows/steps/decide.toml:14`, `:44-58`                                                                    | `rg -c "By Decide's rules"` = 1 in 5 built conductors (prose: no behaviour test) |
| 3. Line shown above the commits, correctable             | Task 1    | `plugins/flows/steps/decide.toml:60-64`                                                                           | prose: no test; `npm test`                                                       |
| 4. /research-feature neither asks nor records            | Task 2    | `plugins/flows/skills/research-feature/SKILL.md:129`, `research-template.md`, `plugins/flows/steps/state.toml:13` | `rg "Run verdict"` over built research-feature: none                             |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: 1 to fix before merge (2026-12-06); audit [2026-12-06-review-model-run-verdict.md](../../audits/2026-12-06-review-model-run-verdict.md).
Lenses correctness (neutral), lean, docs; verifier opus: 4 kept, 2 dropped, 2 settled (both reopened by the user, see
Deviations). Picks 1-4 fixed in Task 3 (3311b6e2); `npm test` green at 3311b6e2 (rust NOT RUN).

## Learned

<!-- What /learn kept, and where. -->

- Memory `tally-both-sides-of-past-answers.md`: derive rules from past yes/no answers only after counting each signal
  in the yes runs too (cost two Gate 1 reopenings here).
- Parking lot: the diagrams page's `70vh` blocks inline rendering in T3.

## Run verdict

<!-- The user's, at Finish: worked as a whole: yes | no; clean: yes | no. -->

Worked as a whole: yes; clean: no (rework: Task 3's fix for review finding 4 failed its fix check twice before the
user picked the wording). By Decide's rules, 2026-12-06.
