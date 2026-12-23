# Planning

Read this when a flow sends you here to write a plan or a task, before you write its first line.

**Before you write.** Read the task and the code it touches. List every place your change must reach: callers, tests,
fixtures, config, exports. Check what your change could break for users: data it would destroy or expose, callers that
stop working. That is scope. Extra features are not.

Follow superpowers `writing-plans`, with **Before you write** pasted into it. Copy each seam line the run settled verbatim
into the plan's **Global Constraints**, and add one line to them: "One implementation gets no interface; one caller gets
no helper; no option nobody sets." Look the stack up in `<flow-root>/references/stack-packs.md` and name only its
matching skill in **Global Constraints** too. The plan also gets a **Test seams** list: each public boundary the tests
go through (an exported function, a CLI, a route), one line each on what a test there catches and what it misses. All
tests, the plan's test steps included, go only through these. Every task gets, right below its heading:

- `**Does:** <one plain sentence for a reader who doesn't know the code>`
- `**Depends on:** Task <n>, … | none`
- `**Adds:** <new files, types or classes, exported functions, config keys or flags, dependencies> | nothing new`:
  every new piece of surface.
- `**Size:** ~<N>`: the lines the task adds plus removes in its own files, one number.

A task's **Files** entries are plain paths (`` - Modify: `src/x.ts` ``), never `path:123-145`: the files check compares
them with the paths `git diff --numstat` prints, and a line range matches nothing. Name the lines in the task's steps
instead.

Split a file only where a task's `Adds:` already names the second unit.

After `writing-plans`' self-review, stop at its **Execution Handoff**: ask for no execution method and start no
execution skill. Link the plan in flow.md and come back to this flow; only the plan's gate asks for the method.

Run `node "<flow-root>/scripts/glance.mjs" "<plan.md>"` after every edit to the plan, so the block a gate shows matches
the plan below it. It writes the block, the plan's task graph and table, at the top of plan.md. When it fails, it says
why. A missing **Does:**, **Adds:** or **Size:** line doesn't fail it, so read its table as well: every task has all
four lines, and an empty `does` or a `?` under `adds` or `size` is a line to add.

A plan the run was given, or one outside `docs/features/<slug>/`, is linked from flow.md and never edited in place.
Check it with `node "<flow-root>/scripts/glance.mjs" --check "<plan>"`, which prints the same and writes nothing, and
name each failure or missing line instead of fixing it.
