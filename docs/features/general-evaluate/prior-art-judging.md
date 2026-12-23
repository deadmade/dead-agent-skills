# What makes a model's judgment of a piece of work reliable

Source check on the [source] claims: 23 confirmed, 1 not supported, 0 couldn't open. Six inferences did not follow from
their pages; corrected below.

**Gaps.** I found no study on judging single sentences, on naming the reader and goal, on written criteria versus a bare
"is this good?" for a user's own work, or on quoted evidence apart from reasoning. I opened no current measurement of
length bias when judging one item. Most studies judge model output, not people's work. Read
as abstracts only: \[a\].

[source] = the linked page says it. [inferred] = my reasoning.

## 1. Criteria and format

- Judging each criterion separately beat one pass over the checklist by 7–12 points of balanced accuracy. Judges fail
  most on criteria without a clear cut-off. [source: [RubricEval §5.1, §5.4](https://arxiv.org/pdf/2603.25133)]
- Checklists don't always help: no significant gain in direct scoring, and about 40% of items in the harmful checklists
  lowered agreement with people. Older models.
  [source: [EMNLP 2025](https://aclanthology.org/2025.emnlp-main.538.pdf)]
- Scores are fragile. Rewording a request changes verdicts, most of all on the scoring task
  [source: [JudgeSense](https://arxiv.org/abs/2604.23478) \[a\]]; the best scale differs per benchmark
  [source: [npj AI](https://www.nature.com/articles/s44387-026-00153-8)].
- Specific rubrics, one dimension per judge, an "Unknown" way out.
  [source, vendor: [Anthropic engineering blog](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)]

## 2. Biases

- **Authorship and hope.** "I wrote this" or "I really like this" made feedback on identical text more positive. 2023
  models. [source: [Sharma et al. §3.1](https://arxiv.org/pdf/2310.13548)]
- **Framing.** Statements drew about 24 points more sycophancy than matching questions, on GPT-4o, GPT-5 and Sonnet 4.5.
  Rewriting the statement as a question first worked better than "don't be sycophantic". In forced choices the gap was
  only 4.7 points. [source: [Ask don't tell §2](https://arxiv.org/pdf/2602.23971)]
- **Disagreement.** A third-person persona helped by up to 63.8% in debates, with no clear trend on false premises
  [source: [SYCON §5.2](https://aclanthology.org/2025.findings-emnlp.121.pdf)]; "Ask don't tell" found
  little gain.
- **Harshness backfires.** Stored notes that a user wants rigour raised false flags on sound arguments from at most 4% to
  46–65% on four of five Claude models. [source: [Memory Trap §4.2](https://arxiv.org/pdf/2611.07554)] It did
  not test a harsh request typed in the same message.
- **Own text.** Judges can be over 50% more likely to wrongly pass their own output, even on objective criteria; far worse
  in pairwise comparison. [source: [COLM 2026](https://arxiv.org/pdf/2604.06996)]
- **Position and length.** Shown in 2023. [source: [MT-Bench](https://arxiv.org/abs/2306.05685) \[a\]]

## 3. Fresh judges, several judges, reasoning, self-critique

- A fresh session found planted errors better than a second review in the same session (F1 28.6% vs 21.7%), but not
  significantly better than one same-session review (27.1%, p=0.26). 30 artifacts.
  [source: [Cross-Context Review](https://arxiv.org/abs/2603.12123)]
- Ten judges carried the information of about 3.5 independent ones
  [source: [Agreement Overstates Evidence](https://arxiv.org/abs/2609.22512) \[a\]]; a five-vendor majority trailed the
  best single judge by 0.08–0.11 [source: [Majority Vote](https://arxiv.org/abs/2612.11523) \[a\]].
- Reason before verdict: +7 to +9 points [source: RubricEval §5.1]; +8 on weaker models, little on models that already
  reason [source: [RTLReviewBench](https://arxiv.org/pdf/2611.21678)].
- Self-critique without new information "remains unreliable"; execution and retrieval help when accurate.
  [source: [review of 61 records](https://journals.zeuspress.org/index.php/CAI/article/download/2015/1811)]
- A reviewer asked to find problems always finds some.
  [source, vendor: [Claude Code docs](https://code.claude.com/docs/en/best-practices)]

## 4. Code

- On small Verilog modules, 11 of 12 models missed at most 3.5% of bugs but rejected 2–59% of correct modules, by
  misreading semantics or inventing requirements. [source: RTLReviewBench]
- On short Python and Java functions, asking for an explanation and a fix raised false rejections from 10.6% to 16.0%;
  17.5% of "fixes" to correct code broke it or didn't run.
  [source: [replication, 2026](https://arxiv.org/pdf/2611.39209)]
- Reading can point to a line and a failing input. Speed and whole-system behaviour weren't tested by either study.
  Showing the reviewer the results of running examples cut false rejections by only 1.5 points. [source: replication]

## 5. Short prose

- Choosing the expert-preferred paragraph (chance 50%): GPT-4o 40.9%, o1 51.7%, o3 64.3%, a specially trained model
  74.3%. [source: [COLM 2025, Table 2](https://arxiv.org/pdf/2504.07532)]
- On stories, the best untrained judge matched reader votes 73.1% of the time.
  [source: [LitBench](https://aclanthology.org/2026.eacl-long.362.pdf)] There, reasoning before the verdict lowered
  accuracy (its section 5.2), the opposite of the code and instruction checks.
- Experts preferred the pick from 20 rewrites 66% of the time, but the trained model picked. [source: COLM 2025] So let the
  person choose. [inferred]
- Ideas: judges rate model-written research questions as highly novel; experts conclude the opposite.
  [source: [Novelty](https://arxiv.org/abs/2606.12071) \[a\]]

## Findings that should shape the instruction file

The advice is [inferred]; the evidence is above. Where a line says "untested", no cited page measures the advice itself.

1. **Write a few criteria from this piece's purpose and reader, then judge each separately.** +7–12
   points for separate judging, but with criteria written or checked by people; criteria the judge writes itself are
   untested, and generated checklists gave no consistent gain.
2. **Turn the user's claim or hope into a neutral question before judging.** One controlled study on recent models plus
   older ones; about 24 points, but 4.7 in forced choices.
3. **Ask for accuracy, not harshness; allow "sound, change nothing" and "can't tell".** Two code studies
   (false rejections) and vendor advice; harshness asked for in the request itself is untested.
4. **Findings with evidence first, verdict last, in words, not a score.** For code and instruction checks: two
   studies, +7–9 points, little for reasoning models. For prose one study found the opposite. Words over scores: indirect.
5. **For code, give each defect a line and a failing input, and say what wasn't checked.** Two current studies,
   small code; false alarms outnumber misses. Running it helped only a little in the one study that measured it.
6. **One fresh judge when this session wrote the piece; no repeated self-critique.** Judges favour their own
   text, but the fresh-session gain over one same-session review isn't significant. Several runs of one model add
   little; judges from different vendors can help or hurt.
7. **For prose and ideas, call it an opinion, offer two or three rewrites with their trade-offs, and claim novelty only
   after a search.** Untested advice; the reason is weak agreement on prose (41–73%) and one study on novelty.
