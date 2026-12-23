# Prior art: mutation testing

Source check (independent agent, every link opened): confirmed 36 / not supported 6 / couldn't open 0 / uncited 7. The six unsupported claims are corrected below; uncited claims are marked [inferred].

Gaps: web search failed (browser would not start), so I found no alternative JS mutation tools beyond what the Stryker pages and issues mention. I did not open cargo-mutants' Windows page (mutants.rs/windows.html is a 404), its config-file page (404), or its DESIGN.md. I did not open the third-party `@muirjs/siryn-node-test` runner. I did not read Stryker PR #6020's code. Everything about it comes from its thread.

## Facts that constrain the design

**StrykerJS** (docs current at fetch, core 10.2.0)

- No official `node:test` runner. The official list is cucumber, Jasmine, Jest, Karma, Mocha, Tap and Vitest, plus `command` ([plugins](https://stryker-mutator.io/docs/stryker-js/plugins/)).
- The `command` runner runs `npm test` and judges by exit code. It gets no coverage analysis, so every test runs for every mutant ([configuration, testRunner and coverageAnalysis](https://stryker-mutator.io/docs/stryker-js/configuration/#testrunner-string)).
- Under `command`, incremental mode "will only detect changes in mutants, not their tests" ([incremental, Limitations](https://stryker-mutator.io/docs/stryker-js/incremental/#limitations)).
- The tap runner runs one Node process per test file and reports one test per file. Static mutants are undetectable ([tap-runner, Limitations](https://stryker-mutator.io/docs/stryker-js/tap-runner/#limitations)). Its `nodeArgs` can be set, so type-stripped `.ts` tests should run with no flags [inferred].
- An open PR adds a native `node:test` runner: [#6020](https://github.com/stryker-mutator/stryker-js/pull/6020), fetched as an API issue/comments listing. It uses `run({isolation:'none'})` and one forked child per mutant. A user report on 4,042 mutants (Node 26) measured tap 158 s at 100% against node-test 174 s at 98.53%; a later run on 3,985 mutants gave tap 192 s and node-test 197 s, both 100%. The user also hit a Node bug on versions before 26.12.0, where a throwing test file could pass.
- Type checking:
  - `disableTypeChecks` defaults to `true`. Stryker adds `// @ts-nocheck` to mutated files ([configuration](https://stryker-mutator.io/docs/stryker-js/configuration/#disabletypechecks-boolean--string)).
  - With `@stryker-mutator/typescript-checker`, a mutant that fails the type check is not mutation tested ([plugins](https://stryker-mutator.io/docs/stryker-js/plugins/)). Its published peer range is `typescript >=3.6` ([package.json](https://raw.githubusercontent.com/stryker-mutator/stryker-js/master/packages/typescript-checker/package.json)).
  - TypeScript 7: an experimental 7.0 checker path ships in 10.2.0 but "can't load TypeScript 7 in most setups" ([#6341](https://github.com/stryker-mutator/stryker-js/pull/6341)). [#6393](https://github.com/stryker-mutator/stryker-js/pull/6393) is an open PR for an opt-in native checker. It says the native checker needs TS >=7.1 and the classic checker stays the default. This repo pins 7.0.2, so the checker plugin most likely would not work today [inferred]. Skipping the checker still works [inferred].
- `mutate` takes globs and line ranges (`file.ts:5-7`). `thresholds.break` exits 1 below the score, and the default is `null`, so nothing gates. Reporters include html, json and clear-text. The `dashboard` reporter is optional ([configuration](https://stryker-mutator.io/docs/stryker-js/configuration/#thresholds-object), [dashboard](https://stryker-mutator.io/docs/General/dashboard/)).
- Runtime knobs: `concurrency`, `timeoutMS` and `timeoutFactor`, `ignoreStatic`, `incremental` and `--force` ([incremental](https://stryker-mutator.io/docs/stryker-js/incremental/)).
- `--inPlace` exists for trees that depend on their own path. By default Stryker copies the tree to `.stryker-tmp` and symlinks `node_modules` ([configuration](https://stryker-mutator.io/docs/stryker-js/configuration/#inplace-boolean)).

**cargo-mutants** (docs at mutants.rs)

- It copies the whole workspace to a scratch directory, without `.git` and `target/`, and reuses it for incremental builds ([build-dirs](https://mutants.rs/build-dirs.html), [workspaces](https://mutants.rs/workspaces.html)).
- Mutants are generated from function return types, and the baseline must pass first ([how-it-works](https://mutants.rs/how-it-works.html)).
- By default each mutant runs only the tests of the mutated package ([workspaces](https://mutants.rs/workspaces.html#selecting-tests-to-run)).
- Scope: `--in-diff <file>` ([pr-diff](https://mutants.rs/pr-diff.html)), `--shard k/n` with no coordination between shards ([shards](https://mutants.rs/shards.html)), and `--file` globs.
- Exit codes: 2 means missed mutants, 3 means timeouts, 4 means the baseline failed ([exit-codes](https://mutants.rs/exit-codes.html)).
- The test timeout is 5 times the baseline with a 20 s minimum ([timeouts](https://mutants.rs/timeouts.html)). `--in-place` and `--baseline=skip` disable the multiplier, and the default becomes 300 s.
- Skipping: `#[mutants::skip]` and `exclude_re` need the tiny `mutants` crate as a regular dependency ([attrs](https://mutants.rs/attrs.html)). Path and regex filters go in `.cargo/mutants.toml` ([skip](https://mutants.rs/skip.html)).
- nextest (`--test-tool=nextest`) does not run doctests and can be slower ([nextest](https://mutants.rs/nextest.html)).
- Jobs: start at `-j2` or `-j3`. Non-hermetic tests flake under parallel jobs ([parallelism](https://mutants.rs/parallelism.html)).

**mutagen** (Rust)

- It needs nightly and annotating code with `#[mutate]`. The README calls itself an "architecture-preview". Last push was 2023-05-29 ([README](https://raw.githubusercontent.com/llogiq/mutagen/master/README.md), [repo API](https://api.github.com/repos/llogiq/mutagen)). I treat it as unmaintained [inferred]. Do not use it.

## Comparable implementations

1. **cargo-mutants on itself and in its book**: two ways, a PR-diff job and a full "all mutants are caught" job ([ci](https://mutants.rs/ci.html)); sharding is a separate option ([shards](https://mutants.rs/shards.html)). The example workflow fails on any missed mutant and uploads `mutants.out`.
2. **StrykerJS's own repo**: [mutation-testing.yml](https://raw.githubusercontent.com/stryker-mutator/stryker-js/master/.github/workflows/mutation-testing.yml). It runs on `push` to master and `workflow_dispatch`, not on pull requests, one job per package group with `--concurrency 2-3`. It reports to the dashboard.
3. **Stryker incremental in CI**: it keeps `reports/stryker-incremental.json` between runs and re-tests only changed mutants and tests ([incremental](https://stryker-mutator.io/docs/stryker-js/incremental/)).
4. **Stryker `tap` plus `node --test`** ([e2e PoC named in the PR thread](https://api.github.com/repos/stryker-mutator/stryker-js/issues/6020/comments)). The maintainer calls tap "the recommended way"; the same thread announces a third-party `node --test` runner plugin, `@muirjs/siryn-node-test` (not opened, unverified).

## Approaches

**A. On-demand local run, report only.** Run `stryker run --mutate <files>` (tap or command runner) and `cargo mutants --file <path>`. No gate.

- Good: zero CI risk, and a person reads each survivor. cargo-mutants advises against tests aimed too narrowly at a mutant ([using-results](https://mutants.rs/using-results.html)).
- Costs: it only helps if somebody runs it.
- Bad fit: if you want regressions caught automatically [inferred].

**B. Changed-code-only in PRs, advisory.** Use `cargo mutants --in-diff` for Rust and `--mutate` on the changed files for TS.

- Used by: the cargo-mutants book.
- Good: bounded runtime, and the feedback lands in the PR.
- Costs: the diff job needs `fetch-depth: 0`. The book says it "can miss some problems" a full run would find ([pr-diff](https://mutants.rs/pr-diff.html)). A flaky test makes a false kill (a failing test counts as caught, [using-results](https://mutants.rs/using-results.html)).
- Bad fit: as a required check on windows-latest, because the Rust build per mutant is slow [inferred, unverified: no page on Windows build speed was opened].

**C. Scheduled or main-branch full run, sharded, with a threshold.** Use `--shard`, or Stryker with `incremental` and `thresholds.break`. Upload the report as an artifact.

- Used by: Stryker's own repo (on push to master).
- Good: it can never block a PR, and cost is capped by the schedule.
- Costs: feedback is late. For Stryker, the tap runner pays one process per test file per mutant.
- Bad fit: if the survivors will not be triaged [inferred].

**D. Hybrid.** Run B advisory on pull requests and C on a schedule, with the gate on neither at first. Start with the gate off, since Stryker's `break` defaults to `null` and cargo-mutants exits 2 on any miss. This is my suggestion, not what a source says.

## Pitfalls

- Stryker's `command` runner cannot do perTest coverage, so a 45-file suite reruns for every mutant [source: configuration page above].
- Tests that depend on source path: Stryker docs say to use `inPlace` [source]. cargo-mutants says to fix tests that fail only in a copy, and to use `--in-place` to debug. It also warns that in-place edits the real tree if interrupted ([in-place](https://mutants.rs/in-place.html)).
- Tests that spawn git or node in temp dirs may behave differently inside the copy, such as a missing `.git` [inferred].
- Timeouts: parallel load causes spurious timeouts in cargo-mutants [source]. Stryker's `timeoutMS` and `timeoutFactor` are tunable.
- Equivalent mutants: cargo-mutants says some mutants are indistinguishable from the original code, and the fix is to skip the function [source]. For a plugin repo, doc-only or string-output functions will survive [inferred].
- Static mutants (module top-level code) run the full suite under Stryker. `ignoreStatic` skips them but needs `perTest` coverage, which `command` does not give [source].
- The `typescript-checker` plugin: its experimental TS 7.0 path fails to load in most setups [source: #6341]; the native checker for TS >=7.1 is an open PR [source: #6393]. With `disableTypeChecks` and no checker, the type-error mutants run as ordinary survivors or kills [inferred].
