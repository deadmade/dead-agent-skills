Source check, 2026-12-22 (fresh agent, another model): 39 sourced claims, 33 confirmed, 6 not supported as worded and
corrected here, 0 couldn't open.

Gaps: I read superpowers' `main` (SKILL.md), not the 7.1 tag. I did not read its `references/*.md` files, the Claude Code hooks reference for `PreCompact`, or any Codex, Cursor or AGENTS.md specification. There is no source for "closed list of commands in an instruction file" beyond Claude Code's permission docs. I found no project that records gates after the last commit, so part (a) rests on analogies. Nothing here was run.

## (a) Late approval gates: where the record lives

**1. Record held by a platform or store outside the commit.**

- GitHub environment reviews: the approval and comment are attached to the workflow run, not to a file. [GitHub: Reviewing deployments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments) says an approval lets the job proceed, and bypassing needs a comment.
- LangGraph `interrupt()`: the decision is the return value of the paused call and is saved by a checkpointer under a `thread_id`. [LangGraph: human in the loop](https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/#rules-of-interrupts)
- Good at: the record can be written after the last commit with no new commit. Cost: the repo no longer shows the decision [inferred]. Bad fit: a flow whose evidence must travel with a pull request [inferred].

**2. Record annotating a commit without changing it.**

- `git notes` adds text to an object "without touching the objects themselves", and every change makes a commit on the notes ref. [git-notes](https://git-scm.com/docs/git-notes#_description)
- Good at: a late gate can point at the final SHA. Cost: a rebase or amend needs `notes.rewriteRef` configured, which has no default [source: git-notes, CONFIGURATION]. Whether notes reach the remote was not checked.

**3. Record in the tree, written before the last commit.** This is the shape already in use [inferred]. Late gates such as pull-request text can only be "proposed" in it. LangGraph's rule that a long pause means re-reading external state before the effect fits this shape [inferred; the rule itself: LangGraph, "Side effects ... idempotent"].

## (b) Agent decisions surviving compaction and scratch clean-up

**1. Ledger file plus git as the recovery map (superpowers).**

- `subagent-driven-development` says conversation memory does not survive compaction, so progress is kept in a git-ignored ledger. After compaction, trust the ledger and `git log`. [SKILL.md, Setup](https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/SKILL.md)
- Decision: each ruling is logged as `Ruling: what, why, cost if wrong`.
- Trap: it says `git clean -fdx` destroys the workspace, and rulings "are not in git: they are lost". The commits can be rebuilt, the decisions cannot [source].
- Good at: cheap and fast. Bad fit: when rulings must outlive a clean-up [source].

**2. Memory-bank files in the repo (Cline).**

- Files such as `activeContext.md` and `progress.md` are read at the start of every task. [Cline: Memory Bank](https://docs.cline.bot/best-practices/memory-bank)
- Good at: survives any reset. Cost: a full "update" is manual or prompted, and the files go stale between milestones [inferred; the page only advises "update after significant milestones"].

**3. Host reload hooks.**

- Claude Code reloads project-root CLAUDE.md and unscoped rules after compaction, and re-adds invoked skill bodies up to a token cap, oldest dropped first. A `SessionStart` hook with the `compact` matcher can re-inject text. [Context window: what survives compaction](https://code.claude.com/docs/en/context-window#what-survives-compaction), [Hooks guide](https://code.claude.com/docs/en/hooks-guide#re-inject-context-after-compaction)
- Skill truncation keeps the start, so the key rule goes at the top [source].
- Pitfall: users report summaries dropping workarounds and instructions. [claude-code#10232](https://github.com/anthropics/claude-code/issues/10232) Context that hooks added earlier is summarized away with the rest [source: context-window].

## (c) Built-in review with uncommitted work, and passes that repeat

- `/code-review` with no target reviews commits ahead of the default branch plus "uncommitted changes to tracked files". Untracked files are not named, so a new file may be missed [source, inferred reading]. [Local review](https://code.claude.com/docs/en/code-review-local#choose-what-to-review)
- It runs as a background forked subagent. With `--fix` in the background, `/rewind` restores only files Claude had already edited in the conversation; in the foreground it restores the review's edits too [source: "What the review reads and edits"].
- It reuses the last typed effort level, even from an earlier session. A flow that wants a fixed depth must pass one [source: "Tune effort"].
- On Fable models and Opus 5.5 or later, it hides nits and pre-existing bugs by default below `max`. [source: same page, "Show nits"]
- The managed service reads the diff and the code around it; it never builds or runs code and takes `REVIEW.md` from the base branch, not the pull request. [Code Review](https://code.claude.com/docs/en/code-review#how-reviews-work) This shows the reviewed change must not set the review's rules [inferred].

Approaches to repeated passes:

1. **Pipeline dedupe.** Several agents find, a verifier filters, and findings are "deduplicated and ranked" in one run. [Code Review](https://code.claude.com/docs/en/code-review#how-reviews-work) Good at: one run. Whether it helps across separate runs: the page doesn't say.
2. **Scoped re-review (superpowers).** Fix rounds get a scoped re-review that "cannot wander". New findings on untouched code go to the ledger, not the loop. There is a round cap, and silent discards are forbidden. [SKILL.md, rationalizations table](https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/SKILL.md) The workers never spawn their own reviewer, because that duplicated the task review [source: SKILL.md]. Cost: a fresh context per review [source].

## (d) Closed command lists and proving a check

**Closed lists.**

- Claude Code enforces them in settings, not prose. Rules evaluate deny, then ask, then allow, and "instructions in ... CLAUDE.md ... don't change these rules". [Permissions](https://code.claude.com/docs/en/permissions#manage-permissions)
- Bash patterns are fragile: `Bash(git push *)` misses `git -C . push`, and rules are "not a security boundary". [Permissions: what a Bash rule doesn't match](https://code.claude.com/docs/en/permissions#what-a-bash-rule-doesnt-match)
- A subagent's `tools` list is an allowlist, but `Bash` can still change files [source]. [Subagents](https://code.claude.com/docs/en/sub-agents#restrict-which-tools-a-subagent-can-use)
- A list stated only in an instruction file is advice [source]. A PreToolUse hook enforces it, with `if` filters that are "best-effort" [source: hooks guide].

**Proving a rule.**

1. **Paired fixtures that must flag or must not flag.** Semgrep uses `ruleid:` and `ok:` annotations, and `todoruleid:` for known gaps, which do not fail the run. [Semgrep: Test rules](https://docs.semgrep.dev/writing-rules/testing-rules) ESLint's `RuleTester` takes `valid` and `invalid` arrays. [ESLint RuleTester](https://eslint.org/docs/latest/integrate/nodejs-api#ruletester) A `ruleid` or `invalid` case taken from the old code proves the rule fails before the fix [inferred]. Cost: the cases are only as good as the author's examples. This matches the repo's `todo` practice.
2. **Post-hoc measurement.** `/eval-builder` measures which past bugs `/code-review` catches. [Local review](https://code.claude.com/docs/en/code-review-local#measure-reviews-with-eval-builder) Bad fit: a one-off wording rule with no past bugs [inferred].
