# Mutation testing: plan

<!-- glance -->

```
Plan: Mutation testing: plan · 4 tasks · ~213 lines · 24 files
 1  [1 "a broken browser" find…]
 2  [2 The Node mutation run ←1]
 3  [3 The Rust mutation run ←2]
 4  [4 Documentation and gloss… ←2,3]

#  does                                                          files  adds                            size
1  Makes the bpmn test "a broken browser" pass on machines who…  1      nothing new                     ~5
2  Adds `npm run mutate:node`, which runs StrykerJS over every…  17     `stryker.config.mjs`; `script…  ~90
3  Adds `npm run mutate:rust`, which runs cargo-mutants over a…  3      `.cargo/mutants.toml`; `npm r…  ~18
4  Documents how to install, run and read mutation testing, ho…  3      `docs/components/mutation-tes…  ~100
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                     | what                                                                                                   | req        |
| --------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------- |
| entry point     | `package.json:9`                                          | `npm test` and its siblings; `mutate:node` and `mutate:rust` sit next to them                          | R1, R2, R4 |
| call site       | `scripts/test.mjs:10`                                     | the one list of Node test files; the mutation run takes its test files from it                         | R1         |
| call site       | `scripts/test.mjs:46`                                     | the build of `.claude-plugin/` that many Node tests read before they run                               | R1         |
| call site       | `scripts/test.mjs:62`                                     | the Rust suite: build the fake browser, then `cargo test --workspace`                                  | R2         |
| call site       | `scripts/tutor-leaks.mjs:304`                             | one of 12 entry guards; flipped by a mutant inside a test, it would start billed `claude` sessions     | R3         |
| call site       | `scripts/test.mjs:158`                                    | entry guard; flipped, `main()` and `check-repo.mjs` start each other without end                       | R3         |
| call site       | `tools/upstream-sync/src/system/context.ts:13`            | runs git with a `cwd`; a mutant that drops it reaches the real repository from the copy                | R3         |
| call site       | `plugins/default/skills/bpmn/scripts/draw.mjs:51`         | builds its cache path from HOME; the spike's mutant of it wrote into the checkout                      | R3         |
| call site       | `plugins/default/skills/bpmn/scripts/picture.mjs:37`      | finds `chromium` on PATH, where "a broken browser" puts `WEB_MCP_CHROME`'s folder                      | R1         |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:324`     | "a broken browser" blanks `WEB_MCP_CHROME` and so finds no browser on machines that have only that one | R1         |
| call site       | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:731` | `client()` is serialized into the page, so it stays unmutated                                          | R1         |
| call site       | `tools/web/browser-core/src/browser.rs:987`               | unit tests find the fake browser next to their test binary, not by cargo's name                        | R2         |
| module touched  | `.gitignore:1`                                            | the tools' copies and reports stay out of git                                                          | R3         |
| module touched  | `treefmt.toml:4`                                          | the vendored paths, which are never mutated                                                            | R1         |
| module touched  | `flake.nix:1`                                             | the dev shell that gives the tools                                                                     | R2, R5     |
| module touched  | `AGENTS.md:68`                                            | the checks and the hand-updated tools                                                                  | R5         |
| module touched  | `GLOSSARY.md:76`                                          | the Testing terms the docs use                                                                         | R5         |
| must not change | `.github/workflows/test.yml:15`                           | the required `test` jobs keep their names and steps (`npm ci` installs two more dev dependencies)      | R3         |
| must not change | `scripts/test.mjs:34`                                     | every tracked test file is run by a suite                                                              | R3         |
| must not change | `scripts/test.mjs:50`                                     | `npm test` runs the same suites as today                                                               | R3         |
| new file        | `stryker.config.mjs`                                      | which Node sources are mutated and how their tests run                                                 | R1, R6     |
| new file        | `.cargo/mutants.toml`                                     | which Rust code is skipped and where its report goes                                                   | R2         |
| new file        | `scripts/stryker-config.test.mjs`                         | the mutate list leaves out tests, fixtures and vendored files                                          | R1         |
| new file        | `docs/components/mutation-testing.md`                     | how to run it, how long it takes, how to read the results                                              | R5         |

### Flow

```flow
you      @1,1  You                                        {stage 1}
node     @2,1  Node mutation run | StrykerJS, temp HOME    {key, new, stage 2}
rust     @2,2  Rust mutation run | cargo-mutants           {key, new, stage 2}
copy     @3,1  Copy of the repository | per run            {new, stage 2}
suite    @4,1  Node tests | npm test's files               {stage 2}
cargo    @4,2  cargo test | per crate                      {stage 2}
report   @5,1  Report | surviving mutants                  {new, db, stage 3}
you -> node: npm run mutate:node      {hot, stage 1}
you -> rust: npm run mutate:rust      {stage 1}
node -> copy: mutates                 {hot, new, stage 2}
rust -> cargo: per mutant             {new, stage 2}
copy -> suite: per mutant             {hot, new, stage 2}
suite -> report: caught or surviving  {hot, new, stage 3}
cargo -> report: caught or surviving  {new, stage 3}
stage 1: You start a mutation run on your machine, for Node, Rust or a few files.
stage 2: Each tool makes one mutant at a time in a copy, with a throwaway HOME for Node, and runs the existing tests.
stage 3: The surviving mutants are listed for you.
```

### Files

```files
~ package.json  the mutate:node and mutate:rust scripts; StrykerJS as dev dependencies
~ package-lock.json  the new dev dependencies
+ stryker.config.mjs  which Node sources are mutated and how their tests run
+ scripts/stryker-config.test.mjs  keeps the mutate list free of tests, fixtures and vendored paths
+ .cargo/mutants.toml  which Rust code is skipped and where its report goes
~ scripts/test.mjs  hands its test list and vendored filter to the mutation run; its entry guard left unmutated
~ plugins/default/skills/bpmn/tests/draw.test.mjs  "a broken browser" finds WEB_MCP_CHROME's browser on PATH
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  client() and the entry guard left unmutated
~ scripts/place-binaries.mjs  its entry guard left unmutated
~ tools/upstream-sync/src/cli.ts  its entry guard left unmutated
~ scripts/tutor-leaks.mjs  its entry guard left unmutated
~ scripts/flows-uses.mjs  its entry guard left unmutated
~ plugins/default/skills/bpmn/scripts/draw.mjs  its entry guard left unmutated
~ plugins/flows/scripts/glance.mjs  its entry guard left unmutated
~ plugins/flows/skills/tutor/scripts/write-block.mjs  its entry guard left unmutated
~ plugins/flows/skills/diagrams/scripts/render.mjs  its entry guard left unmutated
~ plugins/flows/skills/diagrams/scripts/outline.mjs  its entry guard left unmutated
~ plugins/flows/skills/diagrams/scripts/check.mjs  its entry guard left unmutated
~ .gitignore  the tools' copies and reports
~ flake.nix  cargo-mutants in the dev shell
~ AGENTS.md  the commands, and cargo-mutants among the tools updated by hand
~ GLOSSARY.md  Testing terms: Mutant, Caught, Surviving and Uncovered mutant, Mutation run
+ docs/components/mutation-testing.md  how to run it and read the results
stryker.config.mjs uses scripts/test.mjs
```

### Seams

- The Node mutation run's environment (temporary HOME, the lasting mutation cache, the git ceiling, cleared Claude
  credentials): resolved in `package.json`'s `mutate:node` script; never seen by `stryker.config.mjs`, the sources or
  the tests.
- Which Node test files run and which paths are vendored: resolved in `scripts/test.mjs` (from `treefmt.toml`'s
  excludes); never seen by `stryker.config.mjs` except through what `scripts/test.mjs` exports.
- Which Rust code is mutated and which tests face it: resolved in `.cargo/mutants.toml` and `package.json`'s
  `mutate:rust` script; never seen by the crates' source (no `mutants` dependency, no `#[mutants::skip]`).

### Decisions

- **D1** How are the two runs started? → Two npm scripts with no wrapper script file: `npm run mutate:node` runs
  StrykerJS with `stryker.config.mjs`; `npm run mutate:rust` runs `cargo mutants` with `.cargo/mutants.toml` (two runs,
  D4). Node file filters go straight to Stryker; quick Rust runs call `cargo mutants` directly (D12).
- **D2** How is cargo-mutants installed? → In flake.nix's dev shell, updated with flake.lock; the docs give
  `cargo install --locked cargo-mutants` for machines without Nix. No pinned version.
- **D3** How does the Node run keep mutants from writing into the user's files? → `npm run mutate:node` points HOME at
  a new temporary folder and `XDG_CACHE_HOME` at a lasting cache used only by mutation runs
  (`${XDG_CACHE_HOME:-$HOME/.cache}/dead-agent-skills-mutation`), so the drawing libraries download once and a bad
  mutant can spoil at most that folder. Picture tests that look for Chrome under `~/.agent-browser` find none there.
- **D4** How does the Rust run handle browser-core, whose tests need web-mcp's fake browser? → Two runs chained in
  `npm run mutate:rust`: the other three crates, then browser-core against its own and web-mcp's tests
  (`--test-package=browser-core,web-mcp --baseline=skip --timeout 300`, measured to work). No Rust code change.
- **D5** How many parallel jobs does the Rust run use? → 4, as `-j 4` in `npm run mutate:rust` (cargo-mutants 27.1.0
  refuses a `jobs` key in `.cargo/mutants.toml`, measured); the docs call a full run an overnight run (estimated
  4–7 h) and give `cargo mutants -j 4 --file <path>` for a quick check.
- **D6** How is gate-page.mjs's browser-side `client()` kept unmutated? → `// Stryker disable all` and
  `// Stryker restore all` around it in the source.
- **D7** `draw.test.mjs` "a broken browser" fails on machines whose only browser is `WEB_MCP_CHROME` (this one), since
  the test blanks it, and a failing test stops Stryker. How is it fixed? → The test puts `WEB_MCP_CHROME`'s folder on
  its PATH, where `picture.mjs` looks for `chromium`; it keeps running in CI (plan review P2).
- **D8** How are mutants kept from switching on a script's own entry code inside a test (billed `claude` sessions,
  endless process chains, rewritten files)? → `// Stryker disable next-line all` on the 12 entry guards, and
  `mutate:node` clears `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN` and `CLAUDE_CODE_OAUTH_TOKEN` and sets `CLAUDE_CONFIG_DIR` inside the
  temporary HOME (plan review P1).
- **D9** What does Stryker leave out of its copy? → `/.claude-plugin`, `/target`, `/reports`, `/.direnv` (folder
  symlinks crash its copy) and `/.web` (plan review P3).
- **D10** How is git kept from walking out of the copy into the real repository? → `mutate:node` sets
  `GIT_CEILING_DIRECTORIES` to the checkout's `.stryker-tmp` (plan review P4).
- **D11** How does the browser-core half know its tests pass, with no baseline? → `mutate:rust` runs
  `cargo test --locked -p browser-core -p web-mcp` first; when it fails, the half is skipped, its old report removed and
  the skip printed and returned as the exit status (plan review P6, fix check).
- **D12** How does a quick run keep the full report? → Quick Rust runs, browser-core's included, write to `reports/mutants/quick`; the docs say
  to copy `reports/mutation/` before a quick Node run, since Stryker has no flag for report names (plan review P7).
- **D13** What does the config test check? → Only the mutate list (no tests, fixtures, vendored or implementation
  paths; known first-party files in), with paths normalised to `/` so it holds on the Windows job (plan review P8).
- **D14** Names → `mutate:node` (not `mutate`), `reports/mutants/servers` for the three crates' report, and the
  glossary's words in labels and docs; GLOSSARY.md gains Caught mutant and Mutation run (plan review P9).

## Global Constraints

- The Node mutation run's environment (temporary HOME, the lasting mutation cache, the git ceiling, cleared Claude
  credentials): resolved in `package.json`'s `mutate:node` script; never seen by `stryker.config.mjs`, the sources or
  the tests.
- Which Node test files run and which paths are vendored: resolved in `scripts/test.mjs` (from `treefmt.toml`'s
  excludes); never seen by `stryker.config.mjs` except through what `scripts/test.mjs` exports.
- Which Rust code is mutated and which tests face it: resolved in `.cargo/mutants.toml` and `package.json`'s
  `mutate:rust` script; never seen by the crates' source (no `mutants` dependency, no `#[mutants::skip]`).
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack skill: rust-skills `rust-best-practices`, only if a task ends up touching Rust source (none is planned).
- Linux only for mutation runs (Windows is a non-goal), but every test added or changed must pass on the required
  `test (windows-latest)` job too. Node 26 from `nix develop`; tool versions exact in `package.json`
  (`@stryker-mutator/core` and `@stryker-mutator/tap-runner` `10.2.0`, as the spike measured).
- No change to `.github/workflows/`, to the suites `npm test` runs, or to any Rust source.
- Use the glossary's words (Mutant, Caught mutant, Surviving mutant, Uncovered mutant, Mutation run) in docs and
  comments; the tools' own words (Killed, Survived, NoCoverage, missed) only where naming their output.
- Format only changed files (`treefmt <files>`, or prettier `--print-width 120 --single-quote` without Nix). Commit
  messages are one sentence with no co-author lines; stage with `git add -- <paths>`.

## Test seams

- `stryker.config.mjs`'s default export, imported by `scripts/stryker-config.test.mjs`: catches a mutate list that
  takes in tests, fixtures, vendored or implementation-pack files, or loses first-party ones; misses whether Stryker
  accepts the config and how a mutation run behaves.
- `npm run mutate:node -- --mutate <file>` (by hand, minutes): catches broken wiring, instrumented code that Node
  can't strip, a failing dry run, writes into HOME, the real repository or tracked files; misses full-run time.
- `cargo mutants --list` and `cargo mutants` on a shard or file (by hand): catches a config cargo-mutants refuses,
  wrong exclusions (2,925 mutants expected) and a failing baseline; misses full-run time.
- `plugins/default/skills/bpmn/tests/draw.test.mjs` under `npm test`, with the real and with a temporary HOME: catches
  "a broken browser" not finding the browser `WEB_MCP_CHROME` names; misses machines with other browser layouts.

## Review Focus

- A quick Rust run on a browser-core file with plain `cargo mutants --file …` fails its baseline (no fake browser): the
  docs send browser-core files through the browser-core command, with its `cargo test` first. Task 4 states it.
- A path newly added to `treefmt.toml`'s excludes must leave the mutate list: Task 2's config test checks every entry.
- A machine where one test already fails: Stryker stops in its dry run naming the file; the docs say to make
  `npm test` pass first. Task 4 states it.
- Ctrl-C during a Node mutation run: Task 2 Step 9 checks what is left behind; the docs say how to stop stragglers.
- A mutant that switches on a script's entry code inside a test: Task 2's guard comments and cleared credentials;
  Step 8 checks that no `claude` process started.

### Task 1: "a broken browser" finds the browser WEB_MCP_CHROME names

**Does:** Makes the bpmn test "a broken browser" pass on machines whose only browser is the one `WEB_MCP_CHROME`
names, such as this one, by putting that browser's folder on the test's PATH, so `npm test` passes there and a
mutation run can start; it keeps running in CI.
**Delivers:** R1
**Depends on:** none
**Adds:** nothing new
**Size:** ~5

**Files:**

- Modify: `plugins/default/skills/bpmn/tests/draw.test.mjs`

- [ ] **Step 1: See it fail today.**
      `nix develop -c node --test --test-name-pattern='a broken browser' plugins/default/skills/bpmn/tests/draw.test.mjs`.
      Expected here: 1 fail, "chrome-9999… did not start", `order.png` missing.
- [ ] **Step 2: Fix the env.** In the test's `env` (line 334), when `process.env.WEB_MCP_CHROME` is an absolute path,
      put its folder in front of `PATH` (`delimiter` from `node:path`); otherwise leave `PATH` as it is. `picture.mjs:37`
      then finds it as `chromium` after the broken one. If the folder's binary isn't named one of `picture.mjs`'s
      names, say so in the step's result instead of renaming anything.
- [ ] **Step 3: Run it again**, once as in Step 1 and once with `HOME=$(mktemp -d)`. Expected both times: 1 pass. Then
      `nix develop -c node scripts/test.mjs node`: 0 fail.
- [ ] **Step 4: Commit.** `git add -- plugins/default/skills/bpmn/tests/draw.test.mjs`, message
      "Let the broken-browser bpmn test fall back to the browser WEB_MCP_CHROME names."

### Task 2: The Node mutation run

**Does:** Adds `npm run mutate:node`, which runs StrykerJS over every first-party Node source file against the test
files `npm test` runs, in an environment that keeps mutants away from HOME, the real repository and Claude
credentials, and writes an HTML and JSON report of the surviving mutants.
**Delivers:** R1, R3, R4, R6
**Depends on:** Task 1
**Adds:** `stryker.config.mjs`; `scripts/stryker-config.test.mjs`; `npm run mutate:node`; exports `suiteFiles` and
`vendoredPath` from `scripts/test.mjs`; dev dependencies `@stryker-mutator/core` and `@stryker-mutator/tap-runner`
`10.2.0`; `.gitignore` entries `/reports/` and `/.stryker-tmp/`; `Stryker disable` comments on 12 entry guards and
around gate-page's `client()`
**Size:** ~90

**Files:**

- Create: `stryker.config.mjs`
- Create: `scripts/stryker-config.test.mjs`
- Modify: `scripts/test.mjs`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `.gitignore`
- Modify: `plugins/flows/skills/diagrams/scripts/gate-page.mjs`
- Modify: `scripts/place-binaries.mjs`
- Modify: `tools/upstream-sync/src/cli.ts`
- Modify: `scripts/tutor-leaks.mjs`
- Modify: `scripts/flows-uses.mjs`
- Modify: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Modify: `plugins/flows/scripts/glance.mjs`
- Modify: `plugins/flows/skills/tutor/scripts/write-block.mjs`
- Modify: `plugins/flows/skills/diagrams/scripts/render.mjs`
- Modify: `plugins/flows/skills/diagrams/scripts/outline.mjs`
- Modify: `plugins/flows/skills/diagrams/scripts/check.mjs`

```files
+ stryker.config.mjs  the mutate list, the tap runner on npm test's files, what the copy leaves out
+ scripts/stryker-config.test.mjs  the mutate list stays free of tests, fixtures and vendored paths
~ scripts/test.mjs  exports the test list and the vendored filter; entry guard left unmutated
    ~ suiteFiles  exported
    ~ vendoredPath  exported
~ package.json  mutate:node script and the two dev dependencies
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  Stryker leaves client() and the entry guard alone
    ~ client  wrapped in disable and restore comments
stryker.config.mjs uses scripts/test.mjs
scripts/stryker-config.test.mjs uses stryker.config.mjs
```

**Interfaces:**

- Produces: `export function suiteFiles(root: string): { node: string[] }` and
  `export function vendoredPath(root: string): (p: string) => boolean` in `scripts/test.mjs` (today's functions,
  exported unchanged); `stryker.config.mjs`'s default export, a StrykerJS options object; `reports/` (gitignored),
  which Task 3 also writes into.

- [ ] **Step 1: Write the failing test** `scripts/stryker-config.test.mjs` (repo root from `import.meta.dirname`),
      `test('mutates first-party sources only')`: `config.mutate` includes `tools/installer/core/settings.ts`,
      `tools/upstream-sync/src/text.ts` and `plugins/default/hooks/rules.mjs`; every entry uses `/` only; no entry
      matches `/\.test\./`, `/\/fixtures\//` or `vendoredPath(root)`, and none starts with
      `plugins/opt-in/implementation/`.
- [ ] **Step 2: Run it.** `nix develop -c node --test scripts/stryker-config.test.mjs`. Expected: FAIL, the config
      module doesn't exist.
- [ ] **Step 3: Export the two functions** from `scripts/test.mjs` (add `export`; nothing else changes there).
- [ ] **Step 4: Write `stryker.config.mjs`** at the root, its paths relative to its own folder:
  - `mutate`: every `{scripts,tools,plugins}/**/*.{ts,mjs}` file (excluding `**/node_modules/**` and `**/target/**`,
    as `suiteFiles` does, and with `\` turned into `/` as `suiteFiles` does) that isn't a test name, under
    `fixtures/`, a `.d.ts`, vendored, or under `plugins/opt-in/implementation/`. The spike's list had 76 files.
  - `testRunner: 'tap'`, `tap: { testFiles: suiteFiles(root).node }`.
  - `disableTypeChecks: false` (the default stamps `@ts-nocheck` on fixtures and breaks `check.test.mjs`).
  - `buildCommand: 'node tools/harness-compiler/src/cli.ts build'` and
    `ignorePatterns: ['/.claude-plugin', '/target', '/reports', '/.direnv', '/.web']` (Stryker ignores `.gitignore`,
    and `.direnv`'s folder symlinks crash its copy).
  - `reporters: ['html', 'json', 'clear-text', 'progress']` (the JSON is for agents reading the results). Leave
    checkers, coverage analysis, concurrency, timeouts and the temp folder at their defaults.
- [ ] **Step 5: Keep code unmutated where a mutant does harm.** In `gate-page.mjs`, `// Stryker disable all` on the
      line before `function client(DATA) {` (line 731) and `// Stryker restore all` after its closing brace (line
      1209): the function is serialized into the page. On the line before each of the 12 entry guards
      (`scripts/place-binaries.mjs:110`, `tools/upstream-sync/src/cli.ts:76`, `scripts/test.mjs:158`,
      `scripts/tutor-leaks.mjs:304`, `scripts/flows-uses.mjs:252`, `plugins/default/skills/bpmn/scripts/draw.mjs:209`,
      `plugins/flows/scripts/glance.mjs:291`, `plugins/flows/skills/tutor/scripts/write-block.mjs:126`,
      `plugins/flows/skills/diagrams/scripts/render.mjs:601`, `plugins/flows/skills/diagrams/scripts/outline.mjs:95`,
      `plugins/flows/skills/diagrams/scripts/check.mjs:346`, `plugins/flows/skills/diagrams/scripts/gate-page.mjs:1264`):
      `// Stryker disable next-line all: a mutant here would run the script's main() inside a test.` Line numbers
      are today's; find each by its `if (` guard.
- [ ] **Step 6: Run the test.** As in Step 2. Expected: PASS.
- [ ] **Step 7: Add the tool and the script.** `npm i -D --save-exact @stryker-mutator/core@10.2.0
@stryker-mutator/tap-runner@10.2.0`. Add `mutate:node` so that it, in this order: sets `XDG_CACHE_HOME` in a statement of its own, before HOME changes, to
      `<base>/dead-agent-skills-mutation`, where `<base>` is the inherited `XDG_CACHE_HOME` when it is absolute and
      `$HOME/.cache` otherwise (the drawing scripts ignore a relative one, `draw.mjs:48`); makes a temporary folder `T` removed on exit (`trap`); sets
      `HOME=$T`, `CLAUDE_CONFIG_DIR=$T/.claude`, `GIT_CEILING_DIRECTORIES=$PWD/.stryker-tmp`; unsets
      `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN` and `CLAUDE_CODE_OAUTH_TOKEN`; ends with `stryker run`, so arguments after `--` reach it. Add `/reports/` and
      `/.stryker-tmp/` to `.gitignore` with a comment line: the mutation runs' reports and copies.
- [ ] **Step 8: Verify a quick run.** If `reports/mutation/` holds a full report, copy it aside first. Note `git worktree list` and
      `pgrep -a -x claude` first. Then
      `nix develop -c npm run mutate:node -- --mutate tools/upstream-sync/src/text.ts`. Expected: the dry run passes;
      about 217 mutants (spike: 161 caught, 36 surviving, 20 uncovered); `reports/mutation/mutation.html` and `.json`
      exist; `git status --short` shows only this task's files; `git worktree list` is unchanged; no
      `~/dead-agent-skills/bpmn-node` and no new entry in `~/.cache/dead-agent-skills`; once the run has ended, `pgrep -a -x claude` shows no process the earlier listing lacked. Run it once more: the drawing libraries are not downloaded again.
- [ ] **Step 9: Verify a stopped run.** Start the same command, press Ctrl-C once the mutants start, then check
      `git status --short`, `git worktree list`, that `T` is gone and `pgrep -af 'stryker|hook.cjs'`; write down what
      is left behind for Task 4.
- [ ] **Step 10: Verify gate-page and spawned code** (these quick runs overwrite `reports/mutation/` too). `nix develop -c npm run mutate:node -- --mutate
plugins/flows/skills/diagrams/scripts/gate-page.mjs --dryRunOnly`: the dry run passes (no
      `stryMutAct_… is not defined`). `nix develop -c npm run mutate:node -- --mutate plugins/default/hooks/rules.mjs`:
      its mutant is uncovered (Stryker: NoCoverage) (R6).
- [ ] **Step 11: Run the suites.** `nix develop -c node scripts/test.mjs repo node` and `npm run typecheck`: pass.
- [ ] **Step 12: Commit.** `git add -- stryker.config.mjs scripts/stryker-config.test.mjs scripts/test.mjs
package.json package-lock.json .gitignore` plus the eleven other files with a guard comment, message "Add npm run
      mutate:node, a StrykerJS mutation run over the Node code kept away from HOME, the repository and credentials."

### Task 3: The Rust mutation run

**Does:** Adds `npm run mutate:rust`, which runs cargo-mutants over ado-mcp, http-runner and web-mcp, then, once
browser-core's and web-mcp's tests pass, over browser-core against both crates' tests, with 4 jobs, and puts
cargo-mutants in the Nix dev shell.
**Delivers:** R2, R3, R4
**Depends on:** Task 2
**Adds:** `.cargo/mutants.toml`; `npm run mutate:rust`; `cargo-mutants` in flake.nix's dev shell
**Size:** ~18

**Files:**

- Create: `.cargo/mutants.toml`
- Modify: `package.json`
- Modify: `flake.nix`

- [ ] **Step 1: Add cargo-mutants to the dev shell.** Append `cargo-mutants` to the `packages` list at
      `flake.nix:101`; leave the shell and enter it again from the root (`nix develop` from the root only);
      `cargo mutants --version` prints 27.1.0 (the repo's nixpkgs, measured).
- [ ] **Step 2: Write `.cargo/mutants.toml`** with `exclude_globs = ["**/tests/**"]` (test helpers and the fake
      binaries), `exclude_re = ["fake_agent_browser", "with_chrome"]` (test-only code in browser-core),
      `gitignore = true` (the copies leave out `node_modules`, `.claude-plugin/`, `reports/` and `target/`) and
      `output = "reports/mutants/quick"` (direct runs, browser-core's quick ones included, never overwrite the full reports), each with a one-line reason.
      There is no `jobs` key: cargo-mutants refuses it.
- [ ] **Step 3: Check the list.** `cargo mutants --list | wc -l` → 2925; `cargo mutants --list -p browser-core | wc
-l` → 223 (measured with these exclusions).
- [ ] **Step 4: Add the script** `mutate:rust`, which takes no arguments: first `cargo mutants -j 4 -p ado-mcp -p
http-runner -p web-mcp -o reports/mutants/servers`; then `cargo test --locked -p browser-core -p web-mcp` and,
      only if it passes, `cargo mutants -j 4 -p browser-core --test-package=browser-core,web-mcp --baseline=skip
--timeout 300 -o reports/mutants/browser-core`. The browser-core half runs whatever the first half's exit was.
      When its `cargo test` fails, the script prints that browser-core was skipped, why, and the first half's status, removes
      `reports/mutants/browser-core` so no old report reads as current, and exits with that test's status. Otherwise
      it exits with the first non-zero status (cargo-mutants: 2 surviving mutants, 3 timeouts, 4 failing baseline).
- [ ] **Step 5: Verify a short run of each half** (shards by hand, not in the script):
      `cargo mutants -j 4 -p ado-mcp -p http-runner -p web-mcp -o reports/mutants/quick/servers --shard 0/60` and the
      browser-core command with `-o reports/mutants/quick/browser-core --shard 0/12` after its `cargo test`, so no
      full report is touched. Expected: the first baseline passes; both write `outcomes.json` under
      `reports/mutants/quick/{servers,browser-core}/mutants.out/`, which also shows `-o` wins over the config's
      `output`; `git status --short` shows only this task's files. While
      it runs, write down `du -sh` of one `$TMPDIR/cargo-mutants-*` build folder for Task 4.
- [ ] **Step 6: Commit.** `git add -- .cargo/mutants.toml package.json flake.nix`, message "Add npm run
      mutate:rust, a cargo-mutants run over the Rust workspace, and cargo-mutants in the dev shell."

### Task 4: Documentation and glossary

**Does:** Documents how to install, run and read mutation testing, how long it takes and what can break it, points
AGENTS.md at it, and commits the glossary's Testing terms.
**Delivers:** R5
**Depends on:** Task 2, Task 3
**Adds:** `docs/components/mutation-testing.md`
**Size:** ~100

**Files:**

- Create: `docs/components/mutation-testing.md`
- Modify: `AGENTS.md`
- Modify: `GLOSSARY.md`

- [ ] **Step 1: Check the glossary's Testing section** (written during the design, uncommitted): Mutant, Caught
      mutant, Surviving mutant, Uncovered mutant and Mutation run are there and match what the build does; fix any
      wording the build made untrue.
- [ ] **Step 2: Write `docs/components/mutation-testing.md`**, in the style of the other component pages, in the
      glossary's words:
  - What it is for (tests that run code without checking it) and that it runs only on demand, never in CI.
  - Commands: `npm run mutate:node` (about 13,800 mutants, estimated 70–90 min at Stryker's default concurrency) and
    `npm run mutate:rust` (2,925 mutants, estimated 4–7 h with 4 jobs: an overnight run; it takes no arguments).
    Quick runs: `npm run mutate:node -- --mutate <file>` (copy `reports/mutation/` first, it is overwritten) and
    `cargo mutants -j 4 --file <path>` (writes `reports/mutants/quick`), except browser-core files, which need `cargo test --locked -p browser-core -p web-mcp` first and then the
    browser-core command from `mutate:rust` without its `-o` (so it writes `reports/mutants/quick` too).
  - Install: `npm ci`; `nix develop` gives cargo-mutants, otherwise `cargo install --locked cargo-mutants`; disk:
    the Rust copies' size from Task 3 Step 5, times four jobs. The first Node mutation run needs the network to fill
    the mutation cache; offline, the drawing tests skip and their mutants come out uncovered or surviving. The cache
    (`dead-agent-skills-mutation` under `$XDG_CACHE_HOME`, or `~/.cache`) can grow (a mutant of the bpmn hash makes a new folder) or be spoiled by a
    mutant; delete it when it grows or results look odd.
  - Reading results: map each tool word to the glossary (Stryker Killed/Survived/NoCoverage/Timeout; cargo-mutants
    `caught.txt`/`missed.txt`/`timeout.txt`/`unviable.txt`); `reports/mutation/mutation.html` and `.json`,
    `reports/mutants/{servers,browser-core,quick}/mutants.out/`; cargo-mutants exits 2 when it finds surviving
    mutants; surviving mutants in data constants or `Debug`-like output are often not worth a test.
  - What a change can break: the mutation run starts only when `npm test`'s Node files pass; the lists come from
    `scripts/test.mjs`; the Node run's environment and why (a mutant once wrote into the checkout; git could reach
    the real repository; an entry-guard mutant could start billed `claude` sessions); the `Stryker disable` comments
    on entry guards and gate-page's `client()`, and that a new script's entry guard needs one; code reached only by
    starting a separate process is uncovered; browser-core's separate run and the fake browser;
    `.cargo/mutants.toml`'s exclusions; with `RUSTC_WRAPPER=sccache` a long `TMPDIR` fails the build (`path must be
shorter than SUN_LEN`); what Ctrl-C leaves behind (Task 2 Step 9) and how to stop it; ado-mcp's tests leave
    `ado-mcp-it-*` folders in `TMPDIR`.
- [ ] **Step 3: Update AGENTS.md.** Under **Checks**, one line: mutation testing on demand, `npm run mutate:node` and
      `npm run mutate:rust` → `mutation-testing.md`. Under **Dependency updates**, the flake.lock line also names
      cargo-mutants.
- [ ] **Step 4: Check.** Format the three files; `nix develop -c node scripts/test.mjs repo` passes; every command in
      the page was run in Tasks 2 and 3.
- [ ] **Step 5: Commit.** `git add -- docs/components/mutation-testing.md AGENTS.md GLOSSARY.md`, message "Document
      mutation testing, its glossary terms, and point AGENTS.md at it."
