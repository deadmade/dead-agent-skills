# Faster, leaner test suite: plan

<!-- glance -->

```
Plan: Faster, leaner test suite: plan · 6 tasks · ~303 lines · 25 files
 1  [1 Install the skill packa…]  [2 Trim the slowest bpmn t…]  [3 Read the built tree in …]
     [4 Save Rust caches from m…]
 2  [5 Run the Rust tests with… ←4]  [6 Measure on pull request… ←1,2,3]

#  does                                                          files  adds                            size
1  Installs the bpmn and diagrams packages once, one after the…  5      `scripts/install-skill-packag…  ~120
2  Stops 'failed download' waiting out npm's retry, 'a very la…  2      nothing new                     ~20
3  The test of the shipped servers reads the `.claude-plugin/`…  2      nothing new                     ~8
4  Pull requests restore main's Rust caches and save none; mai…  3      a push and a twice-weekly sch…  ~35
5  The rust suite runs the workspace tests in parallel with ne…  9      the `cargo-nextest` dependenc…  ~70
6  Opens pull request A with Tasks 1-3, checks the node suite …  4      the `actions/cache` restore a…  ~50
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                   | what                                                                                                        | req     |
| --------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------- |
| entry point     | `scripts/test.mjs:50`                                   | `SUITES`: repo, node, rust; the one list of what runs; node gains the skill-package install first           | R1, R11 |
| entry point     | `.github/workflows/test.yml:39`                         | CI runs `test.mjs --strict repo node` on Linux and Windows (required checks)                                | R1, R5  |
| entry point     | `.github/workflows/crates.yml:68`                       | CI runs `test.mjs --strict rust` after fmt and clippy                                                       | R3, R9  |
| entry point     | `flake.nix:58`                                          | the commit hook runs `test.mjs repo node`; must get no slower                                               | R1      |
| call site       | `scripts/test.mjs:45`                                   | `NODE_FLAGS`: concurrency tried higher, kept only if faster (D9)                                            | R12     |
| call site       | `scripts/test.mjs:62`                                   | rust suite: nextest plus `cargo test --doc`; NOT RUN without nextest (D2)                                   | R9      |
| call site       | `scripts/test.mjs:69`                                   | the separate fake-agent-browser build goes, after a cold run proves it (D8)                                 | R10     |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:17`    | install at module load: finds the warm cache                                                                | R1      |
| call site       | `plugins/default/skills/bpmn/tests/arrows.test.mjs:11`  | the same                                                                                                    | R1      |
| call site       | `plugins/flows/skills/diagrams/tests/check.test.mjs:46` | `READY` probe: finds the warm cache; fails on CI instead of skipping                                        | R1, R2  |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:244`   | 'failed download': no 10 s retry wait                                                                       | R6      |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:148`   | 'a very large process is drawn': no screenshots                                                             | R6      |
| call site       | `plugins/default/skills/bpmn/tests/draw.test.mjs:260`   | 'two first runs at once': npm's own warm cache, still two concurrent first installs                         | R6      |
| call site       | `tools/harness-compiler/test/build.test.ts:153`         | reads the built `.claude-plugin/` instead of building again (D7)                                            | R6      |
| call site       | `tools/installer/system/files.test.ts:120`              | Windows-only lock test: measured, then a cheaper holder (D10)                                               | R12     |
| module touched  | `.github/workflows/crates.yml:53`                       | rust-cache: save on main only, also on failure; runs Mon and Fri; line tables; nextest installed            | R3, R8  |
| module touched  | `.github/workflows/crates-build.yml:5`                  | also runs on pushes to main and Mon and Fri; saves only those runs, never a tag build (D4, D17)             | R3      |
| module touched  | `flake.nix:101`                                         | the dev shell adds `cargo-nextest`                                                                          | R9      |
| module touched  | `plugins/flows/skills/diagrams/scripts/check.mjs:163`   | `parserFolder` gets exported for the install step; what it does stays (D12)                                 | R1      |
| module touched  | `plugins/default/skills/bpmn/scripts/draw.mjs:38`       | `findNpm` gets exported so 'two first runs at once' can ask npm for its cache; what it does stays           | R6      |
| module touched  | `tools/web/browser-core/src/browser.rs:994`             | the fake's lookup names the build command in its doc and panic message                                      | R10     |
| must not change | `plugins/default/skills/bpmn/scripts/draw.mjs:59`       | what users get: the first draw installs the libraries into their cache                                      | R4      |
| must not change | `plugins/flows/skills/diagrams/scripts/check.mjs:164`   | what users get: the first check installs the parser into their cache                                        | R4      |
| must not change | `.github/workflows/test.yml:15`                         | job names `test (ubuntu-latest)`, `test (windows-latest)`, `skills`: the main ruleset requires them by name | R4      |
| must not change | `.github/workflows/crates-build.yml:80`                 | artifact names `<crate>-<target>` that `release.yml` downloads and places                                   | R3      |
| must not change | `scripts/test.mjs:37`                                   | `layoutProblems`: every tracked test file is run by some suite                                              | R4      |

### Flow

```flow
you     @1,1  You / CI                         {stage 1}
runner  @2,1  scripts/test.mjs | suites        {key, stage 1}
repo    @3,1  repo suite | builds the tree     {stage 1}
warm    @3,2  install | skill packages       {new, key, stage 2}
inst    @4,2  user cache | skill packages  {db, stage 2}
node    @3,3  node --test | test files         {stage 2}
rust    @3,4  rust suite | nextest + doctests  {stage 3}
cache   @4,4  rust-cache | saved from main     {db, stage 3}
you -> runner: npm test, hook, CI     {stage 1}
runner -> repo: first                 {stage 1}
runner -> warm: before node           {new, hot, stage 2}
warm -> inst: install or restore      {new, hot, stage 2}
runner -> node: then                  {hot, stage 2}
runner -> rust: last                  {stage 3}
rust -> cache: restore; main saves    {stage 3}
stage 1: Every run goes through one runner; the repo suite builds the tree first.
stage 2: One step installs the skill packages one by one; the test files then find them ready.
stage 3: The Rust suite runs in parallel against a cache that only main saves.
```

### Files

```files
+ scripts/install-skill-packages.mjs  installs the bpmn and diagrams packages one after the other and times them
+ scripts/install-skill-packages.test.mjs  its exit codes on CI and locally
+ scripts/test.test.mjs  the rust suite is NOT RUN without nextest
~ scripts/test.mjs  the install before the node suite, nextest for rust
~ plugins/flows/skills/diagrams/scripts/check.mjs  exports parserFolder
~ plugins/flows/skills/diagrams/tests/check.test.mjs  fails on CI when the parser cannot be installed
~ plugins/default/skills/bpmn/scripts/draw.mjs  exports findNpm
~ plugins/default/skills/bpmn/tests/draw.test.mjs  trims the slowest tests
~ tools/harness-compiler/test/build.test.ts  reads the built tree
~ tools/installer/system/files.test.ts  timings, then a cheaper lock holder if they show one
~ .github/workflows/test.yml  restores the skill packages and npm's cache, if measured faster
~ .github/workflows/crates.yml  main-only and twice-weekly cache saves, line tables, nextest
~ .github/workflows/crates-build.yml  runs on main pushes and twice a week, never saves a tag build
~ flake.nix  adds cargo-nextest
~ tools/web/browser-core/src/browser.rs  the fake's doc and panic message
~ AGENTS.md  checks: nextest; the build-first trap
~ docs/components/ci.md  the cache policy, nextest, the skill-package install
~ docs/components/browser-core.md  running its tests with nextest
~ docs/components/web-mcp.md  the fake build
```

### Seams

- Preparing the skill packages for the tests: resolved in `scripts/test.mjs`'s install step before the node suite;
  never seen by the test files, `draw.mjs`'s and `check.mjs`'s user-facing install, or the workflows.
- When a cache is saved: resolved in the workflow files (`save-if`, cache keys); never seen by `scripts/test.mjs` or
  the tests.

### Decisions

- **D1** Where does the skill-package install run → in `scripts/test.mjs`, as the node suite's first command, for CI, `npm test` and the hook alike; not Node's `--test-global-setup`, which is still early development and can neither print a time per install nor fail only on CI.
- **D2** Is nextest required for the rust suite → yes: without it the suite is NOT RUN (a failure under `--strict`); `flake.nix` adds `cargo-nextest`, CI installs a pinned version, doctests run with `cargo test --doc`.
- **D3** Merge the three release builds into one job per OS (R7) → no: it would serialize the builds and lengthen the wait; R7 is dropped, the 6 parallel jobs stay and save only from main.
- **D4** Refresh main's release-build caches on crate pushes to main → yes: `crates-build.yml` also runs on pushes to main that touch crate paths.
- **D5** How R5 decides whether caching the installs pays off → measured in the implementation PR, at least 3 runs with and 3 without; kept only if Windows gets faster.
- **D6** Which integration tests merge into one binary → none in this plan (plan review round 1): the spec doesn't need it and its gain is unmeasured; revisit if a Windows Rust log shows linking as a large share.
- **D7** The shipped-servers test reads the already built `.claude-plugin/` → yes, instead of building the tree again.
- **D8** Drop the separate fake-agent-browser build (R10) → yes, once a cold run shows the test build makes the fake before the unit tests look for it.
- **D9** Raise `node --test`'s file concurrency → try `--test-concurrency=6` in the PR; keep it only if both OSes get faster over 3 runs.
- **D10** The Windows-only lock test → measure where its time goes first, then the cheapest change that keeps what it checks; no change without that evidence.
- **D11** The upstream-sync git fixtures → dropped (reopened 2026-12-21): only 2 of 18 fixtures are identical, so sharing saves one build; the git fixtures stay as they are.
- **D12** How the install step installs the diagrams parser without changing what users get → `check.mjs` exports its existing `parserFolder`; the install step awaits it, and its behaviour is unchanged.
- **D13** How the bloated Windows Rust cache is replaced → `crates.yml` sets `prefix-key: v1-rust` once with the debuginfo change, so no older entry can be restored.
- **D14** A release push also starts `crates-build.yml` by its new push trigger, besides `release.yml`'s call → accepted: the two run at the same time and neither restores the other's save, so a release costs one extra set of builds; only the push run saves (D17).
- **D15** What the skill-package cache holds → the user cache folder and npm's own cache, the folder `npm config get cache` names (on windows-latest the image sets it to `C:\npm\cache`), so 'two first runs at once' still installs from a warm npm cache on a restored run.
- **D16** How main's Rust caches stay alive and current → `crates.yml` and `crates-build.yml` also run on main every Monday and Friday (`'0 4 * * 1,5'`): no gap reaches GitHub's 7 days, and Friday's run catches a Thursday Rust release, whose new rustc changes rust-cache's key; rust-cache saves on failure too.
- **D17** Which `crates-build.yml` runs save → only runs on main that build the checked-out commit: `github.ref == 'refs/heads/main' && inputs.ref == ''`; a release or a rebuilt tag only restores.
- **D18** How the work ships → two pull requests from main: A the node side (Tasks 1, 2, 3, 6), B the Rust side (Tasks 4, 5); A does not wait on B.
- **D19** An offline local run with an empty cache → without `CI`, the install step runs npm with fast-fail retry settings, so it adds about a second. On CI npm keeps its retries, so a real outage there costs about 80 s; the tests set the fast-fail settings themselves, so they never wait that out.
- **D21** Pull request titles → A `test: install the skill packages before the node suite and trim the slowest tests`, B `ci: save Rust caches from main only and run the Rust tests with nextest`; neither changes what users get, so neither bumps the version. Both are squash-merged, so Task 6's trial commits need no clean-up; whichever merges second rebases on main.
- **D20** Names → the bpmn and diagrams packages are the skill packages; the script is `scripts/install-skill-packages.mjs`, its lines read `install <name>  <s> s`, the Actions cache key starts `skill-packages-`.

## Global Constraints

- Preparing the skill packages for the tests: resolved in `scripts/test.mjs`'s install step before the node suite;
  never seen by the test files, `draw.mjs`'s and `check.mjs`'s user-facing install, or the workflows.
- When a cache is saved: resolved in the workflow files (`save-if`, cache keys); never seen by `scripts/test.mjs` or
  the tests.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Two pull requests from main (D18): A carries Tasks 1, 2, 3 and 6; B carries Tasks 4 and 5. Neither waits on the other.
- Every test that runs today on Linux or Windows still runs there with the same assertions (R4); the job names
  `test (ubuntu-latest)`, `test (windows-latest)`, `skills` and the artifact names `<crate>-<target>` stay.
- What users get stays: `packagesFolder()` (`draw.mjs:59`) and `installParser()` (`check.mjs:164`) behave as today;
  `findNpm` and `parserFolder` are only exported.
- `scripts/test.mjs` keeps importing only the Node standard library and `tools/installer/system/proc.ts` (crates.yml
  runs it without `npm ci`); the install step runs as its own `node` process.
- Actions are pinned by commit SHA with the version in a comment, like the existing ones.
- `CARGO_PROFILE_DEV_DEBUG` is set in `crates.yml` only: in `crates-build.yml` it would change the release caches' key.
- Commits: one sentence, no co-author line, `git add -- <paths>` per task. Format changed files only (`treefmt <files>`,
  or `cargo fmt` / prettier as AGENTS.md says).
- Rust code follows rust-skills `rust-best-practices`.

## Test seams

- `node scripts/install-skill-packages.mjs` (CLI): exit code and output on CI and locally, with an unreachable
  registry and an empty cache. Catches a failed install passing silently on CI or failing a local offline run.
  Misses the real download.
- `node scripts/test.mjs --list` (CLI): which commands each suite runs, in order, or why it is NOT RUN. Catches the
  install step or nextest missing from a suite. Misses whether they succeed.
- `draw.test.mjs`, `check.test.mjs`, `build.test.ts`, `files.test.ts` (their own tests): each keeps its assertions;
  its duration is the check. Misses CI-only timing.
- `cargo nextest run --workspace` plus `cargo test --doc --workspace` (CLI): the same number of tests as `cargo test
--workspace` reported before. Catches tests lost in the move to nextest. Misses Windows-only tests on Linux.
- CI runs of each pull request: job times, the node suite's `tests / pass / skipped` lines, nextest's summary and the
  cache logs, per OS. Catches the speed goals, R4 on both OSes and the cache policy. Misses main-only behaviour until
  merge.

## Review Focus

- A cold runner with npm's registry down: the install step must fail the CI job with the install named, not let
  tests skip.
- A local commit with no network: with a warm cache the hook passes as fast as today; with an empty one it adds about
  a second (D19).
- A pull request after the change: Rust jobs restore main's cache and save nothing; main's first run after merge
  builds cold under the new key and saves even if a test fails.
- `cargo nextest run -p browser-core` alone does not build the fake: the docs must still say how to get it.
- A checkout where `scripts/place-binaries.mjs` has run: `build.test.ts` reading the real tree would see `libexec/`.

---

### Task 1: Install the skill packages before the node suite

**Does:** Installs the bpmn and diagrams packages once, one after the other, before the node test files start, and
fails the CI job when an install fails.
**Delivers:** R1, R2, R11
**Depends on:** none
**Adds:** `scripts/install-skill-packages.mjs`, `scripts/install-skill-packages.test.mjs`, the export `parserFolder`
of `check.mjs`
**Size:** ~120

**Files:**

- Create: `scripts/install-skill-packages.mjs`
- Create: `scripts/install-skill-packages.test.mjs`
- Modify: `scripts/test.mjs`
- Modify: `plugins/flows/skills/diagrams/scripts/check.mjs`
- Modify: `plugins/flows/skills/diagrams/tests/check.test.mjs`

**Interfaces:**

- Consumes: `packagesFolder(): Promise<string>` (`draw.mjs:59`), `parserFolder(): Promise<string>` (`check.mjs:163`).
- Produces: `scripts/install-skill-packages.mjs`, a CLI with no arguments: prints `install <name>  <s> s` per
  install; on a failure prints `install <name> failed: <message>` and goes on; exit 1 when one failed and `CI` is set,
  else exit 0.

- [ ] **Step 1: Write the failing test** `scripts/install-skill-packages.test.mjs`. One helper runs the script with
      an env whose `HOME`, `USERPROFILE`, `XDG_CACHE_HOME`, `LOCALAPPDATA` and `npm_config_cache` are one empty temp
      folder and `npm_config_registry=http://127.0.0.1:9/`.
  - `test('on CI a failed install fails the run and names both installs')`: `CI=true` plus
    `npm_config_fetch_retries=0`, `npm_config_fetch_retry_mintimeout=100` and `npm_config_fetch_retry_maxtimeout=100`
    (the script leaves values the caller set, so the test never waits out CI's retries, about 80 s, D19); exit code
    1, output matches `/^install bpmn failed: /m` and `/^install diagrams failed: /m`.
  - `test('without CI a failed install is reported and exits 0')`: `CI` and the three retry variables removed, exit
    code 0, the same two lines, and the run takes under 30 s: npm's default retries take about 80 s, the fast-fail
    ones about a second, so the bound only separates the two and does not flake on a loaded Windows runner.
- [ ] **Step 2: Run it to see it fail:** `node --test scripts/install-skill-packages.test.mjs`. Expected: FAIL, the
      script does not exist.
- [ ] **Step 3: Export `parserFolder`** in `check.mjs` (the declaration at :163; nothing else changes).
- [ ] **Step 4: Write `scripts/install-skill-packages.mjs`.** Without `CI`, set `npm_config_fetch_retries=0`,
      `npm_config_fetch_retry_mintimeout=100` and `npm_config_fetch_retry_maxtimeout=100` in `process.env` unless the
      caller set them (D19). For `[['bpmn', packagesFolder], ['diagrams', parserFolder]]` in that order, await each,
      timed with `performance.now()`; print `install <name>  <s.toFixed(1)> s` or `install <name> failed: <message>`;
      set `process.exitCode = 1` at the end only when one failed and `process.env.CI` is set.
- [ ] **Step 5: Run the test to see it pass:** `node --test scripts/install-skill-packages.test.mjs`. Expected: 2 pass.
- [ ] **Step 6: Wire it into `scripts/test.mjs`:** `{ file: process.execPath, args:
['scripts/install-skill-packages.mjs'] }` becomes the first command of `SUITES.node` (:58), so `--list` shows
      it and the existing loop marks the suite failed when it exits 1.
- [ ] **Step 7: Guard `check.test.mjs` on CI:** after `READY` (:46), when `!READY && process.env.CI`, throw an
      `Error` carrying the probe's `not parser-checked: …` line, as `draw.test.mjs:17-19` does for the bpmn packages.
- [ ] **Step 8: Verify:** `node scripts/test.mjs --list node` lists the install before `--test`; `npm run
build:harnesses` then `node scripts/test.mjs node` with a warm cache passes and prints two `install` lines under
      2 s each; `npm run scan-skills` passes (check.mjs is a skill's script).
- [ ] **Step 9: Commit:** `git add -- scripts/install-skill-packages.mjs scripts/install-skill-packages.test.mjs
scripts/test.mjs plugins/flows/skills/diagrams/scripts/check.mjs
plugins/flows/skills/diagrams/tests/check.test.mjs` and `git commit -m "Install the skill packages once before
the node suite and fail CI when they cannot install."`

### Task 2: Trim the slowest bpmn tests

**Does:** Stops 'failed download' waiting out npm's retry, 'a very large process is drawn' taking screenshots, and
'two first runs at once' downloading the packages, while each still checks what it checked.
**Delivers:** R6
**Depends on:** none
**Adds:** nothing new
**Size:** ~20

**Files:**

- Modify: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Modify: `plugins/default/skills/bpmn/tests/draw.test.mjs`

- [ ] **Step 1: 'failed download'** (:244): add `npm_config_fetch_retry_mintimeout: '100'` and
      `npm_config_fetch_retry_maxtimeout: '200'` to its `npm` env. Its assertions stay; no clock assertion, since the
      duration shows in the report and a tight bound would flake on a loaded Windows runner.
- [ ] **Step 2: 'a very large process is drawn'** (:148): pass `env: { WEB_MCP_CHROME: join(temp(), 'missing') }`;
      keep `assert.equal(code, 0, err)`.
- [ ] **Step 3: 'two first runs at once'** (:260): export `findNpm` from `draw.mjs` (:38; nothing else changes). In
      the test, under the same skip, read npm's own cache once with `execFileSync(npm[0], [...npm.slice(1), 'config',
'get', 'cache'])` in the test process's env, before `emptyCache()` changes HOME, and spread it into the env as
      `npm_config_cache`. Asking npm, not guessing, finds `C:\npm\cache` on windows-latest and any `cache=` in an
      npmrc. `emptyCache()` still empties the skill's cache, so both runs still install for the first time.
- [ ] **Step 4: Verify:** `node --test plugins/default/skills/bpmn/tests/draw.test.mjs` passes; on Linux 'failed
      download' reports under 2 s and 'two first runs at once' under 10 s, and 'a very large process' less than
      before.
- [ ] **Step 5: Commit:** `git add -- plugins/default/skills/bpmn/scripts/draw.mjs
plugins/default/skills/bpmn/tests/draw.test.mjs` and `git commit -m "Trim
the slowest bpmn tests without changing what they check."`

### Task 3: Read the built tree in the shipped-servers test

**Does:** The test of the shipped servers reads the `.claude-plugin/` tree the suite has already built instead of
building the whole tree again.
**Delivers:** R6
**Depends on:** none
**Adds:** nothing new
**Size:** ~8

**Files:**

- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `AGENTS.md`

- [ ] **Step 1:** In 'the shipped servers start their libexec binary directly, without node' (:153), replace the
      `mkdtempSync` + `buildTree(...)` pair with `const out = join(import.meta.dirname, '../../..')`; every path it
      reads stays the same. Drop imports nothing else uses. Give the `libexec` assertion (:169-170) a message:
      `a libexec folder in the built tree: rebuild with npm run build:harnesses (placed binaries leave one)`.
- [ ] **Step 2: AGENTS.md** Traps, "Build before you run …": name `tools/harness-compiler/test/build.test.ts` beside
      the installer's `core/*.test.ts`, and say it needs a fresh build, without placed binaries.
- [ ] **Step 3: Verify:** `npm run build:harnesses`, then `node --test tools/harness-compiler/test/build.test.ts`
      passes; after `rm -rf .claude-plugin` the same test fails reading `.mcp.json`; rebuild.
- [ ] **Step 4: Commit:** `git add -- tools/harness-compiler/test/build.test.ts AGENTS.md` and `git commit -m "Let
the shipped-servers test read the tree the suite already built."`

### Task 4: Save Rust caches from main only, with smaller debug info

**Does:** Pull requests restore main's Rust caches and save none; main saves them on crate pushes and twice a week, also
when a test fails; test builds carry line tables only under a fresh cache prefix; tag builds never save.
**Delivers:** R3, R8
**Depends on:** none
**Adds:** a push and a twice-weekly schedule trigger on `crates-build.yml`, the same schedule on `crates.yml`, the env
`CARGO_PROFILE_DEV_DEBUG` in `crates.yml`
**Size:** ~35

**Files:**

- Modify: `.github/workflows/crates.yml`
- Modify: `.github/workflows/crates-build.yml`
- Modify: `docs/components/ci.md`

- [ ] **Step 1: Record the cache state:** `gh cache list --limit 100` with sizes, into flow.md Findings (the before
      for G3).
- [ ] **Step 2: `crates.yml`:** `schedule: - cron: '0 4 * * 1,5'` under `on:` (D16); job-level `env:
CARGO_PROFILE_DEV_DEBUG: line-tables-only`; on the rust-cache step (:53) `prefix-key: v1-rust`,
      `cache-on-failure: true` and `save-if: ${{ github.ref == 'refs/heads/main' }}`.
- [ ] **Step 3: `crates-build.yml`:** under `on:` add `push: branches: [main]` with the same `paths:` as its
      `pull_request`, and the same `schedule:`; on its rust-cache step (:55) `cache-on-failure: true` and
      `save-if: ${{ github.ref == 'refs/heads/main' && inputs.ref == '' }}` (D17). Its header comment (:3-4) says
      what main pushes and the schedule do.
- [ ] **Step 4: `docs/components/ci.md`** (:10-17): crates-build also runs on main pushes and on Mondays and Fridays; only those main
      runs save Rust caches, also on failure; crates.yml's `CARGO_PROFILE_DEV_DEBUG` and `v1-rust` prefix, and that
      crates-build's `v0-rust` entries are current; a release push runs crates-build twice and only the push run
      saves (D14).
- [ ] **Step 5: Verify:** both files parse (`python3 -c 'import yaml,sys; yaml.safe_load(open(sys.argv[1]))' <file>`)
      and `treefmt` leaves them unchanged. Their runs on pull request B are the real check (Task 5, Step 9).
- [ ] **Step 6: Commit:** `git add -- .github/workflows/crates.yml .github/workflows/crates-build.yml
docs/components/ci.md` and `git commit -m "Save Rust caches only from main, twice a week and on crate pushes, with
line tables only."`

### Task 5: Run the Rust tests with nextest

**Does:** The rust suite runs the workspace tests in parallel with nextest and the doctests separately, needs no
separate fake-agent-browser build, and reports NOT RUN where nextest is missing; then pull request B shows the Rust
side works on both OSes.
**Delivers:** R9, R10, R4
**Depends on:** Task 4
**Adds:** the `cargo-nextest` dependency (dev shell, CI step), `scripts/test.test.mjs`
**Size:** ~70

**Files:**

- Create: `scripts/test.test.mjs`
- Modify: `scripts/test.mjs`
- Modify: `flake.nix`
- Modify: `.github/workflows/crates.yml`
- Modify: `tools/web/browser-core/src/browser.rs`
- Modify: `AGENTS.md`
- Modify: `docs/components/browser-core.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/ci.md`

- [ ] **Step 1: Count today's tests:** `cargo test --locked --no-fail-fast --workspace 2>&1 | grep '^test result'`;
      note the sum of passed and ignored (R4's baseline on this OS).
- [ ] **Step 2: Write the failing test** `scripts/test.test.mjs`: `test('without cargo-nextest the rust suite is NOT
RUN')` runs `node scripts/test.mjs --strict --list rust` with `PATH` set to a temp folder holding only a fake
      `cargo` (a file named `cargo`, plus `cargo.cmd` on Windows) and `MSYSTEM` removed; expects the output line
      `rust: NOT RUN cargo-nextest not on PATH` followed by the install hint. Run it: FAIL.
- [ ] **Step 3: `scripts/test.mjs` rust suite** (:62-73): after the cargo and MSYSTEM checks, return `{ notRun:
'cargo-nextest not on PATH: cargo install --locked cargo-nextest (nix develop has it)' }` when
      `which('cargo-nextest')` finds nothing; the commands become `cargo nextest run --locked --no-fail-fast
--workspace` and `cargo test --locked --doc --workspace`; the fake build (:69) goes. Step 2's test passes.
- [ ] **Step 4: `flake.nix`** (:101): add `cargo-nextest` to `packages`.
- [ ] **Step 5: Cold run proves D8:** with a fresh `CARGO_TARGET_DIR` in the scratchpad, `nix develop -c node
scripts/test.mjs --strict rust` passes (without Nix: `cargo install --locked cargo-nextest@0.9.154` first;
      `--strict` so a NOT RUN cannot pass) and the total equals Step 1's. If the fake is missing, restore the build
      line and record a deviation.
- [ ] **Step 6: `crates.yml`:** before the rust-cache step, `uses:
taiki-e/install-action@8ec25d6ca4de8cb6c8261af8377a9b9bab4fa112 # v2.91.5` with `tool: cargo-nextest@0.9.154`;
      the comment at :65 says nextest builds the fake with the tests.
- [ ] **Step 7: Words:** `browser.rs:978` and `:994` name `cargo nextest run -p web-mcp` (or the workspace run) as
      what builds the fake; `AGENTS.md:88-94` says the rust suite needs `cargo-nextest`
      (`cargo install --locked cargo-nextest` without Nix) and one crate's tests are `cargo nextest run -p <crate>`,
      with web-mcp's fake built by `-p web-mcp`, and that `npm test` skips the Rust tests without nextest as it
      does without cargo (D2); `browser-core.md:60,64` and `web-mcp.md:239-240` the same; `ci.md`
      names the nextest step.
- [ ] **Step 8: Verify locally:** `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all
-- --check`, `node --test scripts/test.test.mjs`, and `node scripts/test.mjs --list rust` shows the two commands.
- [ ] **Step 9: Commit and open pull request B** (approved with this plan): `git add -- scripts/test.test.mjs
scripts/test.mjs flake.nix .github/workflows/crates.yml tools/web/browser-core/src/browser.rs AGENTS.md
docs/components/browser-core.md docs/components/web-mcp.md docs/components/ci.md`, `git commit -m "Run the Rust
tests with nextest and the doctests on their own."`, push the branch with Task 4's commit and open a draft pull
      request titled as D21 says. Done when: three `crates.yml` runs pass on Windows and Linux (re-run the jobs), nextest's summary plus
      the doctest line on each OS equal the last main run's totals, and `Build crates` passes. After merge, record in
      flow.md that main's first runs saved the `v1-rust` and build entries; eight days after merge, when the old
      unread entries have expired, record `gh cache list` sizes and compare the total with G3's 8 GB.

### Task 6: Measure on pull request A and keep what helps

**Does:** Opens pull request A with Tasks 1-3, checks the node suite runs the same tests on both OSes, and decides
the three measured items (caching the skill packages, a higher test concurrency, the Windows lock test) by keeping
only what makes the Windows job faster.
**Delivers:** R5, R12, R4
**Depends on:** Task 1, Task 2, Task 3
**Adds:** the `actions/cache` restore and save steps in `test.yml` (if kept), `--test-concurrency` in `NODE_FLAGS`
(if kept)
**Size:** ~50

**Files:**

- Modify: `.github/workflows/test.yml`
- Modify: `scripts/test.mjs`
- Modify: `tools/installer/system/files.test.ts`
- Modify: `docs/components/ci.md`

- [ ] **Step 1: Open pull request A** (approved with this plan): push Tasks 1-3 and open a draft pull request titled
      as D21 says. Its first three runs (re-run the jobs) are the baseline: note each OS's test-job time, and compare
      the node suite's `tests / pass / skipped / todo` lines with the last main run on each OS. Expected: `tests` and
      `pass` 2 higher (the two new install tests), `skipped` and `todo` equal; any other difference is a deviation
      (R4). Pull request B adds 1 (`scripts/test.test.mjs`).
- [ ] **Step 2: Lock-test timings:** in `files.test.ts`'s Windows test (:120) add `t.diagnostic` lines with
      `performance.now()` deltas after `hold()` resolves, after the worker's `online` event, after `release()` and
      after `writing` resolves. Push; read the three Windows logs.
- [ ] **Step 3: Concurrency:** add `'--test-concurrency=6'` to `NODE_FLAGS` (`scripts/test.mjs:45`); push; three runs.
      Keep it only if both OSes' test-job medians drop; else revert the line. Recheck Step 1's counts on the last run.
- [ ] **Step 4: Skill-package cache:** in `test.yml`, before 'Repo checks and tests', a step with `id: npm-cache`
      and `shell: bash` that runs `echo "dir=$(npm config get cache)" >> "$GITHUB_OUTPUT"`, then an
      `actions/cache/restore` step
      with an `id`, and after it an `actions/cache/save` step (`actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9
  # v6.1.0`'s `restore`and`save`). Paths: the user cache (`~/.cache/dead-agent-skills` on Linux,
      `~\AppData\Local\dead-agent-skills` on Windows) and npm's cache (`${{ steps.npm-cache.outputs.dir }}`) (D15).
      Key `skill-packages-${{ runner.os }}-${{ hashFiles('plugins/default/skills/bpmn/package*.json',
  'plugins/flows/skills/diagrams/package*.json', 'plugins/flows/skills/diagrams/scripts/parse.mjs',
  'plugins/flows/skills/diagrams/scripts/outline.mjs') }}`; the save step uses the restore's
`cache-primary-key`and runs`if: steps.<id>.outputs.cache-hit != 'true'`. Push; three runs after the first
save. If the Windows median drops, keep both steps and add `github.ref == 'refs/heads/main' &&`to the save
step's`if`; else remove both.
- [ ] **Step 5: Lock test change:** if Step 2's numbers show one phase above 5 s (PowerShell start or exit), replace
      only that phase's mechanism (for example `pwsh` instead of `powershell`), keeping the test's assertion; else no
      change. Either way remove the diagnostics. A change with more reach is a deviation for the user.
- [ ] **Step 6: Record** the medians of every variant in flow.md Findings and one line in `docs/components/ci.md` on
      what was kept and why. After merge, G1 and G2 are judged on the first 8 main runs; that line goes into flow.md.
- [ ] **Step 7: Commit:** `git add -- .github/workflows/test.yml scripts/test.mjs
tools/installer/system/files.test.ts docs/components/ci.md` and `git commit -m "Keep the CI changes that
measured faster on Windows."`
