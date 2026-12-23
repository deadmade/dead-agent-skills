# Refuted and narrowed savings

An independent check of the four rule inventories: `rules-build.md` (B), `rules-run.md` (R),
`rules-build-conductors.md` (BC) and `rules-design-conductors.md` (DC). Row ids repeat between them, so every row below
gives its report and line.

## Result

- **Most of it holds.** Of 1,001 rows, 369 were in scope: every DUPLICATE, NO EFFECT and SCRIPT row, and every SHORTEN
  row above 80 bytes. 334 hold, 36 of them for fewer bytes than claimed. 35 are refuted. (row counts measured,
  judgements inferred from reading both places)
- **The honest total is 62,940 bytes, not 71,409** (88%), one copy of each source text, before the new pointer lines.
- **The five big conductors lose about a third, and that alone brings none of them under 24,000 bytes.** They end between
  28,849 and 31,980 bytes. Without scripts that don't exist yet it is about a quarter, and they end above 32,800.
- **What gets them under 24,000 bytes is moving text into files read later**, not cutting it.
- **The reports are not safe to apply side by side.** Five times one report deletes a rule because another place has it,
  and a second report deletes that other place. The section "Circular cuts" says which copy to keep.

Labels: _measured_ (computed from the tables or the built files), _verified_ (read at the `file:line` given), _inferred_
(what an agent would do with the shorter text, or what a script or build would do; nothing was run).

Paths without a folder are in `plugins/flows/steps/`, in the conductor's own folder, or in the pack named in the row.

## Circular cuts

Each is verified in both reports. Applied together, the first five rules are gone from the built flows; the last row is
one text that three reports delete.

| rule                                                                                        | deleted by                                                                | keep this copy                                                                    |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Execution ran natively, so /review-code offers `interrogate`; the latest run is handed over | R F4, BC RC21, BC CK11, and BC F58, I34, U47 lean on F4's line            | `finish.toml:14-16` (R F4) and `checks.md:24` (BC CK11); the other four then hold |
| Gate numbers when a conductor runs inline                                                   | B C3, BC F8, BC RC22, each citing another                                 | `call-conductor.toml:9` (B C3); the others then hold                              |
| Work in the caller's tree when inline                                                       | B T3 and BC F8, citing each other                                         | `fix/SKILL.md:37`, second half; T3 then holds                                     |
| An approved research report replaces the prior art and the grounding                        | R K1, R P4 and DC DF8, citing each other                                  | `design-feature/SKILL.md:40-42` (DC DF8); K1 and P4 then hold                     |
| Never guess plugin-cache paths                                                              | R A5 and R A6 cite the line R R25 deletes                                 | that clause of `run-rules.toml:81`                                                |
| Which skill lives in which package                                                          | R X1 deletes the file, R R25 the pointer to it, DC RI2 and RI3 shorten it | nothing; delete it once, and drop its mention in `plugins/flows/README.md:188`    |

DC DI4 and GP1 also cite each other, but DI3 and GP1's new wording keep the rule, so both hold.

## Refuted rows

Nothing of these is a saving as described.

| row                                               | verdict           | claimed | reason                                                                                                                                                                                                                             | evidence                                                                      |
| ------------------------------------------------- | ----------------- | ------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| B D20 (rules-build.md:70)                         | SCRIPT            |      79 | The Adds comparison stays with the model, and D23's new wording says only "the diff", with no `<base>`. Work already in the tree before the task would then count as an addition.                                                  | deviations.toml:57-58, 65-66                                                  |
| B E4 (rules-build.md:98)                          | DUPLICATE         |     132 | Without subagents the final review is skipped, and in native execution the closing checks are described only inside that review section. They would be skipped with it.                                                            | execute.toml:20-21, 29-30; executing-plans/SKILL.md:251-258                   |
| B C3 (rules-build.md:118)                         | DUPLICATE         |      58 | Circular: three reports each delete one copy of the gate-numbering rule and cite another. This one-line copy is the cheapest to keep; then BC F8 and RC22 hold.                                                                    | call-conductor.toml:9; gate.toml:12-13; fix/SKILL.md:36-37                    |
| R F4 (rules-run.md:198)                           | DUPLICATE         |     197 | Circular: R deletes it here citing /review-code and checks.md, while BC RC21 and CK11 delete those citing this line, and BC F58, I34 and U47 rest on it too. All applied, no file says that execution ran natively. Keep this one. | finish.toml:14-16; review-code/SKILL.md:59-60; checks.md:24                   |
| R P2 (rules-run.md:207)                           | DUPLICATE         |     105 | The only place that tells the main agent's prompt which search tools to name. The cited copy still holds a placeholder the agent never sees filled, and the report's own E8 says so.                                               | prior-art.toml:8-9; prior-art.md:58-59; rules-run.md:297                      |
| R S11 (rules-run.md:134)                          | SCRIPT            |     133 | flow.md does not record the branch the run was cut from, so a script has to guess it.                                                                                                                                              | start.toml:20-22; build-template.md                                           |
| BC fix F4 (rules-build-conductors.md:158)         | DUPLICATE         |      60 | The cited line says only "derive a kebab-case slug" and R S6 shortens even that. For an issue link the slug would come from the link.                                                                                              | fix/SKILL.md:29-30; start.toml:12                                             |
| BC fix F15 (rules-build-conductors.md:169)        | DUPLICATE         |      22 | The cited pack is opened in Phase 3; this rule is needed in Phase 1.                                                                                                                                                               | fix/SKILL.md:51, 69; systematic-debugging/SKILL.md:62                         |
| BC implement I8 (rules-build-conductors.md:227)   | DUPLICATE         |      39 | Different action: here "say so and stop", there "ask what to do". The text above it switches those rules off for `flow:`.                                                                                                          | implement/SKILL.md:36; start.toml:10                                          |
| BC implement I30 (rules-build-conductors.md:249)  | DUPLICATE         |     125 | Added tasks go into plan.md by the deviations step; this is the exception for a plan given by path. The other copies cover Phase 1 and Decide only.                                                                                | implement/SKILL.md:106-107, 129-130; deviations.toml:40-43; plan-check.toml:9 |
| BC upgrade U43 (rules-build-conductors.md:344)    | DUPLICATE         |      23 | A one-task bump with no hits never opens TDD, so nothing else asks for the suite.                                                                                                                                                  | upgrade/SKILL.md:115-120                                                      |
| BC checks CK4 (rules-build-conductors.md:468)     | SCRIPT            |      92 | prove.mjs takes a fix's base and Files list, not a merge-base run; "set up as the repo documents" is lost, which decides pre-existing or unknown.                                                                                  | checks.md:7-8                                                                 |
| BC checks CK11 (rules-build-conductors.md:475)    | DUPLICATE         |     116 | Circular with R F4. Also the only place that says "before the lenses", and the only file that names `pstack-picks:interrogate`, listed in `uses` (build fails, inferred).                                                          | checks.md:24; finish.toml:15-16; review-code/SKILL.md:6                       |
| BC docs DC11 (rules-build-conductors.md:524)      | DUPLICATE         |     136 | Override lost: the pack says to dispatch `tob-picks:spec-compliance-checker`, which doesn't exist here, and run-rules then says to follow the skill's own text instead.                                                            | docs.md:34-36; spec-to-code-compliance/SKILL.md:44; run-rules.toml:77-78      |
| BC docs DC15 (rules-build-conductors.md:528)      | DUPLICATE         |     184 | Saves 184 bytes but makes the offer open a 2,068-byte file.                                                                                                                                                                        | docs.md:42-43; spec-compliance.md:14                                          |
| BC tests-all TA14 (rules-build-conductors.md:581) | DUPLICATE         |     138 | Same override as DC11, and it was added after a loss audit found it missing.                                                                                                                                                       | tests-all.md:34-36                                                            |
| BC tests-all TA10 (rules-build-conductors.md:577) | SCRIPT            |     121 | prove.mjs removes its worktree after one proof; mutants need one that stays.                                                                                                                                                       | tests-all.md:25-27                                                            |
| DC DF6 (rules-design-conductors.md:189)           | NO EFFECT         |      88 | A flow.md from an older version would be refused. "None here" was measured on one machine only; dropping support is the user's decision.                                                                                           | design-feature/SKILL.md:37-38                                                 |
| DC DF8 (rules-design-conductors.md:191)           | DUPLICATE         |      78 | Circular: R K1 and P4 delete the two cited step lines and cite this one. Keep it; it is 78 bytes against 342.                                                                                                                      | design-feature/SKILL.md:40-42; ground-code.toml:10-11; prior-art.toml:11-12   |
| DC DF43 (rules-design-conductors.md:226)          | DUPLICATE         |     114 | When the user skips the Grill, this is the only instruction that brings the Design section to the chosen approach.                                                                                                                 | design-feature/SKILL.md:153-154, 174                                          |
| DC RF6 (rules-design-conductors.md:274)           | NO EFFECT         |     250 | As DF6: refusing an old kind of run is a user decision, measured on one machine.                                                                                                                                                   | research-feature/SKILL.md:36-39                                               |
| DC RF15 (rules-design-conductors.md:283)          | DUPLICATE         |      63 | The cited line is in the other agent's prompt; the main session doesn't get it.                                                                                                                                                    | research-feature/SKILL.md:78-79; literature.md:42                             |
| DC EV10 (rules-design-conductors.md:338)          | SHORTEN           |     142 | New wording is given only as "...", so equivalence can't be shown.                                                                                                                                                                 | evaluate/SKILL.md:45-48                                                       |
| DC EV17 (rules-design-conductors.md:345)          | DUPLICATE         |      76 | The cited rule leaves open whether adopting a tool "moves a concern"; this line settles it.                                                                                                                                        | evaluate/SKILL.md:72; ground-code.toml:13                                     |
| DC EV22 (rules-design-conductors.md:350)          | SCRIPT            |     163 | The script covers only GitHub owner/repo. For any other tool the list of facts is needed, else "unknown" caps the verdict.                                                                                                         | evaluate/SKILL.md:32, 82-85                                                   |
| DC LE22 (rules-design-conductors.md:389)          | NO EFFECT         |     328 | A parked skill fix picked "do now" at Decide is built in the same run, so the text has a reader.                                                                                                                                   | learn/SKILL.md:100-102; decide.toml:26                                        |
| DC EX4 (rules-design-conductors.md:400)           | DUPLICATE         |      64 | The user settled on 2026-12-06 that both copies stay.                                                                                                                                                                              | rules-design-conductors.md:400                                                |
| DC EX9 (rules-design-conductors.md:405)           | DUPLICATE         |      89 | The cited skill is opened only in Phase 3; the rule is needed in Phase 1.                                                                                                                                                          | explain/SKILL.md:46-47                                                        |
| DC FT1 (rules-design-conductors.md:613)           | SCRIPT            |   2,619 | The agent still reads the filled flow.md, comments included, to work in it. A script saves writing the file, not reading it.                                                                                                       | flow-template.md:1-103                                                        |
| R X2 (rules-run.md:222)                           | SCRIPT            |   1,858 | A run opens one of the two templates, never both, so merging them saves no reading. It is also the same bytes as FT1.                                                                                                              | fix/SKILL.md:29; design-feature/SKILL.md:36                                   |
| R N1, N2, N3, N5, N6 (rules-run.md:225-231)       | DUPLICATE, SCRIPT |   5,341 | Text of a vendored skill that nobody may edit, as the report says itself. Reachable only by no longer reading the skill and writing an own close file, whose size is not netted.                                                   | AGENTS.md, Vendored content; rules-run.md:233-234                             |

## Narrowed rows

The cut holds for the bytes in "holds", once the words named in the reason stay. Those numbers are estimates of the
words to put back. (inferred)

| row                                                 | verdict   | claimed | holds | reason                                                                                                                                                                                     | evidence                                                                   |
| --------------------------------------------------- | --------- | ------: | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| B D17 (rules-build.md:67)                           | SHORTEN   |     264 |   170 | Drops "plan-mandated finding" and "the session doesn't supply the missing decision itself". The pack says the opposite in both cases.                                                      | deviations.toml:45-48; fix-loop.md:14-15; handling-reports.md:7            |
| B D24 (rules-build.md:74)                           | SCRIPT    |     188 |   138 | A script would write `files clean` before Adds is judged, and "with the decision it went to" is lost.                                                                                      | deviations.toml:68-70                                                      |
| B D27 (rules-build.md:77)                           | SCRIPT    |     464 |   349 | A ruling worded differently in flow.md is a duplicate only by judgement, and there is no fallback when the workspace is already deleted.                                                   | deviations.toml:75-81; final-review.md:69-72                               |
| B B4 (rules-build.md:82)                            | SCRIPT    |      72 |    40 | Marked SCRIPT, but the report names no script for it, so it is a rewording; "verbatim" and the pointer to the numbered list are lost.                                                      | builder-brief.toml:15-16                                                   |
| B B5 (rules-build.md:83)                            | SCRIPT    |     194 |   110 | Same: no script named. The warning to check the file is needed, since the implementer prompt says the brief opens with Global Constraints while the pack's script can stop before them.    | builder-brief.toml:16-18; implementer-prompt.md:16; scripts/task-brief:279 |
| B P9 (rules-build.md:131)                           | SHORTEN   |     151 |   107 | Drops where line numbers do go ("Name the lines in the task's steps instead").                                                                                                             | plan-shape.toml:21-24                                                      |
| B S3 (rules-build.md:142)                           | NO EFFECT |      71 |    60 | The next sentence starts with "Its 'propagate'"; without this line "its" points at nothing.                                                                                                | seams.toml:12-13                                                           |
| R R4 (rules-run.md:99)                              | SHORTEN   |     176 |   124 | Drops the Wrap-up examples (method, offer, commits, leftovers, branch). /factory sorts by kind and sends a question that doesn't fit to the user.                                          | run-rules.toml:15-16; factory/SKILL.md:74-76                               |
| R R8 (rules-run.md:103)                             | DUPLICATE |     166 |   119 | "What code does, read but not run, is inferred" would survive only in another plugin's session hook.                                                                                       | run-rules.toml:30-32; plugins/default/rules.md:4                           |
| R R16 (rules-run.md:111)                            | SHORTEN   |      81 |    73 | Drops "or push"; conductors without Close hold no other push ban.                                                                                                                          | run-rules.toml:60                                                          |
| R R25 (rules-run.md:120)                            | NO EFFECT |     128 |    90 | Circular: A5 and A6 are deleted citing this line's "never guess plugin-cache paths", which this row deletes. Keep that clause.                                                             | run-rules.toml:80-81; hosts/claude-code.md:8-10                            |
| R D7 (rules-run.md:167)                             | SHORTEN   |     136 |   106 | Drops "above its findings' numbers": the next free `Fix` number can be a finding nobody picked.                                                                                            | decide.toml:31-34                                                          |
| BC fix F8 (rules-build-conductors.md:162)           | DUPLICATE |     117 |    78 | Circular with B T3, which deletes "work in the caller's tree" citing this line. Keep "Phase 4 works in the caller's tree".                                                                 | fix/SKILL.md:37; worktree.toml:12                                          |
| BC fix F26 (rules-build-conductors.md:180)          | DUPLICATE |      98 |    35 | The cited rule allows "present it as a guess", so an unproven cause could reach the gate.                                                                                                  | fix/SKILL.md:71-72; run-rules.toml:32                                      |
| BC fix F47 (rules-build-conductors.md:201)          | SCRIPT    |     175 |    75 | The script doesn't set up dependencies in the fresh worktree; when it can't run, the manual recipe is needed.                                                                              | fix/SKILL.md:123-124                                                       |
| BC fix F49 (rules-build-conductors.md:203)          | SCRIPT    |     306 |   206 | The script can't handle a test in the same file as the fix (Rust `#[cfg(test)]`), as the report says itself.                                                                               | fix/SKILL.md:126-130; rules-build-conductors.md, Scripts                   |
| BC fix F51 (rules-build-conductors.md:205)          | DUPLICATE |     117 |    70 | The cited line covers a crash; a test that no longer compiles once the base files are back is a new case.                                                                                  | fix/SKILL.md:107-108, 129-130                                              |
| BC fix F56 (rules-build-conductors.md:210)          | DUPLICATE |     280 |   210 | This line is what classes the rerun as an independent check. Without it, it reads as delegated work the main session does itself.                                                          | fix/SKILL.md:138-140; run-rules.toml:49-52                                 |
| BC implement I24 (rules-build-conductors.md:243)    | SHORTEN   |     131 |    96 | Drops the offer to set `phase: done`, so abandoned runs stay open.                                                                                                                         | implement/SKILL.md:76-77                                                   |
| BC refactor RF10 (rules-build-conductors.md:269)    | SHORTEN   |     122 |    82 | Drops "from reading the tests that reach it", added after a run judged coverage by test names.                                                                                             | refactor/SKILL.md:52-53; commit 0153fb64                                   |
| BC upgrade U42 (rules-build-conductors.md:343)      | DUPLICATE |      66 |    46 | The surviving line says "where the plan says so"; the one-task path has no plan.                                                                                                           | upgrade/SKILL.md:84-85, 118-119                                            |
| BC review-code RC14 (rules-build-conductors.md:368) | SHORTEN   |     162 |   127 | Drops "the repo's own checks still run"; a blocked verdict would read as stop.                                                                                                             | review-code/SKILL.md:42-44                                                 |
| BC review-code RC28 (rules-build-conductors.md:382) | SCRIPT    |     179 |   100 | scope.mjs takes a base or none, so the `all` and `pr` forms are lost.                                                                                                                      | review-code/SKILL.md:78-79                                                 |
| BC review-code RC41 (rules-build-conductors.md:395) | DUPLICATE |     277 |   150 | Drops "their findings join the candidates" and the only links to tests-all.md and harden-all.md; the build then fails for the skills named only there (inferred from checkBuilt, not run). | review-code/SKILL.md:107-111; compose.ts                                   |
| BC review-code RC43 (rules-build-conductors.md:397) | SHORTEN   |     132 |    40 | The verifier's inputs (diff command, cited files, naming.md) are in no other row. They move to verify.md, they are not saved.                                                              | review-code/SKILL.md:117-119                                               |
| BC review-code RC60 (rules-build-conductors.md:414) | SCRIPT    |     701 |   600 | The fixer must still be told its worktree path, and the Adds check stays with the model.                                                                                                   | review-code/SKILL.md:160-168                                               |
| BC checks CK10 (rules-build-conductors.md:474)      | SHORTEN   |     500 |   430 | New wording drops keeping the commit and `git status --short`, which Decide's Checks row and the hand-over need.                                                                           | checks.md:15-18                                                            |
| BC report RP5 (rules-build-conductors.md:485)       | DUPLICATE |     402 |   370 | The high, medium, low severity scale stands only here.                                                                                                                                     | report.md:16; audit-template.md:20                                         |
| BC docs DC9 (rules-build-conductors.md:522)         | SHORTEN   |     325 |   245 | Drops undocumented behaviour (the reverse sweep) and the meaning of `undecidable`.                                                                                                         | docs.md:21-27; spec-to-code-compliance/SKILL.md:70-83                      |
| DC DF42 (rules-design-conductors.md:225)            | SHORTEN   |     132 |    87 | Drops that the spec's approval is Gate 1, after the grill; brainstorming asks for approval of the document on the spot.                                                                    | design-feature/SKILL.md:151-153; brainstorming/SKILL.md:35                 |
| DC DF66 (rules-design-conductors.md:249)            | DUPLICATE |     173 |   113 | plan-review.md says only to edit the plan, not the spec or the Design section.                                                                                                             | design-feature/SKILL.md:216-218; plan-review.md:50                         |
| DC DF70 (rules-design-conductors.md:253)            | DUPLICATE |     148 |   113 | The gate step pasted into the same phase resets `phase:`; a pointer to the exception has to stay.                                                                                          | design-feature/SKILL.md:221-223; gate.toml:11-12                           |
| DC CV4 (rules-design-conductors.md:309)             | SCRIPT    |     836 |   506 | Turning free-text verdicts ("follows", "narrowed", "partly follows") into votes stays with the model.                                                                                      | claim-vote.md:20-24                                                        |
| DC CV8 (rules-design-conductors.md:313)             | SCRIPT    |     430 |   250 | Which rows a `Picked:` option names, and which source is this repository, stay with the model.                                                                                             | claim-vote.md:44-48                                                        |
| DC CV11 (rules-design-conductors.md:316)            | SCRIPT    |     345 |   245 | Same choice of rows on resume.                                                                                                                                                             | claim-vote.md:56-58                                                        |
| DC EV23 (rules-design-conductors.md:351)            | SCRIPT    |     400 |   250 | Same: the rule for tools without a GitHub repository stays.                                                                                                                                | evaluate/SKILL.md:86-89                                                    |

## Conditions on rows that hold

- **Scripts.** All SCRIPT rows rest on scripts nobody has written: 14,987 of the 62,940 bytes. S4 (one conductor never
  resumes another's run) needs an exception, because /implement continues a `flow: feature` run
  (`implement/SKILL.md:30-33`). In B, T2 rests on S4.
- **Table padding.** 11,590 bytes of DC (ST2 9,613, PR4 739, LE13 673, SP2 286, RI2 279) are only spaces in tables. The
  formatter puts them back in the source, so the build has to strip them. ST2 also needs `scripts/factory.test.mjs`
  changed. They lower bytes and characters, and few tokens. (sizes measured, the token effect inferred)
- **/tidy.** 7,573 script bytes are in /tidy, which none of the big five loads.
- **Lines the cuts add.** R estimates 380 bytes for the start script's line and 300 for the end files' line; they are only
  in its per-conductor table. BC estimates 1,000 and 230. None is in the totals below.
- **RC19 is late, not cut, and too late:** it moves the rule for recording Gate 1 into a Phase 7 file, but Gate 1 is in
  Phase 5 (`review-code/SKILL.md:54-56`). Its 222 bytes have to stay.
- **After a compaction** the agent re-reads from its current `## Phase` heading (`run-rules.toml:88`). So a rule whose only
  copy is in an earlier phase or in Start is not read again. I30 is refuted for that reason too.
- **Not checked one by one:** the 82 SHORTEN rows of 80 bytes or less. They claim 4,126 bytes, which the totals below take
  over unchanged.

## Totals

All measured from the tables, with the values above put in.

### By verdict, one copy of each source text

| verdict   |         B |         R |         BC |         DC |    claimed |     honest |
| --------- | --------: | --------: | ---------: | ---------: | ---------: | ---------: |
| DUPLICATE |     1,327 |     2,431 |      6,642 |      5,758 |     18,517 | **16,158** |
| NO EFFECT |       728 |       304 |        730 |      3,932 |      6,409 |  **5,694** |
| SCRIPT    |     1,423 |     2,292 |      1,473 |      9,799 |     19,615 | **14,987** |
| SHORTEN   |     1,929 |     4,524 |      4,877 |     14,771 |     26,868 | **26,101** |
| honest    | **5,407** | **9,551** | **13,722** | **34,260** |            | **62,940** |
| claimed   |     6,106 |    10,161 |     15,908 |     39,234 | **71,409** |            |

- BC is 10,350 in the five SKILL.md files (claimed 11,567) and 3,372 in /review-code's references (claimed 4,341).
- LATE bytes are moved, not saved, and are in none of these numbers.

### Counted twice

- **Inside the totals: nothing.** The four main tables cover different source text. Each report's own sums add up.
- **R's extra table "Files read on demand"** (9,026 bytes, outside R's totals) must not be added on top. X2 and X3 are the
  same text as DC FT1; X1 contains DC RI2 and RI3 (471). N4 (559) is late. What holds is X1 (1,185) and X3 (83), of which 797
  are not already in DC.
- **The start script** is counted once per text it replaces, but R's `run.mjs start` and DC's `new-run.mjs` are one script.
- **In prose, not in any table:** the second gate step in /review-code (1,535) is named in both R and DC, and the text
  /review-code repeats when it runs inside another conductor (about 31,900) in both B and BC. That second one is a
  different saving, only reached by not reading that text again; it overlaps with every cut to the steps.

### The big five, built SKILL.md

The steps each conductor contains plus its own text. Before the added lines (about 900 bytes
each, less in /review-code; estimate).

| conductor   |     now | claimed cut | honest cut |        left | of the cut, by scripts | left without scripts |
| ----------- | ------: | ----------: | ---------: | ----------: | ---------------------: | -------------------: |
| fix         |  44,051 |      16,720 | **15,202** |  **28,849** |                  4,051 |               32,900 |
| implement   |  44,238 |      16,658 | **15,310** |  **28,928** |                  3,879 |               32,807 |
| refactor    |  47,074 |      17,087 | **15,843** |  **31,231** |                  3,715 |               34,946 |
| upgrade     |  47,698 |      16,954 | **15,718** |  **31,980** |                  3,715 |               35,695 |
| review-code |  45,125 |      14,688 | **13,567** |  **31,558** |                  2,709 |               34,267 |
| all five    | 228,186 |      82,107 | **75,640** | **152,546** |                 18,069 |              170,615 |

With the LATE text of R and BC moved into files read later as well (R's adapter, run-rules, finish, decide and close; BC's own
rows). I checked these moves only for lost rules, not row by row:

| conductor   | cut and moved | the same without scripts |
| ----------- | ------------: | -----------------------: |
| fix         |        18,876 |                   22,927 |
| implement   |        18,785 |                   22,664 |
| refactor    |        21,300 |                   25,015 |
| upgrade     |        21,718 |                   25,433 |
| review-code |        19,034 |                   21,743 |

So all five fit in Antigravity's 24,000 bytes only with cuts, moves and scripts together, or with B's late text moved too
(before the added lines). None comes near Codex's 8,000 characters as a whole file. A run that reaches the moved text
still reads it.

## Not checked

Nothing was built, tested or run: that a cut keeps a build green, or that an agent acts the same on the shorter text, is
inferred. KEEP and LATE rows were read but not judged. The KEEP rows may hold more savings.
