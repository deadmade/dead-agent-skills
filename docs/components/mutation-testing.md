# Mutation testing

`npm run mutate:node` (StrykerJS, `stryker.config.mjs`) and `npm run mutate:rust` (cargo-mutants,
`.cargo/mutants.toml`). They run only when you start them, on Linux, and never in CI.

## What it is for

A test that runs code without checking its result passes as well as one that checks it. A mutation run makes one small
change to the source at a time (a mutant), runs the existing tests against it in a copy of the repository, and lists
the surviving mutants: changes no test noticed, which mark code the tests run but don't check. Neither sets a pass
mark: `mutate:node` exits 0 when mutants survive, `mutate:rust` exits 2 or 3 when mutants survive or time out, and the
reports are for reading.

## Install

- `npm ci` installs StrykerJS (`@stryker-mutator/core` and `tap-runner`, exact versions in `package.json`).
- `nix develop` gives cargo-mutants; without Nix, `cargo install --locked cargo-mutants`.
- Disk: cargo-mutants builds in 4 folders under `TMPDIR` (`nix develop` sets it to `/tmp/nix-shell.*`), one per job. The
  servers' mutation run copies its baseline build into them (one measured 1.8 GB while still building); browser-core's
  mutation run has no baseline and builds each cold, about 6 GB each, 24 GB together, which once failed with "No space
  left on device" at 24 GB free. Plan a full Rust mutation run with about 30 GB free; the checkout's `target/` is not
  copied, so `cargo clean` frees room at the cost of one cold build of the checkout.
- The first Node mutation run needs the network: the drawing tests download their libraries (410 MB) into the mutation
  cache, `dead-agent-skills-mutation` under `$XDG_CACHE_HOME` (or `~/.cache`), which also holds npm's own cache for them
  (`npm`); later mutation runs download nothing. `npm test` installs them first, `mutate:node` doesn't. The download
  falls in the dry run, which Stryker stops after 5 minutes: a first mutation run here took 106 s, against about 100 s
  with a full cache. Offline, only the tests whose libraries aren't installed skip, and their mutants come out uncovered
  or surviving; a broken parser fails the tests instead.

## Running it

- `npm run mutate:node`: every first-party `.ts` and `.mjs` file (79), about 14,500 mutants, nearly 3 h on 16 CPUs
  (projected, not measured). It uses half of the CPUs (8 test runners on 16) and gives a mutant 4 times the normal time
  of its tests: with more runners they slow each other down until mutants hit the time limit, and those count as caught.
  Every Node mutation run, a quick one too, first runs all of
  `npm test`'s Node test files once unmutated (its dry run, about 100 s).
- `npm run mutate:rust`: 2,925 mutants with 4 jobs, estimated 4–7 h: an overnight mutation run. It takes no arguments.
  It runs ado-mcp, http-runner and web-mcp (`reports/mutants/servers`), then `cargo test --locked -p browser-core -p
web-mcp`, then browser-core against its own and web-mcp's tests (`reports/mutants/browser-core`). When that `cargo
test` fails, browser-core is skipped, its old report removed, and the command says so and exits with the test's
  status; otherwise it exits with the first non-zero status of the two halves.
- Quick Node mutation run: `npm run mutate:node -- --mutate <file>`, about 2 min for one file
  with quick tests (`tools/upstream-sync/src/text.ts`: 217 mutants). The drawing and checking scripts take much
  longer: about 70 min for the bpmn skill's `arrows.mjs`, `draw.mjs` and `picture.mjs` together, 30 min for the
  diagrams' `check.mjs` and `render.mjs` (measured, 8 runners). It overwrites `reports/mutation/`: copy that folder
  first if it holds a full mutation run.
- Quick Rust mutation run: `mkdir -p reports/mutants && cargo mutants -j 4 --file <path>`. It writes
  `reports/mutants/quick` (from the config), so the full reports stay; cargo-mutants makes only the last folder of its
  output path, hence the `mkdir`. Building comes first: the baseline took about 2 min, each job's first mutant up to 4
  min.
- A browser-core file fails the quick Rust mutation run's baseline, since nothing builds web-mcp's fake browser in the
  copy. Use `cargo test --locked -p browser-core -p web-mcp`, and when it passes, `cargo mutants -j 4 -p browser-core
--test-package=browser-core,web-mcp --baseline=skip --timeout 300 --file <path>` (also into `reports/mutants/quick`).
- `cargo mutants --list --file <path>` shows a file's mutants in a second, without running anything.

## Reading the results

| means            | StrykerJS                               | cargo-mutants                              |
| ---------------- | --------------------------------------- | ------------------------------------------ |
| caught mutant    | Killed, and Timeout (counted as caught) | `caught.txt`                               |
| surviving mutant | Survived                                | `missed.txt`                               |
| uncovered mutant | NoCoverage                              | none: unreached code shows in `missed.txt` |
| timed out        | see above                               | `timeout.txt`: most likely caught          |
| not tested       | CompileError, RuntimeError, Ignored     | `unviable.txt`: the mutant doesn't build   |

- Node: `reports/mutation/mutation.html` (open in a browser, file by file) and `mutation.json` (for agents). The
  terminal prints a summary per file at the end.
- Rust: `reports/mutants/{servers,browser-core,quick}/mutants.out/`, one line per mutant in the `.txt` files
  (`tools/ado-mcp/src/api.rs:206:5: replace wait with ()`), `outcomes.json` and a log per mutant in `log/`.
  cargo-mutants exits 2 when it finds surviving mutants, 3 when some timed out, 4 when the tests fail before any
  mutant.
- Code the Node tests reach only by starting it as a separate process is uncovered, not caught: Stryker records coverage
  only in the test file's own process, so it never runs those mutants. Examples are `plugins/default/hooks/rules.mjs`,
  the diagrams' `parse.mjs` and `outline.mjs`, `scripts/install-skill-packages.mjs` and `scripts/test.mjs` (some of its
  mutants would start the real test suites).
- The timeouts that remain are mostly mutants that leave a promise open, which only the time limit ends, or that make a
  loop endless. Another program that uses up the machine's memory or CPUs meanwhile adds false ones: when a file has
  unusually many, run it again alone (8 of `render.mjs`'s 9 became caught mutants).
- Not every surviving mutant needs a test: those in data constants, messages or `Debug`-like output are often noise.

## Stopping a mutation run and cleaning up

- Ctrl-C in the terminal stops either command with status 130. `mutate:rust` doesn't go on to its next step:
  cargo-mutants handles Ctrl-C itself and exits on its own, and both scripts trap `INT` and `TERM` to exit.
- A stopped Node mutation run, or one whose dry run fails, leaves its copy, `.stryker-tmp/sandbox-*` (gitignored):
  Stryker removes only the copy of a mutation run that completes, and `.stryker-tmp` only when it is empty. Delete them
  by hand. A signal to the Stryker process alone leaves a test runner, with Chromium under it, running: stop it with
  `pkill -f 'stryker|hook.cjs'`, then `rm -rf .stryker-tmp`.
- The tests leave small folders in `$TMPDIR` (or `/tmp`), about 1 MB for each run of the bpmn skill's `draw.test.mjs`,
  and 17 MB more when the time limit ends it during `two first runs at once`. Give a mutation run of the drawing scripts
  a folder of its own (`TMPDIR=/var/tmp/<name>`) and delete it afterwards.
- The script removes the temporary HOME, a `tmp.*` folder in `$TMPDIR` (or `/tmp`), on Ctrl-C too, under bash and
  dash. A Chromium a test started can write into it after that (seen once after a failed dry run), so a `tmp.*` folder
  holding `.config/chromium` comes back: delete it.
- A stopped Rust mutation run leaves its build folders, `cargo-mutants-<checkout folder>-*.tmp` in `$TMPDIR`
  (`ls -d /tmp/cargo-mutants-* /tmp/nix-shell.*/cargo-mutants-*`): delete them. ado-mcp's tests also leave
  `ado-mcp-it-*` folders there, and web-mcp's `web-mcp-browser-budget-*`, after any mutation run.
- A running sccache server keeps the `TMPDIR` of the shell that started it. Deleting that `/tmp/nix-shell.*` folder
  makes every later build fail with `sccache: Failed to create temp dir`: recreate the folder or restart the server.

## What a change can break

- A Node mutation run starts only when every Node test file passes in its copy, with a temporary HOME and no Claude
  credentials; Stryker stops in its dry run and names the failing file. Make `node scripts/test.mjs node` pass first.
- The test files come from `scripts/test.mjs` (`suiteFiles`), the vendored paths from `treefmt.toml`'s excludes
  (`vendoredPath`). The mutate list leaves out tests, fixtures, `plugins/opt-in/implementation/` and files whose first
  line starts with `// Generated by`; `scripts/stryker-config.test.mjs` checks it. A new generated file needs that line.
- `mutate:node` points HOME at a new temporary folder and `XDG_CACHE_HOME` at the mutation cache (a mutant once made the
  bpmn cache path land in the checkout; a process a test starts runs the mutant too), and `npm_config_cache` inside it
  (`npm run` sets it to the real `~/.npm`, which a HOME of its own doesn't change). It sets `GIT_CEILING_DIRECTORIES` to
  `.stryker-tmp` (a mutant that drops a `cwd` would reach the real repository), clears the Claude credentials and the
  Bedrock and Vertex switches, and puts `CLAUDE_CONFIG_DIR` inside the temporary HOME. Keep all of it in the script,
  not in the config or the sources.
- A test of a script calls the script's exported function (`main`, `draw`). It starts the command only for what one
  process can't show: the exit status, the streams, the working directory, a symlinked or copied folder, two processes at
  once, a fresh memory, or a result needed outside a test.
- A test must not change the working directory, nor await in-process script code outside a test: Stryker can then report
  a caught mutant as an error. Only the install checks (`packagesFolder()`, `parserFolder()`) are awaited there, inside a
  catch. Some older tests still change it (`gate-page.test.mjs`, `write-block.test.mjs`, `proc.test.ts`).
- The cache can grow (a mutant of a cache folder's name makes a new folder) or be spoiled by a mutant: delete it when it
  grows or results look odd.
- Each script's entry guard (`if (import.meta.main)` or the `process.argv[1]` check) carries
  `// Stryker disable next-line all: …`: flipped inside a test, it would run the script's `main()`, which can start
  billed `claude` sessions or processes that start each other. A new script's entry guard needs the same line;
  `scripts/stryker-config.test.mjs` fails without it, for a guard written, like today's, as one `if (` line naming
  `import.meta.main` or `process.argv[1]`.
- gate-page.mjs's `client()` sits between `// Stryker disable all` and `// Stryker restore all`, since its source is
  copied into the page, where the mutation switch doesn't exist. So do the install code of the diagrams' `check.mjs`
  (`installParser`) and the bpmn skill's `draw.mjs` (`packagesFolder`): a mutant there installs again into the cache
  that every test runner shares, and the other runners' tests can fail meanwhile, so their mutants count as caught.
- Stryker ignores `.gitignore`: `ignorePatterns` leaves out `/.claude` (in the main checkout it holds the worktrees,
  20 GB here), `/.claude-plugin`, `target` and `.direnv` (its folder symlinks crash the copy) at any depth, `/reports`
  and `/.web`. A new large or linked folder goes there.
- `.cargo/mutants.toml` leaves out `tests/` folders and the `fake_agent_browser` and `with_chrome` code; new test-only
  code in `src/` needs an entry, or its mutants count. No crate depends on `mutants` or uses `#[mutants::skip]`.
- browser-core's tests need web-mcp's fake browser, which only its own mutation run builds (see above); `--timeout 300`
  stands in for the baseline's timeout. Both the check and cargo-mutants use `cargo test`, not nextest like `npm test`.
- With `RUSTC_WRAPPER=sccache`, a long `TMPDIR` fails the build (`path must be shorter than SUN_LEN`).
