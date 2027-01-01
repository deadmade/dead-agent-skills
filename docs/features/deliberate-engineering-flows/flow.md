---
flow: feature
phase: done
now: 'Done: PR handed over for feat/deliberate-engineering-flows.'
---

# Deliberate engineering in the flows: flow

## Request

> Could we change the flows not to do something fast and easy instread to do something to take a more groundend briliant engineering decisiion if harder if there is payout?

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary: <!-- the file, and the terms this run wrote -->

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2027-01-01 Reopened 2027-01-01: a big choice found during the build also follows the rules, which adds `deviations.toml`; approved again 2027-01-01
- Gate 2, plan approved: 2027-01-01, execution: native
- Gate 3, /review-code's findings: 2027-01-02, all 15 to fix
- Gate 4, decisions approved: 2027-01-02
- Gate 5, pull request approved: 2027-01-02

## Skipped

<!-- Phases the user chose to skip, and why. -->

- Review lenses security and risk: the diff touches no input parsing, network, files, secrets, dependencies, migration or
  hot path. naming-meaning: no new names in source or tests. Accepted by the user 2027-01-02.

## Grounding

Plan checked at 5a42647190035a953900446a3c8b1c7ab9ff3657

<!-- What the code looks like where this lands: modules, entry points, conventions, file:line. -->

**An earlier run today covered the same wish.** `project-structure-skill` (branch `feat/project-structure-skill`, notes
uncommitted in that worktree) was stopped by the user after its comparison. Its Task 3 planned this change for the flows
and was never started. What carries over:

- The user's own words there: "taking the easiest way that works is something I definetly dont want but I also dont want
  the hardest but nicest way possible if nobody understands it".
- Measured there, one run per case, outside the flows: with rules that ask for a comparison of options, something that will
  grow came out better (tests, one place that changes a status); a tiny tool came out overbuilt and with a bug.
- The user was not comfortable with one more general skill on top of the vendored ones.

**Where the flows decide how ambitious a design is** (read in the sources):

- Options: `steps/smallest-option.toml:4` always adds the smallest option. `references/prior-art.md:60-76` asks for costs
  and `Effort: S | M | L`, and for a recommendation in one sentence. Nothing asks what the extra effort pays back.
- Plan review: `references/plan-review.md:3-4` checks against "the cheapest version that would work"; of four angles one is
  **Simpler**, none asks whether the design is too easy. Edits go "smallest change first: cut or narrow" (line 50).
- Builders: `steps/builder-brief.toml:32-69`, "Take the first option that fully works", "The shortest working diff wins".
- `/refactor` (`skills/refactor/SKILL.md:63`) and `/research-feature` (line 85) offer the smallest option the same way.
- The stronger tools exist but are optional: pstack `architect` and `arena` are only offered, in
  `skills/design-feature/references/evaluate.md:16-17`, after the approach is already picked and planned.
- mattpocock `codebase-design` links `DESIGN-IT-TWICE.md`; no flow text asks to follow it.

**What past runs picked** (one agent's classification, its table recounted by script: 121 decisions with options of
different effort, in 69 runs; older deleted runs not read):

- Recommended: smallest 39, middle 39, most effort 43. The options step is not simply biased to small.
- The user changed the recommendation 25 times: 20 times to more effort, 5 times to less.
- Smallest recommended 39 times, refused for a bigger one 14 times: 3 of 21 in this repository, 11 of 18 in the others.
- No written regret was found for a small option the user knowingly picked. The clearest rework came from choices nobody
  showed: a plan with hand-written SQL and unit tests, corrected within a day (from the earlier run's notes).
- The opposite is on record too: one project the user called "way to overengineerd"; a separate worker project, picked over
  the smaller recommendation, was merged back later.

**Text that pushes to small and that the earlier Task 3 missed:** the design check in `gate-1.md` and the plan review ask
nothing about a design that is too easy; `plan-shape.toml:7,23`; `architect` and `arena` come only after the plan is written.
Every sentence Task 3 wanted to replace still exists.

**Limits.** /design-feature's SKILL.md and /fix's are almost at their length limits (`compose.ts:375`), so text there has to
replace text. `docs/stop-table.md` is changed only by the user. Packs are never edited.

## Prior art

<!-- Approaches found, who uses them, key sources; source check: confirmed / not supported / couldn't open. -->

Four approaches: a challenger beside a small default (compound-engineering, mattpocock), complexity must justify itself
(Spec Kit), do more only when doing it later is expensive (compound-engineering's plan sizing; closest), and "AI makes
completeness cheap" (gstack). Key pitfall: adding "do better" text beside "do less" text did nothing measurable in
compound-engineering; removing the conflicting text worked. Source check: 30 confirmed / 2 not supported (corrected) / 0
couldn't open.

## Findings

<!-- The results of the last checks, and /fix's reproduction and its output, when /review-code runs /fix inline. -->

**Checks on e8245772**, `git status --short` showing only this run's folder; all green: repository checks and Node tests
(commit hook), `node scripts/test.mjs rust` (978 passed), `npm run scan-skills` (nothing high or critical). `npm run typecheck`
ran green on 7ca1efd1; only Markdown and TOML changed since. Not run, since no Rust or harness target changed: clippy,
`cargo deny`, `npm run check:harnesses`.

**The build's final review** (Opus): 0 critical, 2 important, 5 minor; four fixed in e8245772, three in the parking lot.

**`interrogate`** (four adversaries: Fable, Opus, Sonnet, Haiku; each claim rechecked by the session). Verified:

- A big choice decided while /implement builds a plan given by path: `steps/deviations.toml` writes its line into the plan's
  Global Constraints, `skills/implement/SKILL.md` ("A plan given by path …") forbids editing that plan, and later builders
  aren't told to read it under **Deviations** (Opus).
- `docs/components/flows.md` names four users of options.md; `lenses.md` and `deviations.toml` use it too (Haiku; joins the
  parked note on the same paragraph).

Dropped: the stop table's `design-feature/offers` row (Fable, Sonnet; it still covers brainstorming's offer of mockups, kept
in the design check); "only picked lines count as asked for" (Haiku; the text says any such line); the brief lets a bug fix
grow (Haiku; its own line on bugs says smallest, D11); the short form for a finding's options (Haiku; approved in the plan
review, F5).

## Options

<!-- One `### <decision>` heading per decision, then `Picked: <the choice in plain words>`; below it, the options
offered and the recommendation. -->

### How the flows weigh effort against payoff

Picked: C in the style of mattpocock's Design It Twice, started by itself only for choices that are hard to change later
and have more than one sensible way (2027-01-01). First answer: "C like matpocock?"; then "Only for big choices".

Offered: A, only remove the wording that favours the smallest way (smallest). B, show the choices that are hard to change
later, and let the harder way win when it names what it pays back; reviewers and builders follow (recommended first). C, B
plus three agents that each draft a design from a different goal (simplest that works; makes the next likely changes easy;
as if planned from the start); an agent that wrote none of them checks the payoff (recommended once it runs only for big
choices). When it runs: only for big choices (recommended), ask each time, every run.

### What counts as a payoff

Picked: a reason the flow can point to. Offered: that (recommended); a change such projects usually need is enough.

### Which builds get the new building rule

Picked: every build; /fix keeps the smallest fix. Offered: everywhere (recommended); only after a picked design.

### The older design comparison

Picked: remove the offer and the skill `architect`. Offered: remove both (recommended); only the offer; keep both.

## Plan review

<!-- The design check before Gate 1, then round N: findings, the user's decision on each, what changed, fix checks,
fresh-eyes rounds. -->

### Design check, 2027-01-01

A builder check (Sonnet) and a check against the code (Opus, tried in a scratch copy): 0 blocking, 6 should-fix, 3
consider, 3 builder questions. None dropped.

- One round of designs per run, not per choice (both reviewers): D9. A choice that shows up later: D10.
- The design check couldn't see which choices the user saw: D12.
- The building rule also reaches /fix, /upgrade and tickets: asked, D11.
- Text that still pushes to small was missing from the wiring map: rows added; the limits on unasked extras stay, D15.
- `uses:` and the pack edits for removing `architect`: rows and files added. The build checks options.md only when it is
  linked in Markdown; it names no pack path, so no `uses` change is needed for it.
- `prior-art.md`'s research prompt stays as it is, since /evaluate uses it. `designs.md` is written by the session: D14.
  A combined recommendation: D13.
- Kept: the stop `design-feature/offers` in the stop tables still covers brainstorming's offer of mockups (inferred).
- Room in /design-feature's file, built in the scratch copy: about 19,450 of 19,545 characters.

Fixes made after the check were not checked again by an agent.

### Round 1, 2027-01-01

The user: fix them all, /factory as recommended.

Correctness (Opus, built Tasks 1 to 4 in a scratch copy: build, repository checks and 804 Node tests pass), fit and simpler
(Sonnet), naming (Haiku). 0 blocking, 14 should-fix (11 after merging), 13 consider. None dropped.

Should-fix, each with the recommended change:

- C1 The designers get seams as settled that the user hasn't picked. Only seams the project already has are settled.
- C2 The checker lacks sources. Designers and checker get the same: request, the user's answers, grounding, prior art.
- C3, C4 (with C10) The `Big choice:` line has no id and no reason, so the gate page leaves it out. New form:
  `- **D<n>** Big choice: <what>? → <pick>, because <reason> (picked by you)`. Only a picked one is settled for reviewers.
- C5 No rule for an agent that dies. Start it once more; go on with two drafts; without the check nothing is confirmed.
- C6 A stopped run loses or repeats the round. Each draft is saved as it lands; an existing designs.md means it has run.
- C7 A big choice met during the build never meets the rule. `deviations.toml` opens options.md for it. New file in the
  Design section, so Gate 1 is reopened for it.
- C8, F3 The sentence on libraries would stop builds over small code. Delete it; the review lens finds such code.
- T1 (fit) The exception for picked designs reaches only the planner. It goes into the constraint line and the brief.
- T2 (fit), F1 Bugs outside /fix lose the smallest fix. The brief's own line on bugs says it.
- T3 (fit) When the user skips the questions, options.md is never opened. The Skip rule opens it.
- F2, N2 A builder could guess the next change. "Fits" is defined: it fully works, follows the picked choices and doesn't
  block a next change that the plan, the spec or the code shows.
- F4 The trial can't show that a tiny tool stays simple. Case 3 also writes its recommendation.
- N1 The reviewer "Simpler" now also finds "too easy": renamed "Right size". N3 "Payoff check" becomes "Claim check".

Consider, recommended as they are: C9 research evidence and payoffs; C11 skipped questions listed once; C12 a designer
without a goal is left out; C13 another request for trial case 1; T5 designs.md says that it holds proposals; T6 behaviour
stays in a restructuring; F5 `Payoff`, `Costs now` and `Costs later` replace + and − for designs; F6 the rule on "too easy"
stands once, in options.md; F7 /refactor's own options sentence goes; N4 to N7 names. Only written down in ADR 0030: T4, a
supervised /factory run may fix a "too easy" finding without asking.

**Fix check** (one fresh agent, Opus, Tasks 1 to 4 built again in a scratch copy): C5 and T3 failed on their wording, the
rest passed; 7 more small points. All corrected. Repository checks pass after each of Tasks 1 to 4, 804 Node tests pass,
/design-feature builds to 19,517 of 19,545 characters.

**Second check** (one fresh agent, Sonnet, reading only): both pass. It found that the code reviewer could still flag parts
of a picked design, and a contradiction when the payoff check is missing. Both corrected, with three small wording changes;
those last edits were not checked again by an agent or built.

## Tasks

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

- Task 1: base 09ed1bb499189851d1e0b1cda2004a5c0598d918, files clean
- Task 2: base ba13cd90c4f165950a80b6ad88ea7c4e9cb902f7, files clean
- Task 3: base 13c455412f454927d50ba2a015036a866bf49671, files clean
- Task 4: base 2a31ed4c8ba376800f6911a9f14b66fee193c849, files clean
- Task 5: base db536c7763342aa8d55c28783f61341cbd1aa5bb, deviation: "The easy option claims a payoff without a reason" (options.md added to its Files)
- Fix 1 to 15 (the review's picks, one round): base 5218b00c320a6e06f052039af174af94a3b2933a, files clean
- Fix 16 (the parked note on the `Adds:` bullet, picked at Decide): base b00f8ccc7bba46e171673981965e73729120d181, files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2027-01-01, final review: two findings it called minor were fixed with the two important ones (the Right size reviewer gets options.md's **Payoff**; the research report asks no payoff of the simplest option) — without them R6 and the decision on the payoff line held only in part — costs two short sentences if wrong (confirmed 2027-01-02)
- 2027-01-02, Fix 1 to 15: the findings of the claim check (one untrue ADR sentence, what the trial doesn't show) were fixed without asking again — the user had picked every finding and asked for that check — costs a few doc lines if wrong (confirmed 2027-01-02)
- 2027-01-02, Fix 2: after the third failed check, one more clause in Phase 4 of /review-code ("only the newest counts") — the user's yes to the newest pick counting covers it — costs one clause if wrong (confirmed 2027-01-02)

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

- `plugins/flows/skills/review-code/references/lenses.md`: what a `Big choice:` line names counts as asked for only in the bullet for runs with a spec, so a /refactor's picked design can still be reported (deferred minor, final review): done as Fix 6
- `docs/components/flows.md`: "link it in Markdown, never only in backticks" is untrue for the step `deviations.toml`, which names its path; the build checks that such a path exists (deferred minor, final review): done as Fix 9
- `plugins/flows/references/options.md`: "the smallest fix for a bug is none" can be misread (deferred minor, final review): done as Fix 14
- `plugins/flows/skills/review-code/references/lenses.md`: the `Adds:` bullet can still report a dependency that a `Big choice:` line under **Deviations** needs; the verifier drops it, so it shows only in a review without one (last check of Fix 2): do now, done as Fix 16

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### The easy option claims a payoff without a reason (Task 5, trial case 3)

Status: decided 2027-01-01: add the sentence, then run case 3 again (confirmed 2027-01-02)

The trial's own expectation: no payoff that rests on a guess. The agent recommended the easy option, as expected, and gave
the bigger one "none I can point to". But the easy one's line reads "Payoff: you can read and fix the log in any editor, for
example after forgetting to stop", with no reason from the request. R2 asks the easy option only for what it costs later,
while the **Options format** has a payoff line for every option.

- A, leave the text and record the miss. Costs nothing now; the easy option may keep praising itself.
- B, one sentence in options.md: the simplest option leaves out the `Payoff` line. Then run case 3 once more. Recommended:
  it is what R2 says.

### The fix for picks the review ignores failed its check twice (Fix 2)

Status: decided 2027-01-02: give the lean lens flow.md's path, and only the newest line on a choice counts (confirmed 2027-01-02)

The first try covered only lines in the plan, the second named **Deviations** but the lens isn't given flow.md. Options: give
it the path (recommended), or leave picks made during a build as a known gap.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                                 | plan task | file:line                                                                                                                                        | test                                             |
| ---------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| G1 you see every choice that is hard to change later | 1, 3      | `plugins/flows/references/options.md:6`, `plugins/flows/skills/design-feature/references/gate-1.md:17`                                           | trial case 2                                     |
| G2 more effort only when it pays off                 | 1, 3      | `plugins/flows/references/options.md:24`, `plugins/flows/references/plan-review.md:19`                                                           | trial cases 2 and 3                              |
| G3 what you picked is built and reviewed             | 2, 3      | `plugins/flows/steps/plan-shape.toml:9`, `plugins/flows/steps/builder-brief.toml:33`, `plugins/flows/skills/review-code/references/lenses.md:56` | trial case 4 (the builder); the reviews: none    |
| G4 small work stays as quick                         | 1         | `plugins/flows/references/options.md:62`                                                                                                         | trial cases 1 and 3, run again on the final text |
| R8 the late offer is gone                            | 4         | `tools/upstream-sync/src/adapters/pstack.ts:25`                                                                                                  | `tools/upstream-sync/src/application.test.mjs`   |

## Review

<!-- /review-code's verdict and what it fixed. -->

Verdict: 3 to fix before merge. Audit file: [2027-01-02-review-deliberate-engineering-flows.md](../../audits/2027-01-02-review-deliberate-engineering-flows.md)

Fixed: all 15, checked by fresh agents (number 2 passed on its fourth check). The six claims the docs lens left were checked
too: five hold, one ADR sentence was corrected.

## Learned

<!-- What /learn kept, and where. -->

- AGENTS.md, Traps: text that tells an agent to use something must also hand it over.
- Memory: the user takes optional checks on finished work.

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: yes; clean: no (fix 2 failed its check three times). By Decide's rules, 2027-01-02.
