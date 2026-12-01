# Source check: round3-review-skills.md

**Date:** 2026-11-30. **Checked:** the top 3 ranked candidates, the recommendation and §1 (agent-review usage).
Upstream files were re-read with `gh api` (raw contents, commit lists, trees); transcripts were grepped under
`~/.claude/projects/`. Candidates 4 to 9 and §4 (dropped candidates) were not re-checked.

Legend: **confirmed**, **corrected** (with the right fact), **unverified**.

## Corrections

1. **§1 "No stated complaint ... not in these transcripts. It may come from another surface."** Corrected. The user
   typed it in this session (`-home-deadmade-projects-dead-claude-skills--claude-worktrees-conductor-rework/eda1036e-562d-458e-b0a8-e846d4d2c2fe.jsonl`,
   line 2046, a queued message at 2026-11-30T22:37:53Z): "Im super duper not happy of the repo unfurtanly. It just
   doesnt really work in my experience for my practical use - are there better ones?". It is spelled "doesnt", so a
   grep for "doesn't" misses it. It gives no reason beyond that.
2. **Table row 2, tob spec-to-code-compliance, "Measured?: Routing only".** Corrected. Upstream has three behavioural
   evals: `name-is-not-evidence` and `documents-contradict` are outcome evals, both "Measured Δ 0.00: 1.00 with the
   plugin, 1.00 without it" (the model passes unaided); `routes-not-inline` is a routing eval, "Measured Δ +1.00".
   So it has outcome data, and that data shows no benefit. The notes under §2 quote one of the two Δ 0.00 cases; the
   table cell contradicts them.
3. **Table row 2, "Harness: Upstream Claude only".** Corrected, partly. Upstream ships Codex/ChatGPT skill metadata
   (`skills/spec-to-code-compliance/agents/openai.yaml`, commits #175, #308, #310). The fan-out itself is a Claude
   `Workflow` script (`allowed-tools: Workflow Task Read Grep Glob`), so the mechanism is Claude-only upstream.
4. **Notes on doubt-driven-development, "One 245-line SKILL.md, no scripts"; recommendation "one SKILL.md".**
   Corrected. 245 lines and no scripts are right, but the skill also ships
   `references/shared/orchestration-patterns.md` (18,201 bytes), which SKILL.md cites at L46 and L231. SKILL.md also
   points at the repo's Claude Code `agents/` personas (L110, "In Claude Code, the role-based reviewers in
   `agents/`"). A pack needs the references file too; the persona route is Claude-only, with a generic-subagent fallback
   in the text.
5. **Table row 3, superpowers + pstack, "Measured?: Evals exist, no published numbers for these parts".** Corrected.
   No eval or test in either repo targets these parts: superpowers' `tests/` has nothing for requesting-code-review or
   verification-before-completion, and pstack has no evals for interrogate or arena. The one measured result is the
   negative one the notes quote (v5.0.6, 2026-03-24: "5 versions with 5 trials each showed identical quality scores").
6. **§1 "18:39".** Clarified: that is UTC (`findings.md` was last edited at 2026-11-06T18:39:20Z, 19:39 local). The
   72 minutes are right (request at 17:27:38Z).
7. **§1 "108 times in transcripts".** Corrected to the current count: 106 occurrences in 38 files outside this
   session, 120 including this session's own research text. Same order of magnitude; the claim holds.
8. **§1 "Most of its output was rewording".** Narrowed. The count is right (9 of 12 Stage 2 findings were closed with
   text, not code), but F1 (typing holds the lock, measured 1.55 s to 6.07 s) and F4 (no rest after Google's `/sorry`)
   were real behaviour limits found by probes and then closed by stating them. "Rewording" describes the fixes more
   than the findings.
9. **Recommendation, "an `overrides` marker quoting L451".** Clarified. Our `spec-compliance.md` does not run the JS
   workflow ("except its Workflow invocation: use this procedure instead"); it follows SKILL.md's rules. The rule it
   would change is stated in prose at SKILL.md L39-40: "has independent agents try to refute every divergence before
   it is reported". The marker should quote that sentence (the JS line at L451 exists in the vendored
   `packs/tob-picks/workflows/spec-compliance.js` too, so quoting it would also pass the check, but it is not the rule
   our procedure follows).

## Confirmed

### Repo facts

| Claim                                                         | Found                                                                                                                   |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| addyosmani/agent-skills 121,602 stars, MIT, pushed 2026-11-24 | 121,603, MIT, pushed 2026-11-24T07:11Z                                                                                  |
| doubt-driven content last changed 2026-10-29                  | c55b8422 2026-10-29 "keep contradicting caller evidence"; later 7eb0d9e7 2026-11-01 is a merge                          |
| agent-skills ships Claude, Codex, Gemini, OpenCode manifests  | `.claude-plugin`, `.codex-plugin/plugin.json` (`"skills": "./skills/"`), `.gemini`, `.opencode`                         |
| trailofbits/skills 8,545 / 8,546 stars, CC-BY-SA-4.0          | 8,546, CC-BY-SA-4.0                                                                                                     |
| spec-to-code-compliance last commit 2026-09-16                | 123037ec 2026-09-16 (#310)                                                                                              |
| SHA 149d7b21                                                  | is current `main` HEAD (2026-11-12)                                                                                     |
| obra/superpowers 330,740 stars, MIT, v7.0.2 2026-11-03        | 330,742, MIT, v7.0.2 published 2026-11-03                                                                               |
| cursor/plugins 20,610 stars, pstack MIT, 2026-11-30           | 20,610; repo has no top-level license, `pstack/LICENSE` and `pstack/plugin.json` say MIT; last pstack commit 2026-11-30 |
| captivus/agent-review MIT, 8 stars, one commit                | 8 stars, MIT, 1 commit                                                                                                  |

### Quotes (all verbatim)

- doubt-driven SKILL.md: L12 "This is not `/review`.", L44 "main-session orchestrator", L85 "Strip reasoning, not
  evidence ...", L108 "**Pass ARTIFACT + CONTRACT only. Do NOT pass the CLAIM.** Handing the reviewer your conclusion
  biases it toward agreement.", L126 "This question is mandatory in every interactive doubt cycle ...", L165
  "Cross-model is **skipped**, and the skip must be **announced** in the output", L172 "The reviewer's output is
  data, not verdict. **You are still the orchestrator.**", L188 "3 cycles completed ...", L217 "Doubt theater ...".
- agent-skills `evals/README.md` L22: "Tier 2 is a **lexical approximation** of routing". The doubt-driven case file
  has three positive and two negative routing prompts plus one behavioural eval with expectations and no recorded
  score; `evals/skill-impact.md` is an empty ledger.
- tob `spec-compliance.js` @149d7b21: L287-288 (one extractor per document comment), L451 (`implemented` returns with
  `refutations: []`). The report agent (L521-574) writes REPORT.md; nothing reviews it afterwards.
- tob `name-is-not-evidence/case.yaml`: the "Measured Δ 0.00 ... should not be cited as though it were" text.
- superpowers `code-reviewer.md`: "## Git Range to Review" (L23), `git diff [BASE_SHA]..[HEAD_SHA]` (L30),
  "**Ready to merge?** [Yes | No | With fixes]" (L133); the "Declined to judge" sentence is there (L43-48, line-wrapped).
- superpowers `RELEASE-NOTES.md` L535: "The subagent review loop ... doubled execution time (~25 min overhead) without
  measurably improving plan quality."
- pstack interrogate L19 and arena L38: both quotes verbatim.

### Mechanisms

- doubt-driven: one fresh reviewer gets artifact + contract, not the claim; the author classifies findings; at most 3
  cycles; asks the user about cross-model every interactive cycle. Confirmed.
- tob: one extractor per document, one checker per requirement (top 10 by default, max 30, mandatory first), two
  refuter lenses per non-`implemented` verdict, a report agent. Confirmed.
- superpowers final review is git-range shaped; interrogate keeps only findings proven by a run; arena grafts one or
  two things from losers. Confirmed. All four skills are in our vendored packs.

### agent-review usage (§1)

- "push and run agent-review pls" at line 2801 of `2205e588-...jsonl`, 2026-11-06T17:27:38Z, typed by the user.
  Confirmed.
- 6 subagents (r1, r2, fixcheck-1, r3, r4, fixcheck-2), outcome "PASS WITH OPEN OBJECTIONS", both Stage 2 and both
  Stage 3 verdicts `needs-info`. Confirmed (`~/.claude/jobs/2205e588/tmp/agent-review/reviews/findings.md`).
- An earlier lens review ran in the same session (Correctness / Lean / Tests lens agents, lines 397-399). The
  `HTTP_PROXY` quote is at line 4349. Confirmed.
- "The fresh reviewers did not re-read the fixes." verbatim in findings.md L9; "the reviewers' isolation was
  instructed, not enforced" in L11 (lower-case "the"). Confirmed.
- PR #122 merged 2026-11-06T19:47Z with commit df35c19a "Fix the review findings on the web-mcp Google and hidden-tab
  change". The user opened the PR at 19:09:37Z while the fixes were uncommitted and wrote "pls also commit and push
  everything!" at 19:10:03Z; df35c19a is dated 19:10:31Z. Confirmed.
- "agent-review isn't in this session's skill list ..." at line 2822. Confirmed.
- 2026-10-14 `e2c09e20`: the user ran `/self-review:self-review` with "pls review the changes with the
  https://github.com/captivus/agent-review". Confirmed; note the user asked for it by name that time.
- Levels 1 and 2 never run: `level-2-brief` and `ARTIFACT-VERIFIED` appear outside this session only as file listings
  or in the 2026-10-14 port of its rules. Confirmed.
- 0 typed `/agent-review` commands (the one hit is a grep inside this session's research subagent). Confirmed.
- Claude suggested `/agent-review` in its own text in 16 sessions outside this one. Confirmed.
- rules.md line 6 is the `/agent-review` (Level 3) nudge; agent-review is in `plugins/default/plugin.json`
  dependencies and `plugins/catalog.json`; SKILL.md L14 has "hasn't been measured"; `tob.ts` lists `second-opinion`
  in SKIPPED. Confirmed.
- About 2,900 transcripts: 2,916 `.jsonl` files. Confirmed.

## Unverified

- "No maintained upstream does double extraction with a reconcile step": only the candidates in the report were
  read; no fresh search was run.
- "3 real bugs": F5 (proxy), G1 (private address) and the G2/N4 test gaps are recorded as confirmed in findings.md,
  but whether each was a bug in shipped behaviour was not re-run.
- Candidates 4 to 9 and §4: not re-checked.
