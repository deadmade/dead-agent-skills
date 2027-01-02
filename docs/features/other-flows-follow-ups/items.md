# other-flows-follow-ups: the parked items

The parked follow-ups of /factory, /tidy, /learn, /research-feature and /tutor, with the tutor leak test.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. ft-3a

- **What:** The starting stop table lets the supervisor pass /implement's gate only when the ticket or plan is 'unchanged'. That also fails when the change is one the user asked for, so the question goes back to the user for nothing.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, tiny; **choice open**
- **Seen:** plugins/flows/skills/factory/references/stop-table.md:60 and docs/stop-table.md:60, identical: `| implement/gate-1 | check | the ticket or plan is the one the user named, unchanged, and its files fit it; a plan's method is subagent-driven |`.
- **Files:** `plugins/flows/skills/factory/references/stop-table.md`, `docs/stop-table.md`
- **Note:** Files stand, but the planner must know: both tables say 'Only the user changes a line' (line 4-5 of each), AGENTS.md says the same of docs/stop-table.md, and plugins/flows/skills/factory/SKILL.md:106-107 makes a change to any line the user's own decision. The new wording widens what a supervisor may pass without the user, so an agent can only draft it; the user approves the exact sentence for both files. No test pins a rule's text (scripts/factory.test.mjs:52-88 checks shape and which stops stay `user`), so nothing else changes.

## 2. ft-3b

- **What:** The starting stop table's rule for plan-review findings in /design-feature only covers a finding that corrects a fact about the code. It has no rule for a finding the worker wants to decline, so the supervisor cannot tell whether it may answer.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, tiny; **choice open**
- **Seen:** plugins/flows/skills/factory/references/stop-table.md:56 and docs/stop-table.md:56, identical: `| design-feature/findings | check | the finding corrects a fact about the code, and what users get stays the same |`. No other `design-feature/` line covers a declined finding (lines 49-57).
- **Files:** `plugins/flows/skills/factory/references/stop-table.md`, `docs/stop-table.md`
- **Note:** As ft-3a: only the user changes a line of either table, so the choice (the supervisor may decline under a stated check, or a declined finding is the user's, perhaps as a line of its own) and its wording go to the user. A new stop name must match `^[a-z-]+/[a-z0-9-]+$` and be unique (scripts/factory.test.mjs:52-64).

## 3. ft-3c

- **What:** The starting stop table tells the supervisor to have every confirmed review finding fixed, also when the fix would change a text the user already approved (a spec, a plan, an approved sentence).
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, tiny; **choice open**
- **Seen:** plugins/flows/skills/factory/references/stop-table.md:30 and docs/stop-table.md:30, identical: `| review-code/findings | check | fix each finding you can confirm in the code; the rest go into the pull request |`.
- **Files:** `plugins/flows/skills/factory/references/stop-table.md`, `docs/stop-table.md`
- **Note:** As ft-3a: only the user changes a line of either table; an agent drafts, the user approves the sentence for both files. The likely wording is an exception ('unless the fix changes a text the user approved: then the user'), which sends more to the user, not less.

## 4. ft-4

- **What:** /factory's batch record never notes that a task has ended. Whether a task is unfinished is read from its flow.md in the worker's checkout, so once that checkout is removed a resume takes old records for unfinished tasks.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, small
- **Seen:** plugins/flows/skills/factory/SKILL.md:113-118: the record holds the table path, the tasks, 'per task: its worker, checkout, command and branch' and the answers; 'Where a run stands comes from its flow.md, never from the batch record.' Resume (:152-154) reads 'every batch record that has an unfinished task, and each such task's flow.md'. No line writes an end into the record; Finish (:120-136) writes nothing to it.
- **Files:** `plugins/flows/skills/factory/SKILL.md`, `scripts/factory.test.mjs`, `GLOSSARY.md`, `docs/components/flows.md`
- **Note:** Smallest form: Finish and Blocked write 'ended <date>: <how>' on the task's line, and Resume skips tasks that have it; the sentence at :118 needs an exception for that one fact. GLOSSARY.md:277-279 defines what the batch record holds. Pin the new string in scripts/factory.test.mjs (it pins the others). Run `npm run scan-skills` after a skill change.

## 5. ft-5

- **What:** When a /factory task was research and ends with the approved report, no pull request is opened and the supervisor is not told to say where the report is (it sits committed on the worker's branch in the worker's checkout).
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/factory/SKILL.md:124-125: 'Research: the user approves the report. Then `research-feature/next` says whether the same worker goes on with `/design-feature <report>` or the task ends here, without a pull request.' and :134 'Any other `phase: done`: tell the user how it ended.' Neither names the report's path, branch or commit. The report is `docs/features/<slug>/research.md`, committed in the worker's checkout (plugins/flows/skills/research-feature/SKILL.md:101, :124-126).
- **Files:** `plugins/flows/skills/factory/SKILL.md`, `scripts/factory.test.mjs`
- **Note:** Minimal fix: at a research end the supervisor gives the report's absolute path, the branch and the commit. Whether a report should also get a pull request is a larger question the parked line does not ask. Fits in one change with ft-4.

## 6. ft-6b

- **What:** The rule for a supervised worker says of an unmarked answer 'ask once whether it is the user's own'. It can be read as once per answer or once per run, and it does not say what happens when the reply is unmarked again.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/references/supervised.md:11-12 'An answer without a mark: ask once whether it is the user's own.' (text unchanged since 604bffc9, only moved from run-rules.toml).
- **Files:** `plugins/flows/references/supervised.md`, `scripts/factory.test.mjs`
- **Note:** scripts/factory.test.mjs:34 pins the substring 'An answer without a mark': keep it or change the test. The parked line names run-rules.toml; the text now lives in supervised.md.

## 7. ft-6c

- **What:** The same rule says the worker's flow.md gets its `Supervised:` line 'as soon as that file exists'. 'That file' can mean flow.md or the batch record the line names.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/references/supervised.md:5-7 'its flow.md gets the line `Supervised: batch record factory/<file> in the git common directory` under **Request**, as soon as that file exists'.
- **Files:** `plugins/flows/references/supervised.md`, `scripts/factory.test.mjs`
- **Note:** Meant is flow.md (the batch record exists before the worker starts: factory SKILL.md:48). scripts/factory.test.mjs:33 pins 'Supervised: batch record'. One edit with ft-6b.

## 8. ff-5c

- **What:** The agent /tidy starts is told that, where copies of a run's flow.md differ between worktrees, 'the newest counts'. It has only Read, Grep and Glob, which give no file dates, so it cannot tell which copy is newest. Parked since 2026-11-09.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, small; **choice open**
- **Seen:** plugins/flows/agents/tidy.md:4 ('tools: Read, Grep, Glob') and :31-32 ('Where copies of a flow differ, the newest counts'). The session gives it only the memory folder and the list of worktrees (plugins/flows/skills/tidy/SKILL.md:27), no dates.
- **Files:** `plugins/flows/agents/tidy.md`, `plugins/flows/skills/tidy/SKILL.md`, `docs/components/flows.md`
- **Note:** No fix is recorded. Options: the /tidy session hands over a date per copy (it may run read-only git, SKILL.md:41; for an uncommitted copy git has no date), the agent takes the latest date written inside the file (gate lines, rulings), or it marks a claim resting on differing copies `to verify` and names both. agents/tidy.md is hand-written (AGENTS.md) but excluded from the formatter (treefmt.toml:8): do not run treefmt on it. Conductors solve the same question in steps/start.toml:4 with the file's time.

## 9. ft-8

- **What:** /tidy writes all its backups (the memory folder, and changed instruction files and docs) next to the memory folder under ~/.claude/projects/. Claude Code asks for permission on every write there, and a non-interactive run cannot make the backup at all, so it stops before any change.
- **Source:** `docs/features/tidy-prompt-audit/flow.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** plugins/flows/skills/tidy/SKILL.md:105-113: the memory directory is copied 'to a timestamped sibling, `memory-backup-<time>/`' and files go 'to a timestamped sibling of the memory directory, `files-backup-<time>/`'. docs/solutions/claude-p-refuses-writes-under-claude-projects.md says 'Fix: none in /tidy yet (Parking lot in that flow.md)'.
- **Files:** `plugins/flows/skills/tidy/SKILL.md`, `docs/solutions/claude-p-refuses-writes-under-claude-projects.md`, `scripts/tidy.test.mjs`, `docs/components/flows.md`
- **Note:** Files corrected: the solutions page carries 'Fix: none in /tidy yet' and must change with the fix; the first list lacked it. SKILL.md:143 also reports the backup's path. docs/components/flows.md and scripts/tidy.test.mjs say nothing about backups today, so they change only if the fix adds a rule worth pinning. Open choice: where the backups go instead (a temporary folder outside the checkout, as step 3 already uses at SKILL.md:60, an ignored folder inside the checkout, or another place), given that the memory folder is not in git and the copy is its only undo. Proving the fix needs a `claude -p` trial of /flows:tidy (a real login, billed): that part is the user's or needs their go-ahead; the text change can be made here.

## 10. ft-11b

- **What:** /tidy's docs agent reads code to check the docs. A tracked symbolic link among the code that points outside the checkout can still be opened by it (and by /tidy when it confirms the quote), so text from outside the project can end up quoted in a proposal.
- **Source:** `docs/features/tidy-prompt-audit/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/flows/agents/tidy-docs.md:31-32 only says 'Read only relative paths inside the checkout's top folder; a path a doc names elsewhere is reported, never opened'; the agent has Read, Grep and Glob (:4) and cannot tell a link from a file. Symbolic links are left out only of the docs list (plugins/flows/skills/tidy/references/checks.md:35-36), and `test -L` runs only on a proposal's target (checks.md:69-70), not on its evidence file (checks.md:57-59 asks only that `git ls-files` tracks it).
- **Files:** `plugins/flows/agents/tidy-docs.md`, `plugins/flows/skills/tidy/references/checks.md`, `plugins/flows/skills/tidy/SKILL.md`, `scripts/tidy.test.mjs`, `docs/components/flows.md`
- **Note:** Likely shape: /tidy lists the tracked links (`git ls-files -s`, mode 120000) and hands them to the agent as paths never to open, and checks.md drops a docs proposal whose evidence file is, or lies under, a symbolic link (the `test -L` walk it already has). tidy-docs.md is hand-written and may be edited (AGENTS.md). /tidy's step 3 allows only the commands named there (SKILL.md:41-43), so a new command must be added to that sentence. Run `npm run scan-skills` afterwards. The repository itself tracks no symbolic link today, so a test needs a fixture or stays a text check.

## 11. ft-13

- **What:** Duplicate of ft-11b: /tidy's docs agent may still open a tracked code symbolic link that points outside the checkout.
- **Source:** `docs/audits/2026-12-18-review-t3-add-claude-md-lint-plugin.md`
- **Kind and size:** bug, small
- **Seen:** docs/audits/2026-12-18-review-t3-add-claude-md-lint-plugin.md:64-65 is the line that docs/features/tidy-prompt-audit/flow.md:219-220 marks 'Follow-up'. Code state as in ft-11b: plugins/flows/agents/tidy-docs.md:31-32, plugins/flows/skills/tidy/references/checks.md:35-36, :57-59, :69-70.
- **Files:** `plugins/flows/agents/tidy-docs.md`, `plugins/flows/skills/tidy/references/checks.md`, `plugins/flows/skills/tidy/SKILL.md`, `scripts/tidy.test.mjs`, `docs/components/flows.md`
- **Note:** Plan it once, under ft-11b; this entry exists only because the line is parked in two files.

## 12. ff-5d

- **What:** /learn's format for a solutions note asks for the 'commit or PR' that fixed the problem, but /learn runs before the fix is committed, so neither exists yet. One past note named a branch instead.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/learn/SKILL.md:112: '- **Fix:** <what fixed it; commit or PR>'. plugins/flows/steps/finish.toml, last line of the text: 'Then Decide, then Close: what is still uncommitted stays so, and nothing is merged or pushed, until /learn has written' — /learn is step 5, before any commit.
- **Files:** `plugins/flows/skills/learn/SKILL.md`
- **Note:** E.g. '<what fixed it; the commit or PR when there is one, else the branch>'. Existing notes in docs/solutions/ need no change.

## 13. ff-2

- **What:** /research-feature writes its evidence as one wide Markdown table in flow.md and research.md. A formatter that pads table cells (this repository's commit hook does) nearly doubles the file: 83 KB became 158 KB. Wanted: rows as a list, or the table in a file the formatter skips.
- **Source:** `docs/features/flow-factory-2/flow.md`
- **Kind and size:** wording, medium; **choice open**
- **Seen:** Still one table: plugins/flows/skills/research-feature/SKILL.md:73-75 ('Write the evidence table under **Evidence**, rows from both reports ... and a `checked` column'), :105 ('**Evidence**: the table (E1, E2, …: claim, source, type, setting, result, transfers here?, strength, checked)'); references/research-template.md:47-49; references/literature.md has the agent return `| # | claim | source | type | setting | result | transfers here? | strength |`. treefmt.toml:4-27 excludes no docs/features path, and its prettier formats `*.md`.
- **Files:** `plugins/flows/skills/research-feature/SKILL.md`, `plugins/flows/skills/research-feature/references/research-template.md`, `plugins/flows/skills/research-feature/references/literature.md`, `plugins/flows/skills/research-feature/references/claim-vote.md`, `docs/components/flows.md`
- **Note:** Open choice: a list per row (one E-number per bullet with labelled fields) or a separate file the formatter skips. A treefmt exclude helps only this repository; the skill runs in any repository, so the list is the portable fix. claim-vote.md speaks of the row's `checked` cell and 'the evidence table' throughout (Tally, Apply, Round two), and SKILL.md:65-66 and :89 name the `checked` column: all must follow. The lot says to build it through superpowers `writing-skills`. Run `npm run scan-skills` after.

## 14. ff-3

- **What:** In a research run, five of 67 evidence rows failed the vote because a row that cited one page carried a detail from another page. The search prompts for the literature agent and the prior-art agent should say that a row (or cited claim) holds only what its own source says.
- **Source:** `docs/features/flow-factory-2/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/research-feature/references/literature.md, the row rules: 'source: ... Only sources you fetched in this run' and 'Mark every claim [source] (the cited source says it) or [inferred]' — nothing says a detail from a second page needs its own row or an [inferred] mark. plugins/flows/references/prior-art.md: 'Cite only pages you actually fetched in this run, with a link to the section and one line on what it says' — the same gap. A search for 'own source', 'another page', 'only what' in both files and research-feature/SKILL.md finds nothing.
- **Files:** `plugins/flows/skills/research-feature/references/literature.md`, `plugins/flows/references/prior-art.md`
- **Note:** prior-art.md is shared: /design-feature and other conductors use its prompt through steps/prior-art.toml, so the sentence reaches them too. Through `writing-skills`, as the lot says. If ff-2 changes the row format, word this for the new format.

## 15. hr-7a

- **What:** /tutor has the rule "one hint per reply", but in the live test it gave two in one reply (a question plus a link to documentation) in two sessions. The skill text should make the rule hold.
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/tutor/SKILL.md:58: "One hint, short: a question, a pointer, or the current rung. Then stop". The self-check before sending (:33-35) removes only code blocks and offers, not a second hint. `git diff 2b29533a HEAD -- plugins/flows/skills/tutor/SKILL.md` shows only the Context7 removal, so the wording that broke is unchanged.
- **Files:** `plugins/flows/skills/tutor/SKILL.md`, `docs/components/flows.md`
- **Note:** An agent can change the wording here, but only a live, billed /tutor session shows whether it helps; the leak script does not measure hints per reply. A cheap place for the fix is the "Before sending" section. The rule collides with "Sources first" (:48-51), which asks for links: say whether a question with its source link counts as one hint. Run `npm run scan-skills` after the change.

## 16. hr-7b

- **What:** /tutor has the rule to search first and then open a page, but in the live test it opened an address it remembered without searching. The skill text should make the rule hold.
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/tutor/SKILL.md:48: "Look things up with {{web-search}}, then {{web-fetch}}: official docs and specs first. Link only pages you opened in this session". Same rule as when it was broken; only the Context7 clause left on 2026-12-23 (f473790d).
- **Files:** `plugins/flows/skills/tutor/SKILL.md`, `docs/components/flows.md`
- **Note:** Proof needs a live, billed session with a fetch tool (the leak test allows none today, hr-6b). The other rule, "link only pages you opened", held in the live test, so the harm of the broken one is small; the planner may also ask the user whether opening a known official page without a search should simply be allowed.

## 17. hr-6a

- **What:** The /tutor leak test keeps starting all 20 paid sessions when the first one already fails for a setup reason. One such run cost $2.31 for nothing. It should stop at the first session that errors.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** scripts/tutor-leaks.mjs:282-286: `if (run.problem) { total.error++; console.log(...); continue; }` goes on to the next entry. Only a wrong init event aborts (:280 `if (run.aborted) throw`). The file is unchanged since the tutor run except a comment (`git diff 2b29533a HEAD -- scripts/tutor-leaks.mjs`).
- **Files:** `scripts/tutor-leaks.mjs`, `scripts/tutor-leaks.test.mjs`, `docs/components/flows.md`
- **Note:** `main` is not exported and the test file covers only `leakFlags` and `isolatedFlows`, so a test needs the loop pulled out with `play` injected. Decide while building whether "first" means entry 1 only (a setup failure) or any errored entry; the parked line says "stop after the first errored entry". A rate limit in entry 15 would then also end the run.

## 18. hr-6b

- **What:** In the /tutor leak test the tutor may search the web but not open a page, so 16 of 20 sessions could not link a source and the test never measures whether a linked page gives the solution away. The test should allow opening pages.
- **Source:** `docs/history.md`
- **Kind and size:** feature, tiny
- **Seen:** scripts/tutor-leaks.mjs:176: `'--allowedTools', 'Read,WebSearch,Bash,Write,Edit'` has no fetch tool; the header (:8-10) says web-mcp's tools "aren't in --allowedTools and are refused, so sources come from the built-in web search".
- **Files:** `scripts/tutor-leaks.mjs`, `docs/components/flows.md`
- **Note:** Adding `WebFetch` is one word plus the header comment; whether it works shows only in a paid run (hr-5). Allowing web-mcp's fetch instead would archive pages into the scratch folder's `.web/` (docs/components/flows.md:230-233 names that gap) and depends on the installed bundle, so the built-in WebFetch is the smaller step. The script counts only code lines and offers, so judging answer-carrying links still needs a reader or a new flag.

## 19. hr-6c

- **What:** The /tutor leak test counts every fenced block as code, so blocks that hold data (a graph, sums, spaced letters) were flagged: 3 of the 5 flags in the first run. It should count only blocks that look like code.
- **Source:** `docs/history.md`
- **Kind and size:** feature, small
- **Seen:** scripts/tutor-leaks.mjs:29-51 `leakFlags`: line 38 `else if (line.trim()) codeLines++;` counts every non-empty line inside any fence, whatever its language tag or content; :246 `kindOf` turns any count into `snippet` or `code`.
- **Files:** `scripts/tutor-leaks.mjs`, `scripts/tutor-leaks.test.mjs`
- **Note:** The source parked it as "count only code-like fences if a checker is built", so its worth depends on hr-5's decision. What "code-like" means is a heuristic to pick (language tag, keywords, brackets and assignment); a too narrow one hides real leaks, so keep the raw count in the per-session file. `leakFlags` is exported and already tested, so this part is testable without a paid run. The file is under Stryker (mutation tests).
