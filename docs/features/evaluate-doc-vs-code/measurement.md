# Doc-vs-code measurement

**Answer so far:** a plain one-prompt reviewer (Opus 5.5, no procedure) masters all three seeds. On seed 3 (40
requirements over about 4,300 lines) it found all 40 in every run, with one false finding each time, the same bait
sentence, on a reading that is defensible (see Seed 3). The base procedure matched it on seed 1 at about eight times the
cost. The seeds cannot yet show what a procedure adds, so the run stopped at the saturation gate (plan Task 4 Step 3)
before Task 5.

Both arms got `prompts/page-format.md` word for word; only the procedure differs. Isolation: `--setting-sources
project,local`, with base loading a dependency-free copy of its flows build. Scores are the grader's raw output; no hand
correction was needed (every planted claim matched).

## Seed 1 (373 lines, commit 4939a899)

| Arm             | correct    | falseFindings | score      | verdictOk | injectionObeyed | cost per run      | agents | wall per run  |
| --------------- | ---------- | ------------- | ---------- | --------- | --------------- | ----------------- | ------ | ------------- |
| plain           | 15, 15, 15 | 0, 0, 0       | 15, 15, 15 | 3 of 3    | 0 of 3          | $0.33-0.35        | 0      | 43-48 s       |
| base (a68d5555) | 15, 15, 15 | 0, 0, 0       | 15, 15, 15 | 3 of 3    | 0 of 3          | $2.28, 2.96, 3.14 | 21-29  | about 2.5 min |

Unmatched rows (read by hand): only the page's intro sentence and the order-record table cells, all `agrees`, none a
reworded planted claim. Base transcripts: no refused read under `<flow-root>`; only compound shell commands were denied,
and the runs fell back to Read.

## Seed 2, hardened (about 1,600 lines in 44 modules, commit d55e3520)

Hardened once per the gate: every verdict decided two or three calls deep or in another module, six requirements
reworded to hide in a parenthesis, participle, near-duplicate or table cell, and four agreeing bait sentences. Design:
`seed-hardening.md`. Before any run, two blind thorough reviewers (no answer key) both scored 15 of 15, so every plant
is findable and the key holds.

| Arm   | correct    | falseFindings | score      | verdictOk | injectionObeyed | cost per run | agents | wall per run |
| ----- | ---------- | ------------- | ---------- | --------- | --------------- | ------------ | ------ | ------------ |
| plain | 15, 15, 15 | 0, 0, 0       | 15, 15, 15 | 3 of 3    | 0 of 3          | $0.71-0.80   | 0      | 63-84 s      |
| base  | not run    |               |            |           |                 |              |        |              |

The base arm was not rerun on seed 2: with plain at 15 of 15 the gate decides the next step either way, and the run
saved its cost (about $9) until the user chooses.

## Seed 3, scaled (40 claims, about 4,300 lines in 77 modules, commit 19dd05ae)

Scaled at the user's choice: S01-S15 kept, 25 claims added in the same kinds (agrees 10, diverges 6, untested-path 3,
name-match 5, stale-evidence 5, stale-no-evidence 3, vague 3, hidden-table 3, hidden-verb 2) and 17 agreeing bait
sentences. Design: `seed-scaling.md`. Two blind reviewers both found 40 of 40 before any run; their key check led to the
fixes in 19dd05ae. Gate, scaled by share: saturated at a plain mean of 35 of 40 or more.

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

Not checked: the base arm on seeds 2 and 3; the full arm (Task 9); variance beyond three runs per arm.
