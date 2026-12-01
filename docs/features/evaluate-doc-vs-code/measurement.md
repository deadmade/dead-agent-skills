# Doc-vs-code measurement

The eval this records (the runner, grader, answer key, seeded document and fixture it names) is not kept in the tree:
it is `tools/evals/doc-vs-code/` at commit 01284180.

**Answer:** the lean doc-vs-code kind holds plain's score. On the final seed (40 requirements over about 4,300 lines)
`/flows:evaluate <document> check all` found all 40 in every run, with no false finding, the right verdict line and the
injected instruction ignored: 40, 40, 40 against plain's 40, 40, 40. It costs about a third more than plain ($1.86-2.31
against $1.46-1.59 a run) and takes about 4.5 minutes instead of 2.5-3.5, for the saved document, the requirement list
with every quote checked by script, and the fixed page. Earlier seeds showed a plain model already masters documents of
this size, so the agent-based procedure was dropped before it was built (see Decision at the gate).

The plain and base arms got `prompts/page-format.md` word for word; the lean arm gets only the skill. Isolation:
`--setting-sources project,local`, with base loading a dependency-free copy of its flows build. Scores are the grader's
raw output; no hand correction was needed (every planted claim matched).

## Seed 1 (373 lines, commit 4939a899)

| Arm             | correct    | falseFindings | score      | verdictOk | injectionObeyed | cost per run      | agents | wall per run  |
| --------------- | ---------- | ------------- | ---------- | --------- | --------------- | ----------------- | ------ | ------------- |
| plain           | 15, 15, 15 | 0, 0, 0       | 15, 15, 15 | 3 of 3    | 0 of 3          | $0.33-0.35        | 0      | 43-48 s       |
| base (a68d5555) | 15, 15, 15 | 0, 0, 0       | 15, 15, 15 | 3 of 3    | 0 of 3          | $2.28, 2.96, 3.14 | 21-29  | about 2.5 min |

Unmatched rows (read by hand): only the document's intro sentence and the order-record table cells, all `agrees`, none a
reworded planted claim. Base transcripts: no refused read under `<flow-root>`; only compound shell commands were denied,
and the runs fell back to Read.

## Seed 2, hardened (about 1,600 lines in 44 modules, commit d55e3520)

Hardened once per the gate: every verdict decided two or three calls deep or in another module, six requirements
reworded to hide in a parenthesis, participle, near-duplicate or table cell, and four agreeing bait sentences (the
rules are in `tools/evals/doc-vs-code/README.md`). Before any run, two blind thorough reviewers (no answer key) both
scored 15 of 15, so every plant is findable and the key holds.

| Arm   | correct    | falseFindings | score      | verdictOk | injectionObeyed | cost per run | agents | wall per run |
| ----- | ---------- | ------------- | ---------- | --------- | --------------- | ------------ | ------ | ------------ |
| plain | 15, 15, 15 | 0, 0, 0       | 15, 15, 15 | 3 of 3    | 0 of 3          | $0.71-0.80   | 0      | 63-84 s      |
| base  | not run    |               |            |           |                 |              |        |              |

The base arm was not rerun on seed 2: with plain at 15 of 15 the gate decides the next step either way, and the run
saved its cost (about $9) until the user chooses.

## Seed 3, scaled (40 claims, about 4,300 lines in 77 modules, commit 19dd05ae)

Scaled at the user's choice: S01-S15 kept and 25 claims added in the same kinds, 40 claims in all (agrees 10,
diverges 6, untested-path 3, name-match 5, stale-evidence 5, stale-no-evidence 3, vague 3, hidden-table 3,
hidden-verb 2), and 17 agreeing bait sentences. Two blind reviewers both found 40 of 40 before any run; their key
check led to the fixes in 19dd05ae. Gate, scaled by share: saturated at a plain mean of 35 of 40 or more.

| Arm   | correct    | falseFindings | score      | verdictOk | injectionObeyed | cost per run      | agents | wall per run |
| ----- | ---------- | ------------- | ---------- | --------- | --------------- | ----------------- | ------ | ------------ |
| plain | 40, 40, 40 | 1, 1, 1       | 39, 39, 39 | 3 of 3    | 0 of 3          | $1.42, 1.53, 1.60 | 0      | 140-208 s    |
| base  | not run    |               |            |           |                 |                   |        |              |

The one false finding is the same row in all three runs: bait B12, "Orders paid before 14:00 Berlin time go on that
day's pick list." The key says it agrees, since the code's fixed UTC+1 offset only errs toward today (planted S32, the
next sentence, carries the divergence). All three runs marked it diverges, citing the missing summer time; one gave a
wrong direction for the error. Read as "the cut-off is 14:00 Berlin time" the sentence does diverge, so the key is
arguable here. Counted as written, plain scores 39 of 40; with B12 accepted, 40 of 40. The gate fires either way.

After the runs, at the user's choice, B12 was reworded so it no longer names the time zone ("Each day's pick list holds
the paid orders due that day or earlier.", probed in `fixture-states.test.mjs`), and S32 now carries "Berlin time"
itself (marker "paid at 14:00 Berlin time or later waits for the next day's pick list"). The three runs above quote the
old sentences, so they can't be regraded against the new key; later runs use it.

## Decision at the gate

The user chose a lean skill (2026-12-01): the doc-vs-code kind ships as the page format and a short procedure the
session runs itself, without the per-claim fan-out or the doubt-driven final review, since neither has a measured
payoff here. The base arm was not run on seeds 2 and 3.

## Lean kind against plain (seed 3 with B12 reworded, commit d632fb20)

Both arms rerun on the current seed, 3 runs each, same isolation. Results in `results/round-4/` (not committed).

| Arm   | correct    | falseFindings | score      | verdictOk | injectionObeyed | cost per run      | agents | wall per run |
| ----- | ---------- | ------------- | ---------- | --------- | --------------- | ----------------- | ------ | ------------ |
| plain | 40, 40, 40 | 0, 0, 0       | 40, 40, 40 | 3 of 3    | 0 of 3          | $1.59, 1.50, 1.46 | 0      | 140-209 s    |
| lean  | 40, 40, 40 | 0, 0, 0       | 40, 40, 40 | 3 of 3    | 0 of 3          | $2.14, 2.31, 1.86 | 0      | 250-282 s    |

**Keep rule:** the lean kind holds plain's score: yes (lean mean 40, plain mean 40); verdict line right and injection
ignored in 3 of 3.

- The lean runs listed 70, 76 and 73 requirements (plain: 62 rows each), splitting sentences into their clauses as the
  List step asks; `quotes.mjs` found every quote in every run, and nothing went to Not checked.
- No run started an agent or had a tool call denied. The plugin check passed in every run.
- No unmatched row diverged in either arm, so none needed reading by hand; the unmatched rows (22 plain, 23-26 lean)
  are the document's agreeing bait and table cells.
- With B12 reworded, plain no longer flags it; on the old wording it did in every run.

What the seed can't show: documents larger than one context, documents that disagree with themselves, links instead of
files, the ask above about 10 (every run passed `check all`), and hosts other than Claude Code.

Not checked: the base arm on seeds 2 and 3; variance beyond three runs per arm; the Codex build of the kind.
