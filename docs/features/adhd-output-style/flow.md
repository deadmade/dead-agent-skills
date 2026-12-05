---
flow: feature
phase: done
now: 'Done: PR handed over for worktree-adhd-output-style.'
---

# ADHD output style as default: flow

## Request

Could we add this output style to be the default: https://github.com/ayghri/i-have-adhd (does it overlap with concise)

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec approved: 2026-12-05. Reopened 2026-12-05: plan review D1 moves the frontmatter swap to sync time and D3 writes the style before the settings step. Approved again 2026-12-05.
- Gate 2, plan approved: 2026-12-05, execution: native
- Gate 3, review-code: report: 2026-12-05 (picks: all, 1-9)

## Skipped

- real installer run (plain and clean slate): not checked here (needs a TTY; a checkout hands over to the released installer). Planned at Gate 2: the user runs the released installer once after release. Accepted at Decide 2026-12-05.
- /review-code interrogate: skipped at the user's pick. Accepted at Decide 2026-12-05.
- /review-code lenses combined into 5 agents at the user's pick. Accepted at Decide 2026-12-05.
- Rust checks: not run (cargo not on PATH; the branch changes no Rust).

## Grounding

- The installer sets the style: `mergeSettings` in `tools/installer/core/settings.ts:118-120` maps the old `concise` to `Concise` and does `outputStyle ??= 'Concise'`; a style already set wins. Tests: `tools/installer/core/settings.test.ts:41-45` (`resetSettings` forces `Concise`).
- An earlier installer shipped its own `~/.claude/output-styles/concise.md`; `tools/installer/install.ts:107-109,324` deletes it when its description line still matches.
- Docs that state the default: `docs/components/installer.md:60-63`, `README.md:72`.
- Claude Code only: the Codex step doesn't touch output styles. The harness compiler has no output-style support (`rg outputStyle tools/harness-compiler` finds nothing; verified).
- Inferred: every machine that already ran the installer has `outputStyle: "Concise"` saved, so `??=` alone never switches them; switching them needs a migration that can't tell a hand-picked Concise from the installer's.
- No glossary in `docs/`; ADRs up to 0018, none on output styles.

## Prior art

- [prior-art.md](prior-art.md): i-have-adhd is a skill + opt-in SessionStart hook (flag file), MIT, not an output style. Overlaps Concise on no-preamble/no-recap/no-hedging/detail-on-request; adds next-action-first, numbered steps, closing "Next:", state restating, time estimates, 5-item lists; lacks Concise's 1-3 sentence cap. Approaches: A vendor skill + flag hook, B installer writes a user style file, C plugin-shipped style, D merge into rules.md.
- The research agent's fetches left an untracked, non-ignored `.web/` folder at the repo root.
- Source check: 31 confirmed / 5 not supported (fixed in the report: #47482 case claim, #64914 "same", Codex hook claim, issue states, lowercase-name advice) / 0 couldn't open.

## Findings

## Options

### Reply shape

Picked: i-have-adhd's shape (next action first, numbered steps, closing Next: line). Offered beside it: Concise today, ultra-short plain words, ultra-short plus a Next: line. Note given: it makes replies longer than Concise, not shorter.

### How to ship it

Picked: B, the installer vendors the text through upstream-sync and writes `~/.claude/output-styles/i-have-adhd.md`, then sets `outputStyle` to it. Rejected: A plugin-shipped style (compiler work, untested `plugin:name` value), C upstream plugin with its flag hook (smallest; stacks on Concise), D merge into rules.md (no off switch). Recommended B.

### Existing Concise settings

Picked: switch `Concise` to i-have-adhd on every run. Rejected: only where nothing is set. Recommended switching.

## Plan review

### Round 1 (2026-12-05)

Reviewers: Correctness (opus), Fit (sonnet), Simpler (fable), Naming (sonnet). No blocking findings; none dropped.

Decisions put to the user:

- D1, where the frontmatter swap runs (Simpler 2, Fit F3, Correctness 4/6, Naming 2/3): install time (as grilled) vs sync time.
- D2, the real-behaviour check (Simpler 1, Correctness 3, Fit C2/C6): last, project scope, shape only vs first, user scope, A/B against no style.
- D3, a failed style write after the setting switched (Correctness 1, Fit F4).
- D4, the remaining fixes as one batch: branch from origin/main and relative counts (Fit F1); write in a `steps/` module with a temp-dir test (Fit F2, Correctness 2); README/installer.md wording "any Concise is switched" (Fit F5); setting change and file write in one task (Fit C1); asset folder `tools/installer/assets/i-have-adhd/` (Naming 1); stale docs and comment (Fit C4); Task 3 Adds line (Naming 4); drop the AGENTS.md edit (Simpler 4); flows footer vs `Next:` into Risks (Fit C6). Left as is: CI scan routing for hand edits (Fit C3), MIT line in the written file (Fit C5).

User's decisions (2026-12-05): D1 sync time, both files; D2 spike first, user scope, A/B; D3 write first, switch only on success; D4 accept all, leave CI scan routing and MIT line.

Spike (throwaway, D2, 2026-12-05): style in `~/.claude/output-styles/i-have-adhd.md` (left there; the installer will overwrite it), Claude Code 2.1.337, `claude -p` with vs without `--settings '{"outputStyle":"i-have-adhd"}'`. Measured: the style loads at user scope and changes the reply (action first, numbered steps, estimates, `Next:`); with a flows footer instruction both `Next:` and the footer appear. Replies in [spike/](spike/).

What changed: spec Behaviour 1-3, Seams, Decisions, Spike, Risks (Gate 1 reopened for D1); plan rewritten to 2 tasks (sync adapter with `outputStyleFrom`; `steps/output-style.ts` + `outputStyleWritten` toggle, write before settings).

Fix check: 8 PASS, 1 FAIL (Review Focus pointed at a missing step; symlink case untested), fixed. Fresh eyes (opus, fable): no blocking; should-fix: symlinked output-styles written through, install.ts wiring unchecked, clean delete moved before the settings prompt; consider: concise on a failed write, summary line, scan wording/tarball/nix re-entry. Opus measured the pinned scanner on upstream SKILL.md: 0 findings.

### Round 2 (2026-12-05)

User accepted all six fixes: refuse symlinks; `outputStyleWritten` required in `applySettings`, real installer run not checked (TTY, release handover); delete stays last with a second write after it; `concise` → `Concise` kept; write and `wrote <path>` only on change; scan wording, tarball assertion, nix re-entry. Fix check: 6 PASS; its nits (spec wording, line numbers, duplicate failure on the clean path, installer.md sentence) fixed by me. No shape change, so no fresh-eyes round.

## Tasks

Task 1: base b86ed5b0, untracked at start: docs/features/adhd-output-style/ (the run folder); files clean (size ~415 of ~450; adds as listed). Sync applied upstream f53642f; built style byte-identical to the spike file; skill scan 0 findings (uvx from the nix store).
Task 2: base 238f93a0 (stash create), untracked at start: Task 1's files and the run folder; files clean (size ~128 of ~130; adds as listed). tsc rejects install.ts without outputStyleWritten (measured by removing it). npm test green (repo, node; rust not run: cargo not on PATH).

Final review (opus, executing-plans): ready with fixes. Important, fixed: the sync check's LF-only `startsWith` would fail on a Windows CRLF checkout — test `the source check accepts a CRLF checkout` RED→GREEN, npm test green. Three minors deferred to the Parking lot.

## Rulings

2026-12-05, Task 2: a plain file at output-styles fails inside lstat (ENOTDIR) and is reported through the same failure line as a failed write — one catch covers both — a confusing reason text if wrong. (A) confirmed
2026-12-05, Task 1-2: formatted with prettier@3 and treefmt's options from the nix store (no nix develop in this shell); the nix develop re-entry the plan asks for before committing is still to do — the pre-commit hook may reformat or reject vendored files if skipped. (B) confirmed
2026-12-05, fix 2: spec.md and plan.md keep the old names `writeOutputStyle` / `outputStyleWritten` as history. (C) confirmed

## Parking lot

- `tools/installer/install.ts`: after a clean slate, a failed second write still says "outputStyle not switched" though settings already name the style (final review minor; plan accepted the case). (D) drop
- `tools/installer/steps/output-style.test.ts`: no test for a symlinked `i-have-adhd.md` inside a real folder (final review minor). (E) drop: covered by review fix 1
- clean-slate summary shows `wrote`, `deleted output-styles`, `wrote` (final review minor, cosmetic). (F) drop
- `tools/upstream-sync/src/adapters/i-have-adhd.ts:37`: a missing upstream `LICENSE` throws raw ENOENT, not a `fail` line (fix-check nit; unchanged from before). (G) drop

## Deviations

## Walkthrough

| goal                                                                           | plan task | file:line                                                                                             | test                                                                        |
| ------------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Vendored text: upstream SKILL.md + LICENSE unchanged, style built at sync time | 1         | `tools/upstream-sync/src/adapters/i-have-adhd.ts:21`, `:27`; `tools/upstream-sync/src/sources.ts:245` | `adapters/i-have-adhd.test.mjs` (4 + CRLF check), `application.test.mjs:52` |
| Scanned like other skills                                                      | 1         | `package.json` `scan-skills`; `.github/workflows/test.yml` comment                                    | scanner run: 0 findings (measured)                                          |
| Style file written each run, owned by the installer, symlinks refused          | 2         | `tools/installer/steps/output-style.ts:11`; `tools/installer/install.ts:306`, `:327`                  | `steps/output-style.test.ts` (5)                                            |
| `outputStyle` → i-have-adhd only when written; other styles stay               | 2         | `tools/installer/core/settings.ts:121`; `tools/installer/steps/settings.ts:19`                        | `core/settings.test.ts:41`; tsc on a missing pass (measured)                |
| Published installer carries the style                                          | 1         | `.github/workflows/test.yml` `grep -qx …/i-have-adhd.md`                                              | CI `Installer package` job (not run here)                                   |
| Codex unchanged                                                                | —         | no code (goal is "no change")                                                                         | —                                                                           |
| Docs name the new default                                                      | 1, 2      | `README.md:72`; `docs/components/installer.md`; `THIRD_PARTY.md`; `AGENTS.md` scan bullet             | —                                                                           |

## Review

/review-code (inline, 5 lens agents, interrogate skipped): 9 findings (3 med, 6 low), report
[docs/audits/2026-12-05-review-adhd-output-style.md](../../audits/2026-12-05-review-adhd-output-style.md). The user
picked all 9; all fixed (1 and 4 test-first), fresh fix check 9/9 PASS. One new Parking-lot nit (missing upstream
`LICENSE` throws raw ENOENT).

## Learned

- `docs/components/packs.md` (Syncing): source checks run on Windows CRLF checkouts; match `\r?\n`, never an LF-only
  `startsWith`.
- Dropped: symlink-before-compare ordering and the output-style `name:` rule (now in code, tests and README).

## Run verdict

2026-12-05: worked as a whole: yes; clean: no (the review found 9 things, 3 medium, all fixed).
