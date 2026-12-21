Source check (fresh agent, 24 links opened): 25 confirmed (4 with caveats), 2 not supported, 0 couldn't open; corrected below.

Gaps: Context7 was over quota. Cargo, nextest, npm (v11) and actions/cache pages are current, not pinned to this repo's versions. Not researched: Git for Windows spawn cost, tree-sitter install. No hosted-runner benchmark for rust-lld found.

# Prior art: faster, leaner tests

Premise check (repo source): I found two test files installing into the user cache at load, `diagrams/tests/check.test.mjs` and `bpmn/tests/draw.test.mjs`. `bpmn/scripts/draw.mjs` installs into a fresh folder under a hash key; `diagrams/scripts/check.mjs` installs in place.

## Comparable implementations

- **Node built-in** [`--test-global-setup`](https://nodejs.org/docs/latest-v26.x/api/test.html#global-setup-and-teardown): a module runs once before all tests; if it throws, nothing runs. Still "early development".
- **Vite**: [global setup](https://raw.githubusercontent.com/vitejs/vite/main/playground/vitestGlobalSetup.ts) starts one browser server and copies fixtures once. Fixtures are [workspace members](https://raw.githubusercontent.com/vitejs/vite/main/pnpm-workspace.yaml) (`playground/**`); [CI](https://raw.githubusercontent.com/vitejs/vite/main/.github/workflows/ci.yml) caches Playwright's binary by version and runs Windows on one Node version.
- **Ruff** [`ci.yaml`](https://raw.githubusercontent.com/astral-sh/ruff/main/.github/workflows/ci.yaml): `save-if` main only, `line-tables-only` in test jobs, `shared-key` reuse, path-based skipping; fmt and clippy on Linux only.
- **uv** [`test.yml`](https://raw.githubusercontent.com/astral-sh/uv/main/.github/workflows/test.yml): nextest, three Windows partitions, Linux saves caches only on main; a [script](https://raw.githubusercontent.com/astral-sh/uv/main/.github/workflows/setup-dev-drive.ps1) uses D: if present, else a Dev Drive, and moves TEMP and CARGO_HOME there.

Caveat: uv and Ruff run on larger runners (depot, namespace, 16-core), so their timings may not carry over to 4-vCPU `ubuntu-latest`/`windows-latest` [source: their workflow files].

## Approaches

### 1. Prepare fixtures once, before the tests

A CI step or global setup installs; test files only read. Optionally persist with actions/cache keyed on the lockfile.

- **Who:** Vite, [Playwright's CI recipe](https://playwright.dev/docs/ci).
- **Good:** removes install time and races from test timeouts [inferred].
- **Cost:** restoring a cache can take as long as downloading ([Playwright](https://playwright.dev/docs/ci#caching-browsers)) [source]; another entry against the quota [inferred].
- **Bad fit:** making fixtures workspace members (Vite) would bypass the install into the user cache that the product itself performs [inferred].

### 2. Compile and cache less (Rust)

Save from main, cut debuginfo, share keys.

- **Who:** Ruff, uv. (uv's page shows no debuginfo setting and uses its own cache action, not Swatinem/rust-cache.)
- **Good:** faster codegen and linking, smaller `target` ([Cargo guide](https://doc.rust-lang.org/cargo/guide/build-performance.html#reduce-amount-of-generated-debug-information)) [source].
- **Cost:** poorer debugger experience ([same](https://doc.rust-lang.org/cargo/guide/build-performance.html#reduce-amount-of-generated-debug-information)) [source]. PRs that change dependencies rebuild on every push [inferred].
- **Bad fit:** ~~main runs too rarely to keep entries alive~~ (not supported: the 7-day expiry counts from the last _access_, and PR runs restore main's entries, which keeps them alive ([caching docs](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching#restrictions-for-accessing-a-cache))). A real cost: main's entries go stale when main's lockfile moves and no main run saves again [inferred].

### 3. Split and parallelise; faster disk

Shard or partition jobs, nextest, D: or Dev Drive.

- **Who:** uv.
- **Good:** nextest runs test binaries in parallel, where cargo runs them serially ([design](https://nexte.st/docs/design/how-it-works/)) [source].
- **Cost:** no doctests; [benchmarks](https://nexte.st/docs/benchmarks/) exclude build time and ran on 16 Linux cores [source]. Each shard repeats setup [inferred].
- **Bad fit:** build-dominated jobs [inferred].

### 4. Run less

Skip by changed paths, OS-independent checks on one OS, prune slow tests.

- **Who:** Ruff, Vite; [SWE at Google, ch. 11](https://abseil.io/resources/swe-book/html/ch11.html) advises the smallest possible tests and refactoring "slow or marginal" ones.
- **Cost:** lost Windows coverage for anything wrongly judged OS-independent [inferred].
- **Bad fit:** workflow-level path filters on your required checks; `test.yml`'s own comment says that blocks PRs.

## Constraints from the docs

**Node** ([CLI](https://nodejs.org/docs/latest-v26.x/api/cli.html#--test-concurrency))

- Concurrency is per file, default `availableParallelism() - 1`. So 3 on a 4-vCPU public runner, 1 on a 2-vCPU private one ([runner specs](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)) [inferred].
- [`--test-shard`](https://nodejs.org/docs/latest-v26.x/api/cli.html#--test-shard) splits files into equal parts; duration balance is not mentioned.
- Tests of one file share [one thread](https://nodejs.org/docs/latest-v26.x/api/test.html#test-runner-execution-model), so splitting a long file is what parallelises synchronous work [inferred].

**Caches**

- 10 GB default, least recently accessed evicted, 7-day expiry; PR caches are [usable only by that PR](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching#restrictions-for-accessing-a-cache).
- [rust-cache 2.9.3](https://raw.githubusercontent.com/Swatinem/rust-cache/v2.9.3/README.md): `CARGO*` env vars enter the key, so changing debuginfo starts cold; workspace crates are not cached; `cache-all-crates` defaults false (it helps CI tools built from crates).
- [setup-node 7.2](https://raw.githubusercontent.com/actions/setup-node/v7.2.0/README.md) never caches `node_modules`; auto npm caching needs `packageManager`. Your workflows set neither that nor `cache:`, so downloads are uncached [inferred].

**npm, linker**

- [`npm ci`](https://docs.npmjs.com/cli/v11/commands/npm-ci#description) deletes an existing `node_modules` first; concurrent runs in one folder can therefore break each other [inferred].
- `rust-lld` on MSVC is an [opt-in](https://github.com/rust-lang/rust/issues/71520) `linker` setting; one commenter saw no gain.

## Pitfalls

- `windows-2025` lost D:, and C: is far slower in [one reporter's measurement](https://github.com/actions/runner-images/issues/12647). uv's script comment says standard runners have D:. This repo's Windows job logs show the workspace at `D:\a\dead-agent-skills` (measured in run 50770724993), so the current image has D:.
- ~~D: move: mixed timings, some steps slower~~ (not supported: [pip PR 13129](https://github.com/pypa/pip/pull/13129) compares standard runners on D: with larger runners on a Dev Drive, not D: with C:).
- Dev Drive: [Defender performance mode](https://learn.microsoft.com/en-us/windows/dev-drive/) needs a trusted volume; uv disables antivirus on it, a security trade-off.
- npm on Windows runners: [intermittent `EEXIST`](https://github.com/npm/cli/issues/7308) in the npm cache.
- rust-cache: restoring `~/.cargo/bin` [broke cargo on macOS](https://github.com/Swatinem/rust-cache/issues/341); Ruff sets `cache-bin: "false"`.
