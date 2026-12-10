# Spec: the model decides the Run verdict

## Summary

Decide stops asking the user "worked as a whole? clean?". The model writes the **Run verdict** itself by fixed rules
over Decide's table and the run's record, and shows it as one line above the commits question. /research-feature
stops keeping a Run verdict.

## Problem

Every build-type run ends with the user answering two yes/no questions at Decide (`plugins/flows/steps/decide.toml`)
and every research run asks them once more at its end (`plugins/flows/skills/research-feature/SKILL.md`). No criteria
are written anywhere. The user's past answers follow a pattern the model can apply itself: `clean: no` for rework (fix
rounds after the final review, a redone task, a fix needing several tries), `clean: yes` despite reopened gates,
deviations and review findings, and `worked: yes` despite a pre-existing red check or a skipped check on code the run
didn't touch. Nothing reads the verdict later; it is a per-run record.

## Goals

1. Decide no longer asks for the Run verdict: after its gate, its one question is the commits.
2. The model writes the Run verdict by written rules over Decide's table and the record, naming the facts that set
   each `no` or `not checked`.
3. The user sees the Run verdict line above the commits question and can correct it in that answer.
4. /research-feature neither asks for nor records a Run verdict.

## Non-goals

- A script that computes the verdict (rejected, Options in flow.md).
- Rewriting the verdicts of runs already recorded.
- Any reader of the verdict (stats, /learn input).
- Changing what Ready means or Decide's gate.

## Requirements

**R1. The rules** (in Decide's text, applied once Ready is reached and before any commit, over Decide's table above
and the run's record: flow.md and the audit file its **Review** links, or the audit file alone):

```
(each answer: the first that fits, in this order)
worked = no           when a check this branch broke is red (accepted or not),
                      or the review's Verdict starts with `blocked:` for a reason other than "not done"
         not checked  when the review was not done, a check that applies to the changed files was skipped or
                      unknown, or no checks are documented
         yes          otherwise; a pre-existing red check counts as green and is named on the line
clean  = no           when worked is no, or the run had rework: a code fix that failed its fix check, more than
                      one round of fixes after a review, a task redone or split, a decision reopened at Decide
         not checked  when worked is not checked
         yes          otherwise
a fact that neither the table nor the record holds → that answer is `not checked: <the missing fact>` (unless a no already fits)
```

A `Reopened` on a Gates line (a spec or plan approved again), other deviations and review findings fixed in one round
don't affect `clean` (most `clean: yes` runs had them; review round, `docs/audits/2026-12-06-review-model-run-verdict.md`). Decide's Review row names the review's
Verdict line, so a standalone /review-code's Verdict is in the table.

**R2. The record.** One line under **Run verdict**, before the commits:
`Worked as a whole: <yes | no | not checked: …>; clean: <yes | no | not checked: …> (<the facts that set each no or not checked, and any pre-existing red check>). By Decide's rules, <date>.`

**R3. Shown, not asked.** The commits question shows the Run verdict line above the commits. After Decide's gate,
Decide asks one question (the commits). A correction of the Run verdict line in the user's answer replaces it, with
`By the user, <date>.` in place of `By Decide's rules, <date>.`; an answer that corrects the line without a yes to the
commits gets the commits question again.

**R4. Templates.** `flow-template.md`, `build-template.md` and `audit-template.md` keep the **Run verdict** section;
its comment says it is the model's, by Decide's rules. `research-template.md` loses the section.

**R5. /research-feature.** Its end drops step 3 (**Run verdict**) and renumbers the rest.

**R6. Old runs.** `state.toml`'s rule that adds missing sections on resume (composed into /research-feature too)
adds only a section the run's template now has and no longer names the Run verdict, so a resumed research run gets
none; one that already has the section keeps it untouched. Verdicts already recorded stay as they are.

## Pictures

Decide's end, today and proposed:

```mermaid
flowchart LR
  ready[Ready reached] --> rules[model applies R1 to the table and record]
  rules --> line[Run verdict line written]
  line --> ask[one question: the commits, Run verdict line above]
  ask -->|user corrects| line
  ask -->|yes| commits[commits made]
```

Today the `rules` and `line` steps are a second question to the user, asked with the commits.

```files
~ plugins/flows/steps/decide.toml  R1-R3: rules, record, one question; Review row names the Verdict
~ plugins/flows/steps/state.toml  R6: adds only a section the template has, unnamed
~ plugins/flows/references/flow-template.md  R4: comment says the model's, by Decide's rules
~ plugins/flows/references/build-template.md  R4: same comment
~ plugins/flows/skills/review-code/references/audit-template.md  R4: same comment
~ plugins/flows/skills/research-feature/references/research-template.md  R4: section removed
~ plugins/flows/skills/research-feature/SKILL.md  R5: step 3 removed, renumbered
~ GLOSSARY.md  the Run verdict term
```

## Seams

- run verdict: resolved in `plugins/flows/steps/decide.toml`; never seen by the templates (they hold the section and
  point at Decide), `state.toml`, /research-feature or any other step. `review-code/SKILL.md:56` only places Decide's
  gate lines under that heading.
