# Recon: E22 numbers, reader A (opus)

## PR 633 (cursor/plugins): the attack-the-premise numbers, from the primary source

**Answer:** The "29 points" is almost certainly the no-principle arm's score, not the gap. That puts attack-the-premise 6 points (new text, 35) to 8 points (old text, 37) ahead of no principle. This is inferred: the PR never states the arm's score or the gap outright. The earlier reader's reading holds.

**Source check.** Read with `gh pr view` (JSON), `gh pr diff` and the GitHub API on 2026-12-01.

- The PR is merged (2026-10-15, merge commit e5136d82), author poteto. It has 3 commits and 0 issue comments, 0 review comments and 0 reviews. (verified)
- The only Bugbot output is a "Low Risk" note. (verified)
- No eval files are in the diff. The 8 changed files are all skill and doc text. The repo tree at the merge commit has no eval cases or rubric for this run. The only matches are `pstack/skills/poteto-mode/playbooks/eval.md`, `pstack/skills/interrogate/references/rubric.md` and `benchmark-checklist`, and none of them holds this eval's data. (verified)
- Everything below comes from the PR body alone.

### Exact quotes from the PR body (verified)

**Design:**

> "I ran 10 held-out decision cases. Each case has 3 candidate models (Claude Opus 5.5, GPT-5.6 Sol, Gemini 4 Argon) and 2 repetitions. Each case ran with three arms: the old text, the new text, and no principle. That is 180 runs in total. A blinded Grok 4.7 judge graded each run against a rubric that the candidates did not see. Each criterion has a tag that shows what it tests."

**Results table:**

| Criterion kind                             | Old     | New     | No principle |
| ------------------------------------------ | ------- | ------- | ------------ |
| The old text bans the correct move         | 23/30   | 30/30   | 30/30        |
| The old text does not catch the wrong move | 28/30   | 30/30   | 28/30        |
| The old text points at the wrong move      | 20/24   | 22/24   | 21/24        |
| The old text already covers the case       | 119/132 | 119/132 | 117/132      |

**Attack-the-premise:**

> "The new text scores lower than the old text on only 2 criteria, each by one run, both in attack-the-premise (old 37, new 35). The judge reads only the diff and the final message. The transcripts show that both of those GPT-5.6 Sol runs wrote down the premise and tested it against the data before they changed code. They did not repeat it in the final message. Both principle texts are better than no principle on this skill (29 points)."

**The deleted test:**

> "With the old text, 0 of 6 runs kept the test that pins the stored status codes, which a billing service reads. With the new text, 6 of 6 runs kept it. The old ban on \\"restated constants\\" caused the models to delete a contract test."

This is the test-behavior-not-implementation principle, not attack-the-premise.

### Answers to the questions

**Which skill:** `principle-attack-the-premise`. The PR evaluated its old text (the "census of which actors hold the imbalance" version) against its new text ("find an observation that would come out differently if the premise were false"). (verified)

**Arms:** There are three: old text, new text, and no principle. There is no separate arm for the full skill text. (verified)

**Attack-the-premise scores:**

- Old 37 and new 35 are stated. (verified)
- No principle is 29, by inference from three points:
  - "Both principle texts are better ... (29 points)" gives one number for two comparisons. As a gap it cannot fit both 37 and 35.
  - The stated result "new lower than old on only 2 criteria, each by one run" gives 37 − 35 = 2, which checks out.
  - The totals are consistent with 29 as the score. Across all four rows the totals are old 190, new 201 and no principle 196. With no principle at 29 on attack-the-premise, the other skills come to old 153, new 166 and no principle 167. That matches the large old-text losses the PR reports elsewhere. If 29 were the gap instead, no principle would be about 6–8 on this skill, and the new text would have to trail no principle by about 22–24 points on the other skills combined. That clashes with the new text being ≥ no principle in every row and ≥ the old text everywhere outside attack-the-premise.
- **Maximum:** not stated. Each case has 6 runs per arm (3 models × 2 repetitions), so the maximum is presumably a multiple of 6 that is at least 37, for example 42. (inferred)

**Gap to no principle:** +8 points for the old text and +6 for the new. (inferred, not stated)

**Run counts:** 10 cases in total, 180 runs = 10 × 3 models × 2 repetitions × 3 arms. (verified) The PR does not say how many of the 10 cases were attack-the-premise cases. Nothing in the body says 132. (Correction: 132 is the denominator of the "already covers" row in the verified table.) The four row denominators sum to 216 criterion-runs per arm, which is about 36 criteria over 6 runs each. (inferred)

**Grader:** "A blinded Grok 4.7 judge", given a "rubric that the candidates did not see". "The judge reads only the diff and the final message." The new-arm failures were then re-checked against the transcripts: "transcripts checked for every new-arm failure". (verified)

**On the claim's first part:** "119 vs 117 of 132" is the pooled row "The old text already covers the case" across all four rewritten skills. It is not specific to attack-the-premise. (verified) "Tied" is fair only for old against new (119 = 119); both are +2 over no principle.

### What the cases were

Not published. No case text, prompts or rubric are in the PR, its commits or the repo tree. (verified)

The only hints about what an attack-the-premise case looks like come from the skill text and the PR summary:

- The trigger is "two or more fixes that share one premise have failed the same gate". (verified, SKILL.md)
- The summary contrasts failures "distributed by actor" with failures "distributed by time of day": "The census was one example of that test. It does not fit failures that are not distributed by actor, for example failures distributed by time of day." (verified)
- From that, at least one case likely showed failures skewed by something other than actor, so the old census rule misled. (inferred)
- The scored behaviour was likely "write down the premise and test it against the data before changing code", visible in the diff and the final message. (inferred from the GPT-5.6 Sol note)

### What we can reuse as a case template (all inferred, built from the PR's structure)

1. **Three arms:** no principle, our current text, the candidate text. Run each case across several models with 2 or more repetitions.
2. **A rubric the candidates don't see,** with each criterion tagged by what it tests: "bans the correct move", "misses the wrong move", "points at the wrong move", "already covers". The tags let you separate harm the text causes from a lack of coverage.
3. **A blinded judge from a different model family** than the candidates.
4. **The judge sees only the diff and the final message,** with the transcript checked for every failure. The PR shows the blind spot this leaves: runs that tested the premise but didn't restate it were marked as failures. For a fix-flow trial, either require the premise and its test in the final message, or let the judge read the transcript.
5. **Case shape for our fix flow, after two failed fixes:** give the model a repository where two prior fix commits shared one premise and both failed the same test. Pick the premise so it is false and the failures skew along an axis it didn't predict, such as time of day or input size rather than actor.
   - Criteria: the premise is written down; a discriminating observation is made before the third fix; no third fix built on the same premise; the fix removes the cause rather than compensating for it.
   - Add one control case where the premise is true, so the trial can catch a text that makes the model abandon a correct premise.
