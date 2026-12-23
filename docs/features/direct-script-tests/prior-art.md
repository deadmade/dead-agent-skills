# Prior art: in-process CLI tests, Stryker under load, skipping on a missing download

Source check (independent agent, every link opened): confirmed 37 / not supported 3 / couldn't open 0 / uncited 8. The three
unsupported claims are corrected below; the Stryker facts also match the docs at tag v10.2.0, the Node facts the v26.x branch.

Gaps: the web search timed out (no engine answered), so the pitfalls section rests on one Stryker issue and the official docs; I found no postmortem on `process.exit` inside tests or on skip-passes-silently. Stryker docs are the live site (not pinned to 10.2.0). Node docs were read from the `main` branch markdown (not v26). Context7 was not used. Several files were read raw from GitHub `main` (npm, Prettier, ESLint, commander, Node), so line contents may have moved since.

## Implementations

1. **npm: mock-npm** [fixture](https://github.com/npm/cli/blob/latest/test/fixtures/mock-npm.js). The test builds an `Npm` object in-process. Streams are injected for output. `process.env` (HOME, PREFIX, `npm_*`) is replaced through `mockGlobals` and put back at teardown. `process.chdir` goes to a temp dir and is restored. `process.exitCode` is reset at teardown only if the test passed. It also throws if mockNpm is used twice in one test chain, and it re-requires modules with `tmock` because config definitions are a singleton that reads `process` and the environment.
2. **Prettier: integration runner** [run-cli.js](https://github.com/prettier/prettier/blob/main/tests/integration/run-cli.js). Every test starts a real child with `childProcess.fork` on a small worker file. `cwd`, `env` (with `NO_COLOR`) and `stdin` are options. stdout, stderr and status are collected, and file writes come back over IPC (`cli:write-file`). No in-process path. It has the opposite trade-off to this task.
3. **ESLint: `lib/cli.js` plus a thin `bin/eslint.js`** [bin](https://github.com/eslint/eslint/blob/main/bin/eslint.js), [lib/cli.js](https://github.com/eslint/eslint/blob/main/lib/cli.js), [unit test](https://github.com/eslint/eslint/blob/main/tests/lib/cli.js). `cli.execute(args, text)` is async and returns the exit code (0, 1, 2). It never calls `process.exit`. The bin sets `process.exitCode` from the return value and keeps code 2 if a fatal error was seen in the meantime. Output goes through `lib/shared/logging.js`, a wrapper over `console` marked `c8 ignore`. The unit test swaps that module with proxyquire and sinon spies, and calls `process.chdir` with a restore. `tests/bin/eslint.js` keeps real spawns for the bin file itself (stdin, signals, fatal errors).
4. **commander** [Readme, "Override exit and output handling"](https://github.com/tj/commander.js/blob/master/Readme.md). `exitOverride()` makes the parser throw a `CommanderError` with `exitCode` instead of calling `process.exit()`. `configureOutput({writeOut, writeErr})` redirects output. That is the built-in form of "return the code, inject the streams".
5. **Node's own tests** [test/common/index.js](https://github.com/nodejs/node/blob/main/test/common/index.js). Tests that need other flags or env re-run themselves with `spawnSync(process.execPath, …)` and forward the exit status. `common.skip(msg)` prints `1..0 # Skipped: msg` and exits 0. `skipIfEslintMissing` checks that a path exists and does not try to run the tool.

## Approaches

**A. Export a function that returns the exit code** (ESLint; this codebase's three sibling scripts, two of which return `{ code, out }`).
Shape: `run(args) -> code`, with a thin entry guard that sets `process.exitCode`. ESLint injects no output: it logs through a
`console` wrapper the test swaps, and reads `process.cwd()`. commander injects output but throws instead of returning a code. No
cited project takes env, cwd and both streams as arguments (corrected by the source check). It is good at coverage and mutation tools seeing the code, fast tests, and no process spawn. It costs moving the exit calls into return values; ESLint shows `process.cwd()` may stay. Bad fit if the script leans on module-level state or top-level side effects. [inferred]

**B. Patch the real globals around each test** (npm mock-npm, ESLint's chdir use).
Shape: save and set `process.env`, `chdir` and `exitCode` per test, and restore in teardown. It is good where the code reads `process` all over and refactoring is too large. It costs shared state: npm needs one fixture per test chain and module re-requiring for singletons [source: mock-npm]. It is a bad fit for tests run in parallel inside one process, because env and cwd are process-wide [inferred from the Node `process.env`/`chdir` docs: [process.md](https://github.com/nodejs/node/blob/main/doc/api/process.md), where `chdir` is not available in Workers and `env` changes stay in the process]. Within one file `node:test` runs tests one after another by default, and a file is one process under the default isolation [source: [test.md "Test runner execution model"](https://github.com/nodejs/node/blob/main/doc/api/test.md)].

**C. Always spawn** (Prettier).
Shape: a worker or `spawnSync` per test. It is good at full fidelity (real exit code, real stdout, real signals). It costs speed, and coverage in the parent sees nothing. With tap-runner, coverage is per test file and each file is its own process [source: [tap-runner, Limitations](https://stryker-mutator.io/docs/stryker-js/tap-runner/)], so spawned children add nothing to it. Bad fit when mutation testing is the goal. [inferred]

**D. Hybrid: A or B for logic, a few real starts** (ESLint's `tests/bin`, Node's spawn-for-flags).
Real starts are kept for what in-process cannot see: the entry guard, shebang, stdin, signals, exit status. [inferred from what ESLint's bin and Node's common.js do]. It is the best fit here, and the cost is two kinds of test per script.

## Stryker constraints (docs)

- Timeout per run is `netTimeMs * timeoutFactor + timeoutMS + overheadMs`, defaults 1.5 and 5000. The docs say to raise `timeoutMS` "on a busy machine" [source: [configuration, timeoutMS](https://stryker-mutator.io/docs/stryker-js/configuration/)].
- `dryRunTimeoutMinutes` is an absolute limit for the first run, default 5. `concurrency` defaults to cores minus one, or all cores when there are 4 or fewer; a percentage like `"50%"` is accepted [source: same page].
- A Timeout is its own state and counts as detected (killed + timeout) [source: [mutant states](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/)]. So timeouts caused by overload inflate the score [inferred; the page doesn't mention load]. A Runtime error is left out of the score.
- Heavy concurrency has crashed or slowed runs: the troubleshooting page reports out-of-memory with many workers and fixes it with `concurrency: 4` [source: [troubleshooting](https://stryker-mutator.io/docs/stryker-js/troubleshooting/)]. A CircleCI user saw hundreds of timeouts and SIGKILLed children on a 4 CPU runner [source: [issue 3483](https://github.com/stryker-mutator/stryker-js/issues/3483)].
- Tap runner: a test is a test file, one process per file, coverage per file, static mutants cannot be told apart. `forceBail` defaults to true; the page warns about it when the test runner itself uses child processes, not when tests start some [source: tap-runner page]. `coverageAnalysis: perTest` assumes tests can run alone and in any order [source: configuration page].

## Node facts

- `process.exit()` stops at once, even with I/O pending. `process.exitCode` is used when the process leaves on its own [source: [process.md `process.exit`](https://github.com/nodejs/node/blob/main/doc/api/process.md)]. A test that calls `process.exit()` ends its own file's process; an exit status of 0 can make the whole file count as passed [inferred].
- `skip` and `todo` are options or context methods. A `todo` test runs but its failure does not fail the run [source: [test.md "Skipping tests", "TODO tests"](https://github.com/nodejs/node/blob/main/doc/api/test.md)].
- Skip-on-missing-download: no source found for a rule. [inferred] Skip only when a probe of the download itself fails (network or checksum unreachable), and fail when the artifact exists but the code under test rejects it. Log the skip reason. Node's `common.skip` exits 0 with a skip line, which is how a skip can pass unnoticed [source: common/index.js].
