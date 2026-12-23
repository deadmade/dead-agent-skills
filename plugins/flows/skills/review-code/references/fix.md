# Fixing the picks

Read this once the user has picked findings, before you change a file.

Fix only the picks. Each pick is a task labelled `Fix <finding number>`, never `Task <n>`, which in a caller's flow.md
names a plan task: its line under **Tasks** is `Fix <n>: base <sha>`, its Rulings name `Fix <n>`, the builder brief and
the files check in `building.md` use that label, and the files its finding names are its **Files** list. A
pick run through
`/fix` (below) takes its **Files** list and its task line from /fix's gate: /fix writes its `Fix <n>` line, and none
is written here for it. A fix that changes
behaviour gets a failing test first (superpowers `test-driven-development`); a doc fix changes the doc to match the
code, unless the user picks fixing the code. Picks from the `all` passes follow their own fix rules in tests-all.md and
harden-all.md. Every fix follows the builder brief:

Read `<flow-root>/references/building.md` now, also if you read it earlier in this run. Only it has
the builder brief, the list of deviations and the files check.

**Fixes in parallel** run only in separate worktrees and only for picks whose **Files** lists don't overlap. A
worktree may start on the default branch, not the branch under review, so each fix brief names its base (the sha on
its `Fix <n>` line), the untracked files that line lists, and the coordinating tree's path. The fixer runs
`git rev-parse HEAD` first and, when it isn't the base, `git checkout --detach <base>`. It always copies those
untracked files in from the coordinating tree and commits them alone (when there are any), then edits, commits its fix
as one commit, test included, and returns that commit. The coordinating session runs that fix's files check on the commit
(`git diff --name-only <commit>~ <commit>`, and `--numstat` for size) and applies it with
`git diff --binary <commit>~ <commit> | git apply`, which patches files with uncommitted changes where
`git cherry-pick` refuses. An apply that fails sends the fix back to its fixer.

A finding that needs a cause before a fix (a failing test, a symptom whose root cause isn't known): offer `/fix` on
it. On the user's yes, run `/fix` inline, up to its Finish, by the rule **Calling another conductor** in
SKILL.md's Phase 6.

Then one fresh agent that wrote no fix gets each fixed finding, the fix diff and the cited places:

```
For each finding, check whether the fix resolves it at the cited place and wherever the same problem appears in
the diff. Look for regressions next to the change. Run a test or a command where reading can't settle it;
otherwise say what you couldn't check. Per finding: PASS or FAIL, with the line you read or the command you ran
and its output. Don't rewrite the code.
```

A FAIL goes back to the fix. The same finding failing twice goes to the user with both attempts. Once a pick's check
passes, add `Fixed <date>: <number>` under **Findings**.
