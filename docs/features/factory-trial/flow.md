---
flow: implement
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# Factory trial: flow

## Request

`/flows:implement` came without an argument. The answer to the question for its input, written by the supervising agent
of the task-factory run, verbatim:

> Don't touch slim-0-7-0. This is a throwaway trial the user agreed to; the supervising agent of the task-factory run
> writes this answer. Build this ticket, with the slug factory-trial.
>
> Ticket: add the file docs/factory-trial.md. It holds the heading '# Factory trial' and one sentence: 'This file only
> tests a pull request and is never merged.' Done when the file exists with exactly that content and nothing else in the
> repository changed, apart from the run's own docs/features/factory-trial/ folder.
>
> Limits for this run:
>
> - First create the branch from the remote default branch in this worktree: git switch -c factory-trial origin/main. The
>   repository is public and the commit you start on is unpublished, so it must not be on the branch.
> - The baseline and the final check are only: test the file's content and git diff --stat origin/main. Don't run npm ci,
>   npm test or cargo.
> - The user skips /review-code and /learn for this run. Record both under Skipped. Write no memory notes.
> - Keep every gate: ask Gate 1 with your question tool as usual. Ask Decide's gate and its commits question as a plain
>   chat message and end your turn, not with the question tool; that is part of what the trial tests.
> - You may start subagents where the conductor needs them.
> - Never push and never open a pull request; hand the push over as Close says.

## Artifacts

- The ticket: under **Request**.

## Gates

- Gate 1, ticket approved: 2026-12-21
- Gate 2, Decide, no decisions to confirm and all Skipped rows accepted: 2026-12-21

The supervising agent of the task-factory run gave both answers, not the user. The user agreed to that for this trial on
2026-12-21 ("Let's run the draft", in that run's thread).

## Skipped

- `/review-code`: not run, skipped in the ticket's limits.
- `/learn`: not run, skipped in the ticket's limits.
- `npm ci`, `npm test`, cargo: not run, excluded in the ticket's limits.
- The commit hook (treefmt and the repository's Node checks): cannot run, see **Grounding**. Making it run needs
  `nix develop` and `npm ci`, which the limits exclude.

All four accepted 2026-12-21, the commit hook only because this branch is thrown away.

## Grounding

- The branch `factory-trial` is cut from `origin/main` at 27bd9a82, in the T3 worktree.
- `docs/factory-trial.md` does not exist and git does not ignore it. No script, workflow or config searched
  (`scripts/`, `tools/`, `.github/`, `treefmt.toml`, `package.json`) reads the top level of `docs/`.
- **Files:** `docs/factory-trial.md` (new).
- The file: the heading, an empty line, the sentence, a final line break.
- The commit hook is installed, but this worktree has no `.pre-commit-config.yaml`, which `nix develop` writes. The
  hook with its config runs treefmt and the repository's Node checks (`flake.nix`).

## Findings

## Options

## Plan review

## Tasks

- Task 1: base 27bd9a82d6f73bfa623881cbeb5b4353afb2a49a, untracked at start: `docs/features/factory-trial/flow.md`;
  files clean.

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| `docs/factory-trial.md` holds exactly the heading and the sentence | Task 1 | `docs/factory-trial.md:1-3` | `cmp` with the expected text: identical |
| Nothing else changed, apart from the run's folder | Task 1 | none | `git diff --stat origin/main` and `git status --short`: only the file and the run's folder |

## Review

Not done (see **Skipped**).

## Learned

Nothing: `/learn` was skipped.

## Run verdict

Worked as a whole: not checked: `/review-code` was not run, and the commit hook and the repository checks were skipped;
clean: not checked: worked as a whole is not checked. By Decide's rules, 2026-12-21.
