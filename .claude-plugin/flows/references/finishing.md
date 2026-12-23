# Finishing

Read this when the code is done, before the walkthrough.

/learn runs inline by this rule, and so does /fix where /review-code's `checks.md` or `fix.md` offers it:

**Calling another conductor:** read its SKILL.md (`<flow-root>/skills/<name>/SKILL.md`) and run it inline, inside this
run:

- It skips its start and resume step: the caller hands it the input, and it creates no flow.md of its own.
- It keeps its gates; they continue the caller's numbering and name the callee.
- It stops before its own Finish or Decide; the caller goes on right after the call, and its Decide covers both.
- It writes its `now:`, **Findings**, **Deviations** and **Rulings** into the outermost run's flow.md, and leaves
  `phase:` as it is.

A deviation found here follows **Deviations** in `<flow-root>/references/building.md`: read that section when you find
one, also if you read it earlier in this run.

In this order. What steps 2 to 4 ask about the checks and the review opens with `review-code, <step>`, not with this
flow's name; an inline /fix and a deviation keep theirs.

1. **Walkthrough.** Fill flow.md's **Walkthrough** table, one row per goal (a spec goal, a ticket criterion, or the
   fixed cause). A goal with no code, or code with no goal, is a deviation: report it.
2. **Checks.** Follow `<flow-root>/skills/review-code/references/checks.md`. This run's latest full-suite run counts
   while the tree is unchanged: run only what it didn't cover. The base, for the checks and the review, is the one named
   for this run, else `origin/HEAD`, else `origin/main` or `origin/master`. A check that is red only on this tree is
   fixed, or the user accepts it in so many words, before the review starts; with neither, the run waits, and `now:`
   says so. Then, when execution ran natively (no per-task reviews, a one-task build included), offer `interrogate`
   (`<flow-root>/packs/pstack-picks/skills/interrogate/SKILL.md`); write what it finds under **Findings**, beside the
   checks' results.
3. **Review.** Start one fresh agent on opus. Its prompt: a flow started it; it reads
   `<flow-root>/skills/review-code/SKILL.md` and does Phases 1, 3, 4 and 5 as **Started by a flow** there says; it
   changes no code and asks nobody. It gets:
   - the target `branch`, the absolute path of the tree this run works in, and the base;
   - flow.md's path and the sections that hold the intent: each `Picked:` line under **Options**, and what this flow
     names as the review's intent;
   - the files **Artifacts** links (the spec, the plan, the ticket or the input);
   - the check run (the commands, each one's result: green, pre-existing, unknown or red, what the user accepted, the
     commit and `git status --short`), whether execution ran natively, and what `interrogate` found.

   It returns the report's screen, the audit file's path, the claims its docs lens didn't check, and one of:
   - `verified`: go on.
   - `question: …`, alone: ask the user, write the answer under **Request**, then start the agent again with it.
   - `empty diff`, alone: when the path or the base it got was wrong, start it again with the right one. Otherwise there
     is nothing to review: write `blocked: the review was not done (empty diff)` under **Review** and a line under
     **Skipped**, and go on with Learn.
   - `combined, not verified`: it couldn't start agents. Start one fresh agent with the same input, the audit file and
     the claims left unchecked. It does only Phase 4 of that SKILL.md, as the verifier of the candidates in the audit
     file, then writes the file and the screen again by `<flow-root>/skills/review-code/references/report.md`, as for a
     review a flow started. The Lenses line keeps `combined`.
4. **Report and fixes.** You write flow.md, never the review agent. Before you show the screen, write under **Review**
   the report's Verdict line, the audit file's path and the claims left unchecked (until the offer below is answered),
   and under **Skipped** each lens the review skipped, with its reason. Keep `now:` current.

   Show the screen as it is; after a resume, first build it again from the audit file by `report.md`. When claims are
   left, offer the every-claim pass (`<flow-root>/skills/review-code/references/docs.md`, **Every claim**). On a yes,
   run it. A finding that one of this run's recorded decisions settles becomes a `Settled:` line in the audit file, and
   one the table already has is merged into it. Add the rest under the next free numbers, then build the screen and the
   Verdict line again by `report.md`.
   Numbers already shown stay, also when the table is then out of order.

   Read `<flow-root>/skills/review-code/references/fix.md` now, also if you read it earlier in this run. Only it has
   what a pick means, the `Fix <n>` lines and the agent that checks each fix. Then the gate, by this flow's gate rules
   and numbered on in this run, named `/review-code's findings`: the user picks what to fix. You fix the picks by
   `fix.md`, then write what was fixed under **Review**.
5. **Learn.** Run `/learn` inline.

Without subagents: the checks still run, without the offer of `interrogate`, but the review isn't done, and you never
review the diff yourself instead. Under **Review**, the Verdict line is
`blocked: the review was not done (no subagents)`; the missing review also gets its line under **Skipped**.

Then Decide, then Close: what is still uncommitted stays so, and nothing is merged or pushed, until /learn has written.
