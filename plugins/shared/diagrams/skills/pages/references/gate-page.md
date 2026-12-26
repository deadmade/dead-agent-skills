# The gate page

A /design-feature gate shows a `docs/features/<slug>/spec.md` that has a `## Requirements` section and whose plan.md
beside it has a `## Design` section. It gets the gate page instead of the document page of `<skill-dir>/SKILL.md`: one
read-only page built from the two documents, the flow graph first. Nothing is downloaded or installed, and no other
program starts. The gate page is for /design-feature's Gate 1 and Gate 2, before anything is built or when one of them
is reopened during the build (`--started` in step 1). Any other run, an older /design-feature run included, keeps the
document page.

1. Build it from the repository root into the session's scratchpad (a temporary folder outside the repository when
   there is none), with the gate's number. Gate `1` shows the spec and the Design section. Gate `2` shows the plan's
   tasks in place of the goals, the requirements and the file counts: the tasks in build order with the requirements
   each one delivers, each requirement with the tasks that deliver it (a requirement no task delivers is marked), and
   the files with their task ids (a file the Design section's `files` fence doesn't list is marked). Goal ids are
   checked at Gate 1 only.

   `node "<skill-dir>/scripts/gate-page.mjs" <1|2> "<spec.md>" "<plan.md>" "<scratchpad>/gate-<n>.html" [--started <ids>]`

   When the gate is reopened once tasks are built or begun, whatever `phase:` says, add `--started` with the number of
   every `Task <N>:` line in flow.md's **Tasks** that plan.md still has, joined with commas: `--started 1,2,8c`. The
   files those tasks list are then not checked against the repository, in the Design section either; all other paths
   are. Leave `--started` out when no task has begun.

2. When it exits 1, it has written nothing and printed one line per problem, each with its `spec.md:` or `plan.md:`
   line. A problem is any of these:
   - a flow graph line that is not a box, arrow or stage;
   - an arrow that would cross a box, or an arrow label that would sit on one;
   - a requirement, goal, decision or must-not-change row the page would leave out, an id given twice, or a wiring
     row of an unknown kind;
   - a path that doesn't exist, or a cited line past the end of its file;
   - a new file, or a moved file's new path, that already exists;
   - a decision whose answer ends in `?`, or at Gate 2 a `**Delivers:**` line that names no requirement id;
   - a task named after `--started` that the plan doesn't have: correct the argument, not the document.

   Fix the document and build again. A document you may not edit is never changed: show the failing lines beside
   the summary instead of a page.

   At a gate reopened during the build, a wrong path in a task that hasn't started (`plan.md: Task <N>: …`) is
   corrected in that task, as for any problem. Any other "already exists" or "does not exist" line that is left with
   `--started` is the build's own work, not a problem in the document: never edit the approved spec.md or Design
   section to clear it. Show the documents as text beside the summary, or as the document page of
   `<skill-dir>/SKILL.md` instead.

   When it exits 3, a document could not be read or the page could not be written: the line names the file, and the fix
   is the path, not the document. Show a page only after exit 0.

3. Show the page as step 4 of **Steps** in `<skill-dir>/SKILL.md` says.

The page reads these parts, so write them in these forms:

- spec.md: `## Summary` (its first paragraph heads the page), `## Problem`, `## Goals` (`- G1 …`), `## Non-goals`,
  and `## Requirements` with `### P0` to `### P2`. Each requirement is `- **R1** …`, with its Given/When/Then lines
  indented under it.
- plan.md's `## Design`:
  - `### Wiring map`: tables of `kind | where | what | req`, the kind one of `entry point`, `call site`,
    `module touched`, `must not change` and `new file`. `where` is a backticked `path:line`, or just a path for a
    `new file` row. Every `must not change` row is listed on the page. A row about another repository starts
    `upstream <repo>@<sha>` and is not checked. `req` lists the requirement ids the row serves; the page doesn't
    read it.
  - `### Flow`: the flow graph, as the `flow` fence below.
  - `### Files`: a `files` fence, as in **The two kinds of picture** in `<skill-dir>/SKILL.md`.
  - `### Decisions`: `- **D1** <question> → <answer>`. A decision with no `→` is still open: it is asked in chat, and
    the page only counts it. An open question holds no `→`, since the first one starts the answer.
- At Gate 2, each task that delivers a requirement also has `**Delivers:** R1, …`.

The `flow` fence holds the flow graph, one item per line:

- A box: `<id> @<col>,<row> <Title>[ | <sub>][ {flags}]`, with flags `key`, `new`, `gone`, `db` (a store) and
  `stage N`. The box with the id `you` is drawn as the person who starts the run.
- An arrow: `<from> -> <to>[: <label>][ {flags}]`, with flags `new`, `gone`, `hot` (the main path) and `stage N`. A
  `gone` arrow from a `gone` box reads as "moves to"; from any other box, it reads as a call that goes away.
- A stage caption: `stage <N>: <caption>`, numbered from 1. The page's player shows each stage's boxes and arrows in
  turn; an item without `stage` is always shown.

```flow
you     @1,1  You                          {stage 1}
run     @2,1  /design-feature | renamed    {key, stage 1}
page    @3,1  Gate page | read-only        {new, stage 2}
you -> run: starts       {stage 1}
run -> page: renders     {hot, stage 2}
stage 1: You start the run.
stage 2: Each gate shows one page.
```

An arrow runs along its row or column, or bends once. When both ways round would pass over a box, the build fails, so
give the boxes spots that leave every arrow a free path. The page draws the widest layout that fits the window at full
text size; when none does, it draws the grid turned on its side, which scrolls sideways on a phone. Many columns or
long arrow labels widen every layout.
