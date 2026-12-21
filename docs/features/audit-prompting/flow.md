---
flow: feature
phase: done
now: Done: PR handed over for t3/audit-prompting-flow.
---

# Audit prompting: flow

## Request

Hey, would it be possible to add an audit flows that reviews my prompting?

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none (no decision met domain-modeling's three conditions)
- Glossary: GLOSSARY.md, **Typed prompt** (added in the grill)

## Gates

- Gate 1, spec and Design section approved: 2026-12-18. Reopened 2026-12-18: Files and wiring map name the fixture file `tests/fixtures/records.jsonl` instead of its folder (found writing Task 1); re-approval asked with the plan review findings. Reopened again 2026-12-18 by plan review rounds 1-2: wiring map, Files, Flow, D2-D18 and spec R10 changed. Approved again 2026-12-18.
- Gate 2, plan approved: 2026-12-18, execution: subagent-driven
- Gate 3, review-code: report picks: 2026-12-18, Picks: 1-8
- Gate 4, implement: Decide: 2026-12-21, all decisions confirmed, both Skipped rows accepted, Parking lot all follow-ups

## Skipped

- `npm run scan-skills` (Task 3 Step 5): not checked, pipx isn't installed on this machine. Accepted by the user 2026-12-21.
- Rust stage of `npm test` in Task 3: not run (Git Bash shell); it ran and passed in the Finish runs from PowerShell.
- /review-code risk lens: skipped (no migration, public interface, wire format or config change; the final review covered the hot path). Accepted by the user 2026-12-21.

Design run: nothing skipped. The grill took recommended answers for D2-D14 from measured transcript facts; D1 (name), D6 (judge) and D8 (report home) were asked.

## Grounding

- A conductor is `plugins/flows/skills/<name>/SKILL.md` with `disable-model-invocation: true`, `[step: phases]`, `host`, `run-rules`, `missing-piece` and `## Phase N` headings (model: `plugins/flows/skills/learn/SKILL.md`). Compose checks it: token budget `compose.ts:339`, Claude-only words fail the Codex build `compose.ts:28`. Adding one touches the flows README table, the generated uses tree, `docs/components/flows.md`, AGENTS.md and GLOSSARY.md (verified).
- Per-skill scripts live in `skills/<name>/scripts/*.mjs`, Node built-ins only, tested by `skills/<name>/tests/*.test.mjs` (picked up by `scripts/test.mjs`) (verified).
- Nothing reads Codex sessions today. Claude transcripts are read by `/tidy`'s agent (narrow search, untrusted data, `agents/tidy.md:20-33`), pstack `recall` (`~/.claude/projects/<slug>/<uuid>.jsonl`), and ponytail's band, whose parser identifies human prompts (`ponytail-band-import.js:66`, `:79`: `turnOrigin === 'human'`, not `isMeta`, not a tool result, not `isSidechain`) and streams because transcripts pass 500 MB (verified).
- No skill audits the user's own prompts. Nearest: superpowers `diagnosing-superpowers` (session discovery, redaction policy, prompts for request conflicts and stumbles), anthropic `claude-md-improver`, mattpocock `wait-what` (verified, listed by the grounding agent).
- Measured on this project's last 30 days: 18 sessions, 36 MB, 52 typed prompts: 38 `origin sdk`/`entrypoint t3-code`, 14 `human`/`claude-desktop`. The rest of the `user` records: 1,043 tool results, 54 `isMeta` (skill text, system reminders), 52 task notifications, 24 `peer` (other agents), 2 interruptions (`[Request interrupted by user]`, origin none). ponytail's `human` rule alone would drop 73% of the prompts.
- This machine (measured): 61 project folders, 6.5 GB, 1,410 top-level session transcripts under `~/.claude/projects`; no `~/.codex/sessions`; `cleanupPeriodDays: 36500` (the installer sets it, `tools/installer/core/settings.ts:142`).
- ADRs read: 0005 (few agents, models by job), 0011 (steps composed), 0019 (design runs stop at the plan).

## Prior art

Source check: 24 confirmed / 3 not supported / 0 couldn't open (18 sources); report corrected.

- **A, built-in `/insights`** (Claude Code): LLM pass over up to 200 unseen sessions, HTML report in `~/.claude/usage-data/`, bills tokens, Claude-only.
- **B, script extracts, model judges** (denenis analyze-patterns, nvie self-review): filter to human prompts, the model classifies corrections and repeats. Closest to a flows conductor plus `.mjs`.
- **C, capture then reflect** (claude-reflect): hooks queue corrections, `/reflect` writes approved rules to CLAUDE.md/AGENTS.md; `--scan-history` covers past sessions.
- **D, in-session retrospective**: current chat or one day; cap 5; one multi-select apply.
- No Codex prompt auditor found; Codex rollout format has no official spec.

## Findings

## Options

### What the audit hands over

Picked: both: feedback on how prompts are written (with rewrites) and repeated instructions to move into AGENTS.md, memory or a skill.
Offered: writing feedback only; rules only. Recommended both, because /insights already gives a general friction summary.

### Which sessions

Picked: this project's sessions (worktrees included) from the last N days, Claude Code only.
Offered: all projects (report outside the repo); a per-run argument; Codex sessions too (no Codex data on this machine, no official format). Recommended as picked.

### Approach

Picked: A: `prompts.mjs` extracts the typed prompts and what followed, masks secrets, one model pass grades and finds repeats, report in `docs/audits/`, one gate to apply rules.
Offered: B skill text only (lite); C build on `/insights`. Recommended A: the only one that reliably keeps T3 Code prompts (`origin: sdk`, measured 38 of 52) and can be tested on captured records.

## Plan review

### Round 1 (2026-12-18)

Workflow: four reviewers (correctness opus, fit fable, simpler sonnet, naming opus), each followed by one adversarial verifier on another model. 0 blocking; 15 should-fix confirmed; 2 refuted and dropped ("reuse /learn for apply": the plan points at /learn's table, no copy; "drop git worktree list": a real sibling-path worktree exists).

Decided by the user (all as recommended):
1. Quote check → prompt ids (`<id>.<field>`); report takes quotes from the extract; `check` and `quoteProblems` removed (D6).
2. Lint on `~/.claude`/`CLAUDE_CONFIG_DIR` → scoped `lint-allowlist.json` entry (D15).
3. Tasks 1-2 not committable → SKILL.md skeleton in Task 1 (D16).
4. Typed-prompt rule → per record, real fields `turnOrigin`/`origin.kind`, three fixtures (D2, D10).
5. Masking false positives (53 measured) → anchored patterns, no generic run, negative tests (D4).
6. Resumed sessions (119 copies measured) → dedupe by uuid (D12).
7. Worktree prefilter → also `git worktree list` paths; report lists folders read (D3).
8. `<flow-root>` path, uses tree in `plugins/flows/README.md`, scan-skills step, headless E2E expects Applied empty.
9. Consider list applied: `prompt-extract.json`, `nextPrompt`/`sessionCount`, `audit-template.md`, `<date>-audit-prompts.md`, AGENTS.md:206, no `template:`, exit codes D13, glossary Session (Claude Code), host text ignored, no model names in criteria.

Changed: plan.md rewritten (Design: wiring map, Files, Flow, D2-D4, D6-D8, D10-D16; tasks 1-3). Items 7-8 and the fixture files change the Design section: Gate 1 re-approval asked with Gate 2.

Fix check round 1 (opus): 6 PASS, 3 FAIL (skeleton makes uses tree stale; compact summary with `turnOrigin: sdk` passes D2; E2E `git diff` always fails, scanner file not listed). Fresh eyes (fable, sonnet): 0 blocking, new should-fix below.

### Round 2 (2026-12-18)

Decided by the user (all as recommended): masking extended (JSON keys, prefix-less PATs, URL userinfo, Basic, PEM) and its limit stated in the report; `prompts.mjs cite` computes quotes and counts from cited ids (D6); fewer than 3 prompts exits 3, above 200 the conductor asks (D13, D17, spec R10); fixture privacy (D10); drop-first list before the origin rule (D2); Task 1 runs flows-uses and check-repo; hash-based E2E check; consider list applied (dedupe oldest first, judge told data, window and earliest prompt, streaming, conductor sentences, Session glossary forms, Windows-safe tests, named built-in list, npm ci, memory check, delegated-work wording, D18).

Fix check round 2 (opus): 7 PASS, no blocking. Its follow-ups fixed inline: D18 fields in D10 and a conditional test, `Basic` pattern narrowed, `cite` exit 2 handled in Phase 3 with a test, file order by first timestamp, glossary Conductor wording. No fresh-eyes round: round 2 had no blocking finding.

## Tasks

Branch fast-forwarded to origin/main 9ecbc3f8 on 2026-12-18 (the user's choice; main had moved 2 commits).

- Task 1: base cb02596e3e95fe0b6d48503e3d18a7cc7edad74a, untracked then: docs/features/audit-prompting/{flow,plan,prior-art,spec}.md — files clean (size 334 of ~340; adds match). Commits 1edf7b63, d7c5e6bc; review: 1 Important (D18 note claimed a measurement) fixed in round 1; 8 minors deferred to the final review. D18: no field marks an agent-started T3 Code thread; none was available to compare, so the limit is assumed.
- Task 2: base 9b9bbd578b94b4d42ed4abf85f768dc26315018c (HEAD d7c5e6bc), untracked then: docs/features/audit-prompting/{flow,plan,prior-art,spec}.md — deviation (size 669 of ~320), decided under Deviations: accepted. Commits 4d692058, b2e10471; review: 2 Important fixed in round 1 (tool output kept in memory; a null line dropped a session); minors deferred to the final review. Step 5 on this machine: 17 sessions, 40 prompts, 0 tokens in the extract (the plan's ~18/~52 predates D14's per-record filter).
- Task 3: base 3f5f47aee499dc3e0945f41a450ec540a7805900 (HEAD b2e10471), untracked then: docs/features/audit-prompting/{flow,plan,prior-art,spec}.md — files clean (size 273 of ~250; adds match). Commits 85ae7b50, c48bb3f0; review: 2 Important fixed in round 1 (Applied kept its placeholder when nothing was picked; Phase 3 had no way to read the extract's fields without its prompts); minors deferred. `npm test`: 690 pass, 7 fail (all EPERM symlink, the machine), 18 skipped. `scan-skills` not run (pipx missing). E2E `claude -p '/flows:audit-prompts 30'` (run 3, before the wording fix): exit 0, one judge agent, one extract and one cite run, all sections present, no `ghp_`/`sk-`, AGENTS.md and CLAUDE.md hashes unchanged, report deleted.
- Final review (fable; every finding confirmed by an opus verifier with a probe): 8 findings (F1, F2 Important; F3-F8 Minor), ready to merge with fixes. One fix wave fixed all 8 (commits 65ed50d8, 0417ae9b); scoped re-review and an adversarial re-probe: 8/8 addressed. 49/49 skill tests; check-repo passed. E2E rerun after the fixes: exit 0, 21 sessions, 44 prompts, one judge agent, one extract and one cite run, no doubled heading, no `ghp_`/`sk-`, AGENTS.md and CLAUDE.md hashes unchanged, report deleted; Applied and Parking lot said PENDING (the pick was asked as plain text headless; see Rulings).

## Rulings

- 2026-12-18, Task 1: `plugins/catalog.json` and `plugins/flows/plugin.json`, when `scripts/flows-uses.mjs` rewrites them, count as generated output on every Files list — the plan's commit step names them and the script writes them — one extra file in the diff if wrong. Confirmed 2026-12-21.
- 2026-12-18, Task 2: Step 5 counts (17 sessions, 40 prompts) differ from the plan's ~18/~52 — D14's per-record timestamp filter, which the plan's measurement skipped (55 prompts in 20 sessions before it) — if wrong, sessions at the window edge are under-read. Confirmed 2026-12-21.
- 2026-12-18, Task 2: an unknown command or invalid days exits 2 with a usage line — a usage error counts as D13's input that can't be read, and the conductor checks days at Start — one exit code outside D13's list if wrong. Confirmed 2026-12-21.
- 2026-12-18, Task 3: the README intro sentence and the flows.md uses-sentence change are extras on listed files, true, no deviation class — one sentence to drop if wrong. Confirmed 2026-12-21.
- 2026-12-18, Task 3: GLOSSARY.md's **Typed prompt** entry (written by the design run, uncommitted) committed with Task 3 — the plan's wiring map names it — none. Confirmed 2026-12-21.
- 2026-12-18, final review: parked — headless, the pick is asked as plain text and Applied and Parking lot say PENDING — an interactive host asks with its ask tool and Phase 4's no-answer rule then writes "none" — a report with PENDING lines on a host without an ask tool. Confirmed 2026-12-21.
- 2026-12-18, final review: parked — case-insensitive `bearer` masks the word after it in prose, and a `BEGIN … KEY` line without END (PUBLIC KEY too) masks to the end of the prompt — over-masking hides readable text, under-masking leaks a secret (G3), and the report says masking covers named shapes — a less readable quote. Confirmed 2026-12-21.
- 2026-12-18, final review: parked — the drop-first prefixes match case-sensitively — Claude Code writes these tags in lower case — one generated record counted as typed if a build changes case. Confirmed 2026-12-21.
- 2026-12-18, /review-code Fix 7: the key-assignment mask's key-name prefix is capped at 40 characters (`[\w-]{0,40}`) to end its quadratic run time — a hyphen-joined name still masks from a later boundary — a key name over 40 characters with no hyphen before the key word is no longer masked. Confirmed 2026-12-21.
- 2026-12-18, final review: parked — a non-string `cwd` skips its file with a raw reason text — it meets D13 and R9 (listed under skipped) — an unfriendly reason line. Confirmed 2026-12-21.

## Parking lot

The final review's minor triage left these (deferred minors from the task reviews):

- `prompts.mjs`: a habit with no cites vanishes without a Not checked line. Follow-up.
- `prompts.mjs`: `folders` lists the first cwd of every kept file, also files with no prompt in the window. Follow-up.
- `prompts.mjs`: typed prompts without a `uuid` all dedupe to one; `cite` accepts extra segments (`s1p1.text.zzz`) and repeats duplicate quote lines; file order ties on the first timestamp fall back to readdir order. Follow-up.
- `prompts.mjs`: turns started by notifications, peer messages or `sdk-py` prompts credit their tool calls and reply to the previous typed prompt (literal D5). Follow-up.
- `prompts.mjs`: the key-assignment mask hits words ending in a key name (`compat: true`); D4's missing shapes (`glpat-`, `AccountKey=`, "the password is X"). Follow-up.
- `tests/prompts.test.mjs`: no test for the origin-present-but-not-human branch, turnOrigin winning, a legacy `sdk-` entrypoint, wrong-shaped findings JSON, Windows path case. Follow-up.
- `SKILL.md`: Phase 4 points at /learn's SKILL.md, which carries contrary rules; Parking lot not set to "none" when rules are picked but none is a skill fix. Follow-up.
- `GLOSSARY.md`: **Search profile**'s _Avoid_ still says "session (one browser)"; **Session (Claude Code)** says files count as sessions, but only files with a fresh typed prompt do. Follow-up.
- `docs/components/flows.md`: "measured on 90 days" doesn't say what was measured. Follow-up.
- D18: capture one agent-started T3 Code thread and check its first prompt's fields. Follow-up.
- /learn, a check: `tests/fixtures/current.jsonl` records c19-c22 (bash mode, `local-command-stderr`) are invented from the known record shape, not captured; capture one real pair and replace them, so the drop-first test runs on what Claude Code writes (the D2 list missed these because the design run measured only T3 Code transcripts). Follow-up.
- /review-code findings 9-18 (worth doing, low; in the audit file): double masking, the duplicated interruption marker, unused `io.cwd`, repeated exit sentences and "none" in SKILL.md, the names `say`, `quotes`, `normalize`, `windowFrom`/`to`, a **Prompt extract** glossary term, and a strict `inInstructions` boolean check. Follow-up.
- `prompts.mjs` `shortcut:` (Basic credential that reads as one plain word stays unmasked): confirmed 2026-12-21.

## Deviations

### Task 2 size: 669 lines against ~320

Status: decided 2026-12-18: (a) accept the size as is. Confirmed at Decide 2026-12-21.

Task 2's diff is 669 lines (prompts.mjs +281/-2, tests +384/-2), over twice its `Size: ~320` (640). It was 601 after the build; fix round 1 (two Important review findings: tool output kept in memory, a `null` line dropping a session) added 68, mostly two tests. The plan's size underestimated the 20 named tests over temporary folders (386 lines of tests; the code is 281).
Options: (a) accept the size as is (recommended: the code is within plan, the tests are the named ones plus two the review asked for; trimming them saves nothing real); (b) have the tests' shared setup condensed to get under 640, a refactor round with its own review.

### Final review: fixes that change D2, D4 or add behaviour

Status: decided 2026-12-18: F1, F6, F7 and F8 all go into the fix wave. Confirmed at Decide 2026-12-21.

The final review (fable, each finding confirmed by an opus verifier with a probe) found 8 confirmed issues. F2-F5 restore what the plan already decided (D13, R8, the template seam, a dead link) and go into the fix wave without a decision. These four change a decided list or add behaviour the plan doesn't name, so they're yours:
- F1 (Important): Claude Code's bash-mode records (`<bash-input>`, `<bash-stdout>`, `<bash-stderr>`) and `<local-command-stderr>`/`<local-command-caveat>` pass as typed prompts: command output reaches the judge and the report. Fix extends D2's drop-first list. Recommended: yes (R1 is the spec's).
- F6 (Minor): `bearer` lower-case and a PEM BEGIN without END aren't masked. Fix extends D4's shapes. Recommended: yes (G3).
- F7 (Minor): a second run on the same day overwrites the first report, Applied included. Fix: `-2`, `-3` suffix. Recommended: yes.
- F8 (Minor): `cite` flattens a multi-line rewrite into one line. Fix: blockquote per line. Recommended: yes.

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 only typed prompts and slash commands count | 1 | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:85` (`isTypedPrompt`), `:30` (drop-first prefixes), `:79` (`recordText`) | `prompts.test.mjs:27`, `:32`, `:38`, `:43`, `:48`, `:53`, `:57` |
| R1 another project's sessions don't count | 2 | `prompts.mjs:146` (`inProject`), `:213` (`extract`) | `:234`, `:248`, `:256`, `:265` |
| R2 each prompt with what followed | 1 | `prompts.mjs:107` (`sessionPrompts`) | `:61`, `:71` |
| R3 habits with counts and quotes, rewrites, report in docs/audits | 2, 3 | `prompts.mjs:309` (`cite`); `SKILL.md:52` (Phase 2), `:64` (Phase 3); `references/criteria.md`, `references/audit-template.md` | `:492`, `:505`, `:525`, `:568`; e2e `claude -p` (Task 3, fix wave) |
| R4 repeats with session count and home | 2, 3 | `prompts.mjs:309` (`cite`) | `:505`, `:537` |
| R5 nothing written before the pick; skill fix parked | 3 | `SKILL.md:81` (Phase 4) | e2e: AGENTS.md and CLAUDE.md hashes unchanged (no unit test: prose) |
| R6 secrets masked before the model and in the report | 1, 2 | `prompts.mjs:44` (`MASKS`), `:101` (`maskSecrets`), `:309` (`cite` masks quotes and judge text) | `:84`-`:152` (masking tests); e2e grep `ghp_`/`sk-` = 0 |
| R7 window in days, default 30 | 2, 3 | `prompts.mjs:213` (`extract [days]`); `SKILL.md:34` (Start) | `:277`, `:288`, `:335` |
| R8 instruction already in AGENTS.md/CLAUDE.md flagged not followed | 3, fix wave | `prompts.mjs:309` (`cite`, `inInstructions === true`); `SKILL.md:81` (offers only new ones) | `:555` |
| R9 report says what it read and what it skipped | 2, 3 | `prompts.mjs:183` (`readSession` → `skipped`), `:213`; `references/audit-template.md` (What was read) | `:374`, `:445`, `:304`, `:321` |
| R10 too little to audit: one line, stop | 2, 3 | `prompts.mjs:213` (exit 3); `SKILL.md:40` (Phase 1 stops on 2, 3, any other exit) | `:406`, `:413`, `:420`, `:427`, `:437` |

Code with no goal: none found. The fixtures (`tests/fixtures/*.jsonl`) and the lint-allowlist entry serve R1 and the build; the doc edits (AGENTS.md, GLOSSARY.md, `docs/components/flows.md`, `plugins/flows/README.md`) list the conductor.

## Review

Latest full-suite run (`npm test` from PowerShell, commit 0417ae9b, `git status --short`: only `?? docs/features/audit-prompting/`): repo passed; rust passed; node 721 tests, 696 pass, 7 fail, 18 skipped. All 7 failures are symlink `EPERM` tests (glance's symlinked-folder CLI test and 6 installer tests), pre-existing: the merge-base 9ecbc3f8 in a scratch worktree fails the same 7 (plus the CRLF `writeDeps` test, which only fails in that fresh checkout).

/review-code branch, inline: lenses correctness (neutral brief: untracked run folder), lean, tests, docs, security, naming-domain, naming-pattern, naming-meaning, then one opus verifier; risk skipped (no migration, public interface, wire format or config change; the hot path was reviewed by the final review). Audit file: [2026-12-18-review-t3-audit-prompting-flow.md](../../audits/2026-12-18-review-t3-audit-prompting-flow.md).

Verdict: 3 to fix before merge (18 verified: 16 confirmed, 2 plausible; 3 dropped with no case; 7 settled by a recorded decision). Gate 3 picks 1-8; all 8 fixed (README's supported-agents exception, two misleading names in `prompts.mjs`, tests for D14's in-record filter, sidechains, cite's field check, five untested rules, and the quadratic key-assignment mask), each passing a fresh fix check (new tests fail under their named mutation; 53/53). Findings 9-18 left (worth doing, low).

Checks after the fixes (`npm test` from PowerShell on 0417ae9b plus the uncommitted Fix 1-8 and /learn edits): repo passed, rust passed, node 725 tests, 700 pass, 7 fail (the same pre-existing symlink EPERM tests), 18 skipped.

## Learned

- `docs/components/flows.md` § Trying a conductor: print mode ends at a conductor's first gate or pick (asked as plain text, so later sections stay pending), and on Windows `PowerShell` must be in `--allowedTools`. Cost here: two e2e runs read "Applied: PENDING" as a conductor bug.
- Parking lot (a check): see below.

## Run verdict

Worked as a whole: not checked: `npm run scan-skills`, which applies to the new skill, was not run (pipx missing); clean: not checked: as worked as a whole (pre-existing red check: 7 symlink EPERM node tests, the same on the merge-base 9ecbc3f8). By Decide's rules, 2026-12-21.
