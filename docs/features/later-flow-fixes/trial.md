# Built-in review against the flow's own: how the comparison runs

Written 2026-12-23, before the first run. Throwaway: the scripts stay in the session's scratchpad and nothing here ships.

## Question

Does Claude Code's `/code-review high` find enough more real bugs than the flow's own correctness brief to be worth making
it work in every build?

## Cases

Past changes of this repository that shipped a bug a later commit fixed. One agent proposes a case, a second tries to
disprove it. Each case becomes a small repository of its own with two commits: `main` (before the change) and `change`
(the change). No later history. Removed from both commits: `docs/features/`, `docs/audits/`, `docs/solutions/` and any
other file that names the bug.

## Three reviewers, two runs each per case

| name       | what runs                                                                                                                         | model  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- | ------ |
| built-in   | `/code-review high change`                                                                                                        | opus   |
| brief      | what dropping the built-in gives: the correctness brief, its four extra checks, the shared tail, and the new line on deleted code | sonnet |
| brief-opus | the same text                                                                                                                     | opus   |

The third one is there because the first two differ in the prompt and in the model. All run with `claude -p`, project
settings only, reading allowed, writing and the network not.

## Counting

- **Known bug found:** a finding names the same place and the same failure. An agent that isn't told which reviewer wrote a
  finding decides.
- **Other findings:** the same agent checks each against the code: real, or not real.
- Cost and time are read from the run's own result.

## Rule

- **Keep the built-in** when it finds at least 20 percentage points more of the known bugs than the better of the two
  briefs, and its share of findings that aren't real is at most 10 points higher.
- **Otherwise drop it.**
- When brief-opus beats brief by that same margin, the model of this lens is the real difference, and that goes to the user
  as a question of its own.

## Result (2026-12-23)

12 cases with 16 known bugs, 72 reviews, Claude Code 2.1.353. All measured. A second grader redid who found which known bug and
rechecked the weightier verdicts, and changed nothing.

|                                     | built-in | brief (sonnet) | brief-opus |
| ----------------------------------- | -------- | -------------- | ---------- |
| known bugs found, of 32 chances     | 24 (75%) | 13 (41%)       | 18 (56%)   |
| in round 1 and round 2              | 12, 12   | 8, 5           | 9, 9       |
| other real problems, medium or high | 41       | 15             | 20         |
| findings that aren't real           | 17%      | 24%            | 14%        |
| mean time                           | 234 s    | 51 s           | 117 s      |
| mean cost at list price             | $0.96    | $0.20          | $0.61      |

- **By the rule above: drop it.** 75% against 56% is 19 points (18.75), one found bug short of the 20 asked for.
- **Against what runs today** (sonnet) it is 34 points.
- Bug by bug it found five that brief-opus missed (K3, K4, K5, K11, K12), brief-opus found one it missed (K9). On other
  real problems of weight it led or tied in every case.
- brief-opus beats brief by 16 points, also under 20.
- Two bugs nobody found.

**It can run in a build.** In a test repository with only uncommitted code, one new file included, an agent started by a
session called the skill with `high <base>..<id>`, the id from `scripts/snapshot.mjs`. All planted bugs came back,
those in the new file included, and the branch and files stayed as they were (measured once).

**Limits.** 16 bugs from one repository is a small sample. Reviewers could read but not run tests; the brief's agents tried that
and were refused, the built-in's rarely did. Some of the known bugs were first found by this repository's own reviews. In a real
review the other lenses and the verifier run too, so the difference in what you see at the end is smaller. The built-in
changes with every Claude Code version.

**Found on the way.** In 11 of the 24 sonnet runs the findings went to Claude Code's `ReportFindings` tool, and the answer
held only a summary. A review that reads only the answer loses them. Agents on this machine have used that tool in real
work too (measured); whether a /review-code run ever lost a finding that way wasn't checked.

## Second question: our own text with the same method

Asked by the user on 2026-12-23: could the built-in's text replace ours? Copying it is out: Claude Code is "All rights
reserved" (its `LICENSE.md`) and this repository is public. Anthropic's published `code-review` plugin is Apache 2.0 but
another method (reads only the diff, reports only what is certain). So: our own words for the same way of working, written
by an agent that sees neither the built-in's text nor these cases.

It gets the same 12 cases, two rounds, on opus and on sonnet, and the same kind of grading. **Rule, written before the
first run:** it can replace the built-in when it finds at least 21 of the 32 (within 10 points of the built-in) and at most
27% of its findings aren't real. Otherwise the choice between the built-in and the brief stands as it was.

### Result (2026-12-23)

48 more reviews; the built-in's 24 went through the blind grading again beside them and got the same 24 of 32. The second
grader changed nothing. All measured.

|                                     | built-in | own text, opus | own text, sonnet |
| ----------------------------------- | -------- | -------------- | ---------------- |
| known bugs found, of 32 chances     | 24 (75%) | 17 (53%)       | 11 (34%)         |
| other real problems, medium or high | 41       | 26             | 13               |
| findings that aren't real           | 18%      | 8%             | 32%              |
| mean time                           | 234 s    | 124 s          | 50 s             |
| mean cost at list price             | $0.96    | $0.67          | $0.18            |

- **By the rule: our own text can't replace it** (17, and 21 were asked for). It finds as much as the brief on opus (18).
- It found nothing of weight that the built-in missed.
- The built-in takes twice as long; I assume that is where the difference comes from, and didn't test it.
- With the sentence "write the findings in your answer", none of the 48 used the reporting tool (11 of 24 before).
- **In T3 Code** (2026-12-23, one run): an agent called the built-in on a snapshot of another repository. The findings came
  back in the call's own result, as text with file, line and scenario: both planted bugs and a third real one. The call named
  the repository's path. A terminal session, where the result can arrive later, wasn't tried.
