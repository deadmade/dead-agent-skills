---
flow: feature
phase: finish
now: Waiting for you: pick how the branch ends.
---

# Conductor repairs (agent-review out of the bundle, pstack dangling names, /fix premise trial, late claim votes): flow

## Request

> Part C of the approved research report docs/features/conductor-rework/research.md. Use the slug `conductor-repairs`.
>
> Scope:
>
> 1. Rec 7: drop agent-review from the dead-skills bundle, and rules.md stops suggesting it. It ran once in about
>    2,900 transcripts, and the nudge was taken 0 of about 16 times. Decide in brainstorming whether it becomes opt-in
>    or is removed.
> 2. Rec 8 (pstack 3C): keep the six vendored principles, repair the dangling principle names in the sync's transform
>    (not by hand), and adapt the sync when upstream PR 1335 lands.
> 3. The research run's do-now Parking-lot line: trial pstack `principle-attack-the-premise` in /fix after two failed
>    fixes, with a measurement first (E22 is unverified).
> 4. The research run's do-now Parking-lot line: decide whether rows added during grilling get a claim vote in
>    /research-feature (today `references/claim-vote.md:42`: late rows read `not voted`).
>
> Out of scope, running in parallel threads from the same base:
>
> - A `design-feature` (the /build-feature rename, write-spec, the gate page).
> - B `evaluate-doc-vs-code`.
>
> Prior art: the research report and its linked reports (prior-art-principles.md, round3-review-skills.md) are the
> prior art. Skip the prior-art agent.
>
> Grounding: reuse the research run's flow.md Grounding, plus the extra grounding (2026-12-01) in
> /home/deadmade/projects/dead-claude-skills/.claude/worktrees/conductor-rework/docs/features/conductor-rework-split/flow.md
> (sections "pstack dangling names", "agent-review in the bundle" and "/fix and the claim vote"; that file is untracked
> in the other worktree, so read it by that absolute path). Run only what those don't cover.
>
> Findings to settle:
>
> - agent-review is the bundle's only dependency. With none left, the Claude target omits `dependencies`, while the
>   installer reads `bundle.dependencies` as a required array: probably a TypeError (inferred, not run).
> - About 14 dangling names at our pin `6b03002`, fewer at upstream main `eb55343`, and nothing checks that a named
>   principle is vendored.
> - No eval harness exists for flows, so the /fix trial's measurement needs a plan.
>
> This may size as several small changes: say so in brainstorming. Coordination: A rewords research-feature's and
> fix's mentions of /build-feature, so keep your edits there focused.

## Artifacts

- Prior art: [research.md](../conductor-rework/research.md) (approved 2026-12-01; its run:
  [flow.md](../conductor-rework/flow.md)), with [prior-art-principles.md](../conductor-rework/prior-art-principles.md)
  and [round3-review-skills.md](../conductor-rework/round3-review-skills.md)

- Spec: [spec.md](spec.md) (written 2026-12-01; spike result in)
- Spike result: [eval/RESULTS.md](eval/RESULTS.md) (not adopted: A 96.7%, B 100%, bar asked +25 points)
- Recon: [recon-sync.md](recon-sync.md), [recon-pr1335.md](recon-pr1335.md), [recon-e22-a.md](recon-e22-a.md), [recon-e22-b.md](recon-e22-b.md), [recon-fix-trial.md](recon-fix-trial.md), scripts in `recon-scripts/`
- Spike (throwaway): `eval/` (the attack-the-premise A/B suite)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec approved: 2026-12-01. Reopened 2026-12-01: plan review R4 moved the bundle-dependencies seam to core/plugins.ts and R1 widened the survivor check; approved again 2026-12-01 (the user's plan-review answers)
- Gate 2, plan approved: 2026-12-01, execution: subagent-driven
- Gate 3, review-code: report: 2026-12-01 (Picks: all)
- Gate 4, decisions a-r and Skipped rows: 2026-12-01 (all confirmed; parking lot all follow-up; shortcut kept)

## Skipped

- python and rust checks (`npm test`'s python and rust groups): NOT RUN, uv and cargo not on PATH; the branch touches no Python or Rust. Accepted 2026-12-01.
- `/review-code`'s pstack `interrogate`: not offered, execution was subagent-driven with per-task reviews. Accepted 2026-12-01.
- Prior-art agent and its source check: the approved research report is the prior art (each of its reports has its
  own source check), at the user's request. Accepted 2026-12-01.
- pstack `how` and serena's symbol lookup: not run; the gaps were a handful of files, CI logs and one CLI, checked
  inline by the main session. Accepted 2026-12-01.

## Grounding

Reuses the research run's [Grounding](../conductor-rework/flow.md#grounding) and the split run's extra grounding
(2026-12-01, `/home/deadmade/projects/dead-claude-skills/.claude/worktrees/conductor-rework/docs/features/conductor-rework-split/flow.md`,
sections "pstack dangling names", "agent-review in the bundle", "/fix and the claim vote"). Added below: only what
those don't cover, checked inline by the main session on 2026-12-01.

**Installer with no bundle dependencies** (_verified_ by reading; the crash is _inferred_, not run). `install.ts:150`
types the bundle's manifest as `{ dependencies: string[] }`; `install.ts:151` calls `optIns(manifest, bundle)` →
`bundleIds` (`core/plugins.ts:45`) → `bundle.dependencies.map`, so the installer throws before its first screen when
the built manifest has no `dependencies` (the Claude target drops an empty list, `claude-code.ts:52`). Also
`install.ts:241` (`bundle.dependencies.length`). `core/plugins.test.ts:63` asserts `agent-review@…` is a bundle id.
Demoting is handled: an ex-dependency still marked `auto` is reinstalled when picked (`install.ts:281-284`); unpicked,
it is uninstalled with the other unselected opt-ins (`install.ts:276-279`). Removing it entirely retires it through
`retiredPlugins` (`plugins.ts:82-83`).

**agent-review's footprint.** Catalog entry `plugins/catalog.json:111-117` (Claude only); the sync source
`tools/upstream-sync/src/sources.ts:307-320` and adapter `adapters/agent-review.ts` (+ test); `treefmt.toml:22-24`;
`lint-allowlist.json:15-16`; THIRD_PARTY.md:146-150; README.md:54; AGENTS.md:46,85; `plugins/default/README.md:9`;
the bundle's `description` in `plugins/default/plugin.json:2`; the nudge `plugins/default/rules.md:6` ("When a
conclusion will drive a consequential decision or leave this session … suggest `/agent-review` (Level 3)").

**pstack: the sync is broken, so the pin is stuck** (_measured_: CI logs). The weekly `sync (pstack-picks)` job
fails: 2026-11-23 on 7 Cursor-isms surviving the rewrite (`arena:19,30` model panels, `how:17` subagent config,
`no-comments:21` poteto-mode, `recall:21,22` and `show-me-your-work:69` subagent wording), 2026-11-30 additionally on
a new upstream skill `reframe` in neither `SKILLS` nor `SKIPPED`. Issue #167 "Sync pstack-picks failing" is open. Our
pin is `6b03002` (last sync #152); upstream main is `eb55343` (2026-11-30). PR 1335 is still open (_verified_ 2026-12-01,
last updated 2026-11-24).

**pstack dangling names at our pin** (_measured_: grep of `plugins/flows/packs/pstack-picks/skills`): 12 names on 13
lines in 8 files: encode-lessons-in-structure (`architect/references/runner-prompt.md:14`,
`principle-type-system-discipline:15`, `show-me-your-work:55`), fix-root-causes (`architect:59`, `no-comments:24`),
laziness-protocol (`runner-prompt.md:18`, `arena:36` "the Laziness Protocol"), minimize-reader-load
(`runner-prompt.md:18`), exhaust-the-design-space (`architect:35`), foundational-thinking and
outcome-oriented-execution (`architect:49`), subtract-before-you-add (`architect:76`), prove-it-works (`arena:46`),
typescript-best-practices (`principle-type-system-discipline:11`), automate-me and session-pickup (`recall:19`). The
adapter's `SKILL_NOTE` (`pstack.ts:150`) tells the reader every named principle is a sibling in this plugin, which is
false for these. Its `GUARD` (`pstack.ts:74-75`) is the existing shape for a post-rewrite check.

**/fix's stop.** "The second failed proof stops instead and goes to the user with both attempts"
(`fix/SKILL.md:133-135`): the place for "after two failed fixes". `principle-attack-the-premise` is in `SKIPPED`
(`pstack.ts:47`); vendoring it changes the count check (`sources.ts:212`). How often that stop fires (_measured_,
grep of every `flow: fix` flow.md in the checkout and its worktrees): 11 distinct /fix runs, none with a reopened cause
gate or a second failed proof. /fix runs called inline by other conductors write into their caller's flow.md and are
not in this count.

**Claim vote.** `references/claim-vote.md:42-43`: "There is one round of votes: a row an option picks up later reads
`not voted`." Phase 3 runs it once, before grilling (`research-feature/SKILL.md:90`). In the research run, E25-E36
(grilling's rows) were source-checked or measured, not voted; E34 (agent-review usage, which rec 7 rests on) was
corrected by its source check.

**An eval harness exists** (_measured_: `claude plugin eval --help`, Claude Code 2.1.332): `case.yaml` or
`prompt.md` + `graders/*.md` under a plugin's `evals/`, `--runs`, a no-plugin baseline arm (`--ablation with-without`),
LLM graders (default haiku), `--scaffold` scripts, `--max-cost-usd`, and `init` to author a suite. It compares plugin vs
no plugin, not two variants of one plugin; two variants would be two plugin directories run on the same cases
(_inferred_). Only rust-skills and csharp-skills ship `evals/` today.

**Recon workflow (2026-12-01, 5 agents; reports in this folder, scripts in `recon-scripts/`).**

- [recon-sync.md](recon-sync.md) (_measured_ in a throwaway worktree, since removed): with `reframe` in `SKIPPED`, the
  sync at `eb55343` fails only on GUARD, 7 lines; five new REWRITES rules clear all 7 (`tryrules.ts`). With the GUARD
  made non-fatal, apply, the 18-skill count, check-repo and the 58 upstream-sync tests pass. Upstream deleted the
  `references/` of architect, how and why (34 files, +101/−1283); nothing here reads them by path. Behaviour losses:
  how names no model for its subagent; recall no longer hands off to why. Upstream added an agent `poteto-agent.md`,
  which the adapter never reports (it checks new skills only). Upstream ships `pstack/docs/harness/claude-code.md`, a
  Cursor-to-Claude mapping. Many old REWRITES rules match nothing at `eb55343`.
- Dangling names at `eb55343`: laziness-protocol (`arena:36`), prove-it-works (`arena:46`), fix-root-causes
  (`no-comments:24`), typescript-best-practices (`principle-type-system-discipline:17`), session-pickup and
  automate-me (`recall:19`), encode-lessons-in-structure (`show-me-your-work:55`), plus poteto-mode on 4 lines that
  the GUARD rule removes. All architect hits are gone upstream.
- [recon-pr1335.md](recon-pr1335.md): PR 1335 open, no activity since 2026-11-24, 0 reviews, external author, 1 ahead /
  15 behind main; external pstack PRs are often closed unmerged (_measured_). It moves all 24 principles to
  `pstack/skills/poteto-mode/references/principle-<n>/SKILL.md` with frontmatter kept; siblings link them by relative
  path; our six are byte-identical. It would break the sparse paths, the existence check, the GUARD (`poteto-mode`
  in links) and new-principle reporting. Smallest change that works before and after (~8 lines): read a principle
  from either place, vendor flat, one rewrite of `../poteto-mode/references/principle-x/` links to `../principle-x/`;
  testable now with `--ref 13175d0b…`.
- [recon-e22-a.md](recon-e22-a.md), [recon-e22-b.md](recon-e22-b.md) (opus, sonnet, independent): both read "29" as
  the no-principle score: attack-the-premise beat no principle by 6 (new text) to 8 (old text) points on an
  unstated maximum (42 or 48 inferred), 6 runs per case per arm, no variance given, cases unpublished. E22 as worded
  ("by 29 points") is wrong; the gap is 6-8.
- [recon-fix-trial.md](recon-fix-trial.md): `claude plugin eval` can't run a full /fix (its gates' AskUserQuestion is
  denied under `dontAsk`, _verified_ from docs, not run) and has no two-variant mode. Cheapest credible design (D1): an
  evidence-reading A/B, 6 premise-wrong + 3 control cases, 2 arms × 5 runs = 90 short runs, about $10-35 (_inferred_),
  graded mostly by regex on the named cause; pass bar +25 points on premise-wrong cases, controls drop ≤10. Eval files
  in `docs/features/conductor-repairs/eval/` (a `plugins/` path would cut a release).

**Domain docs.** No GLOSSARY.md. ADRs: 0005 (agent limits and models), 0010 (release-only distributions), 0011
(conductors from steps), 0015 (packs inside flows). Next free ADR number is 0018.

## Prior art

The research report, [research.md](../conductor-rework/research.md): rec 7 (drop agent-review from the bundle and
rules.md, E34), rec 8 / pick 3C (keep six principles, repair dangling names, adapt to PR 1335; E19, E20, E23, E24),
and the Parking-lot trial of attack-the-premise in /fix (E22, unverified: the gap is 6-8 or 29 points).

## Findings

## Options

### pstack: unbreak the sync in this run

Picked: yes, item 2 includes getting the pstack sync working again (closes #167, syncs to current upstream), so the
dangling-name rewrites are written against the upstream text the sync brings in (the user, 2026-12-01).

- Include it (recommended: the rewrite rules can't be tested until the sync runs; one more task).
- Only add the rewrite rules and a "named principle must be vendored" check; leave #167 to its own /fix run.

### agent-review: opt-in or removed

Picked: removed entirely (plugin folder, catalog entry, sync source and adapter with its test, treefmt and lint
allowlist entries, THIRD_PARTY/README/AGENTS lines); the installer retires installed copies through `retiredPlugins`,
and it gets a guard for a bundle with no dependencies (the user, 2026-12-01).

- Opt-in (recommended: smallest change, keeps the one tool that found real bugs, thread B could read its patterns).
- Remove it (picked).

### Claim vote for rows added during grilling

Picked: a second vote round before the report's gate, on the rows added since the first round that a pick names,
skipping rows measured in this repo (the user, 2026-12-01).

- Second round (recommended: two more agents per run, only when grilling added rows; closes the research run's gap).
- Vote each row as grilling adds it (about six agents for a three-round grill).
- Keep one round; the report lists each pick that rests on a `not voted` row.

### /fix: the attack-the-premise trial

Picked: run the A/B now (design D1 in [recon-fix-trial.md](recon-fix-trial.md): 9 cases, 2 arms × 5 runs, files in
this folder's `eval/`), and change /fix's stop only if the pass bar holds (the user, 2026-12-01).

- Defer it (recommended: the stop fired 0 of 11 runs; E22's gain is 6-8 points, not 29).
- Run the A/B now (picked).
- Drop it.

Spike (throwaway, 2026-12-01): suite `eval/` built by a 12-agent workflow (3 opus authors, 3 fable reviewers, 3 opus fixers, sonnet assembler, fable suite review, sonnet 2-run dry run: loads and grades, $0.10). Before the run, at the user's pick: bar 3 judged on the `kept` pass rate instead of the control score, and an `evidence` judge reported beside bar 1 (not a bar). My calls before the run, none seen results: neutral arm suffixes `-a`/`-b` and tags (the first build put "premise" in arm B's path), `max_turns` 30 instead of 15 (arm B reads more), the model pinned as `claude-opus-5-5`, cost ceiling $50 instead of $40.

### Approaches (2026-12-01)

Picked: agent-review removed with the installer defaulting `dependencies` at its manifest read; the pstack sync
unbroken (`reframe` skipped, the 5 tested rules, dead rules deleted); dangling names by one generic rewrite of
SKIPPED names plus a check that fails the sync when one survives; no PR 1335 code until it lands; the A/B as a
throwaway spike before Gate 1; a second claim-vote round in `claim-vote.md` (the user, 2026-12-01).

- Dangling names: generic rewrite + check (picked, recommended); a rule per sentence + check; check only (smallest).
- PR 1335: wait (picked, recommended); adapt now (~8 lines, both layouts).
- A/B timing: spike before Gate 1 (picked, recommended); conditional plan tasks.
- Bundle dependencies seam: installer default at the read (recommended, one line); compiler always emits `[]`
  (changes every built manifest).

### Grill round 1 (2026-12-01)

Picked: all ten recommendations (the user, "yes to all"): spike result not adopted, kept as a paragraph in
`docs/components/flows.md`; installer default at `install.ts:150` with a core test for an empty list; no code for
marketplace-only installs; the survivor check matches names only in skill-reference forms and principles in title form;
dead rewrite rules deleted, no rule-must-match check; new upstream agents to the Parking lot; second vote round rules (a
failed row sends its pick back to grilling once, no third round); sync output committed in this branch with the scanner
run through uvx; no ADR, no glossary; research-feature gets one line, fix/SKILL.md nothing. Folded into spec.md.

## Plan review

### Plan review round 1 (2026-12-01)

Four reviewers (Correctness on opus, Fit on fable with pstack `blast-radius`, Simpler on sonnet with ponytail-review,
Naming on sonnet); raw reports in the workflow output (run `wf_edb790ad-c86`). No blocking findings; nothing dropped. The
main session checked R2, R4, R6 and R7 against the code (`options.test.ts:9`, `THIRD_PARTY.md:154-155`, GLOSSARY.md:44-49,
upstream `ls-tree` at eb55343: `session-pickup` is `pstack/skills/poteto-mode/playbooks/session-pickup.md`).

Should-fix:

- R1 (Correctness 2, Simpler F1, Correctness 5, Fit 6): the survivor check uses the rewrite's own forms, so it can only
  catch the rewrite's own output; new upstream phrasing (`/reframe`, unbolded `prove-it-works`) ships dangling. The title
  form also catches plain phrases ("the experience first"), and single-word names in bold are rewritten silently.
- R2 (Correctness 1): `session-pickup` is a poteto-mode playbook, not in `SKIPPED`; the SKIPPED-driven rewrite never sees
  recall:19's "`session-pickup` playbook", and Task 3's test can't pass.
- R3 (Correctness 3, Fit 2, Simpler F4, Correctness 4, Naming 8): Task 3's tests contradict each other (`poteto-mode` is
  in `GUARD`; `ketchup-video` must survive; deleted poteto-mode sentences don't contain `not vendored`); the idempotence
  test and Task 1's retire test pass before the change.
- R4 (Fit 1, Simpler F2): `core/options.test.ts:9` reads the bundle unguarded too; and no test fails if `install.ts:150`
  loses its default (`readJson` returns `any`).
- R5 (Correctness 7, Fit 3): research-feature `SKILL.md:102` is the `<!-- runs: -->` marker the phase table reads; Task 5
  must update it and insert after it.
- R6 (Fit 4): THIRD_PARTY.md:154-155 credits agent-review for the self-audit lines in rules.md and review steps that stay.
- R7 (Naming 1, Fit 5, Naming 7): GLOSSARY.md "Bundle"/"Default plugin" and AGENTS.md:13,20 define the bundle by its
  dependencies; the installer would print "dead-skills + 0, always installed".
- R8 (Naming 2): `plugins.test.ts:61`'s title says it tests bare-name resolution; it no longer will.
- R9 (Naming 3): the slug names conductors; three of four repairs aren't conductor changes.

Consider: catalog.json comma at line 110 and sources.ts entry opening at 306 (Correctness 6, Fit 8); unquoted test
glob and Task 2's count assuming Task 1 (Fit 8); #167 closes only on a green weekly run, and the sync runs without
`--ref` (Fit 7); dead `CURSOR_PANEL`, `re` and `\bthe Task tool\b`, and the "unless rulehits shows" clause (Simpler F3,
Correctness); the spec gives no reason removal beat opt-in (Simpler F5); the second round has no measured payoff (Simpler
F6); claim-vote wording "no vote result", "second vote", "a pick" (Naming 4); `dangling`'s `name` field means two
strings (Naming 5); "thread A" undefined in the plan (Naming 6).

Decisions (the user, 2026-12-01): R4 default in core (spec seam line rewritten; Gate 1 reopened for it); R1-R3 wider
check (spec "Dangling names" rewritten; Gate 1 reopened for it); R6-R7 apply all; the rest apply all. Changed: Task 1
(default in `core/plugins.ts`, `options.test.ts`, retire case in the existing test, renamed test, GLOSSARY.md, AGENTS.md
:13,20, THIRD_PARTY credit, core line without a count, citation slips), Task 2 (dead `\bthe Task tool\b`,
`CURSOR_PANEL`, `re`; no rulehits conditional; quoted glob), Task 3 (form table, `danglingNames` → `{ line, skipped }`,
`session-pickup` in `SKIPPED`, tests fixed, idempotence test dropped), Task 4 ("Closes #167" in the PR body), Task 5
(`runs:` marker, round-two wording), Global Constraints ("the design-feature run", titles say what changed), Review
Focus. Spec: Approaches records removal as the user's pick. Fresh eyes not run: no task order, module or library changed.

Fix check (one fresh opus agent, run `wf_7ee617a1-3eb`): R1-R9 PASS, each with the plan line it read; R1-R3 checked by a
prototype of the form table over eb55343 (6 lines flagged before the rewrite, 0 after, no GUARD hit). Consider items
PASS except round two's payoff and Naming 4 in the spec; it also found 8 new slips (Task 3 Does overclaimed, the
reason for deleting `\bthe Task tool\b`, an assertion the test couldn't compute, resume re-voting re-grill rows, three
wording slips, a stale installer fixture). Fixed in plan and spec: re-grill rows read `not voted (after round two)`,
round two records its counts, seam line reads "a vote in round two" in both; the `view.test.ts` fixture left as is
(it still passes).

## Tasks

Baseline (2026-12-01, before any change): `npm test` exit 0 — repo passed, node passed, mods passed; python and rust NOT RUN (no uv, no cargo on PATH; this run touches neither).

- Task 1: base 74e5f758a3f200b8a35415d903780f5454a78349 (untracked at start: docs/features/conductor-repairs/ only) — files clean (after the decided deviation), size 612 of ~600, adds clean; review: approved, 3 minor parked
- Task 2: base aa8097a2ffc7cced61260e131f9104efe4e9e8b8 (git stash create) — files clean, size 98 of ~110, adds clean; review: approved (rules re-run over upstream: only the 5 intended files change, 0 GUARD survivors), 2 minor
- Task 3: base cb5de4cd8ab446d352c10d2c8b863f3bb7a86856 (git stash create) — files clean, size 150 of ~130, adds clean; review: needs fixes (Important: "skills"/"skill's"/"playbooks" glued onto the rewrite), fix round 1 addressed it; 10 minor deferred to the final review
- Task 4: base d56fabeccc28c93038fd6e64b3b64514a3da7121 (git stash create) — files clean (pack only), size 1390 of ~1400, adds clean; synced to 43fc4fd (upstream moved past eb55343, no adapter change); scanner 0 high/critical (nix-store uvx); npm test exit 0; review: approved, 5 minor (no-comments:24 wording worth fixing)
- Task 5: base 78cbd47786eea109c75caf5819d1010a1fe6afb9 (git stash create) — files clean, size 23 of ~16, adds clean; review: needs fixes (Important: resume could re-vote repository rows and re-grill rows), fix round 1 addressed it; minors deferred
- Task 6: base a172d041774740b689d96657ade6089df9feb9e7 (git stash create); done 2026-12-01, 13 lines of ~8, review clean after 1 fix round
- Final review (whole branch, opus): with fixes, I1 + I2 (I2 a decided deviation) + 5 cheap minors fixed in one wave (pack re-synced at 43fc4fd); scoped re-review clean, 2 minor residuals ruled. npm test exit 0 after the wave; skill scans 0 high/critical (plugins 187, flows conductors 12).
- Fix 1-17 (review-code, Gate 3: all): base fbc5937265e544ed3d1eb91b1b7fe93d35bd707e (git stash create), untracked at start in docs/features/conductor-repairs/review/fix-untracked.txt

## Rulings

- 2026-12-01, pre-flight: build without commits; each task's base is `git stash create` (or HEAD) and its review
  package comes from `recon-scripts/wt-review-package.sh` — the plan's Global Constraints forbid commits during the
  build — a reviewer could miss a file the script leaves out (only docs/features/ is excluded). Confirmed 2026-12-01.
- 2026-12-01, Task 3: the review package missed the untracked `pstack.test.mjs` (created by Task 2); appended in full,
  and fix rounds snapshot it beside the stash base — the stash base holds tracked files only — a later untracked file
  could slip the same way (none did). Confirmed 2026-12-01.
- 2026-12-01, Task 6: fixed the review's four prose findings in the main session, not with a fix subagent — 13 lines of
  prose, and the reviewer re-checked them — a fresh implementer might have worded the definitions differently. Confirmed 2026-12-01.
- 2026-12-01, final review: the fix wave also took the cheap Minors M4, M5, M6, M8 and M10; M1-M3, M7, M9, M11 and the
  other deferred minors stay parked per the final review's triage (29 rows; only the no-comments splice was Important) —
  they are one-liners with no upstream instance today — a parked one (M1's boundary, M9's re-grill rows) can surface in
  a later sync or research run. Confirmed 2026-12-01.
- 2026-12-01, final re-review: changed the `SKIPPED` length guard in `pstack.test.mjs` to `>= 10` myself instead of a
  second fix wave — one token, the reviewer's own suggestion — a parse keeping fewer than 10 entries still passes. Confirmed 2026-12-01.
- 2026-12-01, final re-review: `show-me-your-work/SKILL.md:55`'s nested parentheses stay — the rewrite sits inside
  upstream's own parentheses and reads correctly — a reader may stumble on it. Confirmed 2026-12-01.
- 2026-12-01, Fix 16 (review-code): reworded the fix myself after the fixer's version (the cell becomes `not voted` alone) dropped the row's Phase 2 verdict, which Tally counts as a vote — `not voted` now goes at the end of the cell, and round two and resume match a cell ending in it — if wrong, a resumed run could misread a cell; the fix check walked Tally, Apply and resume and passed it. Confirmed 2026-12-01.
- 2026-12-01, Fix 15 (review-code): restored one copy of the upstream `typescript-best-practices` sentence in `NAMED` (the fixer dropped both) — the fix check found the coverage gap — none known. Confirmed 2026-12-01.

## Parking lot

- `tools/upstream-sync/src/adapters/pstack.ts`: the sync reports new upstream skills but not new agents (upstream added
  `pstack/agents/poteto-agent.md`, never reported). Pick: follow-up (2026-12-01).
- `tools/upstream-sync/src/adapters/pstack.ts`: upstream ships `pstack/docs/harness/claude-code.md`, a Cursor-to-Claude
  mapping that might replace some REWRITES (recon-sync.md §c). Pick: follow-up (2026-12-01).
- `GLOSSARY.md:53`: "Shared plugin" (flows depends on and the bundle doesn't) is now trivially true; reword or merge (Task 1 review, minor). Pick: follow-up (2026-12-01).
- `tools/installer/ui/view.test.ts:38,141`: fixture still reads "dead-skills + 7, always installed" (Task 1 review, minor). Pick: follow-up (2026-12-01).
- `plugins/flows/skills/research-feature/references/claim-vote.md`: round two has no measured payoff yet (plan review
  F6); on the next 3 research runs, count the rows round two changed, and drop it if none. Pick: follow-up (2026-12-01).
- `plugins/flows/skills/research-feature/references/claim-vote.md:48,22`: a skipped row "stays `not voted`" means only the suffix for a row with a verdict, and Tally's "reads `source check: corrected`" matches `source check: corrected, not voted` only by intent (review fix check, minor). Pick: follow-up (2026-12-01).

- `plugins/flows/skills/build-feature/SKILL.md` (Execute) with superpowers `subagent-driven-development`: a plan that forbids commits during the build leaves SDD's `review-package` (a commit range) with nothing to read; this run wrote `recon-scripts/wt-review-package.sh` (working tree since a `git stash create` base, new untracked files whole) and still missed an untracked test file once (Task 3 ruling). Ship it with flows, or have the conductor say how a no-commit build makes its review packages (/learn, skill). Pick: follow-up (2026-12-01).

## Deviations

### Task 1 breaks two count tests outside its Files list

Status: decided 2026-12-01: add both files to Task 1 and change the four numbers. Confirmed at Decide 2026-12-01.

Then: Task 1's implementer (Steps 1-5 done, Step 6 run) reports `npm test` 600/606 node tests; the two failing
files count catalog entries and sync sources: `tools/installer/core/catalog.test.ts:10` (16 → 15), `:29` (15 → 14),
`tools/upstream-sync/src/application.test.mjs:53` (sources 15 → 14), `:54` (adapters 11 → 10). Why the plan doesn't
hold: Task 1's Files list missed both files (the plan review grepped for agent-review, not for counts). Options: (a) add
both files to Task 1 and change the four numbers (recommended: the change breaks them, and the brief says finish every
test the change breaks); (b) make the counts derive from the data instead (more change, not asked for).

### The pstack re-sync leaves two flows sentences describing the old `why`

Status: decided 2026-12-01: fix both in the final fix wave. Confirmed at Decide 2026-12-01.

Then: the final whole-branch review (I2) found that Task 4's sync cut pstack `why` from a 98-line investigation to one
paragraph, while `plugins/flows/steps/ground-code.toml:20` still rations it as "pstack's full investigation" and
`plugins/flows/skills/understand/SKILL.md:56` names its gone "code anchor". Why the plan doesn't hold: no task's Files
list has either file (the plan was written against eb55343, before `why` shrank upstream). Options: (a) fix both
sentences (recommended: they steer every grounding conductor); (b) park them as a follow-up.

## Walkthrough

| goal                                                                    | plan task                    | file:line                                                                                                                                                                    | test                                                                                                                                                                  |
| ----------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. agent-review gone; bundle without dependencies; installer retires it | Task 1                       | `plugins/default/plugin.json` (no `dependencies`), `tools/installer/core/plugins.ts:46-53`, `plugins/catalog.json`, `tools/upstream-sync/src/sources.ts`                     | `tools/installer/core/plugins.test.ts:61` (bundle alone), `:110` (retired agent-review), `core/catalog.test.ts:10,29`, `upstream-sync/src/application.test.mjs:53-54` |
| 2. pstack sync works at current upstream; #167                          | Tasks 2, 4                   | `tools/upstream-sync/src/adapters/pstack.ts:73` (`reframe` skipped), `:119` (`GUARD`), `:123+` (rules); pack synced to 43fc4fd (`plugins/flows/packs/pstack-picks/UPSTREAM`) | `tools/upstream-sync/src/adapters/pstack.test.mjs:38`; the real sync run (Task 4, re-run in the fix wave)                                                             |
| 3. No vendored pstack file names an unshipped skill as present          | Task 3 (+ final fix I1)      | `pstack.ts:99` (`SKIPPED_MENTION`), `:112` (`danglingNames`), `:184` (replacement), `:257` (run check); `docs/components/packs.md`                                           | `pstack.test.mjs:59,73,77,111,125,132`                                                                                                                                |
| 4. attack-the-premise answered with data (not adopted)                  | Task 6 (spike before Gate 1) | `docs/components/flows.md:22` (`## /fix`), `pstack.ts:47` (stays in `SKIPPED`)                                                                                               | none (prose); the spike's 90 runs are the evidence                                                                                                                    |
| 5. Rows added during grilling get a claim vote                          | Task 5                       | `plugins/flows/skills/research-feature/references/claim-vote.md:42` (`## Round two`), `research-feature/SKILL.md:102,104`                                                    | none (conductor prose; `npm test` builds and lints it)                                                                                                                |
| (deviation) stale `why` wording after the re-sync                       | final fix I2                 | `plugins/flows/steps/ground-code.toml:19-20`, `plugins/flows/skills/understand/SKILL.md:55-56`                                                                               | `harness-compiler lint`; `npm test`                                                                                                                                   |

No goal without code, no code without a goal: the I2 row is the decided deviation above.

## Review

- /review-code branch (inline, 2026-12-01): Verdict "8 to fix before merge" (all naming; no correctness or security bug); audit `docs/audits/2026-12-01-review-conductor-repairs.md`; Gate 3 picks: all 17; all 17 fixed, fix check PASS on each (two coordinator rulings: Fix 15, Fix 16).

## Learned

- `docs/components/packs.md` (The quote check): text describing a pack skill without quoting it goes stale on a sync; grep flows for each rewritten skill (the `why` drift, final review I2).
- Parking lot: a no-commit build has no review-package for SDD (`recon-scripts/wt-review-package.sh`), a conductor fix.

## Run verdict

- 2026-12-01: worked as a whole: yes; clean: yes (the user, at Decide).
