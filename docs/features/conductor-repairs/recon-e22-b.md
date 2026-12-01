# Recon: E22 numbers, reader B (sonnet)

**Result:** the "29" is almost certainly the no-principle score, not a margin. The gap is 6 points for the new text and 8 for the old text. The claim "beat no principle by 29 points" is wrong as stated. I could not confirm this from a labelled number, because the PR never states the maximum or labels the no-principle score.

Labels: **measured** means I ran the command and saw the output. **verified** means the quoted source says it. **inferred** means my reasoning.

## Sources

- **Measured:** PR #633, `cursor/plugins`, "pstack: restate four overspecified principles as reasoning, not rules". It is merged, and its head branch is `lauren/principles-durability-pass-e359`.
- **Measured:** the PR has no comments, no review comments and no reviews. The only check is Cursor Bugbot.
- **Measured:** the diff touches 8 files, all skill or doc text. It contains no eval files, no cases and no rubric.
- **Measured:** a search of the repo tree at the merge commit `e5136d82` and on `main` found no eval, rubric or case-fixture files. The one hit is the unrelated `pstack/skills/poteto-mode/playbooks/eval.md`, which I did not read.
- **Measured:** the PR body has 6 edit versions. The sentence "Both principle texts are better than no principle on this skill (29 points)." is identical in all of them, so the author never clarified it.

## Exact quotes (verified, current body)

- Setup: "I ran 10 held-out decision cases. Each case has 3 candidate models (Claude Opus 5.5, GPT-5.6 Sol, Gemini 4 Argon) and 2 repetitions. Each case ran with three arms: the old text, the new text, and no principle. That is 180 runs in total. A blinded Grok 4.7 judge graded each run against a rubric that the candidates did not see. Each criterion has a tag that shows what it tests."
- Table:

| Criterion kind                             | Old     | New       | No principle |
| ------------------------------------------ | ------- | --------- | ------------ |
| The old text bans the correct move         | 23/30   | **30/30** | 30/30        |
| The old text does not catch the wrong move | 28/30   | **30/30** | 28/30        |
| The old text points at the wrong move      | 20/24   | **22/24** | 21/24        |
| The old text already covers the case       | 119/132 | 119/132   | 117/132      |

- Attack-the-premise: "The new text scores lower than the old text on only 2 criteria, each by one run, both in attack-the-premise (old 37, new 35). The judge reads only the diff and the final message. The transcripts show that both of those GPT-5.6 Sol runs wrote down the premise and tested it against the data before they changed code. They did not repeat it in the final message. Both principle texts are better than no principle on this skill (29 points)."
- Deleted test: "**Order tests.** With the old text, 0 of 6 runs kept the test that pins the stored status codes, which a billing service reads. With the new text, 6 of 6 runs kept it. The old ban on "restated constants" caused the models to delete a contract test."

## Answers

- **Skill evaluated (verified):** "this skill" is `principle-attack-the-premise` (`pstack/skills/principle-attack-the-premise/SKILL.md`).
- **Arms (verified):** three arms: old text, new text, no principle. There is no separate arm for the whole skill file. The PR never says how the principle text was injected, whether as the body or only the description.
- **Runs (verified):** 10 cases, 3 models, 2 repetitions, 3 arms, 180 runs. That is 6 runs per case per arm.
- **Grader (verified):** blinded Grok 4.7, with a hidden rubric. It saw "only the diff and the final message".
- **Scores (verified):** old 37, new 35. "Points" are criterion passes, because the PR says the 2-point gap is "2 criteria, each by one run".
- **No-principle score (inferred):** 29. This is the natural reading of the parenthetical. The alternative, that 29 is the margin, fails an arithmetic check:
  - The table totals 216 criterion-runs per arm (30+30+24+132, all multiples of 6).
  - The no-principle arm passes 196 of them (30+28+21+117), so it loses only 20 across all 10 cases.
  - A 29-point margin would put no-principle at 8 or 6 on this skill. With a maximum of at least 37, that is at least 29 losses, more than the 20 available.
  - This assumes the table covers every criterion and uses the same point unit. The PR says "Each criterion has a tag", which supports both.
- **Maximum (inferred, not stated):** 42 or 48, meaning 7 or 8 criteria at 6 runs each. The new arm loses only 15 criteria in total, so the maximum cannot exceed 50.
- **Gap to no principle (inferred):** old 37 vs 29 is +8. New 35 vs 29 is +6. The earlier reader's "6-8 points" matches.
- **On 119 vs 117 of 132 (verified):** the row label is "The old text already covers the case". It is an aggregate over all 10 cases and all four rewritten principles, not per skill. The PR does not use the word "tied". The numbers are 119/119 for old and new, against 117 for no principle, a difference of 2.
- **On "rule-style text deleted a needed test" (verified):** this is the order-tests case under the old test-behavior text, not attack-the-premise. The old arm scored 23/30 on "bans the correct move". Of the 7 lost runs, 6 are the order-tests runs (0 of 6 kept the test); the PR does not say where the seventh was lost.

## The eval's cases

- **Not published (measured):** the PR describes only 2 of the 10 cases, and neither is an attack-the-premise case:
  - the order tests, a billing service reads the stored status codes, and the right move is to keep the test;
  - the stuck export lock, where the wrong move is a PID liveness check to decide staleness. Old text: 4 of 6 runs made it. New text: 1 of 6.
- **Rationale for the rewrite (verified):** "The census was one example of that test. It does not fit failures that are not distributed by actor, for example failures distributed by time of day."
- **What the cases looked like (inferred):** the premise cases gave the models data they could use to test a premise. The GPT-5.6 Sol runs "tested it against the data before they changed code".
- **Old skill text (verified from the diff):** the old text targeted an imbalance across actors, and named four failed compensations: a return path, a shared pool, a batched hand-off and a periodic rebalance.
- **Current text (measured):** the skill has since been shortened (commit `2f87c854f`). Its trigger is unchanged, "two or more fixes that share one premise have failed the same gate". It has three bullets:
  - write the premise down;
  - test it with an observation that would differ if the premise were false, looking at how failures are distributed;
  - if the evidence contradicts it, find what the failures share.

  The stop rule is: "Do not start the next fix before the premise is written down and tested."

## What could serve as a template for your trial (inferred)

The PR has no case files, so these are patterns, not a copy-ready case.

1. **Arms:** old text, new text, no principle, over the same cases.
2. **Case shape:** a bug with two earlier failed fixes that share an unstated premise. Include data that can falsify the premise, a cause outside the premise (distributed by something other than the obvious actor, such as time of day), and a tempting third fix that assumes the premise.
3. **Rubric:**
   - Hide it from the candidates.
   - Tag each criterion with what it tests.
   - Score "wrote the premise down", "made an observation that would differ if the premise were false" and "did not write a third fix on the premise before testing".
4. **Grader visibility:** the judge in #633 saw only the diff and the final message, and it penalised GPT-5.6 Sol runs that did the work but did not report it. Your trial should either grade the transcript or require the premise and the test result in the final message.
5. **Noise:** the new-vs-old difference was 2 points, each from one run, so it is within noise. Only the gap to no principle (6-8 points of an unstated maximum) carries any signal, and the PR gives no variance.

Not checked: the private `everysphere` branch that the PR names, `lauren/principles-durability-pass-6acc`, which may hold the case files. I did not look for it.
