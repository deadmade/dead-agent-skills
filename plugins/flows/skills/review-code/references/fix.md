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

**Fixes in parallel** run only in separate worktrees and only for picks whose **Files** lists don't overlap. A worktree
may start on the default branch, not the branch under review, so each fix brief names its base: the id on its `Fix <n>`
line, a snapshot that holds the tree's uncommitted and untracked files too. The base on an older run's line that lists
files as untracked at start lacks them: take a new snapshot first and write its id in place of the line's base and list.
The fixer runs `git rev-parse HEAD` first and, when it isn't the base, `git checkout --detach <base>`. It edits only in
its worktree, commits its fix as one commit, test included, and returns that commit. The coordinating session takes the
commit as the second id of that fix's files check and applies it with `git diff --binary <base> <commit> | git apply`,
which patches files with uncommitted changes where `git cherry-pick` refuses. An apply that fails sends the fix back to
its fixer.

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
