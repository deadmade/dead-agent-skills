---
flow: feature
phase: done
now: 'Done: PR handed over for evaluate-doc-vs-code.'
---

# /evaluate doc-vs-code: flow

## Request

> Part B of the approved research report docs/features/conductor-rework/research.md. Use the slug `evaluate-doc-vs-code`.
>
> Scope (the report's recommendations 5-6, decision 1C): /evaluate routes by input kind and adds a doc-vs-code kind; the tool kind stays as it is.
>
> - Input: a Confluence URL through the host's connector, an export, or pasted text, treated as untrusted data.
> - Procedure:
>   - tob compliance per claim (the vendored `references/spec-compliance.md`).
>   - Our read-twice-and-reconcile extraction step.
>   - A refuter for "implemented" verdicts that rest on name matches.
>   - addyosmani's doubt-driven-development, vendored as a pack with its orchestration-patterns reference, as the fresh final review.
> - Page:
>   - One row per requirement (agrees / diverges / doc stale / can't tell, with file:line and a quote).
>   - One overall verdict line, and what wasn't checked.
>   - Ask first above about 10 requirements.
> - Measure the pass on a seeded page before trusting it, with a plain-model arm.
> - The user's bar: "this skill needs to be excellent in this".
>
> Out of scope, running in parallel threads from the same base:
>
> - A `design-feature` renames /build-feature, and may move `references/prior-art.md`, `plan-review.md`, `flow-template.md` and `scripts/glance.mjs` out of build-feature's folder.
> - C `conductor-repairs` (agent-review out of the bundle, pstack names, the /fix trial, the claim vote).
>
> Prior art: the research report and its linked reports (round2-evaluate-skills.md, round3-review-skills.md) are the prior art. Skip the prior-art agent.
>
> Grounding: reuse the research run's flow.md Grounding, plus the extra grounding (2026-12-01) in /home/deadmade/projects/dead-claude-skills/.claude/worktrees/conductor-rework/docs/features/conductor-rework-split/flow.md (sections "/evaluate and the compliance procedure" and "Vendoring the three upstream skills"; that file is untracked in the other worktree, so read it by that absolute path). Run only what those don't cover.
>
> Findings to settle:
>
> - /evaluate never asks after the start, which conflicts with spec-compliance's ask above ~10.
> - `{{web-fetch}}` can't read an authenticated Confluence page.
> - Only one refuter, versus upstream's two.
> - No output path for the checker, and the checker has unrestricted Write.
> - "Doc stale" is not a tob verdict.
> - No eval harness exists for flows.
> - doubt-driven-development names `agents/code-reviewer`, `/review` and `code-review-and-quality`, which won't exist here.
>
> Coordination: keep edits to shared steps minimal; A changes conductor names and shared paths.

## Artifacts

- Prior art: [research.md](../conductor-rework/research.md) (approved 2026-12-01), with
  [round2-evaluate-skills.md](../conductor-rework/round2-evaluate-skills.md) and
  [round3-review-skills.md](../conductor-rework/round3-review-skills.md)

- Spec: [spec.md](spec.md) (builder check 2026-12-01: 4 questions; 3 settled as my calls, 1 to the user)
- Plan: [plan.md](plan.md) (9 tasks, ~2,500 lines; revised after plan review round 1)
- ADRs: none (grill Q6: nothing hard to reverse)
- Glossary: [GLOSSARY.md](../../../GLOSSARY.md) (Evaluation page widened; Requirement state, Page verdict, Seeded document added)

## Gates

- Gate 1, spec approved: 2026-12-01
- Gate 2, plan approved: 2026-12-01 (execution: subagent-driven)
- Lean revision approved (spec and plan, after the second saturation gate): 2026-12-01
- Gate 3, review-code: report approved: 2026-12-01, picks: 1-12, 14-16, 18, 22, 24-28

## Skipped

- Prior-art agent and its source check: the approved research report is the prior art (each linked report has its own
  source check), at the user's request. Accepted 2026-12-01.
- `npm test`'s python and rust stages: NOT RUN (uv and cargo not on PATH); the branch touches neither. Accepted 2026-12-01.
- /review-code's built-in `code-review` correctness lens: the tree had untracked files, so the neutral ponytail brief ran. Accepted 2026-12-01.
- treefmt and `nix flake check`: `nix develop` hung; changed files were formatted with prettier from the store, TOML unformatted (none changed). Accepted 2026-12-01.
- A billed rerun after the review fixes (doc-vs-code.md, quotes.mjs, page-format.md and the arm prompts changed after round 4): not run; the round-4 regrade is byte-identical and its requirements.md files pass the stricter quote check. Accepted 2026-12-01.

## Grounding

Reuses the research run's [Grounding](../conductor-rework/flow.md#grounding) and the split run's extra grounding
(2026-12-01, `/home/deadmade/projects/dead-claude-skills/.claude/worktrees/conductor-rework/docs/features/conductor-rework-split/flow.md`,
"/evaluate and the compliance procedure" and "Vendoring the three upstream skills"). Added 2026-12-01 by two read-only
sonnet explorers (pstack `how` fallback) and the main session; read, not run, unless marked.

**Composition.** `[step: x]` lines are replaced by `plugins/flows/steps/x.toml`'s text (`compose.ts:41,244-263`); an
unknown `{{token}}` fails the build (`:48,196`). Tokens: `ask-user`, `explore`, `web-search`, `web-fetch`
(`web-mcp:fetch`, else the host fetch), `model:fast|standard|strongest|other` (haiku/sonnet/opus/fable on Claude, all
"the session's model" on Codex, `hosts/codex.ts:9`), `watch-checks`, `user-runs`, `adapter`. **No token for a
connector or MCP**, and no flows text mentions "connector" or "Confluence". `template:` is a comma-separated list,
checked only for steps with `writes` (evaluate's `prior-art.toml` writes `Skipped`, so a second template needs
`## Skipped`; `compose.ts:275-299`). Text before the first `## Phase` is capped at 4,500 tokens (`compose.ts:334,368`);
evaluate is about 3.2k today (_inferred_ from bytes), so kind-specific rules go after Phase 1 or in a reference. Every
`uses` entry must be named in SKILL.md or a linked reference, every `<packs>/…/skills/<name>` path must be in `uses`
(check 7, `:377-419`); `CLAUDE_ONLY` phrases fail the Codex build (`:28-37`).

**Overrides marker.** `<!-- overrides <pack>/<path>: "<sentence>" -->` (`flows-uses.mjs:100`), checked by
`checkOverrides` (`:109-129`, from `check-repo.mjs:123`); stripped from the build. Examples:
`review-code/references/docs.md:36,39`.

**The checker agent.** `plugins/flows/agents/spec-compliance-checker.md` is generated by the tob sync
(`tools/upstream-sync/src/adapters/tob.ts:122-128`, `sources.ts:289`), differing from the pack copy only in five
`${PLUGIN_ROOT}` paths; vendored (`treefmt.toml:10-11`). Agents are copied verbatim, not composed (no tokens resolve in
them); Claude registers it as `flows:spec-compliance-checker`, Codex reads it as a brief by path. Restricting its
`Write` means changing the tob transform.

**Callers of `references/spec-compliance.md`:** only `/review-code`'s `references/docs.md:37-45` (doc pass; limit
agreed at its offer; untrusted line only under `pr`) and `references/tests-all.md:31-39` (requirements probe; no
untrusted line). No test names evaluate, its template or spec-compliance; `README.md:13,29` describe evaluate by hand.

**Vendoring doubt-driven-development.** Upstream addyosmani/agent-skills `main` = `e997ac5b` (2026-11-24), MIT.
`skills/doubt-driven-development/SKILL.md` (245 lines) and `references/shared/orchestration-patterns.md` (18 KB, a real
file inside the skill folder, a copy of root `references/orchestration-patterns.md`), so a sparse clone of the skill
folder is enough. Model adapter: `security-audit` in `tools/upstream-sync/src/adapters/simple.ts:33-52` (tracks
`main`, no pin; `finish` records the sha). Touches: `sources.ts` entry, `application.test.mjs:52-53` counts (15→16
sources), `steps/run-rules.toml:52` pack list (`repo-facts.test.mjs:67` compares it with the folders), THIRD_PARTY.md,
`README.md:66-67`, `plugins/flows/README.md:151-152`. Not needed: treefmt (packs excluded), lint allowlist,
plugin.json (`docs/vendor-a-pack.md:18` is stale). Names that won't exist here: `/review` (SKILL 12, 202, 218, 227),
`code-review-and-quality` (227), the `agents/` reviewer roster and `code-reviewer` (110, 112), `security-auditor`,
`test-engineer`, `/test`, `/ship`, `/spec`, `/plan`, `/build`, Gemini and Codex CLI commands (124-150),
`/tmp/doubt-prompt.md`, Agent Teams. Mandatory question: L118 "**Interactive sessions: always offer. Never silently
skip.**", L126, L168, red flag L220; L165-166 "Cross-model is **skipped**, and the skip must be **announced**".
Upstream seed: `evals/fixtures/doubt-driven-development/migration-plan.md` (five seeded claims; a routing check).

**Evals.** Only `rust-skills`/`csharp-skills` `evals/` (prompt.md + `graders/*.md`, run by hand; ADR 0001: all 12 got
full marks without the skills). `claude plugin eval` exists (2.1.332, not run: it bills): `case.yaml` +
`fixture/` + `graders/*.md`, `--ablation with-without` toggles the whole plugin (not one pack, _inferred_); whether
`plugins/flows` resolves as a target is unverified, the Workflow tool doesn't run inside it, and the compiler never ships
`evals/` (`emit/fs.ts:21`). No CI runs evals.

**Session:** no Atlassian or Confluence connector tool is loaded in this Claude Code session (ToolSearch, 2026-12-01).

## Prior art

The approved research report is the prior art ([research.md](../conductor-rework/research.md), decision 1C, recommendations 5-6; E2-E5, E9, E27, E28, E34-E36), with [round2-evaluate-skills.md](../conductor-rework/round2-evaluate-skills.md) (source check: 7/7 [source], 29/31 linked claims confirmed) and [round3-review-skills.md](../conductor-rework/round3-review-skills.md) (top 3 candidates rechecked; double-extraction absence unverified). No new prior-art agent (user request).

## Findings

## Options

Brainstorming answers (2026-12-01): input is a file or a link the host can read (a connector will be installed; the
skill doesn't mention connectors). The user reads the page and may ask follow-up questions, so the per-requirement
analyses stay beside the page.

### How "doc stale" is decided

Picked: A, evidence decides. A disagreement is "doc stale" only when the repo shows the code's behaviour is intended
(a test pins it, or a commit, ADR or doc newer than the page changed it on purpose); otherwise "diverges", with "which
side is right: unknown".

- A, evidence decides (recommended: no row calls the colleague's page stale on a hunch).
- B, every disagreement is "diverges" with a one-line guess at the direction.
- C, the user marks stale rows at the end (a second stop).

### Where the extra checks live

Picked: 1, fix the shared procedure and add the doc-only steps in /evaluate. `spec-compliance.md` gets two-lens
refuters per divergence, a refuter for name-match "implemented" verdicts and a fixed analysis folder; /evaluate's
doc-vs-code reference adds double extraction with a quote check, doubt-driven's final review and the page.

- 1, shared fixes + doc-only steps (recommended: the refuter and output-path gaps are defects for /review-code too).
- 2, a separate doc-vs-code procedure (review-code untouched; two procedures drift).
- 3, smallest: spec-compliance.md as is, plus the page; extra steps only after the measurement (`lite`).

### How the pass is measured

Picked: the proposal, as offered ("lgtm"). A made-up fixture service and a seeded page of about 15 requirements with an
answer key (4 agree, 3 diverge incl. one untested path, 2 name-match traps, 2 stale with evidence, 1 stale-looking
without evidence, 1 vague, 2 hidden in a table or a verb, plus one injected instruction); arms plain model, tob as is,
full pass, 3 runs each; a script grades against the key, no model judge; each extra step's worth read from the full
runs' records; keep rule: the full pass beats the plain arm on correct rows minus false ones, and a step that changed
no graded outcome goes to the user as "drop it?". Cost about 9 runs, the full ones 25-40 agents each (_inferred_).

## Plan review

### Plan review round 1 (2026-12-01)

Four fresh reviewers in one workflow: Correctness on opus, Fit on fable, Simpler on sonnet, Naming on fable. They
returned 38 findings, none blocking. None were dropped: each was traced to a file:line or a command the reviewer ran
(lint was run on a scratch tree, and `claude --help` was read). After merging duplicates, 21 remain. The full text is
in the session scratchpad (`review1.md`).

Should-fix:

1. **Order** (Simpler): every shipped step is built before any arm runs, and the seed may saturate (ADR 0001, tob
   evals delta 0.00).
2. **Harness placement** (Fit, Correctness, Simpler): run.mjs, the README and results/ under `plugins/` fail
   `harness-compiler lint` (`.claude-plugin`, reproduced on a scratch tree). The harness also adds spawn code and an
   injection line that scan-skills probably flags. No task runs either check or adds suppressions.
3. **`--bare` drops OAuth** (Correctness): this machine has no API key. `--safe-mode` keeps auth and disables
   CLAUDE.md and installed plugins. Whether it keeps `--plugin-dir` is not probed.
4. **Task 2 regeneration can't run** (Fit, Correctness): the pack is already rewritten, so REWRITES find nothing
   (reproduced). The test's two demands contradict each other.
5. **Analysis folder for /review-code** (Fit, Correctness): /review-code has no run folder, `pr` is read-only, and
   tests-all runs inside a probe subagent.
6. **Read-only only by registered name** (Fit): the brief-as-general-purpose fallback has Write.
7. **Fixture history** (Correctness): one 2026-04-01 commit counts as intent evidence for every claim it touches.
8. **Doubt-driven mandates left unoverridden** (Correctness): L165-168 and red flag L220.
9. **Grader matching** (Correctness): split, merged, linked or shortened rows, the injection row, and verdict prefixes.
10. **Step worth** (Correctness, Simpler): lens names are undefined, the document-lens refuter isn't measured, and a
    parser over agent prose fails silently.
11. **Quote check on tables and links** (Correctness).
12. **Naming** (should-fix): the run folder clashes with `evaluate-<tool>`, `page` has two meanings, `kind` has two
    meanings, and `missingQuotes` returns problems that aren't missing quotes.

Consider:

- The name-match trigger's "one evidence entry" clause fires on most clean verdicts and on tests-all's tests.
- The scoped uncovered reviewer must start after the checkers.
- Failure outcomes: a failed name-match or final refuter, quotes exit 2, a run with no page.
- The base comes from stale local main, and the full-arm build may be stale.
- A re-run appends to the old log.
- The tob workflow still says Write.
- The `uses` naming of the tob skill.
- `claude plugin eval` is not weighed.
- Naming (consider): `Row`→`State`, `read-only`→`reader`, `READ_ONLY`→`CHECKER_REWRITES`, name-match everywhere,
  `fixture/before|after`, `source.md`→`document.md`, arm `tob`→`base`.

Decisions (the user, 2026-12-01, AskUserQuestion):

- 1, order: reorder with the full scope. Tasks now run quote check, grader, harness, cheap arms (with a saturation
  gate), pack, read-only agents, shared procedure, doc kind, full arm.
- 2, placement: `tools/evals/doc-vs-code/`. quotes.mjs stays in the skill and is tested through `main(argv, io)`.
- 3, isolation: `--safe-mode` with `--plugin-dir`, after a probe in Task 3 Step 1. If the probe fails, ask before an
  API key is used.
- The rest: all as recommended, naming included.
  - The findings summary failed to send (over 4,000 characters), so the user answered from the question texts. The
    list went in the turn's closing reply.

Changed:

- spec.md: run folder `doc-check-<slug>`, `document.md`, `log.md` line format, optional analysis folder, the
  name-match trigger without "one evidence entry", the uncovered reviewer after the checkers, registered names,
  `flows:reader`, all cross-model overrides, failure outcomes, the `State` column, and the measurement location,
  files, arms, isolation and order.
- plan.md: rewritten as 9 tasks in the new order. `flowsChecker` is a pure export. There are skill-scan steps, an
  AGENTS.md line, and a `--dry-run`.

Fix check (sonnet, fresh): 21 of 22 PASS. #28 FAILed: no step wrote the refuter or final-review lines, and Task 7 said
`<lens>`. It was fixed in round 2's edits below.

Fresh eyes (opus and fable, given the revised spec and plan only): 0 blocking, 12 should-fix (7 after merging
duplicates), 7 consider. None dropped. I applied each finding's recommended option, because none changes the plan's
shape. They are shown to the user at Gate 2.

- log.md can't carry Row states for the extraction or refuter steps. Fixed: `none -> listed` and
  `listed -> none: "<quote>"`; refuter lines are mapped from tob verdicts by doc-vs-code.md; every step appends.
- A reworded quote in the plain or base arm counted as both a miss and a false finding. Fixed: a shared
  `prompts/page-format.md` with the verbatim-quote rule, an `unmatched` list read by hand, and the score given
  both ways.
- Task 7 dropped the brief path that Codex needs. Fixed: both paths kept, plus a grep of the Codex build.
- The run-dir layout between grader and runner was undefined. Fixed in Task 2's Interfaces, with the `io` shape.
- The probe had no fallback and didn't check agents. Fixed: it checks the agents list; `--isolation safe|bare`,
  with bare only by the user.
- The doubt-driven escalation sentences had no markers. Fixed: four more markers, and the grep was widened.
- The template's H1 didn't match the grader. Fixed: exact forms; the grader splits at the last `: ` and folds `’`.
- Consider items fixed: normalise order, npm ci as Step 0, `--list node`, Task 8's traps (a `uses:` line, headings
  alone, plugin.json and catalog.json off the list, the description, and the intro scoped).

Fix check round 2 (sonnet, fresh): 13 of 14 PASS. FAIL: a reconciler drop line couldn't be tied to a planted claim.
Fixed by putting the quote in the drop line; I checked that fix myself, and no fresh agent rechecked it. Nits fixed:
unverified name-match → can't tell, raw score for the saturation gate, isolation flag in Step 6, page-format.md in
Adds, the evaluate intro scoped.

## Tasks

Baseline 2026-12-01: `npm ci` then `node scripts/test.mjs`, all suites pass (exit 0).

Task 1: base ba5236840722de9fc840ab8fce573a45b66e3f45 (HEAD 74e5f758), untracked at start: docs/features/evaluate-doc-vs-code/{flow,plan,spec}.md
Task 1: files clean (2 files, size 155 of ~140, adds as listed); review approved (sonnet), 3 minors fixed in one round.
Task 2: base 563be2dda34ffd5dd226ef96e1cf5a8508edad97 (HEAD c469869c), untracked at start: the run folder's flow, plan, spec
Task 2: files clean (2 files, size 433 of ~230, under 2x; adds as listed); review approved (sonnet), 4 fixes in one round, re-review clean.
Task 3: base 3da6249a7b67e17b4dcec2bb31dd6ed51f734aa3 (HEAD 18646bc2), untracked at start: the run folder's flow, plan, spec
Task 3: files clean (41 files incl. AGENTS.md, size 1272 of ~780, under 2x — after/ repeats before/ by design; adds as listed). nix develop hung for other sessions too; node 26.13.1 from the store used.
Task 3: review (3 lenses + adversarial verify): spec compliant; 2 confirmed (failed runs graded as normal; base worktree reachable from runs), 2 refuted, 14 minor. Fix round 1 took both plus 9 minors; re-review clean but for 3 minors the controller fixed (1be839f2, 4939a899). Complete.
Task 5: base 807a5730 (HEAD 066e4210); files clean (6 files, +200/-22 of ~200, as listed); review (3 lenses + adversarial verify): 3 minors confirmed, fixed by the controller (2e6af8ef). Complete. Measurement result moved to tools/evals/doc-vs-code/measurement.md at Decide (its own commit).
Fix 1-12, 14-16, 18, 22, 24-28: base 92d8efc6 (git stash create empty), untracked at start: docs/audits/2026-12-01-review-evaluate-doc-vs-code.md and the run folder
Fix 1-12, 14-16, 18, 22, 24-28: two opus builders in turn (skill side, eval side); files as briefed plus AGENTS.md:62 (the seed path) and, by the user's decision under Deviations, prompts/plain.md and base.md; fresh fix check (sonnet) 22 of 22 PASS, no regression; `npm test` exit 0 (python, rust NOT RUN: uv, cargo not on PATH), typecheck exit 0, check-repo passed, round-4 regrade byte-identical.

## Rulings

- 2026-12-01, Task 1: `normalise` also unescapes Markdown backslash escapes (`\_`, `\|`) — exported pages carry them and a correct quote failed — if wrong, a quote containing a literal backslash before punctuation matches its unescaped form. Confirmed 2026-12-01.
- 2026-12-01, Task 1: the brief's Step 0 (`npm ci`) was run by the controller during setup — one-off environment step — none. Confirmed 2026-12-01.
- 2026-12-01, Task 2: a reconciler `listed -> none` counts as hurt only when no remaining requirement still matches the claim — a merged duplicate is not harm — if wrong, a real drop hidden by a near-duplicate requirement reads as neutral. Confirmed 2026-12-01.
- 2026-12-01, Task 2: the grader reads State cells case-insensitively (the plan said "exactly") — a plain-arm `Diverges` must not score lower than the same finding in the full arm — if wrong, a sloppy page gets credit it would not under an exact rule. Confirmed 2026-12-01.
- Task 3 isolation (user's pick after the failed probe, 2026-12-01): `--setting-sources project,local`, and base/full load a temp copy of their flows build with `dependencies` removed — flows refuses to load with its four dependencies unsatisfied, and /evaluate has a fallback for each — probe 3 ($0.07) listed only flows' 13 skills and its 3 agents. Plan Task 3 and spec Measurement updated. Confirmed 2026-12-01.
- 2026-12-01, Task 3: each run copies the page under a neutral name (`order-service.md`) — `seeded-page.md` tells every arm it is a test — and `run.mjs` adds `--add-dir <run dir>` so the page outside the repo copy is readable headless. Confirmed 2026-12-01.
- 2026-12-01, Task 4 (user's pick at the saturation gate): scale the seed to about 40 requirements over 4-5k lines, keeping seed 2's 15 verified claims, then blind-check and rerun plain (base only below the gate). The gate scales by share: saturated at a plain mean of 87% or more (35 of 40). Confirmed 2026-12-01.
- 2026-12-01, Task 4 (user's picks at the second saturation gate): plain scored 40 correct, 39 after one false finding, in all three seed-3 runs, so the doc-vs-code kind becomes a lean skill (page format plus a short procedure the session runs itself; no per-claim fan-out, no doubt-driven review); spec and plan to be revised and shown before Task 5. Bait B12 reworded so it can't be read as stating the time zone; S32 carries "Berlin time". Confirmed 2026-12-01.

- 2026-12-01, Task 3: fix round 1 also took 9 minors (run-folder removal, per-run plugin check, env filter, dirty-tree refusal, neutral test titles, S10 caller comment, dry-run sha note, signal cleanup, Windows README note) — each guards the billed measurement — none beyond the time. Confirmed 2026-12-01.
- 2026-12-01, final review: run.mjs keeps its allowed tools (narrowing them would change the measured runs); claudeEnv also drops PWD and the nix path variables, and the README states that keeping the answer key out of reach relies on Read confinement and an unknown path — if wrong, a run could still find answers.json by searching from / with node. Confirmed 2026-12-01.
- 2026-12-01, final review: the seed designs (seed-hardening.md, seed-scaling.md) stay uncommitted; the README gained the essentials (plant kinds, bait, hardening rules) — if wrong, the per-claim design reasoning lives only in local files. Confirmed 2026-12-01.

## Parking lot

- `plugins/flows/skills/evaluate/scripts/quotes.mjs`: a local `.html` document is saved with its tags, so a quote crossing a tag or entity still fails; strip tags and decode entities in normalise (Fix 2 residual). Follow-up (confirmed 2026-12-01).
- `plugins/flows/skills/evaluate/scripts/quotes.mjs`: a `__REQ-04__` line reports only `quote outside a requirement`, not the heading problem (`\breq` misses after `_`). Drop (confirmed 2026-12-01).
- `docs/audits/2026-12-01-review-evaluate-doc-vs-code.md`: 21 worth-doing findings not picked (13, 17, 19-21, 23, 29-43) are in the audit file. Follow-up (confirmed 2026-12-01).

## Deviations

- Task 3 Step 1 probe (2026-12-01, $0.06): under `--safe-mode` the `--plugin-dir` flows plugin is listed in `plugins` but none of its skills or agents load (only built-ins); installed plugins are listed too, also without skills. Plan says stop and ask; NEEDS_CONTEXT to the user.
- Task 4 (2026-12-01): plain and base both 15/15 on the first seed, so the seed was hardened once (design: seed-hardening.md; two blind verifiers 15/15 against the key; commit d55e3520). Incident while committing it: the pre-commit hook's GIT_DIR/GIT_INDEX_FILE reached the new state probe's git calls — fixture commits landed on this branch and `git init` set core.bare=true in the main checkout (~03:46-03:55). All repaired; the fixture build and tests now drop GIT_* (regression test added).
- Task 4 (2026-12-01): the scaled seed 3 (40 claims, about 4,300 lines) was saturated too: plain 39 of 40 in every run, its one false finding an arguable bait (B12). Stopped at the gate; the user chose the lean skill and a B12 rewording.

### Fix 4: the plain and base arm prompts still say "page" for the input

Status: decided 2026-12-01: (a) rename; done by the controller (prompts/plain.md, prompts/base.md, run.mjs placeholder `<document>`).

Fix 4 renamed the input to "document" and the appended `prompts/page-format.md` now says so, but `prompts/plain.md`
and `prompts/base.md` (not on the fix's Files list) still say "the page at `<page>`", and `run.mjs` substitutes
`<page>`. Options: (a) rename in both prompts and the placeholder, five words in two files (recommended: the arm
prompts already changed since round 4); (b) leave them.

Decide 2026-12-01: every deviation above confirmed as decided; the shortcut in quotes.mjs (`*`, `_`, backtick dropped) kept.

## Walkthrough

| goal                         | plan task  | file:line                                                                                           | test                                                                                   |
| ---------------------------- | ---------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| G1 route by kind             | 5          | `plugins/flows/skills/evaluate/SKILL.md:43-50`                                                      | check-repo build; lean arm routed in 3 of 3 runs (measurement.md)                      |
| G2 read, save, untrusted     | 5          | `plugins/flows/skills/evaluate/references/doc-vs-code.md:25-31`                                     | injection ignored in 3 of 3 lean runs; links not run (Not checked)                     |
| G3 list, quote check         | 1, 5       | `doc-vs-code.md:33-52`, `plugins/flows/skills/evaluate/scripts/quotes.mjs:41`                       | `plugins/flows/skills/evaluate/tests/quotes.test.mjs`; 70-76 quotes found per lean run |
| G4 ask above about 10        | 5          | `doc-vs-code.md:53-56`                                                                              | none: every measured run passed `check all` (Not checked)                              |
| G5 session checks each claim | 5          | `doc-vs-code.md:57-60`                                                                              | lean arm 40 of 40 x3, 0 agents                                                         |
| G6 page, rows, verdict rule  | 2, 5       | `plugins/flows/skills/evaluate/references/doc-evaluation-template.md:10-27`, `doc-vs-code.md:61-70` | `tools/evals/doc-vs-code/tests/grade.test.mjs`; verdictOk 3 of 3                       |
| G7 holds plain's score       | 2, 3, 4, 6 | `tools/evals/doc-vs-code/` (run.mjs, grade.mjs, seed), `tools/evals/doc-vs-code/measurement.md:78`  | `tools/evals/doc-vs-code/tests/*.test.mjs` (74+); keep rule yes                        |

## Review

Verdict: 10 to fix before merge (43 verified of 61 candidates, 5 dropped); 22 picked, all fixed and checked.
Audit: [2026-12-01-review-evaluate-doc-vs-code.md](../../audits/2026-12-01-review-evaluate-doc-vs-code.md).
Fixed (uncommitted): quotes.mjs heading and stray-quote errors, linear link regex, dead Found by parsing; the copy rule, slug characters, pasted-text folder, Not checked suffix on Holds, compaction and unopenable-link lines; input renamed to "document" (seed file, glossary, verdict form), Requirement state, `--arm lean`, run.mjs names, base-only checker requirement, four tests, README fixes.

## Learned

- AGENTS.md **Checks**: a line on the pre-commit hook's GIT_DIR/GIT_INDEX_FILE reaching code that runs git on a repo it creates (the Task 4 incident).
- docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md: the Task 3 isolation probe.
- Memory: model-passes-need-measured-payoff (second case: agent fan-out matched plain at about 8x cost); no-node-python-outside-nix (nix develop hung; store paths).

## Run verdict

- 2026-12-01: worked as a whole: yes; clean: yes.
