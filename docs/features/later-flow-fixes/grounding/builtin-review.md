# Claude Code's built-in review as /review-code's correctness lens

Marks: [M] measured, [V] verified (file:line or page opened), [I] inferred, [A] assumed. Line numbers are at ca1ae8ad.

## Short answer

- The built-in ran in 1 of 55 reviews. In 21 of the 54 others, only the run's notes were in the way. In 28, real code
  was uncommitted, so allowing notes would not help those.
- The condition is stricter than Claude Code needs: the built-in never sees untracked files, so untracked notes are
  harmless. But new code files are invisible to it too, and that part of the condition is right.
- No run ever compared the built-in with the neutral brief. Nothing shows it finds more bugs than what runs today.
- Recommendation: drop it (iii) and add one line on removed behaviour to the brief. If you want it, use (iv), a snapshot
  range, and only after a trial against the brief. `docs/history.md:117` holds the opposite wish: use it inside builds.

## a. How often it ran

61 reports on all refs [M: `git log --all --name-status --diff-filter=AMR -- docs/audits`, last version of each read].
5 are doc audits and 1 is an ado-mcp review from before /review-code. That leaves 55.

| What the report states                                     | Reports |
| ---------------------------------------------------------- | ------- |
| Built-in ran (2026-11-03)                                  | 1       |
| Not run; only notes, audit file or GLOSSARY.md uncommitted | 21      |
| Not run; code, tests, skill text or READMEs uncommitted    | 28      |
| Not run; notes plus `.serena/` (2026-12-06, two reports)   | 2       |
| Not run; cause of the dirty tree not stated precisely      | 3       |

- The 21 [M]: 11-08; 11-09 http-runner, memory-dream-agent, research-claim-voting, shopping-search, upgrade; 11-13; 11-16
  change-map; 11-23; 11-27; 11-30; 12-01 evaluate-doc-vs-code, ship-binaries; 12-03 night-city; 12-16; 12-18
  audit-prompting, superpowers-follow-up (GLOSSARY.md); 12-19 tutor, bot-detection; 12-21 shared-theme; 12-22.
- The 3 unknown: 11-05 ("2 uncommitted docs"), 12-21 mutation-testing and faster-tests ("untracked files").
- 11-05, model-run-verdict (12-06) and faster-tests also had another base or two branches.
- 3 reports never name the brief that ran (11-10, 12-10, 12-22). I count them as "not run" [I].
- Many of the 28 are /fix, /upgrade and small builds, which commit at Decide [I].

## b. What 2.1.353 does

Read from strings in the program, decoded from its one- and two-byte string tables [M: Python over the binary]. The logic
is bytecode, so which model gets which prompt is not readable.

| Question              | Answer                                                                                                                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No target             | `git diff origin/HEAD...HEAD`, plus `git diff HEAD` when there are uncommitted changes [M]. A second variant uses `@{upstream}...HEAD` [M]; the docs name Opus 5 at medium and high for it, and it skips pushed commits [V: docs, code-review-local] |
| Branch or path target | "review that target instead". No diff command is prescribed [M]. Docs give `main...my-feature`, `HEAD~15..HEAD` and a path as targets [V]                                                                                                            |
| Uncommitted, tracked  | Included without a target ("the review often runs before the commit") [M, V]. With a branch target, unclear [I]                                                                                                                                      |
| Untracked files       | Never: the diff prompts don't mention them [M], docs say "tracked files" [V], and neither git command lists them [M: scratch repository]                                                                                                             |
| `high`                | 4 angles (3 correctness, 1 CLAUDE.md), up to 6 candidates each, merged, "no verify" [M]                                                                                                                                                              |
| Agents at `high`      | One. The angles run "in THIS context — do NOT spawn subagents" [M]. 2.1.274 made this the default for models without tuned settings [V: changelog]. Tuned models: not readable                                                                       |
| Second pass           | A prompt exists that sends the reviewer over the change once more [M]. From 2.1.348/2.1.352 it "looks for missed bugs" on Opus 5.5 and Fable [V: changelog]                                                                                          |
| Hidden findings       | Opus 5.5 or later and Fable hide nits and old bugs below `max`. A broken CLAUDE.md rule is a nit [V: docs]. `--include-nits` shows them                                                                                                              |
| Forked                | Yes, a background subagent with its own context. With `-p` and the Agent SDK the caller waits [V: docs, skills]                                                                                                                                      |

**Can a subagent call it?** Probably yes.

- Background subagents keep the Skill tool, and nesting goes three layers deep [V: docs, sub-agents].
- This task ran in a workflow subagent whose Skill list holds `code-review` [M]. I did not call it.
- 2.1.295 fixed forked skills whose result went to the main chat instead of the calling Workflow agent [V: changelog].
- No transcript on this machine shows a Skill call to `code-review` [M].
- For smaller-flows R4 the chain is main, review agent, built-in: two layers, within the limit [I].

**Only a live trial settles:** whether a review agent started with the Agent tool gets the result back in T3 Code; what
`high <branch>` really diffs on a dirty tree; whether it works in D14's case, an agent that can't start agents; and
whether it finds more than the brief.

## c. What each looks for, and the options

| Looks for                                                              | Built-in `high`               | Neutral brief + tail                |
| ---------------------------------------------------------------------- | ----------------------------- | ----------------------------------- |
| Wrong logic, limits, null, broken callers                              | yes                           | yes                                 |
| Each deleted line: is its guard still there                            | yes, an angle of its own      | not named                           |
| Races, growing memory, load                                            | barely                        | yes, **Scale**                      |
| Injection, secrets, data loss                                          | barely                        | yes, **Risk**                       |
| Swallowed errors, "a supported caller reaches it", paths not exercised | partly                        | yes (`lenses.md:32-36`)             |
| Broken CLAUDE.md rule                                                  | yes, but hidden by default    | yes (`lenses.md:37`), AGENTS.md too |
| New untracked code                                                     | no                            | yes                                 |
| Agents                                                                 | 2 (it, plus the extra checks) | 1                                   |

(Built-in: prompt text [M]. Brief: `ponytail-review/SKILL.md` sections 1-3 and `lenses.md:27-37` [V].)

**Finding counts.** Thin evidence.

- 2026-11-03, built-in: 29 candidates from all lenses, 22 confirmed, 3 plausible, 4 dropped. No row names its lens, so
  the built-in's share is unknown [V].
- The one trial behind the choice (`git show 26a21a4e:docs/features/flows-rework/code-review-eval.md`): 6 of 8 findings
  of the old /self-review, 3 new ones, 1 agent, about 70k tokens, 2 min 13 s. One diff, an older version, and not
  compared with the neutral brief [V].
- Neutral brief: only 6 reports tag correctness rows, 15 in all: 10 confirmed, 3 plausible, 2 reproduced but unlabelled.
  /tutor's lens raised 3 and one was dropped as already decided [M]. Several rows are shared with other lenses.

| Option                                | Gained                                                               | Lost or risked                                                                                                                |
| ------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| i. Allow it when only notes are dirty | Would have run in up to 21 of 54; no new code is missed              | Two paths stay; one more agent; the check must list which paths are notes                                                     |
| ii. Commit the notes first            | The same 21                                                          | Breaks "commit only when the user asks" (`run-rules.toml:60`); the notes change again right after; /fix still never qualifies |
| iii. Drop it, always the brief        | One path, less text; new files covered; no tracking of a moving tool | Anthropic's own prompt, and its removed-behaviour angle unless one line is added                                              |
| iv. Give it a range or path           | A snapshot commit covers all 54, new files included                  | Needs a script step and a live trial; the brief's extra agent stays                                                           |

- For (iv), a path target does not promise untracked files [I]. A snapshot does: stage into a temporary index, then
  `git write-tree` and `git commit-tree`, then pass `<merge-base>...<sha>`. In a scratch repository the range held the
  edited, committed and new files, left the notes out, and changed neither branch nor index [M].
- `git add -N` is no way out: it breaks `git stash create` (`docs/history.md:112`) [V].
- The built-in moves fast: 27 changelog lines on `/code-review` after 2.1.317, the version the design read [M].

## d. Why the condition exists

- 2026-11-03: you picked the built-in after the trial above. Task 9's ruling already said it "sees committed work only",
  with the extra-checks agent covering the rest (`26a21a4e:docs/features/flows-rework/flow.md:241`) [V].
- The same day, finding 4 (high, confirmed) called that scope wrong for `all`, another base and uncommitted code. The
  recommended fix, a clean tree or the neutral brief, was picked and is the text we have [V].
- All of it landed in 26a21a4e (#114, 2026-11-06), lines unchanged since [M: `git blame`]. No ADR covers it [M: grep].
- "Nothing untracked" was written for code. Nobody discussed the run's own notes [I].

## Where the text lives after smaller-flows

Its plan moves the review paragraphs out of `claude-code.md` into a token only the review uses (`claude-code.ts:51`), read
through `review-code/references/lenses.md`; the review runs as an agent (R4) [V: its plan.md]. For (iii), delete that
token's correctness paragraph, `lenses.md:22` and half of `:27-30`, `code-review` in `claude-code.ts:54`,
`docs/components/flows.md:45-47` and `docs/history.md:117`; `flows-uses.mjs` rewrites the README tree. For (iv), the
snapshot fits its `run.mjs`.

## Not checked

The model-to-prompt mapping, `security-review`'s scope, session transcripts of the old reviews, and any live run.
