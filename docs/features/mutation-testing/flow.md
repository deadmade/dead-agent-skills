---
flow: feature
phase: done
now: Done: PR handed over for worktree-mutation-testing.
---

# Mutation testing: flow

## Request

Hey, could we add mutation testing to our testsuite?

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary: [GLOSSARY.md](../../../GLOSSARY.md) (Testing: Mutant, Caught mutant, Surviving mutant, Uncovered mutant, Mutation run)

## Gates

- Gate 1, spec and Design section approved: 2026-12-21. Reopened 2026-12-21: D5, cargo-mutants has no `jobs` config key, so `-j 4` moves into the npm script. Approved again 2026-12-21. Reopened 2026-12-21: Files, a new test `scripts/stryker-config.test.mjs` keeps the Stryker lists in step with `npm test`. Approved again 2026-12-21. Reopened 2026-12-21: plan review round 1 changed D1, D3, D7, the Files (12 entry guards, GLOSSARY.md), the Seams and the spec's R3; D8–D14 added. Approved again 2026-12-21.
- Gate 2, plan approved: 2026-12-21, execution: subagent-driven
- Gate 3, review-code: report picks: 2026-12-21 (all: 1, 2, 3, 4)

## Skipped

- `cargo clippy` / `cargo fmt --check`: not run; no Rust source changed.
- `test (windows-latest)`: not run here; the new and changed tests were read for Windows by the task and final reviews.
- Full mutation runs (`npm run mutate:node`, `npm run mutate:rust`; estimated 70–90 min and 4–7 h): never run; quick runs, shards and `--list` only (measured).
- `cargo install --locked cargo-mutants` (on the page, for machines without Nix): never run.
- All four accepted by the user at Decide, 2026-12-21.

## Grounding

Three read-only Explore agents (how), plus my own measurements. Full reports are in the session's workflow journal.

- **Node suite** (measured in `nix develop`, Node 26.13.0): 497 tests in 45 files, 58 s wall clock, one failure here
  (`draw.test.mjs` "a broken browser": Chrome can't start in this sandbox, an environment issue). `scripts/test.mjs:10`
  globs the files, `:45` runs them in one `node --test --test-timeout=300000`, `:46`/`:117` builds `.claude-plugin/`
  first. Many tests read that built, gitignored tree, spawn source files by path (`rules.test.mjs:9`, `draw.test.mjs:13`,
  `write-block.test.mjs:280`), make git repos in temp dirs, or change cwd and HOME (`proc.test.ts:25`). Paths are found
  from `import.meta` (`tools.test.ts:6`, `config.test.ts:7`), so a faithful copy of the tree works (inferred).
  `layoutProblems` (`scripts/test.mjs:34`, called at `check-repo.mjs:73`) fails on a tracked test file no suite runs.
- **TypeScript**: run by Node's type stripping, no build; TypeScript 7.0.2 only for `tsc --noEmit`
  (`package.json:10`). `erasableSyntaxOnly` is on (verified, tsconfig).
- **Rust**: 4 crates, roughly 22k lines of non-test code (web-mcp ~9.1k, ado-mcp ~6.2k, http-runner ~5k,
  browser-core ~1.8k; estimates). Integration tests spawn the server binaries via `CARGO_BIN_EXE_*` against loopback
  stubs. browser-core's and web-mcp's unit tests find `fake-agent-browser` by walking up from `current_exe()`
  (`browser-core/src/browser.rs:987`), so a bare `cargo test` in a fresh copy panics there (inferred). Timing-sensitive
  tests (`web-mcp/tests/rows.rs:203`, `search.rs:1200`) are a flake/hang risk under mutation. No `.cargo/` folder.
  cargo is 1.100.1 here; `cargo-mutants` isn't installed.
- **Rust timings** (measured, 16 cores, warm target): browser-core 3.3 s, web-mcp 49.6 s, ado-mcp 3.1 s, http-runner
  14.9 s; all 846 pass. Rebuild plus tests after touching a source file: ado-mcp 4.7 s, web-mcp 51.7 s.
- **Node source size** (measured): about 10.4k lines of first-party `.ts`/`.mjs` outside tests, vendored packs and
  fixtures; largest `diagrams/scripts/gate-page.mjs` (1268).
- **Stryker tap runner** ([docs](https://stryker-mutator.io/docs/stryker-js/tap-runner/), fetched): coverage per test
  file, so a mutant runs only the files that cover it; its hook is loaded with `-r` into the test process, so code the
  tests reach only by spawning a child process isn't covered (inferred).
- **CI**: required checks are `test (ubuntu-latest)`, `test (windows-latest)`, `skills`, `typed-title`
  (`docs/components/ci.md`); `test.yml` has no path rules on purpose. `crates.yml` is path-filtered and not required.
  Pinned tools that Dependabot can't see go on AGENTS.md's hand-update list (`AGENTS.md:68`).
- **Domain docs**: GLOSSARY.md has no testing terms; no ADR touches testing.

### Spike results (2026-12-21, throwaway, worktrees removed)

Node, StrykerJS 10.2.0 + tap runner, Node 26.13.0 (measured unless marked):

- Works with the existing tests and no checker; instrumented `.ts` runs under type stripping (no syntax errors).
- Needed: `disableTypeChecks: false` (the default adds `// @ts-nocheck` to fixtures and breaks `check.test.mjs`);
  `ignorePatterns: ['/.claude-plugin']` plus `buildCommand` (Stryker ignores `.gitignore` and would copy the stale
  build); gate-page.mjs's `client()` left unmutated, since it is serialized into the page (`ReferenceError:
stryMutAct_… is not defined`). A failing test file aborts the dry run (`draw.test.mjs` "a broken browser" here).
- Full scope: 76 files, 13,816 mutants; dry run ~1m20; ~4,100 (30%) resolve at once, mostly no coverage. Concurrency
  15 (default) ran ~1.9 mutants/s: a full run ~70–90 min (inferred from a 7-minute partial run); concurrency 8 slower.
- Small runs: `text.ts` 217 mutants (161 killed, 36 survived, 20 no coverage) in 1m55; `settings.ts` 189 (143/45/1)
  in 1m28. Survivors include real gaps (`hookProgram` trim, `isStripped` every→some, sha256 anchors) and noise (data
  constants).
- Code reached only by a spawned process (`rules.mjs`) is always NoCoverage, even with coverage analysis off (verified
  in Stryker's mutant-test-planner): R6 holds by default.
- **Mutants write outside the copy**: a `'.cache'` → `''` mutant in `bpmn/scripts/draw.mjs:51` made `homedir()`-based
  paths land in `~/dead-agent-skills/bpmn-node`, which is this checkout (folder removed after the spike). HOME and
  XDG_CACHE_HOME must point at a throwaway folder. Stopping a run with SIGINT left orphan test processes.

Rust, cargo-mutants 27.1.0 from the repo's nixpkgs (measured unless marked):

- 3,069 mutants; 2,925 after `exclude_globs = ["**/tests/**"]` and `exclude_re = ["fake_agent_browser",
"with_chrome"]` (ado-mcp 1035, http-runner 710, web-mcp 957, browser-core 223).
- browser-core alone: baseline fails (19 of 39 tests: "build the fake first"). `test_package`/`test_workspace` do not
  apply to the baseline, contrary to the docs; they do apply to mutants. Working: `-p browser-core
--test-package=browser-core,web-mcp --baseline=skip --timeout 300` (web-mcp's tests caught 5 `check_session` mutants
  browser-core's own tests missed). `--copy-target` would copy 17 GB per job: not viable.
- ado-mcp shard: 42 mutants, 27 caught, 2 missed, 13 unviable; cold baseline ~225 s per build folder, then 5–12 s per
  mutant. web-mcp not measured. Full run estimate 4–7 h at `-j4`, 8–12 h at `-j2` (inferred; web-mcp is the guess).
- No spurious timing failures seen; nothing needed `.git`; tracked files unchanged; `mutants.out/` in the root.
- After the spike (measured): `cargo test -p ado-mcp -p http-runner -p web-mcp` in a fresh, empty target folder passes
  without building the fake first (web-mcp's integration tests build it), so D4's three-crate run can start from
  passing tests.
- This machine sets `RUSTC_WRAPPER=sccache`; with a long `TMPDIR` the build fails (`path must be shorter than
SUN_LEN`). ado-mcp's integration tests leave `ado-mcp-it-*` folders in `TMPDIR` (1385 after the shard).

## Prior art

[prior-art.md](prior-art.md). Source check: confirmed 36 / not supported 6 / couldn't open 0 / uncited 7; the six were
corrected in the report. Web search failed (browser wouldn't start); the report rests on fetched docs and GitHub.

- StrykerJS (10.2.0) has no official `node:test` runner. Paths: its `tap` runner (one process per test file, no
  per-test coverage), its `command` runner (whole `npm test` per mutant), an open PR #6020 for a native runner, or a
  third-party plugin (unverified). Its TypeScript checker most likely can't load TS 7.0.2; running without it works.
- cargo-mutants is the maintained Rust tool: copies the workspace, `--in-diff` for PRs, `--shard`, `.cargo/mutants.toml`,
  exit 2 on missed mutants. mutagen is a stale preview.
- Approaches: A on-demand local, report only; B changed code only in pull requests, advisory; C scheduled full run with a
  report; D B plus C.

## Findings

## Options

### How mutation testing runs

Picked: A, on demand. One command per side runs a full mutation pass over the Node code (StrykerJS) and the Rust
crates (cargo-mutants) on the user's machine and writes a report; nothing in CI changes.

Offered (recommendation was B with a spike first):

- A – on demand, local, report only (the smallest that works). Effort S.
- B – A plus a weekly full run in CI, sharded, never blocking. Effort M.
- C – B plus an advisory check of changed code on each pull request. Effort M–L.

The user's why: many tests here were written by agents; they want to know which tests run code without checking it.
Scope: the whole suite, Node and Rust.

Spike (agreed 2026-12-21, throwaway): StrykerJS and cargo-mutants tried in throwaway worktrees outside the repository
to measure mutant counts and run times and settle the grill's open facts. Its code is not kept and passes no gate.

## Plan review

### Round 1 (2026-12-21)

Four fresh reviewers: correctness (fable), fit (opus, blast-radius), simpler (sonnet, ponytail-review), naming
(opus). 0 findings dropped; P1 raised from should-fix to blocking by me (billed sessions, endless process chains).
Decisions by the user, all as recommended:

- P1 blocking, entry-guard mutants run scripts' main() inside tests → disable comments on 12 guards, clear
  `ANTHROPIC_API_KEY`/`CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_CONFIG_DIR` in temp HOME (D8).
- P2 Task 1's premise wrong (test passes in CI; fails here because `WEB_MCP_CHROME` is blanked) → put that browser's
  folder on the test's PATH (D7 changed).
- P3 `.direnv` folder symlinks crash Stryker's copy → ignore `/.direnv`, `/.web` (D9).
- P4 git walks from the copy into the real repository → `GIT_CEILING_DIRECTORIES` (D10).
- P5 throwaway cache downloads ~450 MB per run → lasting mutation-only cache (D3 changed).
- P6 browser-core half without baseline → `cargo test` first, skip on failure (D11).
- P7 quick runs overwrite full reports → `reports/mutants/quick`, docs for Node (D12).
- P8 config test on the Windows job, tautological test-list assertion → file-list assertions only, `/` paths (D13).
- P9 naming → `mutate:node`, `reports/mutants/servers`, glossary words; Caught mutant and Mutation run added (D14).
- Consider, as bracketed: accept the signal handlers; `mutate:rust` takes no arguments; measure Rust copy size;
  Ctrl-C check; commit GLOSSARY.md in Task 4; reword the test.yml must-not-change; drop default-valued options;
  reject Rust-first, docs-only Rust commands, no flake edit, HOME in config.

What changed: Design section (wiring map, Flow labels, Files, Seams, D1, D3, D7, D8–D14), spec R3, GLOSSARY.md, all
four tasks.

Fix check 1 (fresh opus agent): PASS P1, P2, P3, P4, P6, P8, P9; FAIL P5 (cache set after HOME changed, so deleted
each run; offline note missing), FAIL P7 (a quick browser-core run overwrote its full report). New: a skipped
browser-core half went unnoticed; the lasting cache can grow or spoil, undocumented; `pgrep -af claude` always
matches. Edited: cache set first, browser-core quick runs to `quick`, skip printed/report removed/exit status, cache
docs, before/after process check, `ANTHROPIC_AUTH_TOKEN` cleared.

Fix check 2 (fresh sonnet agent): PASS P5 (wording of the shell reason wrong), the skip, the cache docs, the process
check; FAIL P7 again (Task 3 Step 5's verification shards wrote the full reports' folders); D8 out of step with Step 7. Edited: Step 5 writes `reports/mutants/quick/{servers,browser-core}` and shows `-o` wins over the config; Node
verification steps say to copy `reports/mutation/` first; XDG_CACHE_HOME set in its own statement, relative values
ignored; D8 names `ANTHROPIC_AUTH_TOKEN`. P7 failed twice, so it went to the user with both attempts at Gate 2: the third version was accepted
(2026-12-21).

Fresh eyes: skipped, since no decision changed the plan's shape (same tasks, order, modules and libraries).

## Tasks

- Task 1: base 7bd5aa9ef05b04c524fa8f671e8c080dc6a84ae6; untracked then: `docs/features/mutation-testing/flow.md`,`docs/features/mutation-testing/plan.md`,`docs/features/mutation-testing/prior-art.md`,`docs/features/mutation-testing/spec.md`; files clean (1 file, size 5 of ~5, adds nothing); commit a93d1ed5, task review clean (2 minors deferred)
- Task 2: base aeeeada35a25b126148cd55613c33b310f32c805; untracked then: `docs/features/mutation-testing/` (flow.md, plan.md, prior-art.md, spec.md); files clean (19 files: the plan's 17 plus the 2 the user added; size 86 of ~90 without package-lock.json; adds as named); commit acc43180, task review clean (3 minors deferred)
- Task 3: base bd430f80a30b0464012f4f0257874577a34edced; untracked then: `docs/features/mutation-testing/`; files clean (3 files, size 10 of ~18, adds as named); commit 58370f5b, task review clean (3 minors deferred)
- Task 4: base d3ce1dc912286784b10270599ec80e880eb0896d; untracked then: `docs/features/mutation-testing/`, `reports/` (ignored); files clean (3 files, size 115 of ~100, adds as named); commits 0d4ecaff, 4aed5e7f, 25c669ef; task review: 1 Important fixed in one round, 6 minors deferred
- Final review fix wave (F1–F7 and doc fixes, decided by the user): base 25c669ef8486af413c7dc0866e1f449c805cf22b; untracked then: `docs/features/mutation-testing/`, `reports/` (ignored); commits e9faa8a7, aec68e1e, 24464740 (6 files, all on the plans' lists; F6 tried and reverted); scoped re-review: all addressed, F6 parked, no new breakage
- Fix 1: base 2446474029653a8b0f244545b83e523f9d348713; untracked then: `docs/features/mutation-testing/`, `docs/audits/2026-12-21-review-branch-mutation-testing.md`, `reports/` (ignored); files clean (page only); commits 367381ab, ed63b9da; fix check FAIL once (line 25 left bare "run"), then PASS
- Fix 2: base 2446474029653a8b0f244545b83e523f9d348713; untracked then: `docs/features/mutation-testing/`, `docs/audits/2026-12-21-review-branch-mutation-testing.md`, `reports/` (ignored); files clean (page only); commit 367381ab; fix check PASS
- Fix 3: base 2446474029653a8b0f244545b83e523f9d348713; untracked then: `docs/features/mutation-testing/`, `docs/audits/2026-12-21-review-branch-mutation-testing.md`, `reports/` (ignored); files clean (page only); commit 367381ab; fix check PASS
- Fix 4: base 2446474029653a8b0f244545b83e523f9d348713; untracked then: `docs/features/mutation-testing/`, `docs/audits/2026-12-21-review-branch-mutation-testing.md`, `reports/` (ignored); files clean (check.mjs only); commits 792e8bcf, ed63b9da (comment); fix check PASS; `check.test.mjs` 43/43

## Rulings

- 2026-12-21, setup: the build runs in worktree `.claude/worktrees/mutation-testing` on branch `worktree-mutation-testing`, based on origin/main `6241091c`, 7 commits after the plan's base `c36c7282` (the native worktree tool starts from origin/main; c36c7282 is its ancestor) — newer base, the same code the merge will meet — anchors in the plan can be off by a few lines; each task finds them by text, as Task 2 Step 5 says. Confirmed 2026-12-21.
- 2026-12-21, Task 1: kept, although "a broken browser" now passes here with the real HOME (measured: `~/.agent-browser/browsers` exists now and the test links it in) — under the run's temporary HOME that folder is empty and `chromium` isn't on PATH, so the test still fails there and would stop the mutation run's dry run (inferred) — Step 1's "expected fail" reproduces only with `HOME=$(mktemp -d)`; if wrong, Task 1 is ~5 lines of harmless change. Confirmed 2026-12-21.
- 2026-12-21, Task 2: `npm test`'s Node suite now runs `scripts/install-skill-packages.mjs` before the test files (#276); `mutate:node` doesn't — the drawing tests still download on first use (`draw.test.mjs:18`, `check.test.mjs:44`), into the lasting mutation cache (D3) — if wrong, the first run's dry run is slower or drawing tests skip; Step 8 shows it. Confirmed 2026-12-21.
- 2026-12-21, Task 2: the mutate list also leaves out files whose first line starts with `// Generated by` (today the two `theme.mjs` copies that `scripts/theme-copies.mjs` writes, new on this base) — the spec's non-goals exclude generated code — if wrong, two data files' mutants are missing from the report; the config test asserts it. Confirmed 2026-12-21.
- 2026-12-21, Task 3: the Rust suite now runs with nextest (#275); `mutate:rust` keeps cargo-mutants' default `cargo test` and the plan's `cargo test --locked -p browser-core -p web-mcp` — the plan decided them, and `cargo test` still builds web-mcp's binaries, the fake browser included (inferred) — if wrong, the browser-core check fails; Task 3 Step 5 measures it. Confirmed 2026-12-21.
- 2026-12-21, Task 2: the size check leaves out `package-lock.json` (86 lines of code against ~90; with the lock 3,586) — npm writes the lock, and the plan lists it but sized the task by its code — if wrong, Task 2 is a size deviation on paper only. Confirmed 2026-12-21.
- 2026-12-21, Task 3: `mutate:rust` starts with `mkdir -p reports/mutants` — cargo-mutants 27.1.0 creates only the last folder of `-o` (measured: exit 1 on a fresh clone without it); not a deviation class (no interface, flag or file) — if wrong, one command to drop; direct quick runs still need the folder, which Task 4 documents. Confirmed 2026-12-21.
- 2026-12-21, Task 3: `-j 4` kept, as D5 says, although the browser-core half's four cold build folders take about 24 GB (measured) — the plan decided it; Task 4 states the disk needed — if wrong, a machine with less free disk fails that half with "No space left on device". Confirmed 2026-12-21.
- 2026-12-21, Task 4: AGENTS.md's trap about putting `WEB_MCP_CHROME`'s folder on PATH deleted (commit 4aed5e7f) — Task 1 made the test do it itself, and AGENTS.md is on Task 4's list — if wrong, a Nix machine without `~/.agent-browser` would need the trap back. Confirmed 2026-12-21.
- 2026-12-21, Fix 4: skip each copy in `installParser` when the cached file's bytes already match, rather than copy-and-rename — every Stryker runner copies the same sandbox's files, so the steady state writes nothing; a rename over a file another process has open can fail with EPERM on the Windows CI job (inferred) — if wrong, two first starts at once can still race. Confirmed 2026-12-21.
- 2026-12-21, Fix 4: no new test — the race isn't testable without flakiness, and `check.mjs` is not one of the plan's Test seams; `check.test.mjs` and `render.test.mjs` cover the install path — if wrong, a regression in the copy shows only as a broken parser install. Confirmed 2026-12-21.

## Parking lot

- `plugins/default/skills/bpmn/tests/arrows.test.mjs:11`, `draw.test.mjs:333`: use the real HOME and `~/.cache`; make them
  use temp folders (the run's throwaway HOME covers it for mutation, D3). **Pick: follow-up** (Decide, 2026-12-21).

- `tools/upstream-sync/src/system/context.ts:9`: `cleanEnv` (and `text.test.mjs:75`) strip `GIT_CEILING_DIRECTORIES` with every `GIT_*`, so in a Node mutation run `context.ts:13` is kept off the real repository by its cwd alone; moving Stryker's sandbox outside the checkout (F6) failed because Stryker builds before it links `node_modules` (parked by the user, final review). **Pick: follow-up** (Decide, 2026-12-21).

- `plugins/default/skills/bpmn/tests/draw.test.mjs:272`: `npm config get cache` fails when the cache path has a segment npm redacts (a UUID, a token); read `process.env.npm_config_cache` first (final review fix wave). **Pick: follow-up** (Decide, 2026-12-21).

- `package.json` `mutate:node`: `CLAUDE_CODE_USE_FOUNDRY`, another provider switch, isn't cleared (final review fix wave). **Pick: follow-up** (Decide, 2026-12-21).

- `stryker.config.mjs`: `/.superpowers` (gitignored working files) is copied into the sandbox; small (final review fix wave). **Pick: drop** (Decide, 2026-12-21).

- `tools/ado-mcp/tests/common/mod.rs`: integration tests leave `ado-mcp-it-*` folders in `TMPDIR` (spike: 1385). **Pick: follow-up** (Decide, 2026-12-21).

- `plugins/default/skills/bpmn/tests/draw.test.mjs:349`: relies on WEB_MCP_CHROME's file being named one of picture.mjs's PATH names (`chromium` here); a browser named otherwise isn't found (deferred minor, Task 1) **Pick: drop** (Decide, 2026-12-21).

- `plugins/default/skills/bpmn/tests/draw.test.mjs:349`: on Windows it sets `PATH` beside an inherited `Path`; no effect while WEB_MCP_CHROME is unset, as in CI (deferred minor, Task 1) **Pick: drop** (Decide, 2026-12-21).

- `stryker.config.mjs`: imports scripts/test.mjs → proc.ts → ui.ts, whose SIGTERM/SIGHUP handlers land in Stryker's main process (no effect measured) (deferred minor, Task 2) **Pick: drop** (Decide, 2026-12-21).

- `stryker.config.mjs`: repeats suiteFiles' exclude globs and `\` → `/` step; drift wouldn't be caught (deferred minor, Task 2) **Pick: drop** (Decide, 2026-12-21).

- `plugins/flows/skills/diagrams/scripts/check.mjs`: copies the sandbox's instrumented parse.mjs/outline.mjs into the mutation cache (parked by Task 2's implementer, unverified) **Pick: drop** (Decide, 2026-12-21).

- `GLOSSARY.md`: Uncovered mutant's "separate process" clause holds for StrykerJS only; add "(for StrykerJS)" (deferred minor, Task 4) **Pick: follow-up** (Decide, 2026-12-21).

- `docs/components/mutation-testing.md`: write `@stryker-mutator/tap-runner` in full (deferred minor, Task 4) **Pick: follow-up** (Decide, 2026-12-21).

- `AGENTS.md`: Layout has no arrow from `stryker.config.mjs`/`.cargo/mutants.toml` to `mutation-testing.md` (deferred minor, Task 4) **Pick: follow-up** (Decide, 2026-12-21).

- `flows` /implement (Start, Execute's worktree step): when the worktree starts at a newer commit than the plan's grounding (the native tool starts from origin/main), re-check the plan's named anchors against the new base before Task 1, and carry the run's uncommitted design-time edits outside `docs/features/<slug>/` (here GLOSSARY.md) along with the run folder; this run found two new entry guards and moved GLOSSARY.md by hand (/learn). **Pick: follow-up** (Decide, 2026-12-21).

## Deviations

### Two more entry guards than the plan lists

Status: decided 2026-12-21: A, guard all 14 (confirmed at Decide); Task 2's Files gain `scripts/theme-copies.mjs` and
`plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, and Step 5's list both guards (the plan file stays as it is).

What: since the plan was written, origin/main added two scripts with an entry guard: `scripts/theme-copies.mjs:126`
(its main() checks and rewrites the theme copies under the repository root) and
`plugins/flows/skills/audit-prompts/scripts/prompts.mjs:410` (its main() reads the transcripts under HOME and writes
output files). Both are imported by their tests (`scripts/theme-copies.test.mjs:6`,
`plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`), so a mutant that flips the guard runs main() inside a test,
the harm D8 guards against (verified by reading; what main() does under a mutant is inferred).

Why the plan doesn't hold: D8 says "the 12 entry guards" and Task 2's Files list names 12 files; these two aren't on it
(deviation class 4).

Options:

- A (recommended): add both files to Task 2's Files and Step 5's list, with the same `// Stryker disable next-line all`
  comment: 14 guards. Same rule as D8, two more lines.
- B: leave them mutated. Cheaper by two lines, but a flipped guard rewrites files in Stryker's copy mid-run (theme
  copies) or runs the prompts audit inside a test.

### The final review's fixes (all four tasks done; final review "with fixes")

Status: decided 2026-12-21: all of F1–F7 into the one fix wave, F6 and F7 against the recommendation (F6 to be measured
in the wave with a quick Node run), plus the doc fixes. Reopened 2026-12-21: F6 failed as measured (Stryker runs
`buildCommand` before it links `node_modules` into a sandbox outside the checkout: "Cannot find package 'smol-toml'");
decided 2026-12-21: F6 parked (user), the sandbox stays in `.stryker-tmp`. Confirmed at Decide.

What (the final whole-branch review, opus, 2026-12-21; each claim labelled as the reviewer gave it):

- F1 (Important, D9): `stryker.config.mjs`'s `ignorePatterns` are anchored at the root, and Stryker ignores
  `.gitignore`, so a run from the main checkout copies `.claude/worktrees/*` with their `target/` (14 GB and 5.6 GB
  measured) into its sandbox; a nested `.direnv` would crash the copy. Fix: add `/.claude`, make `target` and `.direnv`
  unanchored.
- F2 (Important, like D6, inferred): `check.mjs`'s `installParser` and `draw.mjs`'s `packagesFolder` reinstall in the
  shared mutation cache when a mutant breaks their stamp or hash; with 15 parallel test runners, the other runners'
  drawing tests then fail and their unrelated mutants read as caught. Fix: `// Stryker disable all` / `restore all`
  around those install blocks, with a reason.
- F3 (Important, D13): nothing checks that a new entry guard gets its disable comment (two arrived in the seven commits
  before the build). Fix: one more assertion in `scripts/stryker-config.test.mjs`: every guard line in the mutate list
  follows a `// Stryker disable next-line all` line (passes today, 14 of 14, measured).
- F4 (Important, error handling): cargo-mutants catches Ctrl-C and exits on its own (its binary's strings, measured), so
  bash goes on with `cargo test` and the browser-core half (four cold builds, 24 GB) after one Ctrl-C. Fix:
  `trap 'exit 130' INT TERM;` at the start of both scripts, which also closes the dash cleanup gap in `mutate:node`.
- F5 (Minor, D3): under `npm run`, npm exports `npm_config_cache=~/.npm` (measured), so the nested `npm ci` writes
  into the real `~/.npm`. Fix: `export npm_config_cache=$XDG_CACHE_HOME/npm` in `mutate:node`.
- F6 (Minor, D10, optional): put Stryker's sandbox outside the checkout (`--tempDirName "$T/stryker"`); two places
  strip `GIT_*` variables, the ceiling with them, so `context.ts:13` is protected by its cwd alone. Unmeasured.
- F7 (Minor, D8, optional): also clear the Bedrock and Vertex switches (`CLAUDE_CODE_USE_BEDROCK`,
  `CLAUDE_CODE_USE_VERTEX`); none are set here.
- Doc fixes with no decision (done in the wave regardless): page line 70 ("removed by the next completed run" is
  false), "about 30 GB" instead of "25–30 GB", Stryker's default concurrency stated as CPUs minus one.

Why the plan doesn't hold: F1–F7 each change a decision the plan made (D3, D6, D8, D9, D10, D13) or the scripts'
error handling.

Options: per finding, into the fix wave or to the Parking lot. Recommended: F1–F5 in, F6 and F7 parked (F6 changes
where the sandbox lives, untried; F7 guards against variables nobody here sets).

## Walkthrough

| goal                                                                                 | plan task                       | file:line                                                                                                                                                                                                              | test                                                                                                                                                           |
| ------------------------------------------------------------------------------------ | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 full Node mutation run, report of surviving mutants                               | 1, 2                            | `package.json:10`, `stryker.config.mjs:10`, `stryker.config.mjs:26`, `scripts/test.mjs:15`, `plugins/default/skills/bpmn/tests/draw.test.mjs:349`                                                                      | `scripts/stryker-config.test.mjs:10`; by hand: quick runs on `text.ts` (217: 161/36/20) and gate-page's dry run (measured, Task 2 and fix wave); no full run   |
| R2 full Rust mutation run from passing tests                                         | 3                               | `package.json:11`, `.cargo/mutants.toml:2`, `flake.nix:101`                                                                                                                                                            | by hand: `cargo mutants --list` 2925 / 223, shards 0/60 and 0/12 (measured, Task 3); no full run                                                               |
| R3 nothing else changes: no tracked file, HOME, repository or Claude session reached | 2 (fix wave F1, F2, F4, F5, F7) | `package.json:10`, `stryker.config.mjs:32`, `.gitignore:17`, 14 guard comments (e.g. `scripts/test.mjs:165`), `plugins/flows/skills/diagrams/scripts/check.mjs:164`, `plugins/default/skills/bpmn/scripts/draw.mjs:59` | `scripts/stryker-config.test.mjs:30`; by hand: Task 2 Steps 8–9 (git status, worktrees, HOME, cache, `pgrep claude`) and Ctrl-C under bash and dash (measured) |
| R4 quick run on chosen files                                                         | 2, 3, 4                         | `docs/components/mutation-testing.md:28`                                                                                                                                                                               | by hand: `--mutate text.ts` ~2 min; `cargo mutants -j 4 --file tools/ado-mcp/src/config.rs` 5 min, browser-core `--file window.rs` 6 min (measured)            |
| R5 documented                                                                        | 4                               | `docs/components/mutation-testing.md:1`, `AGENTS.md:100`, `GLOSSARY.md:81`                                                                                                                                             | `node scripts/test.mjs repo`; page claims checked against code by the Task 4 review and re-review                                                              |
| R6 code reached only by a child process reported uncovered                           | 2                               | `docs/components/mutation-testing.md:65` (no code: Stryker's default)                                                                                                                                                  | by hand: `--mutate plugins/default/hooks/rules.mjs` → NoCoverage (measured, Task 2)                                                                            |

## Review

- Checks (latest run, commit 24464740, `git status --short`: only `?? docs/features/mutation-testing/`): `nix develop -c npm test` passed (repo 7.3 s; node 579 pass, 2 skipped, 0 fail; rust 847 pass, 1 skipped); `nix develop -c npm run typecheck` passed; `nix shell nixpkgs#pipx -c npm run scan-skills` passed (0 findings). Rust lints not run: no Rust source changed. `test (windows-latest)` not run here.
- Audit: [2026-12-21-review-branch-mutation-testing.md](../../audits/2026-12-21-review-branch-mutation-testing.md); Verdict: 1 to fix before merge. Fixed (Gate 3 picks all): 1, 2, 3, 4; Fix 1 needed a second pass after its fix check.

## Learned

- `docs/solutions/stryker-sandbox-outside-the-checkout-cannot-find-smol-toml.md`: why Stryker's sandbox has to stay inside the checkout (F6's failure).
- Parking lot: a fix to `/implement` for a worktree base newer than the plan, and for carrying uncommitted design edits.
- Nothing else kept: the Stryker and cargo-mutants traps found in the build (anchored ignore patterns, npm's exported cache, cargo-mutants' own Ctrl-C handler, `-o` making only its last folder) are on `docs/components/mutation-testing.md` and in the code.

## Run verdict

Worked as a whole: not checked: `test (windows-latest)` not run, and it applies to the changed tests; clean: no (Fix 1 failed its fix check once: page line 25 kept a bare "run"). By Decide's rules, 2026-12-21.
