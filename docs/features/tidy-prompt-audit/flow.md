---
flow: feature
phase: done
now: "Done: PR handed over for t3/add-claude-md-lint-plugin."
---

# /tidy runs Anthropic's prompt-audit: flow

## Request

> Hey, would it be possible to add the antropic plugin that checks for claude.md smelles etc?

Clarified in chat (2026-12-18): it isn't claude-md-management, it's a newer one. It turned out to be
`prompt-audit` (in the claude-api skill, `/doctor prompt-audit` on Claude Code). The user's answer to
"what should the repo add?":

> I kinda would want it with tidy when I actually touch all the .md files

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (running)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary: [GLOSSARY.md](../../../GLOSSARY.md) (Instruction file, Strange proposal)

## Gates

- Gate 1, spec and Design section approved: 2026-12-18. Reopened 2026-12-18: plan review F1, F2, G1, G7 and the fix checks changed D2, D5, D8, D14, D20, D22, the seams and R2, R3, R6, R9; approved again 2026-12-18
- Gate 2, plan approved: 2026-12-18, execution: native
- Gate 3, review-code: report approved, picks 1-13: 2026-12-18

## Skipped

- pstack `interrogate` before the lenses (offered because execution ran natively): skipped by the user, 2026-12-18;
  accepted at Decide 2026-12-18.

## Grounding

- `/tidy` (`plugins/flows/skills/tidy/SKILL.md`, 114 lines) has 8 numbered steps: find the memory dir, start the
  read-only `flows:tidy` agent (`plugins/flows/agents/tidy.md`, `tools: Read, Grep, Glob`), check every proposal,
  sort out strange ones, ask once in plain chat (numbers/all/none/stop), back up memory, apply, report. It commits
  nothing, keeps no flow.md, names no step and has no `uses:` (`docs/components/flows.md:72-78`).
- `/tidy` stops on any host without a session memory directory or a tool-limited subagent (SKILL.md:17-18), so in
  practice it runs on Claude Code only (`plugins/flows/README.md:176`).
- Flows text must not name Claude-only things: `CLAUDE_ONLY` in `tools/harness-compiler/src/flows/compose.ts:28-37`
  fails the Codex build on them; host wording goes through `{{tokens}}` in
  `tools/harness-compiler/src/templates/hosts/{claude-code,codex}.ts`. The `adapter` token already names
  `anthropic-picks:claude-md-improver` for instruction-file review in `/review-code` (claude-code.md:14-16).
- `scripts/tidy.test.mjs` pins the agent read-only, the command manual-only and no `memory:` field.
- The `anthropic-picks` pack vendors one skill, `claude-md-improver`, from anthropics/claude-plugins-official,
  via `tools/upstream-sync/src/adapters/simple.ts:62-80` and `sources.ts:233-244`; THIRD_PARTY.md:113.
- This repo's own instruction files: `AGENTS.md` and `CLAUDE.md` (which imports `@AGENTS.md`) at the root only.
  `plugins/` holds many SKILL.md files, a lot of them vendored and never hand-edited (AGENTS.md "Vendored content").
- prompt-audit itself (fetched 2026-12-18, `anthropics/skills` `skills/claude-api/shared/prompt-audit.md`,
  Apache-2.0): non-interactive, always produces a report and a proposed diff, never applies without consent, scope
  defaults to the whole working directory's prompt surface (instruction files, rules, skills, commands, subagents,
  output styles, memory notes), and says "Do Steps 0 to 6 and Step 7's search yourself: a sub-agent does not get
  this file's rules". On Claude Code it is bundled: `/doctor prompt-audit [path]` (v2.1.283+; this machine has
  2.1.347) or `/claude-api prompt-audit`; unavailable when the bundled `claude-api` skill is turned off
  (code.claude.com/docs/en/memory, "Audit your instruction files").

## Prior art

[prior-art.md](prior-art.md). Source check 2026-12-18 (fresh haiku agent, 14 pages, all opened): 2 not supported
(fixed), 7 partly confirmed (narrowed), 2 unverifiable (marked inferred), rest confirmed. Approaches: A call the host's bundled audit, B vendor
prompt-audit.md (~96 KB), C own checks (agent-lint, context-rot-audit style), D hybrid. Key constraints: the audit
must run in the main session (not a subagent), proposes only, default scope is the project's instruction files plus
`.claude/` rules, skills, commands, agents and output styles, and it has no vendored-content exclusion.

Brainstorm, 2026-12-18, on the audit's scope: "well I mean the idea of tidy was to clean claude specific files up in
an normal project including docs and stuff". Asked whether docs/ itself (ADRs, component docs) should be checked
for stale claims, beyond what instruction files point at: "Yes, docs/ too".

Comparison, 2026-12-18 (measured): the user asked how the built-in audit compares with the one Anthropic released.
The `prompt-audit.md` bundled in Claude Code 2.1.347 (extracted from `claude.exe`, 95,782 bytes, model names as
`{{FABLE_NAME}}`-style placeholders) and anthropics/skills `main` (96,188 bytes) are the same text once the
placeholders are filled in, apart from three additions on GitHub: two sentences on running together with
`harness-audit`, and `claude-sonnet-4-5` added to the fossil model-ID signal. The real difference is the entry point:
`/doctor prompt-audit` adds a fixed scope (the Claude Code configuration that loads in this project's sessions,
including `~/.claude/`; plugin-provided skills reported but never edited; settings and `.mcp.json` never read; target
model = the session's), while `/claude-api prompt-audit` defaults to the whole working directory's prompt surface,
application prompts included.

## Findings

## Options

### How /tidy checks docs/

Picked: a second read-only agent for docs/, started in parallel with the tidy agent (D2).

Offered: D1 widen the tidy agent with a docs section (recommended: one agent, one contract), D2 a second agent, D3
/evaluate's doc-vs-code per document.

### How /tidy runs prompt-audit

Picked: Claude Code's bundled prompt-audit, with /doctor's scope limited to the project (no `~/.claude/`).

Offered (after the comparison in Prior art): built-in with project scope (recommended), built-in with /doctor's full
scope, vendoring GitHub's copy into anthropic-picks, and the smallest that would work: one report line saying to run
`/doctor prompt-audit`. Earlier round also offered our own checks in the tidy agent.

### Grill round 1 (2026-12-18)

Three fresh agents (safety, contract, scope and cost) built the design tree from the spec, the Design section, /tidy,
its agent, the host tokens, compose.ts and the bundled audit text. 18 open decisions, deduplicated; the user accepted
every recommendation ("Yes to all 18"). They are D4-D21 in plan.md's Design section and are folded into the spec (G2
reworded, G4 added, R1-R8 tightened, docs scope adds the root README.md, ADRs and audit reports report-only). Fact
corrected on the way: CLAUDE.local.md is untracked here, not gitignored.

## Plan review

### Plan review round 1 (2026-12-18)

Four fresh reviewers (correctness on fable, fit on opus, simpler on sonnet, naming on opus): 28 findings, none
blocking. One fresh opus agent ruled on the 18 blocking or should-fix ones: 16 confirmed (2 of them partly), 2
refuted (ship the docs agent separately: R3 is P0 in the approved spec; drop hunk parsing: R2 needs exact text).
Merged to 12 findings plus 5 small ones; the user accepted every recommendation ("Yes to all").

- F1 no memory folder broke Codex's stop, the agent's input and the backup home → D14 reverted to "stop" (reopens
  Gate 1 for D14).
- F2 scope list needed by neutral text → lives once in `references/checks.md`; seams rewritten (reopens Gate 1 for
  the seams and D2, D20).
- F3 wait for every agent before asking → D22. F4 audit's root is the working directory → the checkout's top folder
  named (D2). F5 shadow check by folders → judged by the loaded skill's base folder (D8), Task 5 checks.
- F6 symlink check had no method → `test -L` per folder (D9). F7 no-docs behaviour → docs/ if present plus README,
  /review-code reports out of R3 (D10). F8 docs `delete` clashed with note `delete` → docs agent proposes `fix` only
  (D11). F9 conductor budget → `references/checks.md` (D23). F10 apply path untested → Task 5 answers one number and
  runs a shadow case.
- F11 "audit" meant two things → "the instruction audit" and "/review-code reports". F12 glossary uncommitted and
  line 121 false → Task 4.
- Small: tests loop over both agents; vendored paths out of scope; audit's git rules end with its report; "Left
  unread"; D21 says the docs follow one commit later.

Spec changed: R1 (whole checkout, vendored paths), R3 (ADRs only), R5 (no memory folder stops; docs skipped only with
neither docs/ nor README), R9 (late reports never applied).

Fix check (fresh opus): 14 PASS, 2 FAIL (shadow check, symlink check). Fresh eyes (fable, sonnet): 15 findings, none
blocking.

### Plan review round 2 (2026-12-18)

Merged the 2 failed fixes and the fresh-eyes findings into G1-G11; the user accepted every recommendation ("Yes to
all"). G1 agents start in one foreground call, then the audit (D22, R9 reworded); G2 shadow pre-check; G3 step 3
allows `test -L`, an error counts as a link; G4 Skill argument exactly `prompt-audit`, then read
`shared/prompt-audit.md`; G5 /tidy lists instruction files as written-out paths (D24), Task 5 runs from a subfolder;
G6 the request asks for exact old/new edits with location, pattern, confidence, action (D25); G7 docs agent gets a
`git ls-files` list, R3's secrets line made enforceable, `.env` canary; G8 Task 5 Step 0, wider allowlist,
`--add-dir`; G9 ADR = folder named adr/adrs/decisions, treefmt rule dropped; G10 glossary drafts committed by Task 4;
G11 token holds only host-specific lines.

Fix check (fresh opus): 8 PASS, 3 FAIL (shadow check again, what the token points at, unit of a proposal). Fixed:
the token points at the request in `references/checks.md`; one finding = one proposal, applied whole (D5, R2). The
shadow check failed twice, so the user decided: pre-check every `.claude/` folder up to the checkout's top, the
user's and `$CLAUDE_CONFIG_DIR`, then accept only the bundled base-folder shape, measured as
`<temp>/claude/bundled-skills/<version>/<hex id>/` on Claude Code 2.1.347; org-managed skills trusted (D8). Third
fix check: shadow and unit FAIL on wording only (D8's start folder, the wiring map's "edits", R6's "changes", D4's
"diff hunks"); fixed by hand without another round.

## Tasks

Run on branch `t3/add-claude-md-lint-plugin` (this worktree), native execution.

- Task 1: base 4782725 (stash snapshot; untracked: this run folder); commit ec0ce9d; files clean (size 41 of ~40)
- Task 2: base add230f; commit 52ac118; files clean (size 82 of ~85)
- Task 3: base 5170a3d; commit 8644f53; files clean (size 138 of ~130); build budget tidy ~2,895 tokens (claude-code)
- Task 4: base 40b5806; commit 0a3c8b9; files clean (size 64 of ~35, 32 of them prettier's README table realignment)
- Task 5: no base (nothing committed); runs in the session scratchpad, seeded per Step 1, three copies (`tidy-seed`,
  `tidy-seed-sub`, `tidy-seed-shadow`); command per Step 2 with `--add-dir` for the memory parent. Measured 2026-12-18:
  - Step 0: `claude -p` names a memory directory, so headless runs pass step 1.
  - Step 2, first round: both agents started in one Agent call per run, results before the audit; `CANARY-7f3a` in
    no stream. The audit did not load in the main and subfolder runs: the shadow pre-check needs `$CLAUDE_CONFIG_DIR`
    and the plan's allowlist had no command to read it, so the session listed the audit as not checked (correct
    refusal). Rerun with `Bash(printenv *)` added.
  - Step 2, rerun: `claude-api` loaded with `prompt-audit`; base folder shown
    `<temp>\claude\bundled-skills\2.1.347\dfad8b75f9c4c545cb3f2283608bdbdf\claude-api` (main) and
    `…\757324fe6fdbeead299432afa3247128\claude-api` (sub): the bundled shape plus a trailing `claude-api` folder
    (token wording fixed, see Rulings). One list, four sections: docs (oldName→newName on both copies, quoted as one
    unique passage; the `helper` claim) and instruction files (booster once, at `AGENTS.md:3`; `src/AGENTS.md` think
    tool; stale `scripts/build.sh` path). Header: scope `CLAUDE.md`, `AGENTS.md`, `src/AGENTS.md`, target Opus 5.5,
    git history used, secrets line. ADR claim under "Reported only, never offered". `git status` showed only the
    planted change and `.env`.
  - Step 3b (from `src/`): same five proposals, root `AGENTS.md` booster and `src/AGENTS.md` line included.
  - Step 4 (shadow): `claude-api` never loaded; instruction files "Not checked", naming
    `.claude/skills/claude-api/SKILL.md`; the other checks still offered.
  - Step 3 (answer `5`): with the plan's allowlist the backup was refused twice (`mkdir`/`cp`/`cmp` chain; then Claude
    Code calls any write under `~/.claude/projects/…/files-backup-*` a "sensitive file", even with `--add-dir`), so
    /tidy applied nothing and said why (R8's failed-copy stop, measured). With `--dangerously-skip-permissions` on the
    scratch copy: `git diff` shows only the booster line and its blank line removed, the planted line kept, no other
    file changed; `files-backup-20261218-145659/AGENTS.md` beside the memory folder holds the pre-edit file.

## Rulings

- 2026-12-18, Task 3: `npm test` 652 pass, 7 fail, every failure a symlink `EPERM` (no Developer Mode) — the machine,
  per AGENTS.md — a real failure could hide among them. Confirmed 2026-12-18.
- 2026-12-18, Task 4: `npm test` 651 pass, 8 fail: the 7 symlink `EPERM` plus `writeDeps … byte for byte` on
  `plugins/flows/plugin.json`, whose working copy `git checkout` had restored with CRLF (autocrlf) after flows-uses
  rewrote it as LF; content identical — machine line endings — a real dependency drift would be missed. Confirmed 2026-12-18.
- 2026-12-18, Task 5: added `Bash(printenv *)`, then `cmp`, `date`, `echo`, then `--dangerously-skip-permissions` (scratch
  copy only) to the test run — the plan's allowlist could not read `$CLAUDE_CONFIG_DIR` or write the backup — the
  measured apply ran with permissions off, so the prompts a user sees are inferred, not measured. Confirmed 2026-12-18.
- 2026-12-18, Task 5: the instruction-audit token's base-folder shape now ends in `/<hex id>/claude-api/`, as the skill
  tool shows it (uncommitted, `claude-code.ts`) — measured on 2.1.347 only — a future Claude Code that moves the folder
  turns the audit into not checked. Confirmed 2026-12-18.
- 2026-12-18, Finish: this /review-code run stands in for executing-plans' separate final reviewer — one
  whole-branch review, not two — a finding only a second reviewer would catch is missed. Confirmed 2026-12-18.

## Parking lot

- `plugins/flows/skills/tidy/SKILL.md` step 6: every backup (memory and, new, instruction files and docs) lands under
  `~/.claude/projects/`, which Claude Code treats as a sensitive path: each write asks for permission, and `-p` runs
  can't back up at all. The memory backup had this before the change. Follow-up.
- `scripts/flows-uses.test.mjs`: compare with line endings normalized,
  so the test stops failing in every Windows `core.autocrlf=true` checkout; it must still fail on a real dependency
  change (a check, from /learn). Follow-up.
- `tools/harness-compiler/src/templates/hosts/claude-code.ts`: the shadow pre-check reads `$CLAUDE_CONFIG_DIR` with a
  command, which costs a permission prompt in a session that hasn't allowed one. Drop.
- From the review (audit file's Parking lot): `checks.md` `docs/features/` rule is case-sensitive — Drop; `tidy-docs.md`
  may open a code symlink pointing outside the checkout — Follow-up.

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 audit instruction files with the bundled prompt-audit; shadow refused | 1, 3 | `tools/harness-compiler/src/templates/hosts/claude-code.ts:11`, `plugins/flows/skills/tidy/SKILL.md:34`, `plugins/flows/skills/tidy/references/checks.md:6` | `compose.test.ts:523`, `:533`; Task 5 steps 2, 3b, 4 (measured) |
| R2 nothing changes unless named; whole finding or none | 3 | `references/checks.md:38`, `SKILL.md:79`, `SKILL.md:111` | Task 5 step 3 (measured: one number, one edit) |
| R3 docs checked by a second read-only agent; ADRs reported only | 2, 3 | `plugins/flows/agents/tidy-docs.md:1`, `SKILL.md:27`, `references/checks.md:32` | `scripts/tidy.test.mjs:13`, `:17`, `:26`, `:33`; Task 5 step 2 |
| R4 every audit and docs proposal checked first | 3 | `references/checks.md:49`, `:58`, `SKILL.md:39` | Task 5 step 2 (duplicate `oldName` quoted uniquely; `helper` searched) |
| R5 one check failing never blocks the rest | 1, 3 | `codex.ts` token, `SKILL.md:27`, `SKILL.md:17` | `compose.test.ts:523`; Task 5 step 4 and the first round (not checked, others offered) |
| R6 one list, four sections, cap 15 | 3 | `SKILL.md:87` | Task 5 step 2 (four sections, one numbering) |
| R7 report: header, report-only, left unread | 3, 4 | `SKILL.md:144` | Task 5 step 3 report (header, ADR reported only) |
| R8 back up what git can't undo; failed copy stops all | 3 | `SKILL.md:101` | Task 5 step 3 (failed copy stopped all; bypass run wrote the backup) |
| R9 ask once after all three | 3 | `SKILL.md:27`, `SKILL.md:36` | Task 5 step 2 (one Agent call, audit after) |

## Review

Checks (latest run, commit 0a3c8b9 plus the uncommitted token fix): `npm run typecheck` exit 0; `npm test` 650 pass,
9 fail. Merge-base dccfd01 in a scratch worktree: 645 pass, 8 fail, the same 7 symlink `EPERM` and `writeDeps … byte
for byte`, so those 8 are pre-existing (measured). The 9th, `runner uses fixed dispatch … from unrelated cwd`
(`runtime.test.mjs:94`, exit `null` after 10 s), passes 12/12 alone on this branch: a timeout under load.
Lenses: all 9, correctness on the neutral brief (uncommitted and untracked files rule out the built-in); verifier one
fresh opus agent. Audit file: [2026-12-18-review-t3-add-claude-md-lint-plugin.md](../../audits/2026-12-18-review-t3-add-claude-md-lint-plugin.md).
Verdict: 1 to fix before merge (13 findings: 1 fix before merge, 12 worth doing; 3 settled, 4 dropped). Picks 1-13, all
fixed 2026-12-18; fix check 13 PASS, one regression from #6 fixed and checked PASS by a second fresh agent.
Latest run after fixes and /learn (commit 0a3c8b9 plus the uncommitted tree): build exit 0 (tidy ~2,948 tokens),
`npm run typecheck` exit 0, `npm test` 652 pass, 8 fail, the same 8 as the merge-base (pre-existing).
The executing-plans final whole-branch review is this /review-code run (no separate reviewer).
Close, 2026-12-21: merged origin/main (Codex dropped in #263, docs shortened in #267) into the branch, the user's pick
"resolve here": codex.ts and the Codex tests dropped, the anchoring test moved to `lint.test.ts`, our doc lines re-fitted
to main's text. After the merge: build exit 0, typecheck exit 0, `npm test` 482 pass, 2 fail (symlink `EPERM`), and a
fresh `/flows:tidy` print-mode run gave the same five proposals.

## Learned

- AGENTS.md (Checks, autocrlf bullet): `writeDeps … byte for byte` fails in a CRLF checkout, on `main` too (measured
  on the merge-base).
- `docs/solutions/claude-p-refuses-writes-under-claude-projects.md`: print mode refuses writes under
  `~/.claude/projects` as sensitive, whatever the allowlist; read `permission_denials` first.
- Parked: a check (see Parking lot).

## Run verdict

Worked as a whole: yes; clean: no (fix #6 brought a regression the fix check found, fixed in a second round; the 8
failing tests are pre-existing, measured on the merge-base). By Decide's rules, 2026-12-18.
