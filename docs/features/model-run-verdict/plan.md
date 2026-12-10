# Model decides the Run verdict Implementation Plan

<!-- glance -->

```
Plan: Model decides the Run verdict · 3 tasks · ~82 lines · 10 files
 1  [1 Decide writes the Run v…]  [2 /research-feature keeps…]
 2  [3 Run verdict rules match… ←1]

#  does                                                          files  adds         size
1  Decide's shared text gets the Run verdict rules, writes the…  5      nothing new  ~48
2  The research flow stops asking for and recording a Run verd…  3      nothing new  ~14
3  The clean rule counts only rework, the worked rule ignores …  2      nothing new  ~20
```

<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Decide stops asking the user for the Run verdict; the model writes it by fixed rules, and /research-feature
stops keeping one.

**Architecture:** One shared flow step (`plugins/flows/steps/decide.toml`) gets the rules and drops the question; the
three templates that keep the section say it is the model's; /research-feature loses its step and section, and the
shared `state.toml` resume rule adds only a section the run's template has, without naming it.

**Tech Stack:** Markdown and TOML flow sources, composed by `tools/harness-compiler` (Node).

**Spec:** [spec.md](spec.md)

## Global Constraints

- run verdict: resolved in `plugins/flows/steps/decide.toml`; never seen by the templates (they hold the section and
  point at Decide), `state.toml`, /research-feature or any other step. `review-code/SKILL.md:56` only places Decide's
  gate lines under that heading.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Work on the `design-feature` branch in this worktree, by the user's decision; commits go directly on it. Never
  stage `docs/features/pseudocode-in-specs/` or `.serena/`.
- Edit sources only; never `.claude-plugin/` or `.agents/plugins/` (rebuilt by `npm run build:harnesses`).
- `decide.toml` keeps `writes = ["Skipped", "Run verdict"]`, so every template a Decide conductor names keeps
  `## Run verdict` (compose fails otherwise, `tools/harness-compiler/src/flows/compose.ts:301-303`).
- Verdicts already recorded in `docs/features/*/flow.md` and `docs/audits/*` are not touched.
- In new plugin text, say "Run verdict" or "Run verdict line", never bare "verdict" for it; the third answer is
  `not checked: <what>`, never `unknown` (a Checks state in `review-code/references/checks.md`).
- Stack skill: none (Markdown and TOML only).

## Review Focus

1. A review not done (no subagents, `blocked: the review was not done …`) → `worked: not checked`, not `no`.
2. A pre-existing red check the user accepted → `worked: yes` with a note; a red check this branch broke → `no`.
3. A /review-code run standalone: its Verdict and Checks come from Decide's table; gate lines sit in its audit file.
4. A resumed research run that already has `## Run verdict` keeps it; one without gets none.
5. After Decide's gate, one question; nothing commits before the Run verdict line is written.

These are prose rules a model applies; no test can exercise them (Test seams below).

## Test seams

- `npm test` (check-repo: builds both harnesses, compose's `writes` check, `harness-compiler lint`, the flows tests):
  catches a template that lost `## Run verdict` while a Decide conductor names it, a broken step reference and
  Claude-only wording; misses whether a model applies the rules correctly.
- The built conductors (`.claude-plugin/flows/skills/{fix,implement,refactor,upgrade,review-code}/SKILL.md`): an `rg`
  over them shows the new Decide text composed into all five and no Run verdict question left; misses meaning.

Prose changes get no new tests (builder brief, **Tests**).

### Task 1: Decide writes the Run verdict itself

**Does:** Decide's shared text gets the Run verdict rules, writes the Run verdict line, and asks only the commits
question.
**Depends on:** none
**Adds:** nothing new
**Size:** ~48

**Files:**

- Modify: `plugins/flows/steps/decide.toml`
- Modify: `plugins/flows/references/flow-template.md`
- Modify: `plugins/flows/references/build-template.md`
- Modify: `plugins/flows/skills/review-code/references/audit-template.md`
- Modify: `GLOSSARY.md`

**Interfaces:**

- Consumes: nothing.
- Produces: the record line format
  `Worked as a whole: …; clean: … (…). By Decide's rules, <date>.` (or `By the user, <date>.` once corrected).

- [x] **Step 1: Replace the end of `decide.toml`'s text.** Replace everything from "and `now:` set to Close's waiting
      line" (in the paragraph that starts "Once Ready, write the gate's outcome") up to, not including, the closing
      `'''`, so the paragraph keeps "under **Skipped**; " before it. The new text, wrapped at 120 columns:

```
and `now:` set to Close's waiting line (`Waiting for you: pick how the branch ends.`).

Then write the **Run verdict** line under **Run verdict**, before any commit is made. Nobody is asked for it; it
follows these rules over Decide's table above and the run's record (flow.md and the audit file its **Review** links,
or the audit file alone):

- worked as a whole: no when a check this branch broke is red (accepted or not), or the review's Verdict starts with
  `blocked:` for a reason other than the review not being done; not checked when the review was not done, a check was
  skipped or unknown, or no checks are documented; yes otherwise, with a pre-existing red check counted as green and
  noted;
- clean: no when worked as a whole is no, a gate line carries `Reopened`, or **Deviations** has an entry; not checked
  when worked as a whole is not checked; yes otherwise. Review findings, fixed or left, don't count; a task over its
  size and a reopened decision already count as deviations;
- a fact that neither the table nor the record holds makes that answer `not checked: <the missing fact>`.

The line: `Worked as a whole: <yes | no | not checked: …>; clean: <yes | no | not checked: …> (<the facts that set
each no or not checked>). By Decide's rules, <date>.`

Then ask one question, with the Run verdict line shown above it: the commits for everything uncommitted
(`git status --short`: the code, flow.md, the audit file, what /learn wrote), each shown with its message and files,
made as the run rules say on the user's yes. A correction of the Run verdict line in the answer replaces it, ending
`By the user, <date>.` instead; an answer that corrects it without a yes to the commits gets the commits question
again. Nothing is merged, pushed or kept before the commits are made.
```

- [x] **Step 1b: Decide's Review row.** In the table near the top of `decide.toml`'s text, change the Review row's
      State from `findings fixed, findings the user left, and why` to
      `the review's Verdict line; findings fixed, findings the user left, and why`, keeping the row's column padding
      (widen the table's State column if the text no longer fits), so a standalone /review-code's Verdict is in the
      table the rules read.

- [x] **Step 2: Templates.** In `flow-template.md` and `build-template.md`, replace
      `<!-- The user's, at Finish: worked as a whole: yes | no; clean: yes | no. -->`, and in `audit-template.md`
      `<!-- The user's, at Decide: worked as a whole: yes | no; clean: yes | no. -->`, with
      `<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->`.

- [x] **Step 3: GLOSSARY.md.** Its **Run verdict** entry is already written (design time); check it matches the
      rules of Step 1 (answers yes, no or not checked; facts from Decide's table and the record) and change nothing
      else.

- [x] **Step 4: Build and check,** from the repo root. Run `npm run build:harnesses`; expected exit 0. Run
      `rg -c "By Decide's rules" .claude-plugin/flows/skills/{fix,implement,refactor,upgrade,review-code}/SKILL.md`;
      expected 1 per file. Run `rg -n "Run verdict\*\*, recorded" .claude-plugin/flows/skills`; expected no output.
      Run `npm test`; expected exit 0.

- [x] **Step 5: Commit** (on the user's yes, per the run rules):
      `git add -- plugins/flows/steps/decide.toml plugins/flows/references/flow-template.md plugins/flows/references/build-template.md plugins/flows/skills/review-code/references/audit-template.md GLOSSARY.md`,
      message "Let Decide write the Run verdict by fixed rules instead of asking for it."

### Task 2: /research-feature keeps no Run verdict

**Does:** The research flow stops asking for and recording a Run verdict, and resumed runs don't get the section back.
**Depends on:** none
**Adds:** nothing new
**Size:** ~14

**Files:**

- Modify: `plugins/flows/skills/research-feature/SKILL.md`
- Modify: `plugins/flows/skills/research-feature/references/research-template.md`
- Modify: `plugins/flows/steps/state.toml`

**Interfaces:**

- Consumes: nothing.
- Produces: nothing.

- [x] **Step 1: SKILL.md.** Delete item 3 (`3. **Run verdict.** Ask for it and record it under **Run verdict**.`) in
      the list after `[step: gate]`; renumber items 4, 5, 6 to 3, 4, 5; in the Commit item change "any doc edit from 4"
      to "any doc edit from 3".

- [x] **Step 2: research-template.md.** Delete the `## Run verdict` heading, its blank line and its comment line, and
      the blank line before the heading, so `## Learned` and its comment end the template block.

- [x] **Step 3: state.toml.** Replace the last bullet ("A flow.md started before the **Tasks** and **Rulings**
      sections, the **Run verdict** line or `now:` existed gets them added when it is resumed; none is required of
      it.") with: "A flow.md started before a section its template now has, or before `now:`, gets it added when it is
      resumed; none is required of it."

- [x] **Step 4: Build and check.** Run `npm run build:harnesses`; expected exit 0. Run
      `rg -n "Run verdict" .claude-plugin/flows/skills/research-feature` from the repo root; expected no output. Run
      `npm test`; expected exit 0.

- [x] **Step 5: Commit** (on the user's yes, per the run rules):
      `git add -- plugins/flows/skills/research-feature/SKILL.md plugins/flows/skills/research-feature/references/research-template.md plugins/flows/steps/state.toml`,
      message "Stop /research-feature asking for or keeping a Run verdict."

### Task 3: Run verdict rules match the recorded answers

**Depends on:** Task 1
**Added:** 2026-12-06, by the user's decision "Clean rule: rework only" and "Worked rule: only relevant checks".

**Does:** The clean rule counts only rework, the worked rule ignores skipped checks on untouched code, and review
picks 1-4 are fixed in the same rule block.
**Adds:** nothing new
**Size:** ~20

**Files:**

- Modify: `plugins/flows/steps/decide.toml`
- Modify: `GLOSSARY.md`

- [x] **Step 1:** In `decide.toml`'s rule block: each answer takes "the first that fits"; `not checked` names "a check
      that applies to the changed files"; clean's `no` is worked-no or rework (a code fix that failed its fix check,
      more than one round of fixes after a review, a task redone or split, a decision reopened here); reopened gates,
      deviations and review findings fixed in one round don't count; the size clause is gone; the line's parenthetical
      adds "and any pre-existing red check" (review picks 1-4).
- [x] **Step 2:** GLOSSARY.md's fact list reads "(checks, the review's Verdict, rework)".
- [x] **Step 3:** `npm run build:harnesses`, `rg -c "the first that fits"` over the five built Decide conductors (2
      each), `npm test`; then commit both files.
