# Deciding

Read this when the review and /learn are done, before anything is committed.

### Decide

The verdict, one row each, with the evidence:

| Part            | State                                                                                 |
| --------------- | ------------------------------------------------------------------------------------- |
| Checks          | green: the commands of the last run, its commit, and that the tree since is unchanged |
| Review          | the review's Verdict line; findings fixed, findings the user left, and why            |
| Decisions       | every item below, confirmed or reopened by the user                                   |
| Skipped: <what> | one row per skipped check or step: why, and whether the user accepted it              |
| Not checked     | the footer line every report ends with                                                |

The Skipped rows are the lines under **Skipped** in flow.md; first write any skip of this run that is missing there (no
subagents, a phase the user skipped).

**Decisions** are what the run decided without the user, lettered so the user can reopen one by its letter:

- each line under **Rulings**;
- each entry under **Deviations**, with the decision it got;
- each line under **Parking lot**, /learn's included: do now, a follow-up, or drop;
- each new `shortcut:` line the branch adds: `git diff <merge-base> | rg '^\+.*shortcut:'`, plus `rg 'shortcut:'` on
  the untracked files.

**Gate:** the user confirms or reopens each decision (`all`, or the letters to reopen) and accepts or refuses each
Skipped row. A reopened decision is handled as a deviation, and goes back to the phase that built the code: set `phase:`
to its key where the run keeps one, and add the decision under the next free task number in plan.md or, without a
plan.md, as the next numbered line under **Tasks** (in an audit file, the next free `Fix` number above its findings'
numbers). Then the checks re-run and Decide starts again.

**Ready** means every row is green or the user accepted it in so many words; a Skipped row is never green. If the tree
changed since the last run (a fix, /learn's files), re-run the checks first; committing the same files doesn't change
it.

Once Ready, write the outcome into flow.md, so the commits carry it: `confirmed` or `reopened <date>: <why>` after each
decision's line, the pick on each Parking-lot line, each acceptance under **Skipped**, this gate's own line under
**Gates** (`- Gate <n>, decisions approved: <date>`), and in `now:` Close's waiting line, `Waiting for you: pick how the
branch ends.`

Then, before any commit, write the **Run verdict** line, under that heading. Nobody is asked for it; it follows these
rules over the table above and the run's record (flow.md and the audit file its **Review** links, or the audit file
alone):

- worked as a whole, the first that fits: no when a check this branch broke is red (accepted or not), or the review's
  Verdict starts with `blocked:` for a reason other than the review not being done; not checked when the review was
  not done, a check that applies to the changed files was skipped or unknown, or no checks are documented; yes
  otherwise, a pre-existing red check counting as green;
- clean, the first that fits: no when worked as a whole is no, or the run had rework (a code fix that failed its fix
  check, more than one round of fixes after a review, a task redone or split, a decision reopened here); not checked
  when worked as a whole is not checked; yes otherwise. A `Reopened` on a Gates line (a spec or plan approved again),
  other deviations and review findings fixed in one round don't count;
- a fact that neither the table nor the record holds makes that answer `not checked: <the missing fact>`, unless a
  no already fits.

The line: `Worked as a whole: <yes | no | not checked: …>; clean: <yes | no | not checked: …> (<the facts that set
each no or not checked, and any pre-existing red check>). By Decide's rules, <date>.`

Then ask one question, with that line shown above it: the commits for everything uncommitted (`git status --short`),
each with its message and files, made on the user's yes. A correction of the line in the answer replaces
it, ending `By the user, <date>.` instead; when that answer has no yes to the commits, ask for them again. Nothing is
merged, pushed or kept before the commits are made.

### Close

Follow superpowers `finishing-a-development-branch` from its Step 2: the last run is its Step 1. Recommend one of its
options.

Between Decide's commits and the closing commit nothing writes flow.md: no stop changes `now:`, the push and finishing's
own stops included. After a local merge, the closing commit is made on the base branch, in its copy of flow.md,
whatever the user answers about never-committed files.

**A merge conflict** (its `git pull` or `git merge` stops on one): stop, and resolve nothing on your own. List the
conflicting files (`git diff --name-only --diff-filter=U`) and offer, with a recommendation: resolve them here and
re-run the checks on the merged result; abort (`git merge --abort`), rebase the branch on the base, re-run the checks
and merge again; or abort and keep the branch.

**Push and PR**, when the user picks it. Never run `git push` or a `gh` command that writes: the user runs those.

- The title is concise and specific, and follows the repository's convention when it has one.
- The body is markdown in a scratchpad file. With a pull request template (`pull_request_template.md`, or a
  `PULL_REQUEST_TEMPLATE/` folder of them, in the root, `docs/` or `.github/`, any case), keep its structure, fill its
  sections for this change and drop its HTML comments; of several, pick the one that fits and name it at the gate.
  Otherwise write `## Summary` with short bullets, and `## Testing` with a bullet per command of Decide's **Checks** row
  and its result, and `Not run: <check>` for each **Skipped** row.
- No "Deferred items" section: Decide settled the **Parking lot**.
- Never put absolute local paths, image embeds or attachment links in the body.
- **Gate:** show the title, the body and the closing commit below; one yes approves all three. Make that commit first,
  then hand over `git push -u origin <branch>`, then `gh pr create --title "<title>" --body-file <file>`, one at a
  time: a `! <command>` line to type.
- Once the PR exists, `Monitor` on `gh pr checks <pr> --watch`. A red check: superpowers `systematic-debugging` to the cause, then stop with
  the check, the cause and the options (a fix, a rerun, a flaky test). The push of a fix is again the user's to run.

**The closing commit.** Once the pick is carried out (for a PR, at its gate, before the push), set `phase: done` in
flow.md and `now:` to what the pick did (`Done: merged into <base>.`, `Done: PR handed over for <branch>.`,
`Done: kept on <branch>.`). Show that one-file commit and make it on the user's yes (for a PR, the gate's). For a PR,
that yes first adds the gate's line under **Gates** (`- Gate <n>, pull request approved: <date>`, with who answered where
supervised.md asks for it), and this commit carries it; say so at the gate. A discard deletes flow.md with the branch:
say so. There is no closing commit then, nor without a flow.md (the outermost run keeps none).
