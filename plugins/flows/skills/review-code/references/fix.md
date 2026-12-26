# Fixing the picks

Read this once the report is shown, before you ask which findings to fix.

**The picks.** The user picks by number: `1,3`; `all fix` for every finding whose `bucket` is `fix before merge`; `all`;
or `none`. Record `Picks: <finding numbers> | none` under **Findings** in the audit file. With `none`, you are done
here. With no finding there is nothing to pick: the gate approves the report, with `Picks: none`.

Fix only the picks. Each is a task labelled `Fix <finding number>`, never `Task <n>`, which in a flow's flow.md names a
plan task: its line under **Tasks** is `Fix <n>: base <id>`, its Rulings name `Fix <n>`, the builder brief and the files
check use that label, and the files its finding names are its **Files** list. Picks from the `all` passes follow their
own fix rules in tests-all.md and harden-all.md. A doc fix changes the doc to match the code, unless the user picks
fixing the code. Every fix follows the builder brief:

Read `<flow-root>/references/building.md` now, also if you read it earlier in this run. Only it has
the builder brief, the list of deviations and the files check.

**Fixes in parallel** run only in separate worktrees and only for picks whose **Files** lists don't overlap. A
worktree may start on the default branch, not the branch under review, so each fix brief names its base: the id on its
`Fix <n>` line, a snapshot that holds the tree's uncommitted and untracked files too. Take a new snapshot first, and
write its id in place of the line's base, in two cases: git no longer has the base (`git cat-file -e <base>^{commit}`
fails, since its clean-up may delete a snapshot after two weeks), or an older run's line lists files as untracked at
start, which its base lacks; that list goes too.

The fixer runs `git rev-parse HEAD` first and, when it isn't the base, `git checkout --detach <base>`. It edits only
in its worktree and commits nothing, so a commit hook that isn't set up there can't stop it: with the fix done, test
included, it runs `node "<flow-root>/scripts/snapshot.mjs"` in its worktree and returns the id. The coordinating
session takes that id as the second id of the fix's files check and applies the fix, from the root of its tree, with
`git diff --binary --default-prefix <base> <id> | git apply`, which patches files with uncommitted changes where
`git cherry-pick` refuses. The repository's hook runs on the commit made at the end. When
`git diff --quiet <base> <id>` finds no difference, the finding counts as resolved by the current state: nothing is
applied, and the check below still rules on it.

A fix that doesn't apply has changed nothing. Take a new snapshot of the coordinating tree, write its id in place of
the line's base, and send it to the same fixer. In its worktree the fixer runs `git reset --hard <its id>`,
`git checkout --detach <new base>` and `git cherry-pick --no-commit <its id>`, settles what conflicts, runs its test
again and returns the id of a new snapshot; the files check runs again on the new pair. An apply that fails a second
time goes to the user with both attempts.

**A finding without a known cause** (a failing test, a symptom): offer `/fix` on it. On a yes, run `/fix` inline by the
rule **Calling another conductor**, which the file that sent you here holds. /fix writes that pick's `Fix <n>` line,
and its **Files** list comes from /fix's own gate.

**The check.** Then one fresh agent on {{model:strongest}} that wrote no fix gets each fixed finding, the fix diff and
the cited places:

```
For each finding, check whether the fix resolves it at the cited place and wherever the same problem appears in
the diff. Look for regressions next to the change. Run a test or a command where reading can't settle it;
otherwise say what you couldn't check. Per finding: PASS or FAIL, with the line you read or the command you ran
and its output. Don't rewrite the code. Return every finding in full in your answer (the structured result, when you
are asked for one); a separate findings tool doesn't reach the reader.
```

Its result is the one that counts. A FAIL goes back to the fix. The same finding failing twice goes to the user with
both attempts. On a PASS, add `Fixed <date>: <number>` under **Findings** in the audit file.
