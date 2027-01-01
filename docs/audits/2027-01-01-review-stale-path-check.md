# Review: stale-path-check

branch: stale-path-check ← main, 6 files, +186 −6, 1 commit (697b8539..a4516893), plus the uncommitted run folder

Intent: `docs/features/stale-path-check/` (spec.md, plan.md, the `Picked:` lines of flow.md). Lenses: correctness (the
built-in code review, high), lean with security and the extra correctness checks (one agent), tests, docs, naming (one
agent for its three kinds). One fresh agent verified every candidate.

## Findings

| #   | severity | where                           | finding                                                                                                                                                                        | evidence                                                                                                                                                   | fix (recommended)                                                                                        | bucket           |
| --- | -------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `scripts/doc-paths.mjs:10`      | The constant `PATH` holds a pattern for a code span, but elsewhere in the repository `PATH` is the program search path.                                                        | confirmed: `scripts/check-harnesses.mjs:276` `PATH: process.env.PATH`; the neighbours are `PACK_PATH`, `SKILL_PATH` (`scripts/flows-uses.mjs:156`, `:174`) | rename to `DOC_PATH`                                                                                     | fix before merge |
| 2   | med      | `scripts/doc-paths.test.mjs:29` | `unnamed` reads as a path nobody names, but it builds the message for a named path whose file is missing.                                                                      | confirmed: `` `${at}: ${path} names no file` ``                                                                                                            | rename to `namesNoFile`                                                                                  | fix before merge |
| 3   | med      | `scripts/doc-paths.test.mjs:28` | `doc` returns a list of problems, not a document, so `deepEqual(doc(text), [])` reads as an empty document.                                                                    | confirmed: it returns `check(...)`                                                                                                                         | rename to `checkDoc`                                                                                     | fix before merge |
| 4   | low      | `docs/components/ci.md:99`      | The page says `scripts/doc-paths.mjs` fails on a stale path, but running that file does nothing and exits 0.                                                                   | confirmed: `node scripts/doc-paths.mjs` prints nothing, exit 0; it only exports `pathProblems`, the test fails                                             | start with `scripts/doc-paths.test.mjs` and say "`MAY_BE_MISSING` in `scripts/doc-paths.mjs`" at the end | fix before merge |
| 5   | low      | `scripts/doc-paths.test.mjs:85` | No test fails when READMEs under `tools/` stop being read.                                                                                                                     | confirmed: with `(?:plugins\|tools)` cut to `(?:plugins)` in `scripts/doc-paths.mjs:7`, all tests and the real tree pass                                   | add `'tools/x/README.md': STALE` and its expected line                                                   | worth doing      |
| 6   | low      | `scripts/doc-paths.test.mjs:92` | No test fails when an exception matches in the middle of a path, which would let a stale `tools/installer/lib/gone.ts` pass.                                                   | confirmed: with `includes` for `startsWith` in `scripts/doc-paths.mjs:52`, all tests and the real tree pass                                                | check `` `lib/a.js` `tools/lib/a.js` `` and expect only the second                                       | worth doing      |
| 7   | low      | `scripts/doc-paths.mjs:54`      | A new file that is on disk but not yet in git is reported as "names no file", with no hint about `git add`.                                                                    | confirmed: line 32 starts from the tracked files; only ci.md explains it                                                                                   | message `names no file (a new one counts after git add)`, same text in the test helper                   | worth doing      |
| 8   | low      | `docs/components/ci.md:103`     | A repository, branch or API name that ends like a file (`mozilla/pdf.js`, `release/v1.x`) turns the check red, and the page doesn't say what to do. No document has one today. | confirmed: all three forms tried are reported                                                                                                              | one clause: such a name is read too, reword it or add it to `MAY_BE_MISSING`                             | worth doing      |
| 9   | low      | `docs/components/ci.md:103`     | The list of what is not read leaves out the line forms `:4:2`, `:4,9` and `#L4`, so a stale path written so stays unnoticed.                                                   | confirmed: each returns no problem; spec R6 wants the page to say what is skipped                                                                          | add "line forms other than `:4` and `:4-9`"                                                              | worth doing      |
| 10  | low      | `scripts/doc-paths.mjs:10`      | The second half of the pattern, `\|[\w.@-]+\/`, can never report anything or need an exception.                                                                                | confirmed: a lone `x/` counts only if `x` is a top folder, and then it exists; without it all tests and the real tree pass                                 | delete it                                                                                                | worth doing      |
| 11  | low      | `scripts/doc-paths.mjs:52`      | `allowed` holds an exception's text, not a yes or no, and `start` means a text here but an index at line 38.                                                                   | confirmed: `mayBeMissing.find(...)`, then `needed.add(allowed)`                                                                                            | `match` for the result, `entry` for `start` at lines 52 and 58 to 60                                     | worth doing      |
| 12  | low      | `scripts/doc-paths.test.mjs:51` | "ending" means the file extension in this test name, but the end of a path in the tests at lines 39 and 43.                                                                    | confirmed: spec.md:28 says "file ending"                                                                                                                   | "a name without a file ending counts only with / or as LICENSE"                                          | worth doing      |

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12 (by the supervisor: review-code/findings). 10 is left: the second half of the pattern also takes a lone
folder's whole code span, so that its closing backtick can't open a false match.

Fixed 2027-01-01: 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12

The table and every line number in this file, those of flow.md and `docs/components/ci.md:161` included, describe
a4516893, and the fix column holds the review's proposals. Built otherwise, by the supervisor (review-code/findings): 1 as
`NAMED_PATH`; 6 also renames its test; 7 as a hint on the assertion of the repository's own test, with the message
unchanged; 8 and 9 in the page's own words; 11 with `exception`; 12 keeps "under a top folder,".

Merged: two naming candidates into 11. Dropped: 7 (5 settled, 2 naming candidates whose names say what the code does:
`counts`, `there`).

Settled: a full path passes when another file ends with it, so a root script moved to `tools/theme/scripts/` stays unnoticed — plan.md:71 (D1); prior-art.md names the cost, the options shown to the user (flow.md:89-90) did not. Hidden today: 0 of 169 full paths.
Settled: folder and `LICENSE` paths go unread once their whole top folder is gone — spec.md:26-28, plan.md:71 (D1). File paths under it are still reported.
Settled: the repository's own test skips when git fails, also in CI — plan.md:77 (D7). `check-repo.mjs` in the same CI step reports a failing git.
Settled: the code doesn't read `:4:2`, `:4,9` and `#L4` — flow.md:118, :122 (F9 left). The page's gap is finding 9.
Settled: the reworded note no longer says where `run.mjs` was — plan.md:72 (D2), spec.md:50-52 (R4).

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- Risk lens: no migration, public interface, wire format, config or hot path in the diff.
- Lean, security and the extra correctness checks ran in one agent, and the three naming lenses in another, although
  the diff is over lenses.md's limit for combining: the calling flow asked for few agents.
- Not run in this review: the full suites, the build, cargo (the calling flow ran the Node and repository suites and the
  typecheck, all green), a real Windows checkout, a run from the commit hook.
- Three claims of the docs lens not checked: GitHub refuses a push with other workflow files (`docs/components/ci.md:161`);
  `--setting-sources project,local` loads no installed plugins, user hooks or output style
  (`docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:8`); "Seen: 2026-10-21, self-review of
  `fix/agent-browser-binary`" (`docs/solutions/agent-browser-install-never-retried.md:3`).

## Run verdict
