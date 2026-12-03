# Review: remove-night-city

Scope: branch `remove-night-city` ← origin/main 6b36ede1, 70 files, +539 −2612, 10 commits; untracked: the run folder
`docs/features/remove-night-city/` only. Intent: `docs/features/remove-night-city/spec.md` and `plan.md`, plus the
`Picked:` lines in its flow.md.

## Findings

| #   | severity | where                                                                            | finding                                                                                                                                                                                                          | evidence                                                                                                                                                                                    | fix (recommended)                                                                                                                       | bucket      |
| --- | -------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | low      | `tools/installer/steps/codex.ts:236`                                             | No step test checks that the Codex cleanup's summary lines (`removed …`, `deleted …`, the kept-file hint) reach `done`; a bare `cleanCodexNightCity(home);` keeps every test green and the hint would never show | confirmed: `grep -n done tools/installer/steps/codex.test.ts` finds nothing; the rerun test (`codex.test.ts:487-499`) checks only files                                                     | In the rerun test, clear `done` and assert the `removed` and `deleted` lines                                                            | worth doing |
| 2   | low      | `AGENTS.md:134`                                                                  | "five node tests fail with `EPERM ... symlink` (… four installer tests)" is now wrong: six installer tests create symlinks without a win32 skip                                                                  | confirmed: `git grep symlinkSync tools/installer` at 6b36ede1 (four) and HEAD (six: `files.test.ts` clean slate, `codex.test.ts` symlink case, `harness-setup.test.ts:64, :84, :114, :155`) | "seven node tests … (glance's symlinked-folder test and six installer tests)"                                                           | worth doing |
| 3   | low      | `plugins/default/README.md:18`                                                   | Says the hook skips `rules.md` when the global instructions already hold the managed block; it only reads them on one of the two harnesses, so on the other the rules can load twice                             | confirmed: `tools/harness-compiler/src/runtime/run.mjs:24-25` reads global instructions only `if (harness === 'codex')`                                                                     | Agent-neutral: "Where a distribution's hook reads the agent's global instructions, it skips `rules.md` when …"                          | worth doing |
| 4   | low      | `README.md:74`                                                                   | The user-facing README no longer says a rerun deletes a `statusLine` whose command is exactly `ccstatusline`                                                                                                     | confirmed: `core/settings.ts:107`; the diff removed "Optional toggles add ccstatusline"; the run-time settings diff does show `- statusLine`                                                | "…removes the Night City settings and the ccstatusline status line that earlier versions wrote…"                                        | worth doing |
| 5   | low      | `docs/components/installer.md:44-52`, `tools/installer/core/settings.ts:101-102` | (a) Call the `theme` id a value "installers wrote"; it was the user's `/theme` pick, which installers only migrated. (b) The doc names only `"night-city"`; the code also keeps the file for `'night-city'`      | confirmed: `6b36ede1:tools/installer/core/settings.ts:133` (migration only); `system/harness-setup.ts:41` `/(["'])night-city\1/`                                                            | Reword both: "values earlier installers wrote or migrated (the `/theme` pick of the removed theme)"; "`"night-city"` or `'night-city'`" | worth doing |
| 6   | low      | `tools/installer/system/harness-setup.ts:40-48`                                  | The "still named" check reads only `$CODEX_HOME/config.toml`; a theme chosen only in a project `.codex/config.toml` or by `-c tui.theme=…` loses its file (Codex warns and falls back)                           | plausible: line read; not verified that Codex reads `tui.theme` from a project layer; not in spec goal 7's known limits                                                                     | Add it to the spec's known limits and `installer.md`                                                                                    | worth doing |

Dropped: 3 (runtime payload parsing in `common.mjs`/`claude-code.mjs`: unchanged by the diff, no payload shown that
trips it, and the spec keeps the event vocabulary; `THEME`/`LINE` test constants: no misreading shown; `codexHome`:
says what it builds, and `fixture` already means something else in `net.test.ts`).

Picks: 1, 2, 3, 4, 5, 6

Fixed 2026-12-03: 1 (rerun test asserts `removed` and `deleted` in `done`; a bare call fails it, run on a scratch copy)
Fixed 2026-12-03: 2 (seven/six, counted from `git grep symlinkSync` and each test's skip)
Fixed 2026-12-03: 3 (agent-neutral wording; `harness-compiler lint` passes)
Fixed 2026-12-03: 4
Fixed 2026-12-03: 5
Fixed 2026-12-03: 6 (known limit in spec goal 7 and `installer.md`)

Fix check (fresh agent): 6 PASS. Checks after the fixes: `npm test` exit 0 (repo, node passed; rust NOT RUN, no cargo),
`npm run typecheck` exit 0, `harness-compiler lint` passes.

## Tasks

Fixes 1-6 recorded under **Tasks** in `docs/features/remove-night-city/flow.md` (the run's flow.md).

## Rulings

## Parking lot

## Deviations

## Skipped

- Correctness lens: the built-in `code-review` didn't run (the tree has an untracked run folder); the neutral brief ran.
- naming-domain, naming-pattern and naming-meaning ran in one agent; security and risk ran in one agent (small set of
  new names; kept the agent count down).
- Rust suite: not run (no cargo on PATH); the diff touches no Rust.

## Run verdict

Recorded in `docs/features/remove-night-city/flow.md` (worked: yes; clean: yes).
