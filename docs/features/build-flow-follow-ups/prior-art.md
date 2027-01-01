Source check, 2027-01-01 (one fresh agent on another model, every link opened): 8 [source] claims confirmed, 0 not supported, 0
couldn't open. Of 15 [inferred] claims one was dropped and three are narrowed below. Links point at `main`, not at a version.

Gaps: aider, BMAD's readiness check, the OpenSpec verify skill source, Kiro's design-phase internals and Cline's older extension code were not read; web search mostly failed.

# Prior art: spec → design → plan → build

In the pages read, **none makes a fresh agent check the design against the code before the human approves it** [inferred].

## Approaches

### 1. Gate on documents, check consistency separately

Spec, design and tasks are separate files. Used by spec-kit and OpenSpec; Kiro's page names only the requirements file.

- [spec-kit `analyze`](https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/analyze.md) runs after tasks, read-only, over spec, plan and tasks; its listed inputs include no source code. [`plan`](https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/plan.md) ("Outline") gates on a constitution check.
- [Kiro Analyze Requirements](https://kiro.dev/docs/specs/analyze-requirements/) is optional, before design, and covers requirements only.
- [OpenSpec](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/commands.md): `explore` reads code beforehand; `verify` compares code with artifacts after the build.
- Good: targeted checks [inferred]; Kiro says its own takes minutes. Cost: design-versus-code errors surface late [inferred]. Bad fit: your problem, Gate 1 reopening [inferred].
- Pitfall: an [open proposal](https://github.com/github/spec-kit/issues/5431) (labelled out of scope) says `analyze` runs in the authoring session, which "reads what was meant" [source].

### 2. Author grounds, fresh reader before approval, commit per task

Used by superpowers.

- [brainstorming](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/SKILL.md): the author reads code first ("Look Before You Ask"); for projects a fresh [builder check](https://raw.githubusercontent.com/obra/superpowers/main/skills/brainstorming/builder-check-prompt.md) reads the design before approval. Its prompt asks for open questions, not code verification [source]. It [replaced a spec-document reviewer](https://raw.githubusercontent.com/obra/superpowers/main/RELEASE-NOTES.md) (v7.0.0).
- [preflight](https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/references/preflight.md): the controller scans the plan for internal conflicts.
- (b) [`review-package`](https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/scripts/review-package) needs commits: it rejects empty or non-descendant ranges.
- (c) The [ledger](https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/SKILL.md) records rulings. Controllers must never tell a task reviewer to ignore an issue; they adjudicate afterwards [source]. The [final reviewer](https://raw.githubusercontent.com/obra/superpowers/main/skills/subagent-driven-development/references/final-review.md) is pointed at deferred and parked lines.
- Good: nothing silently suppressed [inferred]. Cost: a repeated finding may be ruled on again [inferred; no page says so]. Bad fit: a build without commits [inferred].
- Pitfalls: diff config can [hide submodule changes](https://github.com/obra/superpowers/pull/2721); in a [shared worktree](https://github.com/obra/superpowers/issues/2674) the next task's unfinished files broke a reviewer's build [source].

### 3. One plan with a code investigation, working-tree diff, triage log

Used by BMAD.

- [Plan step](https://raw.githubusercontent.com/bmad-code-org/BMAD-METHOD/main/skills/method/bmad-build/step-02-plan.md): investigate the code (subagents when possible), write a "Code Map", self-review, then human checkpoint. A subagent review is optional. So (a) is the author, before approval.
- (b) [Review step](https://raw.githubusercontent.com/bmad-code-org/BMAD-METHOD/main/skills/method/bmad-build/step-04-review.md): a diff file of all changes since a recorded baseline, untracked included, without `git add`. The [staging script](https://raw.githubusercontent.com/bmad-code-org/BMAD-METHOD/main/skills/method/bmad-code-review/scripts/stage_review.py) (`_synthesize_untracked_diff`) writes untracked files into the diff as text when asked to (`--untracked`); binary files get one line.
- (c) Same step: a finding with the same location and claim, on code that still matches, keeps its logged verdict. The [triage rules](https://raw.githubusercontent.com/bmad-code-org/BMAD-METHOD/main/skills/method/bmad-code-review/references/triage-route.md) reject repeats of deferred or rejected items only if "lines and contract did not change" [source]. Reviewers may still raise them; triage filters.
- Good: suppression expires when code changes [inferred]. Cost: a heavy triage step [inferred]. Bad fit: if design must be approved before detailed planning [inferred].

### 4. Tool-owned snapshots (answers b only)

- [Cline SDK](https://raw.githubusercontent.com/cline/cline/main/sdk/packages/core/src/hooks/checkpoint-hooks.ts): `stash create`, plus a private index for untracked files, `commit-tree`, and `update-ref refs/cline/checkpoints/…` so gc keeps it. It pins `core.ignorestat=false` and `core.splitIndex=false`.
- Its [docs](https://docs.cline.bot/core-workflows/checkpoints) describe a shadow repo, as does [Gemini CLI](https://raw.githubusercontent.com/google-gemini/gemini-cli/main/docs/cli/checkpointing.md). [jj](https://docs.jj-vcs.dev/latest/working-copy/) snapshots automatically, tracking new files.
- Good: diffable without user commits [inferred]. Cost: refs or a second repo to clean [inferred].
- Pitfalls: checkpoint `git` calls [ran a repo-configured `core.fsmonitor` command](https://github.com/cline/cline/issues/16126); restore could [delete ignored files](https://github.com/cline/cline/issues/14367) [source].

## What git's docs constrain

- [commit-tree](https://git-scm.com/docs/git-commit-tree): creates a commit object and prints its id; without parents it is a root commit.
- [update-index](https://git-scm.com/docs/git-update-index): new files are ignored without `--add`, missing ones without `--remove`; `--stdin` splits on LF unless `-z`.
- [gc](https://git-scm.com/docs/git-gc#NOTES): objects referenced by refs, index or reflogs are kept; unreachable ones are pruned after `gc.pruneExpire` (2 weeks by default); concurrent gc carries some risk.
- [prune](https://git-scm.com/docs/git-prune): removes unreachable loose objects.
- So your unreferenced snapshot is safe for a short run by default, not under `--prune=now` or `gc.pruneExpire=now`; a private ref removes that dependency [inferred].

## Suppression lists elsewhere

- [PHPStan baseline](https://phpstan.org/user-guide/baseline): per-file message counts; no line numbers or reasons, and growing it for new errors is discouraged; unmatched entries are reported.
- [Semgrep](https://docs.semgrep.dev/semgrep-code/triage-remediation): ignored findings carry a reason (e.g. acceptable risk) and can be reopened.
- For (c): record location, claim and reason per accepted deviation, and void it when that code changes [inferred].
