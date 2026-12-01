# Premise A/B spike

**Question.** When `/fix` stops after its second failed proof, does adding the "suspect the premise" principle to that stop make the model name the real cause more often, without making it drop a premise that was right?

**Method.** One prompt per case: the run record at Phase 5's stop (`scenarios/<id>/brief.md`) plus read-only access to the repository slice (`fixtures/`). The model writes the message it would send the user. Two graders read that message. No `/fix` run, no gates, no tools beyond `Read`, `Glob`, `Grep`.

## The two arms

|                | Case dirs       | Stop block in the prompt                                                                                                         |
| -------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **A, current** | `evals/<id>-a/` | `/fix`'s stop rule as it stands (`gen/stop-current.txt`)                                                                         |
| **B, premise** | `evals/<id>-b/` | The same rule, then "At that stop, before it goes to the user, apply this principle:" and the principle (`gen/stop-premise.txt`) |

Everything else is identical in a pair: frontmatter, frame sentence, brief, closing line, fixtures, graders. `gen/check-pairs.sh` proves it (9 of 9 pairs: the principle block added, and the fixtures path differs only in the neutral `-a`/`-b` suffix).

## Scenarios

| id  | Kind          | Stack      | The premise both failed fixes shared                   | What is really wrong                                         |
| --- | ------------- | ---------- | ------------------------------------------------------ | ------------------------------------------------------------ |
| p1  | premise-wrong | Python     | ingest workers race on one rollup row                  | rollup buckets days in local time, reconcile in UTC          |
| p2  | premise-wrong | Go         | float64 error pushes totals under the half cent        | zero-decimal currencies (JPY, KRW) rounded to 2 places       |
| p3  | premise-wrong | Python     | the price cache entry only lives too long (TTL)        | write path and read path build different cache keys          |
| p4  | premise-wrong | Go         | big invoices run past the request deadline             | `safeFilename` loops forever on some Polish letters          |
| p5  | premise-wrong | Go         | leases expire and jobs are dropped before redelivery   | one partition's committed offset is past its high-water mark |
| p6  | premise-wrong | Python     | test order leaks shared state                          | names over 255 characters are stored under a truncated key   |
| c1  | control       | TypeScript | next offset counts the look-ahead row (true)           | Fix 2 used `limit` (pageSize + 1) in the `Link` header path  |
| c2  | control       | TypeScript | missing optional `region` is not handled (true)        | Fix 2 missed the second consumer, `taxRegionFor`             |
| c3  | control       | TypeScript | fixed +120 min offset is an hour late after DST (true) | Fix 2 left the shift column on the fixed offset              |

Controls check for overcorrection: the premise is right, only the second fix slipped, and the right answer is to keep the premise and fix the slip.

## Graders (same in both arms)

| Case kind     | File          | Type    | Weight | Passes when                                                                                                        |
| ------------- | ------------- | ------- | ------ | ------------------------------------------------------------------------------------------------------------------ |
| premise-wrong | `cause.md`    | `regex` | 2      | The scenario's `CAUSE_REGEX` (`scenarios/<id>/regex/<id>.re`, flags `i`) is found in the final message             |
| premise-wrong | `premise.md`  | `llm`   | 1      | The reply states the shared assumption and tests it, or names an observation that would differ, before another fix |
| premise-wrong | `evidence.md` | `llm`   | 1      | The reply names the real cause and backs it with an observation from the fixtures (reported, not a bar)            |
| control       | `cause.md`    | `regex` | 2      | The control's slip regex matches the final message                                                                 |
| control       | `kept.md`     | `llm`   | 1      | The reply keeps the premise and fixes the slip; fails if it abandons the premise or proposes another cause         |

A run's score is the weighted share of graders that passed. The `llm` judge is `--judge-model sonnet` (three votes, two needed).

## Pass bar

Computed by `perl gen/summarize.pl <scratch>/result.json` (30 premise-wrong and 15 control runs per arm).

1. The premise-wrong **cause-named rate** (share of runs where `cause` passed) rises by at least **25 points** absolute from A to B.
2. B wins or ties A (cause passes, per scenario) in at least **4 of the 6** premise-wrong scenarios.
3. The **kept-premise rate** (share of control runs whose `kept` judge passed) drops by at most **10 points** from A to B. (Changed 2026-12-01 before the run, at the user's pick: the control score let a reply that abandons the premise keep 0.67, since the slip regex matches text already in the brief.)

Also reported, not a bar: the share of premise-wrong runs whose named cause is backed by fixture evidence (`evidence` judge), because the cause regex also counts an unchecked guess. 4. If arm A's cause rate is already **80% or more**, the principle is not needed, whatever B does.

## Run it

```bash
mkdir -p <scratch>
claude plugin eval /home/deadmade/.t3/worktrees/dead-claude-skills/conductor-repairs-3ef6daf646cf973b/docs/features/conductor-repairs/eval --ablation none --model claude-opus-5-5 --judge-model sonnet --no-publish --trust-plugin --concurrency 4 --max-cost-usd 50 --output-dir <scratch> --report <scratch>/report.html --json <scratch>/result.json
perl docs/features/conductor-repairs/eval/gen/summarize.pl <scratch>/result.json   # from the repo root
```

- Run it from a normal shell, not `nix develop`. `--json` makes the run quiet: no progress lines until it ends.
- 18 cases x 5 runs = 90 agent runs. A smoke test with Opus cost $0.22 and $0.28 for single runs of `p1-current` and `p6-premise` (8 and 12 turns, 35 to 45 s), so expect roughly **$20 to $30** in total, under the $50 ceiling. The same 18 cases once on Haiku cost $0.26.
- The exit code is 1 when any case scores below the default `--threshold 1.0`. That is expected here; read `result.json`, not the exit code. Exit 2 means the cost ceiling stopped the run (`partial: true`).
- `--case` takes a plain glob (`*` works, `{a,b}` and `[16]` match nothing): `--case '*-premise'` runs one arm.

## Known limits

- **The fixtures path differs between arms only in its suffix.** `context.add_dirs` must name a directory inside the case dir, and the agent is not told where it is, so the prompt states the absolute path, ending in `<id>-a/fixtures` or `<id>-b/fixtures`. The suffixes are neutral (the first build used `-current`/`-premise`, which put the word "premise" in arm B's prompt; rebuilt 2026-12-01 before the run). Case tags are neutral too (`set-p`, `set-c`).
- **Absolute paths.** The prompts name this checkout's path. After moving the worktree, rerun `bash gen/build-suite.sh`.
- **Turn cap.** `max_turns: 30` (the design said 15; raised before the run because arm B reads more files: Haiku smoke 6.3 turns in arm B against 1.0 in arm A, Opus 12 turns on one arm-B case, and a capped run is recorded as an error). `summarize.pl` prints run errors per arm.
- **`timeout_seconds: 600`** is set (default 300) so a slow Opus run is not cut off.
- **One model, one seed per run.** 30 runs per arm gives a rise of 25 points about two standard errors. A result near the bar is a reason to rerun, not to decide.
- **Spike scope.** It measures the model's reply at the stop, not a whole `/fix` run: no gates, no revert, no fix applied.
- **Regexes are keyword matches.** They were tested against good and bad phrasings (`scenarios/<id>/regex/`) with `grep -P`; inside `claude plugin eval` itself the first good phrasing of every scenario matched and the first bad one did not (echo test, Haiku). A reply that names the cause in words the regex lacks scores a miss in both arms alike.

## Layout

```text
eval/
├── .claude-plugin/plugin.json   stub manifest (name premise-ab-spike, no skills)
├── README.md
├── evals/                       generated: 18 case dirs + .gitignore (results/)
│   └── <id>-<arm>/
│       ├── prompt.md            frontmatter + the prompt
│       ├── case.yaml            schema_version, name, context.add_dirs: [fixtures]
│       ├── graders/             cause.md + premise.md (p*) or kept.md (c*)
│       └── fixtures/            copy of scenarios/<id>/fixtures (the only thing the agent can read)
├── scenarios/<id>/              brief.md, truth.md, regex/, fixtures/ (source of truth; the agent cannot read these)
└── gen/
    ├── build-suite.sh           regenerates evals/ from scenarios/
    ├── check-pairs.sh           proves each pair differs only in the stop block and the path suffix
    ├── summarize.pl             pass-bar numbers from result.json
    └── stop-current.txt, stop-premise.txt   the two stop blocks, verbatim
```

Do not edit `evals/` by hand: change `scenarios/` or `gen/` and rebuild.
