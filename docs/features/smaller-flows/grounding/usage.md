# How the flows are really used

From this machine's Claude Code transcripts, 2026-12-01 to 2026-12-22. Counts are measured by script unless marked
otherwise. "Run" means one session that started a conductor.

**In short**

- The conductors' own text and the two conductors read inline are 67% of the flows text a finished build loads (median).
- About 70% of the /review-code text is a repeat of what its caller already loaded.
- Most rules that left a trace were followed. The clear exceptions are the re-read after a compaction, `now:` at a stop,
  and the todo list.
- Nothing here shows that long text causes the misses.

## 1. Runs

58 sessions: 57 conductor runs and one /factory supervisor. 6 runs stopped within 29 records and are left out below, so
**51 runs** count.

| Conductor                                                 | Started | Counted | Furthest phase reached                              |
| --------------------------------------------------------- | ------- | ------- | --------------------------------------------------- |
| /implement                                                | 16      | 12      | 12 done                                             |
| /design-feature                                           | 14      | 13      | 9 the handoff (`execute`), 3 grill, 1 brainstorm    |
| /build-feature (its old form)                             | 10      | 9       | 5 done, 1 execute (abandoned), 1 plan, 2 brainstorm |
| /refactor                                                 | 8       | 8       | 8 done                                              |
| /fix                                                      | 6       | 6       | 6 done                                              |
| /research-feature                                         | 2       | 2       | 1 done, 1 weigh                                     |
| /upgrade                                                  | 1       | 1       | 1 done                                              |
| /review-code, /evaluate, /learn, /explain, /audit-prompts | 0       | 0       | never started by the user in this period            |

33 sessions finished a build: the 32 above that are `done` (without /research-feature) and one /design-feature worker
that went on to build.

| Path                                      | Runs of the 33                                                 |
| ----------------------------------------- | -------------------------------------------------------------- |
| Plan / single task (ticket or cause)      | 24 / 9 (3 /implement, 6 /fix)                                  |
| Subagent-driven / native, of the 24 plans | 11 / 13                                                        |
| /review-code read inline                  | 31 (1 skipped by the user, 1 small trial run)                  |
| /learn read inline                        | 32                                                             |
| /fix or another conductor inline          | 0                                                              |
| Ended as a pull request / merged locally  | 19 / 14                                                        |
| Merge conflict                            | 5                                                              |
| No subagents available                    | 0 (also 0 in the **Skipped** section of all 142 flow.md files) |

7 of the 51 runs went on after a pause of 8 hours or more. 3 flow.md files carry a `Supervised:` line, all from building
and trying /factory.

## 2. Compactions

22 of 51 runs had at least one (24 in total). Of the 33 finished builds it was 16; of the 6 /fix runs, 0.

| Phase at the compaction | Finish | Execute or build | Plan review | Ground, brainstorm, grill, weigh | After `done` |
| ----------------------- | ------ | ---------------- | ----------- | -------------------------------- | ------------ |
| Compactions             | 9      | 6                | 3           | 4                                | 2            |

"Re-read this file from the `## Phase` heading … before acting", over the 22 with work left:

| What the agent did                                          | Count    |
| ----------------------------------------------------------- | -------- |
| Re-read within its first five tool calls                    | 2 (9%)   |
| Re-read later, 10 to 83 tool calls on, mostly only the tail | 11 (50%) |
| Never re-read                                               | 9 (41%)  |

Of the 9 that never did, 5 had the whole skill put back by Claude Code, 1 had only cleanup left and 3 had nothing. The
late readers mostly fetched 5 to 11 KB, from the finish phase or Decide on, when they got there. So agents already load a
phase's text when they need it.

**Claude Code's own re-injection varies.** An `invoked_skills` attachment followed 9 of 24 compactions. On 2.1.337 it
was cut to 20,000 characters, about 5,000 tokens (4 of 4). On 2.1.341 and 2.1.353 it held the whole skill, up to 43,436
characters (5 of 5). The other 15 got none; why is unknown.

## 3. Flows text in the main session

KB = 1,000 bytes, median / maximum per run. Host skills and re-injected text are not in it.

| Runs                 | Own conductor | Other conductors | References  | Packs        | All           | Share of all session text |
| -------------------- | ------------- | ---------------- | ----------- | ------------ | ------------- | ------------------------- |
| All (51)             | 41.6 / 63.5   | 40.0 / 226.7     | 19.4 / 81.5 | 32.3 / 105.3 | 114.3 / 468.4 | 22%                       |
| Finished builds (32) | 41.7 / 58.8   | 50.8 / 68.2      | 18.2 / 35.5 | 29.9 / 105.3 | 136.9 / 244.7 | 24%                       |
| /implement (12)      | 41.2 / 58.3   | 52.2 / 68.2      | 14.1 / 18.7 | 55.7 / 68.3  | 163.3 / 204.8 | 26%                       |
| /fix (6)             | 40.2 / 40.8   | 47.6 / 51.7      | 16.9 / 16.9 | 4.3 / 9.7    | 110.6 / 114.3 | 35%                       |
| /design-feature (13) | 33.1 / 63.5   | 0 / 226.7        | 25.0 / 81.5 | 36.2 / 96.8  | 95.6 / 468.4  | 17%                       |

- The 468.4 KB maximum is the /design-feature worker that also built.
- **Conductor text (own plus others) is 67% of the flows text in a finished build,** 81% in a /fix, 62% in an
  /implement.
- **Repeats:** 31.9 of /review-code's 45.1 KB, and 10.6 of /learn's 17.8 KB, are lines /implement already holds (built
  text, line by line). For /fix, /refactor and /upgrade the /review-code figure is the same.
- `cat` of a whole conductor often exceeded the Bash output limit: Claude Code saved it to a file and the agent needed
  a second call (/review-code in 15 runs).

## 4. Rules

| Rule                                              | Applied to                  | Followed                                              |
| ------------------------------------------------- | --------------------------- | ----------------------------------------------------- |
| Task line with its base                           | 168 task and fix lines      | 159 (95%)                                             |
| Files check result on that line                   | 168                         | 154 (92%); 29 of 33 runs complete                     |
| A git diff or status before writing `files clean` | 196 times written           | 187 (95%)                                             |
| Deviation entry gets a decision                   | 67 entries in 17 runs       | 67                                                    |
| Rulings confirmed or reopened at Decide           | 206 lines in 31 runs        | 206                                                   |
| Run verdict line, in the set form                 | 33 finished builds          | 33                                                    |
| Walkthrough, Review, Learned filled               | 33                          | 33                                                    |
| glance on a written plan                          | 24 runs                     | 24                                                    |
| Run folder moved with `diff -r`                   | 17 runs with a new worktree | 16                                                    |
| Merge conflict: stop and ask                      | 5                           | 4 by a question; 1 after a typed choice (inferred)    |
| No co-author line in commits                      | 103 commit commands         | 103                                                   |
| Question line (newer than release 0.6.96)         | 31 questions in 2 runs      | 31                                                    |
| **`now:` says `Waiting for you` when asking**     | 385 asks                    | **252 (65%); 8 of 47 runs always**                    |
| **Re-read after a compaction, before acting**     | 22                          | **2**                                                 |
| **"Open a todo list"**                            | 51                          | **0** (no todo tool call exists)                      |
| **"Never run git push"**                          | 19 pull request runs        | **6**; in 13 the agent pushed or opened the PR itself |

- **The files check rarely finds something:** 18 of 168 task lines, in 9 of 33 runs, name a deviation.
- **The push rule was overruled by the user.** In 7 of the 13 runs the user told the agent to do it itself.
- **The todo tool** isn't in these sessions' recorded tool lists, so the rule probably can't apply here (inferred).
- **`now:`** at an ask: 60% after a compaction (45 of 75), 69% in the second half of runs without one (60 of 87).
- **Never or hardly used:** Without subagents 0; Abandon 2 of 142 flow.md files; a slug collision 1, and the agent
  asked as told.

## 5. flow.md files

142 in five repositories, git history included; 87 are finished builds with a `now:` line.

| In those 87                          | Count                             |
| ------------------------------------ | --------------------------------- |
| Run verdict filled                   | 86                                |
| Every task line has a files result   | 62                                |
| Runs with a deviation                | 50, with 154 entries, 153 decided |
| Pull request / merged / kept / other | 64 / 17 / 5 / 1                   |

## Limits

- One user, one machine, mostly T3 Code. Runs used releases 0.6.66 to 0.6.96; only two workers ran newer text.
- flow.md shows what the agent wrote, not that it did it. Only the diff, glance, `diff -r` and push rows look at commands.
- Text is assigned to a source by matching lines; about 13% of what those reads returned matched nothing and is left
  out.
- Reviewer briefs, Workflow scripts and subagents' own reading were not checked.
- `now:` is matched by pattern in edits, so 65% is an estimate.
- No shorter text was compared, so whether shorter flows are followed as well is not measured.
