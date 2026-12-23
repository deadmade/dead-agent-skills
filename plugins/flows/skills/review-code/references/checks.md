# Checks

The session that talks to the user runs these, before any lens or review agent starts. In a flow it writes each check's
result, and what the user accepted, under **Findings** in flow.md as soon as it knows them, so that a resumed run
doesn't ask again. In a review the user started they go into the audit file with the report, not before: a new file
would count as part of the diff. Decide fills its Checks row from there.

Follow superpowers `verification-before-completion`. The checks are what the repo documents (CLAUDE.md, CONTRIBUTING.md,
the `test`/`lint` scripts, the CI workflows the diff would trigger), not a guess: run every one that applies to the
changed files and read the output. A repo that documents no checks: record that and go on.

A red check under `branch`: run the same command on the merge-base in a scratch `git worktree` (never the user's tree),
set up as the repo documents, then remove that worktree. It is **pre-existing** only when the same tests or errors fail
there: record it as such, with both outputs, and the review goes on. When the base fails differently or can't be
run, the check is **unknown**: show both outputs and ask the user whether to go on. Under `all` there is no merge-base,
so no comparison: say so. A check red only on this tree, or any red check under `all`, stops the review until it is
fixed or the user accepts it in so many words: show the failing output, find the cause with superpowers
`systematic-debugging`, and offer `/fix` on it with your recommendation. On a yes, run it inline by the rule **Calling
another conductor**, with the label `Check <n>`, counted from 1. With neither a fix nor that acceptance, the review
doesn't start and you wait for the user.

**One run.** The latest full run on this commit and tree is the evidence for every later phase and the verdict, a
build's or an inline `/fix`'s included: run only the checks it didn't, and nothing again while the tree is unchanged.
Keep its output, the commit (`git rev-parse HEAD`) and `git status --short`. Fixed picks change the tree: re-run once
before the run is used again.
<!-- overrides superpowers/skills/verification-before-completion/SKILL.md: "If you haven't run the verification command in this message, you cannot claim it passes." -->

In a flow whose code got no per-task reviews (built natively, or as one task), also offer `interrogate`
before its review agent starts, from the path the flow's finishing step gives.
