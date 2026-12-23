# Direct script tests: plan

<!-- glance -->

```
Plan: Direct script tests: plan · 5 tasks · ~599 lines · 13 files
 1  [1 Merge main]
 2  [2 Drawing tests call draw… ←1]  [3 Checker tests call chec… ←1]
 3  [4 Renderer tests call ren… ←3]
 4  [5 Stryker's settings, the… ←2,3,4]

#  does                                                          files  adds                            size
1  Brings the branch up to date before anything is built, so t…  1      nothing new                     ~4
2  The bpmn skill's two test files run the drawing code in the…  4      the export of `draw`; `tests/…  ~100
3  The checker's tests run its code in their own process, and …  3      `main(args)` in check.mjs; `t…  ~320
4  The page renderer's tests run its code in their own process.  2      `main(args, root)` in render.…  ~140
5  Gives a mutation run half of the CPUs and a longer time lim…  3      `concurrency` and `timeoutFac…  ~35
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                    | what                                                                                           | req        |
| --------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------- |
| entry point     | `package.json:10`                                        | `npm run mutate:node`, the mutation run that has to see the scripts' code                      | R1, R2, R6 |
| entry point     | `plugins/default/skills/bpmn/scripts/draw.mjs:212`       | the draw command's entry guard: turns a thrown error into stderr and exit status 1             | R3, R4     |
| entry point     | `plugins/flows/skills/diagrams/scripts/check.mjs:353`    | the check command's entry guard, with argument reading, output lines and exit statuses 0, 1, 2 | R2, R3     |
| entry point     | `plugins/flows/skills/diagrams/scripts/render.mjs:573`   | the render command's entry guard, with usage text, page writing and exit statuses 0, 1, 2      | R2, R3     |
| call site       | `plugins/default/skills/bpmn/tests/arrows.test.mjs:185`  | starts draw.mjs for all 21 tests                                                               | R1         |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:77`     | starts draw.mjs for 19 of 20 tests                                                             | R1, R4     |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:292`    | a draw outside any test, which would overlap running tests once they share a process           | R7         |
| call site       | `plugins/flows/skills/diagrams/tests/check.test.mjs:34`  | starts check.mjs for 37 tests                                                                  | R2, R4, R7 |
| call site       | `plugins/flows/skills/diagrams/tests/check.test.mjs:47`  | the probe that skips 17 parser tests, also when the parser is broken                           | R5         |
| call site       | `plugins/flows/skills/diagrams/tests/render.test.mjs:26` | starts render.mjs for 20 tests, with an environment that drops Stryker's active mutant         | R2, R4, R7 |
| module touched  | `plugins/default/skills/bpmn/scripts/draw.mjs:122`       | `draw(path)`, not exported today                                                               | R1         |
| module touched  | `plugins/flows/skills/diagrams/scripts/check.mjs:163`    | one install promise per process, whatever cache folder the caller set                          | R2, R5     |
| module touched  | `stryker.config.mjs:25`                                  | the mutation run's settings: no runner count or time limit                                     | R6         |
| module touched  | `docs/components/mutation-testing.md:32`                 | says the default concurrency, a mutation run's time, what is uncovered                         | R8         |
| module touched  | `.github/skill-scanner.yaml:39`                          | the suppressions that say the tests start node                                                 |            |
| must not change | `plugins/default/skills/bpmn/SKILL.md:60`                | the draw command: its arguments, output, exit statuses and files                               | R3         |
| must not change | `plugins/flows/skills/diagrams/SKILL.md:87`              | the check command: one line per problem on stdout, exit status 1 on an error                   | R3         |
| must not change | `plugins/flows/skills/diagrams/SKILL.md:93`              | the render command: refuses to write a page when the check fails, warnings on stderr           | R3         |
| must not change | `scripts/install-skill-packages.mjs:16`                  | calls `parserFolder()` without arguments                                                       | R3         |
| must not change | `plugins/flows/skills/diagrams/tests/check.test.mjs:49`  | without the install, CI fails and an offline machine skips                                     | R5         |
| must not change | `scripts/test.mjs:94`                                    | left as it is: some of its mutants would start the real test suites                            |            |

### Flow

```flow
you      @1,1  You                                       {stage 1}
run      @2,1  Node mutation run | half of the CPUs      {key, stage 1}
tests    @3,1  Test files | arrows, draw, check, render  {stage 1}
code     @4,1  Script code | draw, check, render         {stage 2}
cmd      @3,2  Started command | a few real starts       {stage 3}
report   @5,1  Report | caught, surviving, uncovered     {db, stage 3}
you -> run: npm run mutate:node    {hot, stage 1}
run -> tests: one mutant at a time {hot, stage 1}
tests -> code: calls directly      {hot, new, stage 2}
tests -> cmd: exit status, streams {stage 3}
code -> report: mutants now seen   {hot, new, stage 3}
stage 1: You start a mutation run; it runs the test files that reach each mutant.
stage 2: The tests call the scripts' code in their own process, where Stryker can see it.
stage 3: A few tests still start the real command; the report no longer lists tested code as uncovered.
```

### Files

```files
~ plugins/default/skills/bpmn/scripts/draw.mjs  exports the function that draws
    ~ draw
+ plugins/default/skills/bpmn/tests/fixtures/call-draw.mjs  calls draw in a test and collects what it prints
    + callDraw
~ plugins/default/skills/bpmn/tests/arrows.test.mjs  calls draw, without a browser
    ~ draw
~ plugins/default/skills/bpmn/tests/draw.test.mjs  calls draw; starts the command where only a real start shows it
    ~ draw
~ plugins/flows/skills/diagrams/scripts/check.mjs  what the command does becomes a function; one install per cache folder
    + main
    ~ parserFolder
~ plugins/flows/skills/diagrams/scripts/render.mjs  what the command does becomes a function
    + main
+ plugins/flows/skills/diagrams/tests/fixtures/call-main.mjs  calls a script's main in a test and collects what it prints
    + callMain
    + isolatedEnv
~ plugins/flows/skills/diagrams/tests/check.test.mjs  calls the script's code; skips only when the parser can't be installed
    ~ check
    ~ isolated
~ plugins/flows/skills/diagrams/tests/render.test.mjs  calls the script's code
    ~ render
~ stryker.config.mjs  half of the CPUs and a longer time limit
~ AGENTS.md  the merge conflict with main, both sides kept
~ .github/skill-scanner.yaml  the reasons name only the starts that stay
~ docs/components/mutation-testing.md  the settings, the times, what stays uncovered and two rules for tests
```

### Seams

- arguments, printed lines and exit status: resolved in `main` of check.mjs and render.mjs and in draw.mjs's entry guard; never seen by `checkMarkdown`, `renderPage`, `draw`
- a test's environment variables and the collected output: resolved in `call-draw.mjs` and `call-main.mjs`; never seen by the scripts
- whether the parser can be installed: resolved in `parserFolder`; never seen by the single tests, which read one skip reason
- runner count and time limit: resolved in `stryker.config.mjs`; never seen by package.json or the tests

### Decisions

- **D1** How do the tests call the scripts? → check.mjs and render.mjs export `main`, which prints and returns the exit status, as scripts/test.mjs and prompts.mjs do; draw.mjs exports `draw`
- **D2** How is the full Node mutation run used? → by hand, now and then, not in CI; nearly 3 h is fine
- **D3** Which tests keep starting the real command? → 11. Draw: no npm, no browser, two first runs at once, same file twice, through a symlinked folder. Check: a copy of the skill, two in another working directory, printed problems with exit status 1. Render: the usage error, one that writes a page. The new check and render starts go through a symlinked folder too
- **D4** How many runners, and what time limit? → `concurrency: '50%'` and `timeoutFactor: 4`
- **D5** What is measured once it is built? → the five affected scripts (about 1 h 45 min, estimated); the full mutation run is the user's to start
- **D6** Does the branch take in main first? → yes, as the first step of the build; AGENTS.md conflicts
- **D7** One test helper or two? → one per skill, because the two skills ship in different plugins (the agent's call)
- **D8** How does a test run a command in another folder? → it never changes its own working directory, because Stryker then loses the result: render.mjs's `main` takes the folder as a second parameter, and check.mjs's two such tests start the command (the agent's call)
- **D9** When do the parser tests skip? → when `parserFolder()` fails; in CI the file fails instead (the agent's call)
- **D10** How does one process test several cache folders? → `parserFolder` keeps one install per cache folder (the agent's call)
- **D11** What do the reviewers' findings change? → the browser check looks for a real browser, `not a process file` calls `draw`, render's new real start gets its own cache, clearer names and page wording; the before/after comparison, merging main first and one delivery stay

## Global Constraints

- Seam: arguments, printed lines and exit status: resolved in `main` of check.mjs and render.mjs and in draw.mjs's entry guard; never seen by `checkMarkdown`, `renderPage`, `draw`
- Seam: a test's environment variables and the collected output: resolved in `call-draw.mjs` and `call-main.mjs`; never seen by the scripts
- Seam: whether the parser can be installed: resolved in `parserFolder`; never seen by the single tests, which read one skip reason
- Seam: runner count and time limit: resolved in `stryker.config.mjs`; never seen by package.json or the tests
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- The draw, check and render commands keep their stdout, stderr, exit statuses and files, byte for byte.
- A function a test calls never uses `process.exit`: Stryker counts a test file that exits 0 without output as passed.
- No test in the four files changes the working directory of its own process, and none awaits in-process script code outside a test, apart from the install checks (`packagesFolder()`, `parserFolder()`).
- Each entry guard stays one line starting `if (process.argv[1] && …`, right below its `// Stryker disable next-line all: …` comment. The `// Stryker disable all` around `installParser` and `packagesFolder` stays.
- Leave alone: scripts/test.mjs, package.json's `mutate:node`, parse.mjs, outline.mjs, `.claude-plugin/`.
- Use Node 26 (`nix develop` gives it). Run one `npm test`, build or mutation run at a time. Format only the changed files.
- Commit messages are one sentence without co-author lines; stage only the task's own files.
- No stack skill matches: the plan touches only JavaScript, Markdown and YAML.

## Test seams

- `draw(path)`, through `callDraw`: catches what the drawing code writes, prints and throws. Misses the entry guard, the exit status and stderr.
- `main(args)` of check.mjs and `main(args, root)` of render.mjs, through `callMain`: catches arguments, printed lines, stream and returned exit code. Misses the entry guard and the real exit status.
- The three started commands (11 tests): catch the entry guard, real exit status, streams, working directory and symlinked folders. Stryker doesn't see that code.
- `parserFolder()`, `parseDiagrams()`, `outlineFiles()`: catch an install that fails and a parser that is broken.

## Review Focus

- A check with two cache folders in one process: the second doesn't get the first one's install (Task 3, the existing `isolated` tests).
- A command started through a symlinked skill folder does its work instead of ending silently with status 0 (Tasks 2, 3, 4).
- A run without arguments gives the same message and exit status as before (Tasks 2, 3, 4: comparison step).
- An environment variable that wasn't set before a call is unset again after it, not the text `undefined` (Tasks 2 and 3: the helper deletes it; later tests on the real cache fail otherwise).
- A machine with an installed parser but no network runs the parser tests instead of skipping them (Task 3, step 4).

### Task 1: Merge main

**Does:** Brings the branch up to date before anything is built, so there is one conflict to solve now and none later. It delivers no requirement itself.
**Depends on:** none
**Adds:** nothing new
**Size:** ~4

**Files:**

- Modify: `AGENTS.md`

- [ ] **Step 1:** `git fetch origin && git merge origin/main`. Expected: one conflict, in `AGENTS.md`, under Checks. Keep both sides: main's longer `npm run scan-skills` line, then the branch's `Mutation testing, on demand only` line.
- [ ] **Step 2:** `npm ci`, then `node scripts/test.mjs node`. Expected: every file passes.
- [ ] **Step 3:** Commit the merge.

### Task 2: Drawing tests call draw.mjs

**Does:** The bpmn skill's two test files run the drawing code in their own process, without a browser where no test looks at the picture.
**Delivers:** R1, R3, R4, R7
**Depends on:** Task 1
**Adds:** the export of `draw`; `tests/fixtures/call-draw.mjs` with `callDraw`
**Size:** ~100

**Files:**

- Modify: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Create: `plugins/default/skills/bpmn/tests/fixtures/call-draw.mjs`
- Test: `plugins/default/skills/bpmn/tests/arrows.test.mjs`
- Test: `plugins/default/skills/bpmn/tests/draw.test.mjs`

```files
~ plugins/default/skills/bpmn/scripts/draw.mjs
    ~ draw
```

**Interfaces:**

- Produces: `callDraw(path, env = {})` → `Promise<{ code, out, err }>`, the shape `run()` in draw.test.mjs has.

- [ ] **Step 1: Write the helper.** `callDraw` sets `env`, collects `console.log` into `out`, awaits `draw(path)` and undoes both in `finally`. Code 0 when it returns; code 1 with the message in `err` when it throws, as the entry guard does. One call at a time.
- [ ] **Step 2: Convert arrows.test.mjs.** Its `draw()` calls `callDraw(file, { WEB_MCP_CHROME: <a path that doesn't exist> })`. Nothing in it starts a process any more.
- [ ] **Step 3: Convert draw.test.mjs.** `draw(content, { name, folder, env, drawWith })` defaults to `drawWith = callDraw` and to an `env` whose `WEB_MCP_CHROME` names a missing file; the five tests that look at a picture (`a picture`, `close-ups, …`, `every step is drawn`, `spaces and umlauts in the folder`, and `a broken browser`, which sets its own) pass an `env` without it. `run(path, env, script = DRAW)` stays as the real start. `not a process file` calls `callDraw` instead of `run`. These keep the real start through `drawWith: run`: `no npm` (also asserts empty stdout), `no browser`, both draws of `two first runs at once`, and the second draw of `same file, same diagram`; the first one is direct, so a value kept in memory shows as a difference.
- [ ] **Step 4: The draw outside a test** (`first`, which decides whether a browser is there) uses `drawWith: run` and an `env` without `WEB_MCP_CHROME`, because it has to look for a real browser. Say in a comment why it is a real start: tests already run by then and share the console, and a mutant that leaves a promise open would end the file without a result.
- [ ] **Step 5: Add the real start.**

```js
test('started through a symlinked folder', { skip: NEEDS_PACKAGES }, async () => {
  const link = join(temp(), 'skill');
  symlinkSync(join(dirname(DRAW), '..'), link, 'junction');
  const drawWith = (path, env) => run(path, env, join(link, 'scripts', 'draw.mjs'));
  const { code, out, bpmn } = await draw(SHORT, { drawWith });
  assert.equal(code, 0);
  assert.ok(out.includes(`Wrote ${bpmn}`), out);
});
```

- [ ] **Step 6:** Run both files. Expected: FAIL, draw.mjs has no export `draw`. Then export it; nothing else in draw.mjs changes.
- [ ] **Step 7:** Run both again. Expected: 21 and 21 pass, 0 skipped on a machine with a browser. Then draw.test.mjs once more without one (`WEB_MCP_CHROME` unset, an empty HOME whose path holds no UUID, `XDG_CACHE_HOME` at a cache that already has the libraries, a PATH with only `node`, `npm`, `sh` and `env`): 16 pass, 5 skipped with `no browser on this machine`.
- [ ] **Step 8: Break it on purpose:** `realpathSync` in the guard, `process.exitCode = 0`, `console.log` instead of `console.error` in the guard, and a `Math.random()` seed for the shuffle. Expected: draw.test.mjs fails each time.
- [ ] **Step 9: Compare the command** with the one of the commit before this task: a good process file, one with a mistake, a missing one, a wrong name and no argument. Expected: same stdout, stderr, exit status and written files.
- [ ] **Step 10:** Commit.

### Task 3: Checker tests call check.mjs and skip only without the parser

**Does:** The checker's tests run its code in their own process, and they stop skipping when the parser is broken.
**Delivers:** R2, R3, R4, R5, R7
**Depends on:** Task 1
**Adds:** `main(args)` in check.mjs; `tests/fixtures/call-main.mjs` with `callMain` and `isolatedEnv`
**Size:** ~320

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/check.mjs`
- Create: `plugins/flows/skills/diagrams/tests/fixtures/call-main.mjs`
- Test: `plugins/flows/skills/diagrams/tests/check.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/check.mjs
    + main
    ~ parserFolder
```

**Interfaces:**

- Produces: `callMain(main, args, env = {})` → `Promise<{ code, out, err }>`; `isolatedEnv(cache, bin)` → the five variables `PATH: bin` and `HOME`, `USERPROFILE`, `XDG_CACHE_HOME`, `LOCALAPPDATA`: `cache`.

- [ ] **Step 1: Write the helper.** `callMain` sets `env` on `process.env` (a value of `undefined` deletes the variable), replaces `console.log` and `console.error` with `mock.method` from `node:test`, awaits `main(args)`, and undoes all of it in `finally`. A variable that wasn't set before is deleted, not set to `undefined`. Its comment says: one call at a time, and why it takes no `cwd` (Stryker writes its result into the current working directory when it stops a failing file, so a changed one loses the result).
- [ ] **Step 2: Convert the tests.** `check()` becomes async and calls `callMain(main, [file, '--root', root], env)`. When a test passes `cwd` it starts the command instead, with `{ ...process.env, ...env }` (two tests: the relative cache folder and the other working directory). `isolated()` passes `isolatedEnv(temp(), bin)`. Every test that calls either becomes async and awaits it; assertions stay as they are. The copied-skill test (`leaves no node_modules in the skill folder`) keeps its real start.
- [ ] **Step 3: Add the real start.**

```js
test('the command, started through a symlinked folder, prints the problems on stdout and exits 1', () => {
  const folder = temp();
  symlinkSync(SKILL, join(folder, 'skill'), 'junction');
  const doc = join(folder, 'doc.md');
  writeFileSync(doc, fence('files', '+ ok.txt\nmove it'));
  const r = spawnSync(process.execPath, [join(folder, 'skill', 'scripts', 'check.mjs'), doc], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /^error: block 1: .*move it/);
  assert.equal(r.stderr, '');
});
```

- [ ] **Step 4: Replace the probe.** try/catch, not `.then`: a mutant that makes `parserFolder` return nothing would throw outside a test, and Stryker reports that as an error.

```js
let NEEDS_PARSER = false;
try {
  await parserFolder();
} catch (e) {
  if (process.env.CI) throw e;
  NEEDS_PARSER = `the parser cannot be installed (offline): ${e.message}`;
}
```

- [ ] **Step 5:** `node plugins/flows/skills/diagrams/tests/check.test.mjs`. Expected: FAIL, check.mjs has no export `main`.
- [ ] **Step 6: Change check.mjs.** Move the entry guard's body into `export async function main(args)`: the same lines, but `return 2` when the document can't be read and `return` 1 or 0 at the end. The guard becomes `process.exitCode = await main(process.argv.slice(2));`. The private `run(file, args, …)` stays. `parserFolder` stays callable without arguments and keeps its promises in a `Map` keyed by `cacheDir()`, so one process installs once per cache folder and doesn't retry a failed install.
- [ ] **Step 7:** Run the file again. Expected: 44 pass, 0 skipped. With `CI=1`, an empty `PATH` and an empty cache folder: exit 1, `npm was not found on PATH`. The same without `CI`: exit 0, 17 skipped.
- [ ] **Step 8: Break it on purpose,** one at a time, and undo each: call `runInCache('parse.mjs', [])` in `parseDiagrams`; end the child's stdin without `input`; drop `realpathSync` from the guard; drop `process.exitCode =`. Expected: the file fails each time.
- [ ] **Step 9: Compare the command** with the one of the commit before this task, on a document that passes, one with a warning, one with an error, a missing one and no argument, each also with `--root /tmp`. Expected: same stdout, stderr and exit status.
- [ ] **Step 10:** Commit.

### Task 4: Renderer tests call render.mjs

**Does:** The page renderer's tests run its code in their own process.
**Delivers:** R2, R3, R4, R7
**Depends on:** Task 3
**Adds:** `main(args, root)` in render.mjs
**Size:** ~140

**Files:**

- Modify: `plugins/flows/skills/diagrams/scripts/render.mjs`
- Test: `plugins/flows/skills/diagrams/tests/render.test.mjs`

```files
~ plugins/flows/skills/diagrams/scripts/render.mjs
    + main
```

**Interfaces:**

- Consumes: `callMain(main, args, env)` and `isolatedEnv(cache, bin)` from `tests/fixtures/call-main.mjs`.

- [ ] **Step 1: Convert the tests.** `render(markdown)` becomes async, loses its `args` parameter and calls `callMain((args) => main(args, dir), [doc, page], isolatedEnv(dir, dir))`. Every test that calls it becomes async and awaits it. The usage test starts the command with only `doc.md` and expects status 1 and the usage line on stderr.
- [ ] **Step 2: Add the real start.**

```js
test('the command, started through a symlinked folder, writes the page and checks paths in the working directory', () => {
  const cwd = temp();
  symlinkSync(SKILL, join(cwd, 'skill'), 'junction');
  writeFileSync(join(cwd, 'notes.md'), '# Notes\n');
  writeFileSync(join(cwd, 'doc.md'), fence('files', '~ notes.md\n~ gone.md'));
  const r = spawnSync(process.execPath, [join('skill', 'scripts', 'render.mjs'), 'doc.md', 'out.html'], {
    encoding: 'utf8',
    cwd,
    env: { ...process.env, ...isolatedEnv(cwd, cwd) },
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /gone\.md/);
  assert.doesNotMatch(r.stderr, /notes\.md/);
  assert.match(readFileSync(join(cwd, 'out.html'), 'utf8'), /^<!doctype html>/i);
});
```

- [ ] **Step 3:** `node plugins/flows/skills/diagrams/tests/render.test.mjs`. Expected: FAIL, render.mjs has no export `main`.
- [ ] **Step 4: Change render.mjs.** Move the entry guard's body into `export async function main([doc, out], root = process.cwd())`: the same lines and streams, `return 1` for the usage error, `return 2` for an unreadable document, `return 0` after the page is written, `return 1` when it is refused. The guard becomes `process.exitCode = await main(process.argv.slice(2));`.
- [ ] **Step 5:** Run the file again. Expected: 34 pass.
- [ ] **Step 6: Break it on purpose,** as in Task 3: `realpathSync`, `process.exitCode =`, and `root = '/'`. Expected: the file fails each time.
- [ ] **Step 7: Compare the command** as in Task 3, with the written page, plus one run without an output path and one into a folder that doesn't exist. Expected: no difference.
- [ ] **Step 8:** Commit.

### Task 5: Stryker's settings, the measurement and the mutation testing page

**Does:** Gives a mutation run half of the CPUs and a longer time limit, measures the five scripts, and writes down what is true now.
**Delivers:** R1, R2, R6, R7, R8
**Depends on:** Task 2, Task 3, Task 4
**Adds:** `concurrency` and `timeoutFactor` in stryker.config.mjs
**Size:** ~35

**Files:**

- Modify: `stryker.config.mjs`
- Modify: `docs/components/mutation-testing.md`
- Modify: `.github/skill-scanner.yaml`

- [ ] **Step 1:** Add `concurrency: '50%'` and `timeoutFactor: 4` below `tap`, with a one-line comment: more runners slow each other down until mutants hit the time limit, and Stryker counts those as caught.
- [ ] **Step 2: Keep the old report:** `cp -r reports/mutation reports/mutation-before` (gitignored; the next mutation run overwrites it).
- [ ] **Step 3: Measure.** `npm run mutate:node -- --mutate <arrows,draw,picture,check,render.mjs as one comma-separated list of paths>`, in the background, about 1 h 45 min (estimated). Expected: the log says `Creating 8 test runner process(es)` on 16 CPUs, and the report meets the goals:
  - check, render, draw and picture.mjs together: at most 100 NoCoverage.
  - arrows.mjs: fewer than 10 NoCoverage.
  - all five: Timeout at most 2% of Killed + Timeout, and no RuntimeError.

  When one is missed, look at those mutants and report them; don't add tests or change a goal without asking the user.

- [ ] **Step 4: Update the mutation testing page** with the measured numbers. It says "mutation run", never "run" alone.
  - Install: offline, only tests whose libraries aren't installed skip.
  - Running it: half of the CPUs, 4 times the normal test time, and a full Node mutation run of nearly 3 h (projected, not measured). The quick mutation run's 2 minutes hold for a file with quick tests; give the measured time for the drawing and checking scripts.
  - Reading the results: beside `rules.mjs`, name `parse.mjs`, `outline.mjs`, `install-skill-packages.mjs` and `scripts/test.mjs` as examples of code that stays uncovered in child processes; some mutants of the last one would start the real test suites. The timeouts that remain are mostly mutants that leave a promise open, which only the time limit ends.
  - What a change can break, two rules for tests of a script. Call its exported function, and start the command only for what one process can't show: the exit status, the streams, the working directory, a symlinked or copied folder, two processes at once, a fresh memory, or a result needed outside a test. And never change the working directory in a test, nor await in-process script code outside one, since Stryker can then report a caught mutant as an error; only the install checks (`packagesFolder()`, `parserFolder()`) are awaited there, inside a catch. Some older tests outside this work still change it (`gate-page.test.mjs`, `write-block.test.mjs`, `proc.test.ts`).
- [ ] **Step 5:** Take `tests/arrows.test.mjs` out of the bpmn entry's `paths` in `.github/skill-scanner.yaml`. Build, then `nix shell nixpkgs#pipx -c npm run scan-skills`. Expected: exit 0.
- [ ] **Step 6:** `npm test` and `npm run typecheck`. Expected: both pass.
- [ ] **Step 7:** Commit.
