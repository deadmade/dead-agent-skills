# Building

Read this before the first line of code of a build, a fix or a bump.

The builder brief below pastes this in:

**Before you write.** Read the task and the code it touches. List every place your change must reach: callers, tests,
fixtures, config, exports. Check what your change could break for users: data it would destroy or expose, callers that
stop working. That is scope. Extra features are not.

### Builder brief

Paste the text below into every implementer, task-review and fix prompt (the fix loop, a fix wave, a fix made after
review). The final review's single fix subagent gets it with the union of the plan's **Files** lists as its list, and so
does whoever fixes a failing check in the plan's sections after the last task (a fix subagent, or the main session in
native execution). When the main session writes the code itself, it follows the same text.

- **The brief clause**, verbatim: the deviation classes (the numbered list that opens **Deviations**), that a deviation
  is reported as `NEEDS_CONTEXT` and not decided, the task's **Files** list, and the plan's **Global Constraints** (the
  seam lines included) unless the brief hands over a task-brief file that holds the plan's `## Global Constraints`
  heading: check the file, since task-brief can stop before it. Then these lines: "Private names aren't deviations.
  Report a cleanup or idea outside the task as one line and don't do it. If a task asks you to pass a new signal through
  types, schemas, pipelines, or similar layers, stop and look for a more direct path." A task that seems to need one
  value threaded through many modules is a deviation.
  The coordinating session writes a reported cleanup or idea under **Parking lot**. The task reviewer reports a
  deviation it finds as one, not as a quality note.
- **Before you write**, as its step gives it.
- **The smallest complete change**, **Never cut** and **Tests**, verbatim as below.
- The stack's skill, by name, as `<flow-root>/references/stack-packs.md` says.

**The smallest complete change.** Take the first option that fully works:

1. Does it need to exist? Skip features, options and flexibility nobody asked for, and name them in one line. A vague
   request ("build me X") gets the smallest version that does the core job.
2. Already in this codebase (a helper, component, service, pattern)? Use it the way the surrounding code does.
3. Standard library or a platform feature? Use it, unless the project has its own. A house component beats a native
   widget.
4. An installed dependency? Use it. Never add a dependency for a few lines.
5. Can it be one line a reader gets at a glance? One line.
6. Otherwise: the minimum code that works.

- Be lazy about the solution, never about the change itself: finish every part the task needs, including the
  callers, tests and fixtures your change breaks.
- No abstraction, wrapper, type conversion, option, config, boilerplate or "for later" code nobody asked for. Keep
  values in the form the platform already gives you. Deletion beats addition. Keep the structure the codebase already
  has: its layers, interfaces and conventions.
- The shortest working diff wins, once you know everything it must touch. A one-liner that needs decoding is not
  short.
- Comment only the why the code cannot show, in one line.
- Bug fix: before you edit, grep every caller of the function you touch, then fix the root cause once in the shared
  code.
- Code you move or merge keeps its error handling and validation.
- Between options of equal size, take the one that is correct on edge cases.
- A shortcut with a known limit gets a code comment in this form: `shortcut: <the limit>, <when to upgrade>`.

Never cut: validation at trust boundaries, error handling that prevents data loss, security, accessibility, the
calibration real hardware needs, anything the user asked for.

**Tests.** A behaviour change gets its failing test first; a rename, a move, config, generated code and prose get
none. Tests go only through the plan's **Test seams** (without a plan, the code path the change is on), one test per
behaviour the spec states; no tests of private helpers, of the framework or of the language. The plan's Review Focus
tests count towards that, not on top of it.

### Deviations

The approved plan is the contract, and each task's **Files** list is part of it. A deviation is anything the plan
doesn't decide:

1. a new or changed public interface;
2. a new library or outside call;
3. a changed data flow or error handling;
4. a file the task didn't list (what the build generates, or the repository documents as generated, counts as listed);
5. for a task with an `**Adds:**` line: a new type, exported function, flag, config key or dependency that line
   doesn't name;
6. for a plan with **Test seams**: a test through a seam that list doesn't name.

Private names aren't deviations. A cleanup or idea outside the task is one line under **Parking lot** in flow.md
(`file`: what), and not done.

**The fifth stop** (an execution skill names four of its own). A deviation is never ruled on, by the coordinating
session or by a subagent. The coordinating session writes it under **Deviations** in flow.md as `### <deviation>` with
`Status: open` (then what, why the plan doesn't hold, options with a recommendation) and sets `now:` to
`Waiting for you: …`. Ask with the AskUserQuestion tool; the build goes on only after the answer, and after the user approved any
change to the plan. The answer is recorded as `Status: decided <date>: <what>`. A subagent that meets a deviation
stops and reports `NEEDS_CONTEXT` with the decision, the options and its recommendation; the coordinating session asks.

- **Added tasks.** A task the user adds during the build goes at the end of plan.md, when the run has one, under the
  next free number, never a letter, with its own `**Depends on:**` line and below that
  `**Added:** <date>, by the user's decision "<its heading under Deviations>".`

**The files check.** The coordinating session runs it itself for every task, also when execution is native and no
task reviewer runs. It compares two snapshots of the tree, so what was there before the task doesn't count.

- When a task starts, run `node "<flow-root>/scripts/snapshot.mjs"` in the run's working tree. It saves that tree, new
  files included, and prints an id, the task's base: write `Task <N>: base <id>` under **Tasks** in flow.md.
  When it can't open a file, ask the user to make that file readable, move it or have git ignore it, then run it again.
- When the task's code is done, before its task review where one runs, run the script again for the second id, and
  `git -c core.quotePath=false diff --no-renames --numstat <base> <second id>`. Never counted: generated output, the
  run's own record (its folder under `docs/features/`, a review's file under `docs/audits/`), and files that an older
  run's line lists as untracked at start. When git no longer has the base (its clean-up may delete a snapshot after two
  weeks), use the last commit from before the task instead, and say so. Check the rest:
  1. Files: each path it prints is on the task's **Files** list.
  2. Size, for a task with a `**Size:** ~N` line: the lines added plus removed in the listed paths.
  3. Adds, for a task with an `**Adds:**` line: the new types, exported functions, flags, config keys and dependencies
     in `git diff <base> <second id>`, compared with that line.
- Add the result to the task's line: `files clean`, or `deviation` (`deviation (adds: <name>)` for Adds) with the
  decision it went to under **Deviations**, which holds only decisions that go to the user.
- A size of more than twice N is no deviation: add `size <n> of ~<N>` to the line, write one line under **Rulings**, and
  go on.

**Rulings.** Every other call the build makes on its own (a pre-flight conflict, a plan ambiguity, a parked finding,
a private name) is one line under **Rulings** in flow.md, written as it is made:
`<date>, Task <N>: <what was decided> — <why> — <what it costs if wrong>`.
