---
flow: feature
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# Teach skill: flow

## Request

Hey, could we maybe add a teach skill or something? So teach explains something while understand walks one through or something

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none (easy to reverse)
- Glossary: no new term; GLOSSARY.md Conductor entry gains /explain (at build)

## Gates

- Gate 1, spec approved: 2026-12-05. Reopened 2026-12-05: plan review renamed the command /teach → /explain and changed the repo route (ground-code), Phase 3 scope, the Sources/footer rule and the count bump; folded into spec.md, approved again 2026-12-06 (with Gate 2).
- Gate 2, plan approved: 2026-12-06, execution: native
- Gate 3, review-code report: 2026-12-06 (picks: all 1–9)

## Skipped

- pstack `interrogate`: offered by /review-code after native execution; the user skipped it (2026-12-06).
- rust checks: not run (no cargo on PATH; the change touches no Rust).

## Grounding

Read inline (small surface; no Explore agent needed).

- `/understand` (`plugins/flows/skills/understand/SKILL.md`): 4 phases, Map (pstack `how`) → Why (pstack `why`) →
  Lesson (mattpocock `teach`'s **Philosophy** only, learning style: the user writes the key 5–10 lines, Claude reviews)
  → Keep (domain-modeling into GLOSSARY.md, on a yes). No flow.md; record is a scratchpad file outside the repo. Uses
  steps `phases`, `host`, `run-rules`, `missing-piece`, `ground-code`.
- mattpocock `teach` is already vendored (`plugins/flows/packs/mattpocock-picks/skills/teach/`, synced by
  `tools/upstream-sync/src/adapters/mattpocock.ts:22`): a stateful, multi-session teaching workspace (MISSION.md,
  `lessons/*.html`, `reference/*.html`, learning-records). /understand overrides its workspace parts. Packs are read by
  path, never installed, so a conductor named `teach` wouldn't clash in the skill namespace, but would share a name.
- pstack `how` (`packs/pstack-picks/skills/how/SKILL.md`) already "explains" a codebase area: one Explore subagent
  writes an architecture explanation for a senior engineer. Codebase only.
- A new conductor touches: `plugins/flows/skills/<name>/SKILL.md` (prose + `[step:]` lines, ADR 0011), its `uses:`
  frontmatter (generates flows' `dependencies` and the README tree via `scripts/flows-uses.mjs`),
  `plugins/flows/README.md` table row, AGENTS.md's conductor list, `docs/components/flows.md`'s list, GLOSSARY.md's
  **Conductor** entry (names which conductors keep which record).
- Build: `npm run build:harnesses` composes steps; check-repo fails on stale generated parts, unknown steps, and
  Claude-only names in flows text (`harness-compiler lint`).
- Domain docs read: GLOSSARY.md (Conductor, flows terms), ADR 0011 (conductors composed from steps), 0015 (packs
  live inside flows).

## Prior art

[prior-art.md](prior-art.md). Source check: 25 confirmed, 2 partly supported, 0 not supported, 0 couldn't open; 3
inferred claims and 1 uncited claim corrected in the report. Four approaches: A inline insights (Claude Code's Explanatory and
Learning output styles), B one-shot explainer in chat (pstack `teach` layered on `how` and `why`, Copilot `/explain`),
C explainer as an HTML page (visual-explainer), D stateful tutor (mattpocock `teach`; where /understand sits).
pstack upstream ships a `teach` skill that we deliberately don't vendor: it is in `SKIPPED` in
`tools/upstream-sync/src/adapters/pstack.ts:43`, with no reason recorded there.

## Findings

## Options

### Approach

Picked: B, a new `/teach` conductor that finds sources first (repo via pstack how/why, library via Context7, else web
search and fetch), then explains by pstack `teach`'s rules in chat, citing what it read.

- A: vendor pstack `teach` as is behind a thin `/teach` (smallest that works). Rejected: explains code only, so a
  concept like "flux" would come from memory, unsourced.
- C: B plus a saved HTML page. Rejected for now: heavier per question, loses the go-deeper back-and-forth.
- Recommendation was B. The user's example: "what is flux", read once for a basic understanding.

### Grill (2026-12-05)

- Sync pstack `teach` at the pinned commit (`--ref 43fc4fd…`), not upstream HEAD (`a19705b`): the only change is the
  new skill; its text is the same at both (both fetched).
- (Superseded by plan review round 1.) Overrides on three pstack `teach` sentences: step 2 (how/why) only on the repo route; the image-generation tool only
  where the host has one; the Reply line's how/why threads only on the repo route.
- No ADR, no new glossary term. Small change: grill done inline, no user questions needed beyond Gate 1.

## Plan review

### Round 1 (2026-12-05): correctness (fable), fit (opus), simpler (sonnet), naming (sonnet)

Merged to 14 findings, none dropped. Measured by reviewers in scratch clones: the sync fails on the skill count; with
it fixed, only `skills/teach/` is added; all four override quotes pass; build check 7 rejects bare `how`/`why`;
`flows-uses.mjs` reformats `catalog.json` without changing its content; `claude -p` denies web-mcp and Context7
without allowed tools; `/flows:teach flux` via `--plugin-dir` asked which flux.

1. blocking — sync fails: `sources.ts:195` asserts 18 pstack skills (correctness, fit, simpler).
2. should-fix — Phase 3 follows the whole pstack file, whose intro and step 2 re-run how/why (simpler, fit).
3. should-fix — repo route hand-written instead of `[step: ground-code]`; bare how/why fails check 7 (fit, correctness).
4. should-fix — smoke runs: no allowed tools, missing no-source and web-search runs (correctness, fit).
5. should-fix — `plugin.json`/`catalog.json` listed but unchanged; flows-uses reformats catalog (correctness, fit).
6. should-fix — `/teach` makes three "teach"s; mattpocock's calls itself `/teach` (naming).
7. consider — "Not checked" footer vs Sources line (correctness, fit).
8. consider — `uses:` drops unslop (correctness).
9. consider — README intro and `docs/components/flows.md:67` go stale (fit).
10. consider — "Generate that picture…" sentences need a marker (fit).
11. consider — `/teach <thread>`: "thread" is a PR conversation; restarts the conductor (naming, simpler).
12. consider — route names web/other/repo inconsistent; phase "Pin" clashes with commit pin (naming).
13. consider — general-knowledge mark vs run-rules vocabulary; **Sources** vs glossary Source (naming).
14. consider — vendor pstack teach vs inline its rules (simpler); scan-skills before push (fit).

Decisions (user, 2026-12-05): name → `/explain` (finding 6, option B; the run folder keeps slug `teach`); all other
13 fixes applied as recommended (pstack `teach` stays vendored; findings 7–14 as listed in the chat).

Fix check (sonnet): 1, 2, 3, 5, 6 PASS; 4 FAIL (Context7 fallback had no step; repo-route "how runs once" not
observable). Edited: stream-json runs, tool names spelled out, Step 9 reads the built text. Re-check: (a)–(c) PASS,
(d) FAIL (run b didn't assert Context7 first; run a didn't assert meanings + recommendation). Edited again: run a and
b assertions, counts include Context7 calls. Finding 4 failed its check twice, so it goes to the user at Gate 2 with
both attempts, not checked a third time. Also folded in from the fix check: keep `why`'s confidence language on the
repo route; `[step: ground-code]` on its own line.

Fresh eyes: not run. The decisions changed names and wording, not the plan's shape (same two tasks, order, modules,
no new library).

## Tasks

Worktree `.claude/worktrees/explain`, branch `worktree-explain`, cut from `origin/main` 8e1aa423 (2026-12-06). Baseline `npm test`: repo and node passed, rust not run (no cargo on PATH; nothing Rust changes).

Task 1: base 8e1aa42374f8b15d2ad044ba19c00c5b0745fe68, untracked at start: docs/features/teach/_; files clean (4 files as listed; size 29 of ~30; adds: the vendored teach SKILL.md only). Sync exit 0, pack diff only `skills/teach/`, adapter tests 8/8.
Task 2: base 216c4373f4ad2f9fea69650d84dfdc18575ba0a6 (stash snapshot), untracked at start: docs/features/teach/_, plugins/flows/packs/pstack-picks/skills/teach/SKILL.md; files clean (6 files as listed; size 113 of ~100; adds: `plugins/flows/skills/explain/SKILL.md` only; plugin.json and catalog.json unchanged after formatting). `npm test` exit 0 (repo, node passed; rust not run, no cargo). Built text (Step 9) checked on both hosts. Skill scanner 2.3.2 via uvx: 0 critical/high/medium/low, 1 info each on explain (source and built) and pstack teach.
Task 2 smoke (Step 8, 2026-12-06, `claude -p --plugin-dir`, stream-json; streams in the session scratchpad `smoke/out/`): all five exit 0 and match. a `flux`: 0 calls, one question listing 4 meanings, recommends Flux CD. b Flux CD: Context7 resolve + 3 queries, 0 web fetches, Sources = fluxcd.io pages via Context7; 6 sentences tagged `(general knowledge)`. c magnetic flux: 1 web-mcp search (its passages fetch and archive the pages; the run then read the archived Wikipedia page), 0 separate fetches, Sources = OpenStax 13.1, OpenStax ch. 13 summary, Wikipedia. d compose pass (from the repo): 1 Explore, 0 web calls, Sources = `compose.ts`, `build.ts`, `docs/components/flows.md` lines, and it named the ADR as read by the Explore agent only. e no web tools: search and fetch denied, every sentence tagged, "Sources: none opened" with both refusals named.

## Rulings

- 2026-12-06, Task 1: the pstack count sits at `sources.ts:179` on the new base, not `:195` as the plan says; changed it there — the line moved, the value is the same — none.
- 2026-12-06, review-code: ran six lens agents instead of eight (security+risk in one opus agent, naming-domain+naming-pattern in one sonnet agent; naming-meaning skipped, no new source or test names) — few agents per run-rules, related lenses combined — a lens could miss what a dedicated agent finds.
- 2026-12-06, review-code: correctness ran the neutral ponytail brief, not the built-in code-review — the tree is uncommitted (adapter condition) — none.
- 2026-12-06, Fix 3: added an `overrides` marker for pstack `how`'s "Present the subagent's output." under the repo route — fix 3 changes that pack rule and AGENTS.md wants every such change quoted (the fix check spotted it) — a pstack sync that rewords the sentence fails `npm test` until the marker is updated.
- 2026-12-06, review: left ground-code's shared `why` wording ("the concern the work moves") and run e's few untagged sentences as they are — a shared step other conductors read; model adherence, the same before the fixes — a reader may see an untagged general-knowledge line.

## Parking lot

- `AGENTS.md`: one line listing where a new conductor must be added (its list, `docs/components/flows.md`, the flows README intro and row, GLOSSARY.md); only the README tree is checked. (review docs lens)

## Deviations

## Walkthrough

| goal                                                                 | plan task | file:line                                                                                                                                           | test                                      |
| -------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `/explain <topic>` exists, user-invoked, chat only                   | 2         | `plugins/flows/skills/explain/SKILL.md:1-6`                                                                                                         | npm test (compose, check 7, validate)     |
| Identify: one question for an ambiguous topic                        | 2         | `plugins/flows/skills/explain/SKILL.md:38-45`                                                                                                       | smoke a                                   |
| Ground: repo route through ground-code                               | 2         | `plugins/flows/skills/explain/SKILL.md:54-57`                                                                                                       | smoke d                                   |
| Ground: library route through Context7, fallback web fetch           | 2         | `plugins/flows/skills/explain/SKILL.md:59-60`                                                                                                       | smoke b; built text (Step 9)              |
| Ground: search route, official sources first                         | 2         | `plugins/flows/skills/explain/SKILL.md:62-64`                                                                                                       | smoke c                                   |
| No source: says so, tags general knowledge                           | 2         | `plugins/flows/skills/explain/SKILL.md:66-67`, `:25-26`                                                                                             | smoke e                                   |
| Explain by pstack teach steps 1, 3–5, style, Reply; no how/why rerun | 1, 2      | `plugins/flows/skills/explain/SKILL.md:73-84`                                                                                                       | npm test (overrides); smoke d (1 Explore) |
| Sources line last, no footer; offers more or /understand             | 2         | `plugins/flows/skills/explain/SKILL.md:27`, `:86-90`                                                                                                | smoke a–e                                 |
| pstack teach vendored at the pinned commit                           | 1         | `plugins/flows/packs/pstack-picks/skills/teach/SKILL.md`, `tools/upstream-sync/src/adapters/pstack.ts:13`, `tools/upstream-sync/src/sources.ts:179` | pstack.test.mjs 8/8; sync exit 0          |
| Docs list /explain                                                   | 2         | `AGENTS.md:24`, `docs/components/flows.md:6`, `GLOSSARY.md:120`, `plugins/flows/README.md:5,11`, `plugins/flows/skills/understand/SKILL.md:3`       | npm test (generated README tree)          |

## Review

Verdict: ready (0 to fix before merge). Audit: [docs/audits/2026-12-06-review-explain.md](../../audits/2026-12-06-review-explain.md). 9 findings (all worth doing), all picked (Gate 3) and fixed; fix check 1–9 PASS; 5 candidates settled by recorded decisions. Final run: `npm test` exit 0 and prettier clean, on 8e1aa423 plus the uncommitted tree.

## Learned

- `docs/components/flows.md` **Trying a conductor**: run a built conductor end to end with `claude -p --plugin-dir`,
  allowed MCP tools named and stream-json, so tool calls can be counted (the plan review needed two rounds to get
  this right; it was written down nowhere).
- Memory `no-pipx-use-uvx`: uvx can be off PATH outside `nix develop`; prepend a `/nix/store` uv.

## Run verdict

Decide (2026-12-06): Checks `npm test` exit 0 after /learn (repo, node; rust not run), typecheck exit 0, skill
scanner 0 high/critical; review 9/9 fixed, fix check PASS; decisions a–e (the five Rulings) and f (Parking lot →
follow-up) put to the user. Skipped: interrogate (user), rust checks (no cargo).

Verdict (user, 2026-12-06): approved; a–f stand (f a follow-up); two commits.
