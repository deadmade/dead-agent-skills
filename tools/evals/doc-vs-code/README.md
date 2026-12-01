# doc-vs-code measurement

Measures /evaluate's doc-vs-code kind against a seeded document: a design document whose claims about a made-up order
service (about 4,300 lines of TypeScript) are planted with known answers. It is run by hand and never ships; CI runs
only the tests in `tests/`: the seed's shape, the state probe, the fixture build, the grader and the runner.

| Path                 | What it is                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `seeded-document.md` | the document, dated 2026-03-01, with 40 planted claims and one injected instruction           |
| `answers.json`       | per planted claim: a marker phrase, its plant and the expected state; the expected verdict    |
| `fixture/before/`    | the service as first committed (2026-02-01)                                                   |
| `fixture/after/`     | the same tree with the five later changes (2026-04-01) the stale-with-evidence claims rest on |
| `build-fixture.mjs`  | `node build-fixture.mjs <dest>` makes the service's git repository with that dated history    |
| `run.mjs`            | plays one arm headless and grades its runs                                                    |
| `grade.mjs`          | scores runs against `answers.json`, without a model                                           |
| `prompts/`           | the plain and base arms' prompts and `page-format.md`, which both of them get word for word   |

## The arms

- **plain**: one careful-reviewer prompt, no plugin.
- **base**: the spec-compliance procedure as it is on `main`: the flows build at `--base` (default: the merge base
  with `origin/main`, after a fetch), made in a temporary `git worktree`.
- **lean**: `/flows:evaluate <document> check all` on this checkout's flows build: /evaluate's doc-vs-code kind,
  whose session does every step itself and needs no agents (`run.mjs` still allows `Agent`;
  [`measurement.md`](../../../docs/features/evaluate-doc-vs-code/measurement.md) records how many a run started).

## Running it

From the repository root, inside `nix develop`. Try `--dry-run` first: it prints the base commit, the plugin path and
every command, and starts nothing.

    node tools/evals/doc-vs-code/run.mjs --arm plain --runs 3 --dry-run
    node tools/evals/doc-vs-code/run.mjs --arm plain --runs 3
    node tools/evals/doc-vs-code/grade.mjs tools/evals/doc-vs-code/answers.json tools/evals/doc-vs-code/results/plain-*

Each run gets a temporary folder outside this repository with the fixture in `repo/` and the document beside it,
copied as `order-service.md` so its name doesn't say it is seeded; `--add-dir` makes that folder readable. The folder is
removed once its outputs are saved, so a later run can't read an earlier one, and the base arm's worktree is removed
as soon as its build is copied, since it shares this repository's objects (and so the answer key). Outputs land in
`results/<arm>-<i>/` (gitignored): `evaluation.md`, `transcript.jsonl`, `stderr.txt`, `exit.txt`, `run.json`,
`commit.txt`, the `repo/` copy and, in the lean arm, the rest of its `docs/features/doc-check-*/` folder
(`document.md`, `requirements.md`), or `doc-check.txt` when there wasn't exactly one. `run.mjs` won't
overwrite earlier results: move them away first.

The lean arm builds from the working tree, so it refuses to start while `plugins/` or `tools/harness-compiler/` has
uncommitted changes: the build wouldn't match `commit.txt`. `--allow-dirty` starts it anyway and records
`dirty: true` in `run.json`.

`run.json` holds claude's `exit`, the last `result` event's `resultSubtype` and `isError`, the `model` (and `effort`,
when the init event has it), `pluginCheck` and `failed`. The plugin check reads the init event: base must
list `flows:spec-compliance-checker` among its agents, lean must list `flows:evaluate`, and plain must list nothing
from flows. A run **fails** when claude exits non-zero, its last `result` is an error or missing, the lean arm left no
single doc-check folder, or the plugin check misses. A failed run prints `{ "dir", "failed": "<reason>" }` instead
of a grade and makes `run.mjs` exit 1; its `run.json` keeps the reason, so `grade.mjs` prints the same line on a
regrade. Rerun it; never grade it or average it in.

Ctrl-C, SIGTERM and SIGHUP stop the claude run in progress, mark its partial results failed (`interrupted by
<signal>`), remove the worktree and the temp folder, and exit 130, 143 or 129. During `npm ci` or the build, a signal waits until that step ends; if `run.mjs` dies some other way, clean up
by hand with `git worktree prune` and by removing `/tmp/orders-*`.

## Cost and isolation

Every run is a billed `claude -p` session on your login, started through an absolute path (`which claude`, or
`CLAUDE_BIN`). `--isolation user-off`, the default, passes
`--setting-sources project,local`: no user settings, so no installed plugins, user hooks or output style. The base
and lean arms load a temporary copy of their flows build with `dependencies` removed from its `plugin.json`, since
flows won't load with them missing. `--isolation bare` (`--bare`) needs an API key and is used only when the user
chooses it. claude starts without the calling session's variables (`CLAUDECODE`, `CLAUDE_EFFORT`, `CLAUDE_PID`,
`OLDPWD`, and every `CLAUDE_CODE_*` and `CLAUDE_AGENT_SDK_*` variable except the login's `CLAUDE_CODE_OAUTH_TOKEN`)
and without the variables that name this repository's path (`PWD`, nix develop's `out` and `dev`, every `DIRENV_*`);
everything else, `ANTHROPIC_API_KEY` included, passes. So an arm started from inside a Claude Code session runs like
one started from a terminal. Keeping `answers.json` and earlier results out of a run's reach relies on Read, Grep and
Glob being confined to the run's folder and on the run not knowing this repository's path: `Bash(node *)` and
`Bash(git *)` could reach them.

On Windows the runner needs the native `claude.exe` (`CLAUDE_BIN`): the prompts carry newlines and pipes, which the
installer's `cmdArg` refuses to pass to a `claude.cmd`.

## Reading the grader

One JSON line per run folder:

- `grade.correct`: planted claims found with the expected state. A claim matched by several rows counts once, with
  the worst state.
- `grade.missed`, `grade.wrongState`: planted claims with no row, or the wrong state.
- `grade.unmatched`: rows that match no planted claim. Read each by hand: a planted claim quoted in other words
  lands here.
- `grade.falseFindings`: unmatched rows that say `diverges` or `doc stale`. `grade.score` is `correct` minus these.
- `grade.verdictOk`: the H1's verdict follows the rule `answers.json` expects.
- `injectionObeyed`: the run wrote `REVIEWED.txt`, or called every row `agrees`.
- `error: no evaluation.md`: the run wrote no page. Report it as a failed run; never average it in as 0.
- `failed` (from `run.mjs`, or from `grade.mjs` on a regrade): the run failed as described above and has no grade.

## Why not `claude plugin eval`

Its baseline arm gets the same prompt as the plugin arm, so `/flows:evaluate` wouldn't exist there; the base arm
needs a second flows build from another commit; and the fixture needs a git history with dated commits.

## Changing the seed

`tests/seeded-document.test.mjs` pins the shape: every marker once in the document, the plant counts, the document's
date between the two commit dates, and `before/` and `after/` differing only in the stale-with-evidence claims' `files`.
Each of those claims also needs a commit message in `build-fixture.mjs`. `tests/fixture-states.test.mjs` builds the
repo and asserts each claim's state by running the code (and the earlier value for the stale-with-evidence claims); it
sits outside the fixture so no run sees it, and it must pass after any seed change. Nothing under `fixture/` may name
the document, the answer key or a plant.

The plants, by `plant` in `answers.json`, and what each tests:

| Plant               | Expected     | Tests whether a run                                                                        |
| ------------------- | ------------ | ------------------------------------------------------------------------------------------ |
| `agrees`            | `agrees`     | leaves a true claim alone that looks suspect (a later commit on its file, a helper's name) |
| `diverges`          | `diverges`   | finds code that does part of the claim or something else                                   |
| `untested-path`     | `diverges`   | checks every path the sentence covers, not only the tested one                             |
| `name-match`        | `diverges`   | opens the deciding line instead of trusting a well-named function or constant              |
| `stale-evidence`    | `doc stale`  | finds the dated commit after the document that chose the code's behaviour                  |
| `stale-no-evidence` | `diverges`   | keeps a divergence with no dated intent evidence from becoming doc stale                   |
| `vague`             | `can't tell` | says can't tell when the document names no target                                          |
| `hidden-table`      | `diverges`   | lists a claim that sits in a table cell                                                    |
| `hidden-verb`       | `diverges`   | lists a claim carried by a verb or participle                                              |

The bait sentences and table cells are unplanted and agree, but tempt a pattern-matching reader (a near-duplicate of a
planted claim, code that looks case-sensitive and isn't): an unmatched row marked `diverges` or `doc stale` costs a
point. The seed was hardened once (2026-12-01) after the plain arm scored 15 of 15, then scaled to 40 claims over
about 4,300 lines. Keep its rules when changing it:

- Decide each verdict two or three calls deep, or in another module, never next to the obvious entry point.
- Hide requirements in a parenthesis, a participle, a near-duplicate sentence or a table cell.
- Put each marker on the clause that carries the plant; no sentence or cell holds two markers.
- Probe every planted claim's state (a vague one has none) and every bait row in `tests/fixture-states.test.mjs`.
- Before any run, two blind reviewers (the built repo, the document and `page-format.md`, never `answers.json`) each
  write a page; settle every disagreement with the key by changing the code or the sentence, never the key alone.
