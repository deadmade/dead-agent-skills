Source check on the [source] claims: 32 confirmed, 1 not supported, 0 couldn't open; corrected below. The for/against/judge recommendation did not follow from its sources, so the run proposes one challenger instead (flow.md, Options).

**Gaps:** two of seven GitHub code searches failed on the rate limit, so small skills may be missing. No study found on whether debate judges _ideas_ better. Nothing was run. By file name, wshobson/agents has no such skill.

# Reuse: debate, council, red team

## Does a debate beat one careful agent?

Mostly no, if the judge can see the evidence itself.

- **Against.** Across 36 model and benchmark pairs, no debate method beat plain step-by-step reasoning in more than 20% of them. The method shaped like ours (for, against, judge) won 0%. Small 2024 models. [source: [Zhang §3–4][z]]
- **No hidden information:** little or no gain; worse when judge and debaters are the same model. [source: [Kenton §4.1][k]]
- **Hidden information:** debate helps (76% against 48%), but a judge who reads the source itself does better still (92.5%). [source: [Khan][kh]]
- **Newer judges are mixed:** GPT-5.2 rose from 84.9 to 90.4%; Claude Sonnet 4 fell from 85.3 to 79.0% (not significant). A lone advocate lowered Sonnet from 84.4 to 76.6%. [source: [Carro 2026 §5.2][c26]]
- **When it helps:** on code and logic, three of five pairings gained 7–16 points over a lone advocate. The critic must be better than the judge, and the judge must _check_ its claims, not summarise them. Fuzzier questions are untested. [source: [Elasky][e]]
- **Rounds: one.** Rebuttals changed nothing [source: [Elasky §4.3][e]]; one turn matched three [source: Kenton]; LLM judges were best after one or two [source: Khan A.8].
- **What the judge sees:** quotes checked against the source, since arguments alone help the wrong side [source: Khan A.6]; both cases written at the same time, since the second speaker wins too often [source: [Carro 2025][c25]]; order shuffled [source: Kenton]; equal word limits [source: Khan].
- **Allow agreement.** Critics may agree; judges may find both sides unsupported. [source: Elasky L.7]

So the gain comes from new evidence and rechecking, not arguing. [inferred]

## Candidates

Stars are for the whole repository. "Alone" = works when copied word for word.

| Skill                                | Stars, last change to it, licence            | Length, needs                                                                                         | Alone                              | Conflicts                                                                                                                                                                             | Verdict                                        |
| ------------------------------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| [the-fool][f], three reference files | 12.8k; moved 2026-11, text from 2026-02; MIT | [dialectic-synthesis][f1] 151 lines, [evidence-audit][f2] 196, [pre-mortem-analysis][f3] 187; nothing | the references partly, SKILL.md no | SKILL.md must ask the user for a mode. References: written around the user's own position, each with its own output format and scale, a "confirm with user" step, A–F evidence grades | **vendor the three references, skip SKILL.md** |
| [ECC council][ec]                    | 327k; 2026-06; MIT                           | 204 lines; names four sibling skills                                                                  | nearly                             | nobody argues _for_; the session takes part and judges                                                                                                                                | idea                                           |
| [judged-debate][jd]                  | **3**; 2026-09; MIT                          | 102 lines, six references                                                                             | yes                                | waits for the user's approval; scores                                                                                                                                                 | idea; best fit, not established                |
| [the-jury][j]                        | 7.3k; 2026-07; CC-BY-4.0                     | 237 lines, two references, a script                                                                   | yes                                | "No abstention, ever"; confidence 0–100                                                                                                                                               | idea                                           |
| [KiroCrew llm-council][kc]           | 5.5k; 2026-12; Apache-2.0                    | 240 lines; Kiro's commands                                                                            | no                                 | needs several vendors' models                                                                                                                                                         | idea: its critic and defender prompts          |
| [doubt-driven-development][d]        | 126k; 2026-11; MIT                           | 245 lines, one reference                                                                              | nearly                             | must offer another vendor's model every time; one-sided ("Do NOT validate")                                                                                                           | idea: never show the reviewer your conclusion  |
| [pre-mortem][pm]                     | 28.9k; 2026-11; MIT                          | 94 lines                                                                                              | yes                                | writes a file; launch plans only                                                                                                                                                      | skip                                           |
| [second-opinion][t]                  | 9.1k; repo 2026-12; CC-BY-SA-4.0             | needs Codex or Antigravity                                                                            | no                                 | code diffs only                                                                                                                                                                       | skip                                           |
| [gstack office-hours][g]             | 145k; repo 2026-12; MIT                      | needs gstack's own tools                                                                              | no                                 | interviews the user                                                                                                                                                                   | skip                                           |
| [Council of High Intelligence][n]    | 5.1k; repo 2026-12; MIT                      | 953 lines, 18 personas, scripts                                                                       | no                                 | personas, provider routing                                                                                                                                                            | skip                                           |
| [claude-skills-llm-council][r]       | 3.7k; 2026-04; **none**                      | 467 lines                                                                                             | yes                                | no licence, so no copying                                                                                                                                                             | skip                                           |
| [Karpathy's llm-council][ka]         | 27.9k; 2025-11; **none**                     | a web app with an OpenRouter key                                                                      | no                                 | "not going to support it"                                                                                                                                                             | skip                                           |
| [LifeOS RedTeam][l]                  | 21k; 2026-12; MIT                            | own tools and world-model setup, several vendors                                                      | no                                 | built around its own setup                                                                                                                                                            | skip                                           |

**How established:** no debate skill is both established and a fit. The big star counts belong to general collections, the-fool's included, so they don't show use of these skills. One mild sign for the-fool: tech-leads-club ships its own edition. [inferred]

**Already vendored:** `arena` picks among _artifacts_; `interrogate` keeps only what a run proves. Neither judges an idea. [source: the packs]

## Recommendation

_Not followed: Elasky's gain is for a critic with no assigned side, not for a for/against pair, and the paper says it doesn't carry over to one. Zhang's losing method is the closer match to the design below. The references also need more rewriting than "about 15 lines"._

Vendor the three the-fool references as a small pack. Debate **ideas**, and tool questions still open after research. Never debate a claim about the code: check it. [inferred]

1. The session writes a neutral question and one evidence list with sources.
2. Two fresh agents, at the same time, one round, same word limit. **For** follows the steelman part of `dialectic-synthesis`. **Against** follows its antithesis part and `pre-mortem-analysis`. Both quote sources and may concede.
3. A fresh judge gets both cases, labelled A and B in random order, and opens the sources. It rechecks each claim that would flip the answer, grading with `evidence-audit`. It may say can't tell. The "conditional synthesis" pattern gives the yes-if.

**Replaces what we'd write:** how to argue each side fairly, how to imagine failure, how to grade evidence, how to word a yes-if.
**Still ours:** about 15 lines for the steps above, plus override markers for the "confirm with user" step and for "let the user decide", which becomes can't tell. The judge's rules come from the papers; no established skill has them.

**Test before shipping:** compare it with one careful agent on questions whose outcome is known. The evidence predicts little or no gain, for three agents instead of one. If it ties, keep only the Against agent and the recheck: in Elasky, one critique gave the whole gain.

[z]: https://arxiv.org/pdf/2502.08788
[k]: https://proceedings.neurips.cc/paper_files/paper/2024/file/899511e37a8e01e1bd6f6f1d377cc250-Paper-Conference.pdf
[kh]: https://arxiv.org/pdf/2402.06782
[c26]: https://arxiv.org/pdf/2610.28539
[c25]: https://arxiv.org/pdf/2510.13912
[e]: https://arxiv.org/pdf/2605.27483
[f]: https://github.com/Jeffallan/claude-skills/blob/2a775921812cc1621a104c29adc2a72d0d243b9d/plugin/skills/the-fool/SKILL.md
[f1]: https://github.com/Jeffallan/claude-skills/blob/2a775921812cc1621a104c29adc2a72d0d243b9d/plugin/skills/the-fool/references/dialectic-synthesis.md
[f2]: https://github.com/Jeffallan/claude-skills/blob/2a775921812cc1621a104c29adc2a72d0d243b9d/plugin/skills/the-fool/references/evidence-audit.md
[f3]: https://github.com/Jeffallan/claude-skills/blob/2a775921812cc1621a104c29adc2a72d0d243b9d/plugin/skills/the-fool/references/pre-mortem-analysis.md
[ec]: https://github.com/affaan-m/ECC/blob/2e8a48d7ab4bd1335c076761c5ee8751ea46efc9/skills/council/SKILL.md
[jd]: https://github.com/salehhashemi1992/judged-debate/blob/d46357e7ff1cf917ae5bd08868af511ecfafd513/skills/judged-debate/SKILL.md
[j]: https://github.com/tech-leads-club/agent-skills/blob/790fa0e270b08398d381de1d759c1883d7daf810/packages/skills-catalog/skills/%28decision-making%29/the-jury/SKILL.md
[kc]: https://github.com/kirodotdev/KiroCrew/blob/3bb1d17d0d1e90633febc5d750d76a0484ccf57a/src/kiro_crew/builtin_skills/llm-council/SKILL.md
[d]: https://github.com/addyosmani/agent-skills/blob/702dac3bb2282d8c88c003acb15070e21331cd08/skills/doubt-driven-development/SKILL.md
[pm]: https://github.com/phuryn/pm-skills/blob/9af7bfd0bc47fdad43c2eaa7a43cd13918e7aaef/pm-execution/skills/pre-mortem/SKILL.md
[t]: https://github.com/trailofbits/skills/blob/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/second-opinion/skills/second-opinion/SKILL.md
[g]: https://github.com/garrytan/gstack/blob/bc08421d88ec3893fe40090d989327ce57ca2709/office-hours/sections/second-opinion.md
[n]: https://github.com/0xNyk/council-of-high-intelligence/blob/0f69c0c6f9db0b09ae5501f6b30d4e8ee01edd20/SKILL.md
[r]: https://github.com/aiwithremy/claude-skills-llm-council/blob/55ee36e89e0f3f780099ac50332fbb3ec8d14738/SKILL.md
[ka]: https://github.com/karpathy/llm-council/blob/92e1fccb1bdcf1bab7221aa9ed90f9dc72529131/README.md
[l]: https://github.com/danielmiessler/LifeOS/blob/b0f3e2457e94c15e747c1f5bc0167ee46e916c66/LifeOS/install/skills/RedTeam/SKILL.md
