---
flow: feature
phase: done
execution: subagent-driven
now: 'Done: PRs handed over: #276 (faster-tests) and #275 (faster-tests-rust).'
---

# Faster, leaner test suite: flow

## Request

Could we make the test suite faster, leaner?

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none (no decision met all three ADR conditions)
- Glossary: no new terms (the work names no product concept)

## Gates

- Gate 1, spec and Design section approved: 2026-12-21, Reopened 2026-12-21: D11 premise wrong (only 2 of 18 fixtures identical), dropped; R12's fixture line removed; D12-D14 and the Files block added from the plan facts; approved again 2026-12-21. Reopened 2026-12-21: plan review round 1 (D6 dropped, D14 corrected, D15-D20, Files and Flow names), round 2 (D15, D16, D19 refined, D21); approved again 2026-12-21.
- Gate 2, plan approved: 2026-12-21, with round 2's fixes; execution subagent-driven.
- Gate 3 (review-code), picks: 2026-12-21, all four worth-doing findings (#1-#4 of
  `docs/audits/2026-12-21-review-faster-tests.md`).

## Skipped

- `npm run scan-skills` locally (Task 1 Step 8): `pipx` is not on this machine, also not in `nix develop`; the CI `skills` job runs it on the pull request. Accepted by the user at Decide, 2026-12-21 (the job passed on both heads).

## Grounding

Measured on CI (medians of the last 8 successful runs, 2026-12-21): test job Linux 146 s / Windows 306 s (node suite
126 / 242 s, `Installer package` npx 4 / 32 s); crates rust job 198 / 340 s; web-mcp release build 121 / 283 s.
Same hardware on both (4 vCPU); Defender is off on the image. The investigation's findings, verified by a second
agent: `/tmp/claude-1000/-home-t3-dead-agent-skills/fb53ece8-7aa7-4aa1-b371-a8186c2a46b5/scratchpad/summary.txt`.

- One runner, `scripts/test.mjs` (SUITES :50), used by `npm test`, the commit hook (`flake.nix:58`, repo + node) and
  CI (`test.yml:39`, `crates.yml:68`). `NODE_FLAGS` (:45) sets no concurrency: 3 files at a time on 4 vCPU.
- Node suite wall time is set by first-use installs at module load: bpmn `draw.test.mjs:17` and `arrows.test.mjs:11`
  (same packages, at once) and diagrams `check.test.mjs:46` (`READY`, 11k files, INSTALL_MS 300 s at
  `check.mjs:23`; not CI-guarded, so a failed install silently skips its tests). They hold all 3 slots; the other
  ~40 files queue in one. On Windows `check.test` ends last in 8 of 8 runs (155-271 s of install), `draw.test` is
  next (~203 s). Uncontended Windows npm is fast (root `npm ci`, 2,200 files, 3 s), so the slowness is contention
  or the C: drive (inferred).
- Slow single tests: 'two first runs at once' (draw.test.mjs:260, two cold installs, empty npm cache), 'failed
  download' (:244, npm's fixed 10 s retry wait, both OSes), 'a very large process is drawn' (:148, 19 Chrome
  launches never checked), 'close-ups' (:294), the Windows-only writeAtomic lock test
  (`tools/installer/system/files.test.ts:120`, PowerShell 5.1), git-heavy upstream-sync tests.
- Duplicate work: the native tree is built by check-repo (`check-repo.mjs:46`), again by `build.test.ts:153`, again by
  `npm pack`'s prepack, and in the `skills` job. clippy and `cargo test` compile the workspace separately; the
  fake-agent-browser build unifies features differently from `cargo test --workspace` (`test.mjs:69`).
- Rust CI: rust-cache saves on every PR; the repo is over the 10 GB cache limit and Windows entries are evicted first
  (Linux's musl step makes them the least recently used); main's build caches are stale, so Windows rebuilds a
  windows-sys/pdf_oxide subtree (+370 s web-mcp). No dev profile, no `.cargo/config.toml`. Timer-bound web-mcp
  tests (`tests/search.rs`, `tests/fetch.rs`) take ~65 s on both OSes.
- Domain docs: GLOSSARY.md has no test terms; no ADR covers the test suite. ADR 0020 pins the bpmn libraries
  downloaded from npm; ADR 0018: a local build has no binaries.

## Prior art

[prior-art.md](prior-art.md), source check: 25 confirmed, 2 not supported (fixed in the report), 0 couldn't open.

- Prepare fixtures once before the tests: Node `--test-global-setup` (early development, v24+), Vite's global
  setup, Playwright's CI recipe (a restored cache can cost as much as a download).
- Compile and cache less (Rust): Ruff saves rust-cache only on main and sets `CARGO_PROFILE_DEV_DEBUG=line-tables-only`;
  `CARGO*` env vars enter rust-cache's key, so the change starts cold once.
- Split and parallelise, faster disk: uv's nextest partitions and its D:/Dev Drive script; nextest has no doctests.
- Run less: Ruff and Vite skip by changed paths at job level (a gate job), run fmt/clippy on Linux only.
- Caveat: uv and Ruff use bigger runners than ours.

## Findings

- Baseline (2026-12-21, origin/main 5efea2ea, `nix develop -c node scripts/test.mjs`, Linux, measured): repo passed;
  node 574 tests, 571 pass, **1 fail**, 2 skipped, 58.0 s; rust 847 passed, 1 ignored (Task 5 Step 1's count for
  this OS); wall 7 min 0 s, cold target dir. The failure: 'a broken browser' (`draw.test.mjs:325`) blanks
  `WEB_MCP_CHROME` and expects a working Chrome under `~/.agent-browser/browsers`; this machine has none there (its
  browser is the Nix chromium in `WEB_MCP_CHROME`), so it fails before any change (inferred: the machine, not the
  code; CI downloads Chrome there). The user chose to go on, and to link the Nix chromium as
  `~/.agent-browser/browsers/chrome-159.0.8154.112/chrome` so the commit hook passes (undo: `rm -r ~/.agent-browser`);
  the test then passes (measured).
- Cache state before Task 4 (2026-12-21, `gh cache list`, measured; G3's before): 13 entries, 13.15 GB, over the
  10 GB limit. Open PR #272's run saved 8 entries (8.84 GB: `v0-rust-rust` Windows 3.54 GB, Linux 2.63 GB, and six
  release builds); main holds 5 (4.25 GB: `v0-rust-rust` Windows 2.57 GB, web-mcp Windows 0.58 GB, web-mcp, ado-mcp
  and http-runner musl). Main has no Linux `v0-rust-rust` entry and no Windows ado-mcp or http-runner build entry:
  evicted.
- Task 6 baseline, PR A (#276) runs 50819348185, 50819861848, 50821032491 (Tasks 1-3, the last two with the lock
  diagnostics; measured): Windows test job 304, 311, 297 s (median 304; main's reference run 265, spec median 306);
  Linux 124, 102, 123 s (median 123; main 157, spec 146). Counts per OS: tests 576 (+2), pass +2, skipped and todo
  equal (Windows 556 pass / 20 skipped, Linux 574 / 2), as Step 1 expects. Installs on Windows: bpmn 10.6-12.9 s,
  diagrams 97-128 s, now serial before the node suite where they used to overlap the tests; on Linux 0.7-0.9 s and
  3.2-3.9 s. The Windows lock test: `hold` (PowerShell 5.1 start until the file is held) 12.9 s and 22.8 s of its
  14.3 s and 23.7 s; the worker's start, the wait and the write take about 1 s.
- Task 6 Step 3, `--test-concurrency=6`, runs 50822363479, 50822410113, 50822458246 (measured): Windows 309, 299,
  254 s (median 299, baseline 304); Linux 115, 94, 120 s (median 115, baseline 123). Without the installs, the node
  tests took a median 95 s on Windows (baseline 102) and 89 s on Linux (baseline 96). Both job medians drop, so it
  stays (Step 3's rule); the gain is small next to the diagrams install's spread (74-128 s on Windows). Counts
  unchanged.
- PR B (#275) run 1 (5ec32c87, measured): `crates` passed, nextest 840 passed + 1 skipped on Windows and 847 + 1 on
  Linux, equal to main's last `cargo test` run 50769653201 (840 + 1, 847 + 1); doctests 0. Rust jobs 561 s Windows,
  333 s Linux, cold, since no `v1-rust` entry exists until main saves one. `Build crates` passed (6 of 6). `gh cache
list` afterwards: no entry from `refs/pull/275`, so PR B saved nothing (R3); PR A (#276) saved seven, because its
  branch still has main's old workflows.
- Task 6 Step 4, the skill-package cache (measured): run 50823986904 missed and saved two entries (Windows 291 MB,
  Linux 289 MB; Windows 249 s, Linux 115 s). Runs 50824873200, 50824926270, 50824979310 restored them in 12-18 s on
  Windows; both installs 0.0 s; Windows 163, 164, 170 s (median 164, was 299); Linux 106, 116, 89 s (median 106, was
  115). Kept, with the save from main only. Counts unchanged.
- The Windows lock test's `hold` phase over all eight Windows runs with the diagnostics: 12.9, 22.8, 23.7, 2.7, 4.6,
  10.7, 10.2, 6.4 s, above 5 s in six; the rest of the test is about 1 s. Step 5 tries `pwsh` for that phase.
- PR B (#275) runs 2 and 3 (50822240773, 50822288576; measured): `crates` passed on both OSes, nextest 840 + 1
  skipped on Windows and 847 + 1 on Linux each time, equal to main; Rust jobs cold (Windows 686 and 539 s, Linux 287
  and 325 s).
- Task 6 Step 5, `pwsh` holds the file (runs 50826142291, 50826200249, 50826255317; measured): `hold` 2.8, 1.3, 1.8 s
  (was 2.7-23.7, median about 10.5), the lock test 3.5, 1.9, 2.5 s. Windows job 152, 199, 188 s (median 188; the six
  runs with the cache restored, 152-199 s, median 167); Linux 117, 98, 93 s. Counts unchanged.
- Variants, Windows / Linux test-job medians (Step 6): main's reference run 265 / 157 s (spec medians 306 / 146);
  Tasks 1-3 304 / 123; + concurrency 6, 299 / 115; + skill-package cache 164 / 106; + pwsh 188 / 98. Kept:
  concurrency, the cache (saved from main only), pwsh. G1 (< 180 s) and G2 (< 120 s) are judged on main's first 8
  runs after merge.
- Local, branch A at 48bc938a (`nix develop -c node scripts/test.mjs repo node`, this Linux machine, warm cache;
  measured): repo 7.2 s, node 34.5 s (576 tests, 574 pass, 2 skipped), wall 46 s; the baseline's node suite took
  58.0 s. The hook's suites got faster, not slower (R1).
- CI re-runs are refused for this token (`Resource not accessible by personal access token`, `gh run rerun` and
  the re-run tool); each extra run is an empty commit instead.

## Options

### What to speed up

Picked: the time spent waiting on the pull request checks (the user's words: "reduce the time spend waiting on the
checks"); not the commit hook or local runs for their own sake.

### Windows coverage

Picked: keep every test on both OSes ("I use windows and linux so need both"). Rejected: running OS-independent tests
on Linux only (faster, but a Windows-only break could ship).

### Approach

Picked: C, warm up the installs before the tests, trim the slow tests and duplicate work, fix the Rust cache policy,
keep the installs in the Actions cache between runs, and run the Rust tests in parallel (nextest, one ado-mcp
integration binary). Offered: A (warm-up and Rust cache policy only, smallest that would work, S), B (A plus trimming
the slow tests and duplicate builds, M; recommended), C (B plus caching the installs and splitting the Rust tests, L).
Recommendation was B, because a cache restore on Windows may not beat a serial install; the user picked C.

## Plan review

### Round 1 (2026-12-21)

Four reviewers (Correctness fable, Fit opus, Simpler sonnet, Naming opus): 27 findings, merged into 8 should-fix
decisions plus small ones; none blocking, none dropped. Raw findings:
`/tmp/claude-1000/-home-t3-dead-agent-skills/fb53ece8-7aa7-4aa1-b371-a8186c2a46b5/scratchpad/review.txt`.

1. Install cache would leave npm's cache cold for 'two first runs at once' (Cor4, Fit1) → accepted: cache npm's
   cache too (D15).
2. Main-only saves leave PRs cold after a failed main run, a 7-day expiry or a new rustc (Cor1, Fit2) → accepted:
   weekly schedule, `cache-on-failure` (D16).
3. D14's reasoning wrong; tag rebuilds would save stale caches (Cor2, Fit4) → accepted: `inputs.ref == ''` in
   crates-build's save-if, D14 corrected (D17).
4. No check of G3, R4 per OS, G1/G2 (Cor2, Cor3) → accepted: cache list before/after, per-OS counts on each PR, G1/G2
   on the first 8 main runs.
5. Task 6, one ado-mcp binary, unneeded and unmeasured (Sim1; Fit3, Nam1 stale mcp-azure.md paths) → accepted: dropped
   (D6).
6. Node win waits on the Rust work (Sim2) → accepted: two PRs (D18).
7. Offline local run with an empty cache waits ~80 s longer (Cor7, Fit7, measured 10.5 + 71 s) → accepted: fast-fail
   npm settings without CI (D19).
8. 'test packages' and 'warm-up' misname things (Nam2, Nam3) → accepted: skill packages,
   `scripts/install-skill-packages.mjs` (D20).

Applied as my calls, listed at Gate 2 for objection: save step checks `cache-hit` (Cor5); the install test checks
both failure lines and `scripts/test.test.mjs` checks NOT RUN (Cor8); install hint without Nix (Fit5, Sim5); AGENTS.md
trap names build.test.ts (Fit6); `npm run scan-skills` in Task 1 (Fit9); D1 gives the reason against
`--test-global-setup` (Sim4); ci.md says crates-build's `v0-rust` entries are current (Nam4); test name corrected
(Nam5); PR B needs three green Windows runs, for nextest's process-per-test temp names (Cor6). Not taken: Sim3 (gate
the measurements on G1), since R5 and R12 already keep only what measures faster.

Overlap (Fit8): the open run `docs/features/mutation-testing/` also edits `scripts/test.mjs`'s rust suite,
`flake.nix`, `AGENTS.md` Checks and `draw.test.mjs`. Whichever lands second re-checks those lines.

The Design section changed (Files, Flow, Seams wording, D6, D14-D20): Gate 1 reopened for those items.

### Round 2 (2026-12-21): fix check and fresh eyes

Fix check (opus): findings 3-6 and 8 PASS; 1, 2 and 7 FAIL. Fresh eyes (fable, sonnet): 9 more, none blocking.
Raw results: `/tmp/claude-1000/-home-t3-dead-agent-skills/fb53ece8-7aa7-4aa1-b371-a8186c2a46b5/tasks/wqlvp7trw.output`.
All applied as my calls, listed at the gates for objection:

- FAIL 7 (both fresh reviewers too, measured 10.5 + 71 s): the CI-mode install test would take ~80 s → the test sets
  the fast-fail retry variables itself; the local test's bound is 30 s, which separates ~1 s from ~80 s (D19).
- FAIL 1 (Fable too): windows-latest's npm cache is `C:\npm\cache` (image script, read, not observed on a runner) →
  'two first runs at once' asks npm via an exported `findNpm`; test.yml reads `npm config get cache` into a step
  output for the cache path (D15).
- FAIL 2: weekly refresh can pass GitHub's 7 days and leaves PRs cold ~4 days after a Thursday Rust release → the
  schedule is Monday and Friday (D16).
- No 5 s clock assertions (flake risk on Windows): 'failed download' has none, the install test 30 s.
- Task 5: flake.nix before the cold run, which runs `--strict` under `nix develop`.
- R4 counts: PR A expects `tests`/`pass` +2, PR B +1; recheck after the concurrency trial.
- G3 judged 8 days after merge, when old unread entries have expired.
- build.test.ts's `libexec` assertion gets a message; AGENTS.md says the build must be fresh.
- AGENTS.md says `npm test` skips Rust without nextest (D2 kept).
- PR titles `test: …` (A) and `ci: …` (B), squash-merged; the second rebases (D21).

## Tasks

- Task 1: base 5efea2ea, untracked at start: docs/features/faster-tests/{flow,plan,prior-art,spec}.md; files clean (size 95 of ~120, adds as named)
- Task 2: base 67debbe9, untracked at start: the same four run files; files clean (size 27 of ~20; the `findNpm` export is named by Step 3 and the Global Constraints, see Rulings)
- Task 3: base ba7b22d5, untracked at start: the same four run files; files clean (size 12 of ~8, adds none)
- Branch A `faster-tests` holds Tasks 1-3 at 6b5d9948; Tasks 4-5 go on branch B `faster-tests-rust`, cut from origin/main 5efea2ea.
- Task 4: base 5efea2ea (branch B), untracked at start: the same four run files; files clean (size 37 of ~35, adds as named); one fix round (ci.md lines the task made false)
- Task 5: base 53f56549 (branch B), untracked at start: the same four run files; files clean (size 70 of ~70, adds as named); cold run under `nix develop`: nextest 847 passed + 1 skipped, doctests 0, total 848 = baseline, rust suite 190.8 s cold (measured); `cargo nextest run -p browser-core -p web-mcp --no-run` rebuilds a deleted fake (measured)
- Pull requests (2026-12-21, pushed and opened as drafts by the session on the user's word "do that yourself"): A https://github.com/deadmade/dead-agent-skills/pull/276 (`faster-tests`), B https://github.com/deadmade/dead-agent-skills/pull/275 (`faster-tests-rust`).
- Task 6: base 6b5d9948 (branch A), untracked at start: the same four run files. Main's reference run 50788658807 (5efea2ea): Windows 265 s, node 574 tests / 554 pass / 20 skipped; Linux 157 s, 574 / 572 / 2. Files clean (size 30 of ~50, adds as named; the `pwsh` holder is Step 5's own change).
- Final review (fable, one per branch): A "With fixes" (Important: concurrency 6 caps local runs, measured harmless and ruled on), B "With fixes" (Important: the nextest pin missing from AGENTS.md's hand-update list). One fix wave: `faster-tests-rust` 4f3233a9, `faster-tests` 7d1f4635; scoped re-review: all addressed, no new breakage. Both pushed.

## Rulings

- 2026-12-21, setup: built in worktree `.claude/worktrees/faster-tests` cut from origin/main 5efea2ea (the user's pick); branch A `faster-tests` holds Tasks 1-3 and 6, branch B `faster-tests-rust` (also from origin/main) Tasks 4-5, one worktree switching between them — D18 needs two branches — a wrong branch costs a cherry-pick. — confirmed 2026-12-21
- 2026-12-21, Tasks 5 and 6: their push, PR and CI-rerun steps stop for the user, since this conductor never pushes or runs a writing gh command — the plan's 'approved with this plan' covers commits, not pushes — costs a wait. — confirmed 2026-12-21
- 2026-12-21, all tasks: the plan's line numbers predate origin/main's three new commits (#268-#270); implementers locate code by content — costs a misread at worst. — confirmed 2026-12-21

- 2026-12-21, Task 2: the `findNpm` export is not a deviation although **Adds:** says nothing new — Step 3, the wiring map and the Global Constraints all name it — costs nothing if wrong, it is one keyword. — confirmed 2026-12-21
- 2026-12-21, Task 5 and 6: the session pushes and opens the PRs and re-runs their CI jobs itself, since the user said "do that yourself!" — replaces the earlier ruling that these steps stop for the user — costs CI minutes. — confirmed 2026-12-21
- 2026-12-21, Task 6: Step 2's lock-test diagnostics ride on Step 1's baseline runs instead of three runs of their own — `t.diagnostic` lines cost microseconds, and it saves three Windows runs — costs a baseline a few ms off if wrong. — confirmed 2026-12-21
- 2026-12-21, Task 6: extra CI runs are empty commits on `faster-tests` ("Re-run the checks …"), since re-runs are refused for this token — D21 squash-merges, so they need no clean-up — costs a noisier commit list on the PR. — confirmed 2026-12-21
- 2026-12-21, Task 6: the lock test's holder becomes `pwsh` with a fall-back to `powershell` when `pwsh` is not on PATH, tried on three runs before it stays — a `pwsh`-only test would fail on a Windows machine without PowerShell 7, and the hold times' spread (2.7-23.7 s) points at a loaded runner as much as at PowerShell 5.1 — costs three Windows runs. — confirmed 2026-12-21
- 2026-12-21, Task 6: `pwsh` stays although the Windows job median rose 164 → 188 s on its three runs — the lock test itself dropped from about 10.5 to 2.0 s, and identical code ran 152-199 s, so the job difference is the runner's spread — costs one `where` spawn per run if wrong. — confirmed 2026-12-21
- 2026-12-21, final review: `--test-concurrency=6` stays fixed rather than `max(6, availableParallelism() - 1)` — locally on 16 cores the node suite took 34.3 and 34.8 s at 6 against 34.8 and 34.5 s at 15 (measured), so the cap slows nothing here — costs a slower hook on a machine where more than 6 files at once would help, unmeasured. — confirmed 2026-12-21
- 2026-12-21, final review: one fix wave over both branches fixed B1-B2 and A1-A5 (the nextest pin in AGENTS.md, re-wrapped fake-build lines, the install step and the `pwsh` wording in ci.md, a comment naming `cacheDir()` in test.yml, `where pwsh.exe`, the check.test.mjs comment); the other review minors went to the Parking lot — they were cosmetic, unmeasured or post-merge — costs a later small PR. — confirmed 2026-12-21

## Parking lot

- `scripts/install-skill-packages.test.mjs:12`: the `skill-packages-*` temp folder is never removed (deferred minor, Task 1) — drop (Decide 2026-12-21)
- `scripts/install-skill-packages.mjs`: on a cold cache `draw.mjs` prints its own `First use: …` line before `install bpmn` (deferred minor, Task 1) — drop (Decide 2026-12-21)
- `scripts/install-skill-packages.mjs:7,27`: `CI=false` counts as CI, as the plan's "when `CI` is set" says (deferred minor, Task 1) — drop (Decide 2026-12-21)
- `plugins/default/skills/bpmn/tests/draw.test.mjs`: 'a very large process is drawn' no longer runs the screenshot path for a 120-step diagram, as R6 asks; only smaller diagrams cover it (deferred minor, Task 2) — follow-up (Decide 2026-12-21)
- `plugins/default/skills/bpmn/tests/draw.test.mjs`: 'two first runs at once' throws a TypeError if `findNpm()` finds no npm, where the draw would fail anyway (deferred minor, Task 2) — drop (Decide 2026-12-21)
- `tools/harness-compiler/test/build.test.ts`: the libexec message keeps a `${name}: ` prefix the plan's text doesn't have, giving two colons in a row (deferred minor, Task 3) — drop (Decide 2026-12-21)
- `AGENTS.md`: the new trap text nests a colon clause inside the parenthesis; a plainer split would read better (deferred minor, Task 3) — drop (Decide 2026-12-21)
- `tools/web/browser-core/src/browser.rs:995`: the panic string is 131 characters (deferred minor, Task 5) — drop (Decide 2026-12-21)
- `AGENTS.md:96`: "add `-p web-mcp`" also runs web-mcp's whole suite; the one-time `cargo build … --bin fake-agent-browser` is cheaper (deferred minor, Task 5) — follow-up (Decide 2026-12-21)
- `scripts/test.test.mjs`: checks the `--list` output, not a real `--strict` run's exit code (deferred minor, Task 5) — drop (Decide 2026-12-21)
- `scripts/test.mjs:45`: `--test-concurrency=6` kept on a margin inside the runner's spread; also applies to the local hook, which must not get slower (deferred minor, Task 6; the local run at Finish measures it) — drop (Decide 2026-12-21)
- `.github/workflows/test.yml`: npm's cache is saved after the root `npm ci` filled it, so the entry also carries the root dependencies and Claude Code (deferred minor, Task 6) — drop (Decide 2026-12-21)
- `.github/workflows/test.yml`: `shell: bash` on the npm-cache step repeats the job default (deferred minor, Task 6) — drop (Decide 2026-12-21)
- `scripts/test.mjs:67`: `which('cargo-nextest')` misses a nextest that cargo finds in `$CARGO_HOME/bin` off PATH; the NOT RUN message names the way out (deferred minor, final review) — drop (Decide 2026-12-21)
- `docs/components/browser-core.md:63`: the "text file busy" flake note may be stale under nextest's process per test; re-check after some weeks on main (deferred minor, final review) — follow-up (Decide 2026-12-21)
- `.github/workflows/crates.yml:3`: the header comment doesn't mention the schedule (deferred minor, final review) — drop (Decide 2026-12-21)
- `.github/workflows/test.yml`: nothing keeps the `skill-packages-*` entry read within GitHub's 7 days; after an expiry PRs install cold on Windows until main's next push saves again (deferred minor, final review) — follow-up (Decide 2026-12-21)
- `docs/features/faster-tests/plan.md`: its Seams and Global Constraints say the workflows never see the skill-package preparation, while D15 and Task 6 put the cache folders in `test.yml`; correct the seam when the run's lasting parts move to `docs/` (deferred minor, final review) — follow-up (Decide 2026-12-21)
- `plugins/flows/skills/diagrams/tests/check.test.mjs`: the reworded comment's first line is 134 characters (deferred minor, final review) — drop (Decide 2026-12-21)

## Deviations

## Walkthrough

| goal                                                             | plan task | file:line                                                                                          | test                                                                                                         |
| ---------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| R1 the packages install once, in order, before the test files    | 1         | A `scripts/test.mjs:59`, `scripts/install-skill-packages.mjs`                                      | CI logs `install bpmn` / `install diagrams` before the suite (Findings); `node scripts/test.mjs --list node` |
| R2 a failed install fails CI, skips locally                      | 1         | A `scripts/install-skill-packages.mjs:27`, `plugins/flows/skills/diagrams/tests/check.test.mjs:49` | `scripts/install-skill-packages.test.mjs:29`, `:41`                                                          |
| R3 PRs restore and save no Rust cache; main saves                | 4         | B `.github/workflows/crates.yml:68`, `crates-build.yml:76`, both `schedule:` at `:28`/`:29`        | PR B's `gh cache list`: no `refs/pull/275` entry (Findings); main's side after merge                         |
| R4 the same tests run and skip on both OSes                      | 1-6       | both branches                                                                                      | CI counts per OS against main (Findings): A +2 tests, B nextest 840+1 / 847+1                                |
| R5 the installs come from the Actions cache, kept as measured    | 6         | A `.github/workflows/test.yml:49`                                                                  | runs 50824873200, 50824926270, 50824979310: installs 0.0 s, Windows median 164 s                             |
| R6 slow tests stop unchecked work                                | 2, 3      | A `draw.test.mjs:253`, `:157`, `:272`; `build.test.ts:154`                                         | the tests themselves: `draw.test.mjs:247`, `:149`, `:269`; `build.test.ts:153`                               |
| R8 line tables only, a fresh cache prefix                        | 4         | B `crates.yml:44`, `:66`                                                                           | after merge: main's first run saves `v1-rust`                                                                |
| R9 nextest in parallel, doctests, NOT RUN without it             | 5         | B `scripts/test.mjs:67`, `:73`, `:74`; `flake.nix:101`; `crates.yml:60`                            | `scripts/test.test.mjs:8`; PR B's three runs                                                                 |
| R10 no dependency compiled twice                                 | 5         | B `scripts/test.mjs:73` (the separate fake build is gone)                                          | cold run 848 = baseline (Tasks)                                                                              |
| R11 the log shows install and suite times                        | 1         | A `scripts/install-skill-packages.mjs`                                                             | CI logs `install <name>  <s> s` and the suite lines                                                          |
| R12 concurrency tried, the lock test changed only where measured | 6         | A `scripts/test.mjs:45`, `tools/installer/system/files.test.ts:87`                                 | the lock test `files.test.ts:122`; Findings' variant table                                                   |
| G1 Windows test job < 180 s, G2 Linux < 120 s                    | 1-3, 6    | A                                                                                                  | judged on main's first 8 runs after merge; PR A's cached runs: Windows 152-199 s, Linux 89-117 s             |
| G3 Windows Rust caches no longer evicted, caches < 8 GB          | 4         | B                                                                                                  | judged 8 days after merge (`gh cache list`)                                                                  |
| G4 every test still runs with the same checks                    | 1-6       | both                                                                                               | as R4                                                                                                        |

## Review

- Latest run (2026-12-21, /review-code Phase 2; measured), each branch under `nix develop` with `git status --short`
  showing only `?? docs/features/faster-tests/`: `node scripts/test.mjs --strict`, `npm run typecheck`,
  `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all -- --check`, all exit 0.
  A at 7d1f4635: repo 7.4 s, node 34.7 s (576 tests, 0 fail), rust 74.3 s (`cargo test`). B at 4f3233a9: repo 7.4 s,
  node 59.0 s (575 tests, 0 fail), rust 29.5 s (nextest 847 passed, 1 skipped). CI at the heads: A's `test`,
  `crates`, `Build crates` and `title` green; B's `test` and `title` green, `crates` and `Build crates` running.
  An earlier `Build crates` on A (48bc938a) failed in `apt-get` with a 403 from packages.microsoft.com, not this
  change (the final reviewer read it; the next run passed).
- Not run: `npm run scan-skills` (no pipx); the CI `skills` job passed on both heads.
- Verdict (2026-12-21): ready, 0 to fix before merge, 4 worth doing, 8 settled by recorded decisions; audit
  `docs/audits/2026-12-21-review-faster-tests.md`. All four picked (Gate 3) and fixed: A 37146e36 (#1 a `--list node`
  test in `install-skill-packages.test.mjs`, #2 one `cache-paths` output for restore and save, #4 the dead `?? probe`),
  B 0725834e (#3 the nextest and `--doc` lines). Measured: each new test fails when its command is dropped or moved;
  the hook's repo and node checks passed on both commits; a fresh fix-check agent found all four resolved, nothing new.

## Learned

- Memory: `pushing-and-ci-reruns-from-this-machine.md` (push only with gh's helper passed by `-c`; re-runs refused for
  the token, so empty commits). Machine facts, not the repository's.
- For `docs/history.md` at Close, not written elsewhere: Windows runner times spread widely (identical code 152-199 s),
  so a CI speed change needs three runs per variant compared by median and the per-step times from the job log; the
  Windows wait was the diagrams npm install (74-128 s), not the tests.

## Run verdict

Worked as a whole: yes; clean: yes (all checks green locally and in CI on both heads, A 37146e36 and B 0725834e; the review ready with its four findings fixed in one round; no decision reopened). By Decide's rules, 2026-12-21.
