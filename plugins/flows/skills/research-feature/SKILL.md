---
name: research-feature
description: "Research a design question before anything is built: frame it against this codebase, search papers and engineering sources (vendor docs, postmortems, how other projects do it), weigh the options against the evidence, and write a decision report with a recommendation. One approval gate, no plan, no build, no benchmark; then offers /design-feature with the report as its input. Use for /research-feature [question]; no argument resumes the active research, a run's slug resumes that run."
disable-model-invocation: true
argument-hint: "What should the research answer (or a run's slug)?"
uses: paper-lookup:paper-lookup, mattpocock-picks:grilling
template: skills/research-feature/references/research-template.md
---

# research-feature

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

This flow adds:

- Every claim about what works cites an entry of the evidence list, and every entry cites a source fetched in this
  session (a paper by DOI or arXiv id, or a page). Never cite from memory.
- No plan, benchmark, prototype or measurement. When only a measurement in this repo could settle the question, say
  so as an open question in the report.

**A missing piece** (a plugin or a pack file this flow uses):

[step: missing-piece]

## Start or resume

`flow: research`, template: [references/research-template.md](references/research-template.md). A run with a
`## Hypothesis` section was started by this conductor's earlier, build-and-measure version: given its slug, name its
phase, say this version can't continue it, and stop. Without an argument, leave such runs out and list them in one
line.

[step: state]

[step: start]

## Phase 1: Frame

<!-- runs: pstack `how`, then the questions the code doesn't answer · output: grounding, question, constraints -->

Ground first and ask nothing yet:
[step: ground-code]

Write a short summary under **Grounding** (`file:line`). Then write under **Request** the question in one sentence,
the constraints that decide it (scale, latency, cost, team, compliance, what can't change), and what answer would
change what we build. Ask the user only for what the code and the request don't say, one question at a time. Last,
confirm the framed question in one line with {{ask-user}}; a correction reframes it, and Phase 2 starts only on the
user's yes.

## Phase 2: Search

<!-- runs: a literature agent and a prior-art agent, then one source check · output: evidence list, approaches -->

In one message, start both: the literature agent, one fresh agent in the background with the prompt in
[references/literature.md](references/literature.md) and `docs/features/<slug>/literature.md` as its `<report path>`
(in it, paper-lookup is `<flow-root>/packs/paper-lookup/skills/paper-lookup/SKILL.md`, read by path), and the
prior-art agent, whose prompt takes the question in place of the feature:
[step: prior-art]

Without subagents, run the literature prompt yourself too, and every evidence entry's `checked` field reads
`not checked`.

Link both reports under **Artifacts**. Here one source check covers both: when both have landed, give the source
check in prior-art.md both files and say which is which: `prior-art.md` is the report its prompt names, and
`literature.md` is an evidence list, checked the same way entry by entry. Its codebase facts are those of both prompts.
Then correct both.

Write the evidence list under **Evidence**, entries from both reports, each in the form of literature.md's entry plus a
last line `checked: <verdict>`, with its strength on literature.md's scale (High / Med / Low) and its `[source]` or
`[inferred]` mark. The `checked` field holds `source check: <verdict>`, or `source check: corrected` for an entry the
check made you rewrite. A run that already has an evidence table goes on with it, a row for an entry and a column for a
field. Write the approaches under **Prior art**. Thin or conflicting evidence is a finding, not a reason to pad.

## Phase 3: Weigh

<!-- runs: a claim vote on the entries the options name, then mattpocock `grilling` on the options against the evidence · output: 2–4 options, a recommendation -->

Read [options.md](../../references/options.md) now, also if you read it earlier in this run. Only it has which choices
you must show, what makes a bigger option worth it and the form of an option. This flow drafts no designs:
/design-feature does, from the report.

Unless **Options** already holds them, draft 2–4 candidate options first and write them there, as the options offered
under a `### <decision>` heading, each naming the evidence entries for and against it. `Picked:` stays empty until the grilling settles it.

Then run the vote in [references/claim-vote.md](references/claim-vote.md) on the entries they name, before any grilling.
The user can skip either round of the vote by saying so; record that under **Skipped**. A round that doesn't run, also
for lack of subagents, leaves every entry's `checked` field as it is.

Follow mattpocock `grilling` on the candidate options, with the evidence as the facts: per option, the entries for and
against it, whether their setting (data size, workload, team) transfers to this codebase, its cost here, and what
would make it a bad fit. Record each settled choice under **Options**.

## Phase 4: Report

<!-- runs: claim vote round two, then `research.md`, then `/learn` and one commit · output: the report, lessons, the commit -->

First run round two of the vote in [references/claim-vote.md](references/claim-vote.md).

Write `docs/features/<slug>/research.md` and link it under **Artifacts** as the Report:

1. **Question** and constraints, one paragraph.
2. **Answer** in two or three sentences: the recommendation and the main reason.
3. **Evidence**: the list in Phase 2's form, never a table (E1, E2, …: claim, source, type, setting, result,
   transfers here?, strength, checked), with links to both search reports. Then the vote's quotes and the
   **Didn't survive** list, with one line saying so when the vote was skipped or the host gave every verifier the same
   model.
4. **Options**: 2–4, each with its shape in two lines, the entries for and against it, its trade-offs for this
   codebase, its payoff (not for the simplest), what it costs later and a rough effort.
5. **Recommendation** and what would change it.
6. **Open questions**, including any a measurement here would settle.

**Gate 1, report approved:** ask the user to approve the report.

[step: gate]

Then, in this order:

1. **Learn.** Run `/learn` (`<flow-root>/skills/learn/SKILL.md`) on this flow, inline inside this run.
2. **Parking lot.** Show every line under **Parking lot**, /learn's included, and ask for each: do now, a follow-up,
   or drop. Record the answer on its line.
3. **Do now.** A "do now" line goes into the `/design-feature` request offered below. A doc edit (an ADR, a glossary
   line) is done in this session instead, on the user's yes.
4. **Commit.** Set `phase: done` and `now:` first, since nothing rewrites flow.md after this commit. Then show one
   commit, its message and files: the run folder plus /learn's files and any doc edit from 3. Make it on the user's
   yes, as the run rules say, staged by name, so the report is in HEAD when a build's worktree is cut.
5. Offer `/design-feature docs/features/<slug>/research.md`, with the "do now" lines in its request and your
   recommendation.
