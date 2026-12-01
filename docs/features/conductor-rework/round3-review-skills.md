# Round 3: a better skill than agent-review for checking an agent's work?

**Source check** ([source-check-round3-review-skills.md](source-check-round3-review-skills.md), opus): top 3 candidates,
recommendation and usage claims rechecked; candidates 4 to 9 not rechecked. Corrections: the user's complaint is in this
session (line 2046, spelled "doesnt"), with no reason given; tob compliance has two outcome evals, both "Measured Δ
0.00" (the model passes without the plugin), and ships Codex metadata, but its fan-out is a Claude Workflow script;
doubt-driven-development also needs `references/shared/orchestration-patterns.md` (18 KB) and points at Claude-only
persona agents; superpowers and pstack have no evals for these parts, only superpowers' negative result; 18:39 is UTC;
106 build warnings, not 108; "mostly rewording" describes the fixes, two findings were real behaviour limits; the
overrides marker for refuting "implemented" should quote SKILL.md L39-40, not the JS line. Unverified: that no
upstream does double extraction (no fresh search), and whether all 3 bugs were in shipped behaviour.

**Date:** 2026-11-30.

**Question:** is there a better, maintained skill than agent-review for checking an agent's work?

**Where it would be used:** the new `/evaluate` (is a Confluence page true about the code) needs (a) claims extracted
twice independently and reconciled, and (e) a fresh final review of the verdict page. More generally, conductors want
"check the agent's work before the user sees it".

**What we have now:** [captivus/agent-review](https://github.com/captivus/agent-review) v1.0.0, vendored at
[plugins/shared/agent-review/](../../../plugins/shared/agent-review/). MIT, 8 stars, one commit, Claude Code only. Its
own text: "This method was developed from practice and hasn't been measured."
([SKILL.md](../../../plugins/shared/agent-review/skills/agent-review/SKILL.md)). Levels: L1 artifact or named failure;
L2 two agents do the same job and a third reconciles every difference against the source
([level-2-brief.md](../../../plugins/shared/agent-review/skills/agent-review/references/level-2-brief.md)); L3
adversarial review (self-audit, cold persona reviewers, fresh eyes; accept/needs-info/reject).

**How this was checked:** each candidate below was read from its files with `gh api` and the fetch tool. Usage data
comes from a grep over about 2,900 local transcripts plus targeted reads. Nothing was run against a test page. No
candidate was measured here.

## 1. How agent-review did for this user

**Evidence strength:** medium on the counts, low on the method's quality. There is one real run. A run started under
another name could be missed by the grep.

What the transcripts show:

- **One real run, Level 3, on a PR.** The user typed "push and run agent-review pls" on 2026-11-06
  (`~/.claude/projects/-home-deadmade-projects-dead-claude-skills--claude-worktrees-web-mcp-google-results-and-clicks/2205e588-5901-4967-afa4-e7ce14165e44.jsonl`,
  line 2801). It ran a self-audit, two cold reviewers, two fresh reviewers and two fix checks: 6 subagents. It ended
  "PASS WITH OPEN OBJECTIONS" at 18:39, about 72 minutes after the request. PR #122 merged with a commit titled
  "Fix the review findings ...".
- **It found real bugs.** That run caught bugs an earlier lens review in the same session missed, for example "The
  raise request went through an `HTTP_PROXY` from the environment and failed without any message." Both reviewer rounds
  returned `needs-info`, not `accept`. It was not a rubber stamp.
- **Most of its output was rewording.** Of 12 Stage 2 findings, about 9 were wording or evidence gaps
  (`~/.claude/jobs/2205e588/tmp/agent-review/reviews/findings.md`). Each fix check found more wording problems in the
  changed text.
- **Independence was asked for, not enforced.** Its own report: "The reviewers' isolation was instructed, not enforced."
  and "The fresh reviewers did not re-read the fixes."
- **It clashed with the push flow.** Fixes were left uncommitted while the user opened the PR from the stale branch;
  the user then wrote "pls also commit and push everything!".
- **One more use, by hand.** On 2026-10-14 its rules were applied inside self-review's passes, not run as a skill
  (`~/.claude/projects/-home-deadmade-dead-claude-skills/e2c09e20-5fa9-4be3-bda1-2d1e7e6ba979.jsonl`).
- **Levels 1 and 2 were never used.** No session ran two independent extractions plus a reconciler. That is the part
  `/evaluate` would need, and it has no track record here.
- **It is never invoked on its own.** 0 typed `/agent-review` commands. In the one run, the model said "`agent-review`
  isn't in this session's skill list, so I'm reading its `SKILL.md` straight from the plugin cache." (2205e588).
- **The nudge is ignored.** [rules.md](../../../plugins/default/rules.md) line 6 tells Claude to suggest
  `/agent-review`. Claude did so in about 16 sessions; the user took it zero times.
- **No Codex use.** The build warns "[codex/agent-review] agent-review is unavailable on codex" (108 times in
  transcripts).
- **No stated complaint.** The task's quote ("just doesn't really work in my experience for my practical use") is not in
  these transcripts. It may come from another surface.

Plainly: on n=1 it worked on its own terms (3 real bugs) but cost 72 minutes and mostly produced rewording. The
evidence that it "doesn't work" is that nobody calls it, it is slow, and it is Claude-only, not that it misses defects.

## 2. Verified candidates, ranked

Ratings: **partial** = covers one or two needs; **weak** = covers none well. "Measured" means outcome data, not
trigger or routing tests.

| #   | Candidate                                                                                                                                                                                                                        | Stars            | Last commit (skill)                        | License      | Harness                                                                                                    | Mechanism                                                                                                           | Double extraction           | Fresh review                    | Refute                                | Measured?                                         | Rating  | Beats agent-review? |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------- | ------------------------------------- | ------------------------------------------------- | ------- | ------------------- |
| 1   | [addyosmani/agent-skills: doubt-driven-development](https://github.com/addyosmani/agent-skills/tree/main/skills/doubt-driven-development)                                                                                        | 121,602 (repo)   | 2026-10-29 content; repo pushed 2026-11-24 | MIT          | Generic; repo ships Claude, Codex, Gemini, OpenCode manifests                                              | One fresh subagent gets artifact + contract, never the author's claim; author classifies each finding; max 3 cycles | No                          | Yes                             | Partly (by the author)                | No (routing + one on-demand eval, no scores)      | partial | Partly              |
| 2   | [trailofbits spec-to-code-compliance](https://github.com/trailofbits/skills/tree/main/plugins/spec-to-code-compliance) (already vendored, `tob-picks`)                                                                           | 8,545 (repo)     | 2026-09-16                                 | CC-BY-SA-4.0 | Upstream Claude only; here both, via [our procedure](../../../plugins/flows/references/spec-compliance.md) | One extractor per doc, one checker per requirement, refuters on divergences, report                                 | No                          | No                              | Yes, for divergences only             | Routing only                                      | partial | Partly              |
| 3   | [superpowers](https://github.com/obra/superpowers) final review + verification-before-completion; [pstack](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md) interrogate, arena (already vendored) | 330,740 / 20,610 | v7.0.2 2026-11-03 / 2026-11-30             | MIT / MIT    | superpowers cross-harness; pstack port Claude-only                                                         | One fresh reviewer on a git range; interrogate keeps only run-proven findings                                       | No (arena picks and grafts) | Partly (diff-shaped prompt)     | Yes (interrogate)                     | Evals exist, no published numbers for these parts | partial | Partly              |
| 4   | [amElnagdy/guard-skills: docs-guard](https://github.com/amElnagdy/guard-skills/tree/master/skills/docs-guard)                                                                                                                    | 1,327            | 2026-07-04                                 | MIT          | Generic                                                                                                    | One agent lists every claim by type and checks each against its source of truth with file:line                      | No (good extraction rubric) | No (self-check only)            | No                                    | No                                                | partial | Partly              |
| 5   | [trailofbits second-opinion](https://github.com/trailofbits/skills/tree/main/plugins/second-opinion)                                                                                                                             | 8,546 (repo)     | 2026-09-16                                 | CC-BY-SA-4.0 | Host-generic; shells out to `codex exec`, `agy` or `gemini`                                                | Sends a git patch to another model family, read-only, schema output                                                 | No                          | Partly (cross-model, diff only) | No                                    | No                                                | partial | Partly              |
| 6   | [serpro69/agentstakk: chain-of-verification](https://github.com/serpro69/agentstakk/tree/master/klaude-plugin/skills/chain-of-verification)                                                                                      | 156              | 2026-06-05                                 | Apache-2.0   | Claude; Codex copy still names Claude tools                                                                | 3-5 questions about an answer, each answered by a subagent that never saw the answer                                | No                          | No                              | Weak                                  | No (cites a paper, not the skill)                 | partial | Partly              |
| 7   | [EveryInc compound-engineering: ce-doc-review](https://github.com/EveryInc/compound-engineering-plugin/tree/main/skills/ce-doc-review)                                                                                           | 26,280           | 2026-11-28                                 | MIT          | 14 hosts incl. Claude, Codex                                                                               | 2-7 persona reviewers on a planning doc, lead triages by confidence anchor; cross-model on by default               | No                          | Partly (plan-shaped personas)   | Partly (by the lead)                  | Fixtures, admitted high variance, no baseline     | partial | Partly              |
| 8   | [warpdotdev/common-skills: council + cross-critique](https://github.com/warpdotdev/common-skills)                                                                                                                                | 755              | 2026-05-20 / 2026-06-18                    | MIT          | Warp wording (`run_agents`)                                                                                | Multi-model council on one judgment call, then authors critique each other                                          | No                          | No                              | Loose                                 | No                                                | weak    | No                  |
| 9   | [affaan-m/ECC: santa-method](https://github.com/affaan-m/ECC/blob/main/skills/santa-method/SKILL.md)                                                                                                                             | 313,641 (bundle) | Body unchanged since 2026-03-22            | MIT          | Claude wording, generic method                                                                             | Two rubric reviewers must both pass; union of their flags goes to a fixer                                           | No                          | Yes (simple gate)               | Missing (any one flag counts as real) | No                                                | weak    | No                  |

### Notes per candidate

**1. doubt-driven-development.** One 245-line SKILL.md, no scripts. Its core: "**Pass ARTIFACT + CONTRACT only. Do NOT
pass the CLAIM.** Handing the reviewer your conclusion biases it toward agreement."
([L108](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L108)) and "Strip
reasoning, not evidence: if a caller, guard or test contradicts the claim, include it in the unit."
([L85](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L85)). Bounded: "3
cycles completed (escalate to user, don't grind a fourth alone), **or**"
([L188](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L188)). Has a
checkable rubber-stamp signal: "**Doubt theater (checkable signal)**: across 2 or more cycles where the reviewer
surfaced substantive findings, zero findings were classified as actionable. You are validating, not doubting. Stop and
escalate." ([L217](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L217)).
Limits:

- The author reconciles: "The reviewer's output is data, not verdict. **You are still the orchestrator.**"
  ([L172](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L172)).
- It must run in the main session: "This skill is designed for the **main-session orchestrator**"
  ([L44](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L44)).
- It interrupts the user: "This question is mandatory in every interactive doubt cycle — even on artifacts that feel
  low-stakes." ([L126](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L126)).
  A conductor needs an `overrides` marker here, or counts as non-interactive: "Cross-model is **skipped**, and the skip
  must be **announced** in the output"
  ([L165](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L165)).
- It calls itself in-flight, not final: "This is not `/review`."
  ([L12](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md#L12)). The
  mechanism works the same for a final gate.
- Unmeasured: its eval case is a routing check ([evals/README.md](https://github.com/addyosmani/agent-skills/blob/main/evals/README.md):
  "Tier 2 is a **lexical approximation** of routing").

**2. spec-to-code-compliance (vendored).** The closest fit for doc-vs-code, and already the base of
[our procedure](../../../plugins/flows/references/spec-compliance.md). Gaps for `/evaluate`:

- One extractor per document: "// Each document was extracted by its own agent, so two of them numbering from REQ-01 is
  the normal case, not the exceptional one."
  ([L287](https://github.com/trailofbits/skills/blob/149d7b21f4067765b82e67029730b42d228ef4b4/plugins/spec-to-code-compliance/workflows/spec-compliance.js#L287-L288)).
- "implemented" is never refuted: `if (alignment.verdict === 'implemented') return { requirement, alignment, refutations: [] }`
  ([L451](https://github.com/trailofbits/skills/blob/149d7b21f4067765b82e67029730b42d228ef4b4/plugins/spec-to-code-compliance/workflows/spec-compliance.js#L451)).
  For `/evaluate` that is the costly miss: a page judged true because a plausibly named function exists.
- No agent reviews the final REPORT.md.
- Its own evals: "Measured Δ 0.00: 1.00 with the plugin, 1.00 without it, both in 4 turns. Opus 5 opens the callee and
  finds the Senior branch unaided, so this case currently scores the model rather than the skill. ... it is not evidence
  that the plugin adds anything, and it should not be cited as though it were."
  ([case.yaml](https://github.com/trailofbits/skills/blob/149d7b21f4067765b82e67029730b42d228ef4b4/plugins/spec-to-code-compliance/evals/name-is-not-evidence/case.yaml)).

All three gaps live in our own [spec-compliance.md](../../../plugins/flows/references/spec-compliance.md), so fixing
them edits no pack.

**3. superpowers + pstack (vendored).** superpowers' final review is built for a git range: "## Git Range to Review ...
git diff [BASE_SHA]..[HEAD_SHA] ... **Ready to merge?** [Yes | No | With fixes]"
([code-reviewer.md](https://github.com/obra/superpowers/blob/main/skills/requesting-code-review/code-reviewer.md)). Its
"Declined to judge" rule carries over to prose: "Before your verdict, list every behavior you considered and set aside as
outside the plan or spec, one line each, with the reason. The executor rules on each line; nothing you set aside is
dropped silently." (same file). superpowers measured a negative result for reviewing prose: "The subagent review loop
(dispatching a fresh agent to review plans/specs) doubled execution time (~25 min overhead) without measurably improving
plan quality." ([RELEASE-NOTES.md](https://github.com/obra/superpowers/blob/main/RELEASE-NOTES.md)). pstack interrogate
has the strongest refute bar: "Break this change. Prove each finding with a run against the real code ... Leave out
anything you did not run." ([SKILL.md](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md)).
Arena is wrong for (a): "Walk each losing candidate once more for what is worth porting into the base, usually one or two
things per candidate, not most of it." ([SKILL.md](https://github.com/cursor/plugins/blob/main/pstack/skills/arena/SKILL.md)).

**4. docs-guard.** "The core principle: documentation is a set of claims about a codebase, and every claim is checkable.
Your job is to check them." ([SKILL.md](https://github.com/amElnagdy/guard-skills/blob/master/skills/docs-guard/SKILL.md)).
Its [verification.md](https://github.com/amElnagdy/guard-skills/blob/master/skills/docs-guard/references/verification.md)
gives a claim taxonomy and a source of truth per claim type, and notes "prose hides claims in verbs (\"automatically
reconnects\" is a claim)." Its only check is the same agent: "If any answer is wrong, fix it before showing the user."
([SKILL.md](https://github.com/amElnagdy/guard-skills/blob/master/skills/docs-guard/SKILL.md)). No evals.

**5. second-opinion.** A real cross-model fresh reviewer, but "Gets independent code reviews from Codex or Antigravity
for uncommitted changes, branch diffs, and commits."
([SKILL.md](https://github.com/trailofbits/skills/blob/main/plugins/second-opinion/skills/second-opinion/SKILL.md)).
Model pins keep breaking: "Every past fix to this skill has been a hard-coded model slug going stale (#103, #163, #294)."
([PR #525](https://github.com/trailofbits/skills/pull/525)). Sends code to OpenAI or Google. Our
[tob.ts](../../../tools/upstream-sync/src/adapters/tob.ts) already lists it in SKIPPED.

**6. chain-of-verification.** Blind per-claim checks: "Each verification question is answered by a separate sub-agent
that has ZERO context about the initial answer."
([isolated.md](https://github.com/serpro69/agentstakk/blob/master/klaude-plugin/skills/chain-of-verification/chain-of-verification-isolated.md)).
But it caps at "Create 3-5 targeted questions designed to expose potential errors in the initial answer.", points agents
at "WebSearch, context7, Read", and on conflict "Sub-agent verification answer takes precedence" with no re-read of the
source (same file). One maintainer.

**7. ce-doc-review.** Built for plans: "description: Review requirements, plans, or specs with role-specific lenses. Use
when the user wants to improve an existing planning document."
([SKILL.md](https://github.com/EveryInc/compound-engineering-plugin/blob/c2bf6a991a5a47864e6802a5babad02bf958a6b3/skills/ce-doc-review/SKILL.md)).
Cross-model is on by default ("Valid values are `auto` (default) and `off`",
[cross-model-review.md](https://github.com/EveryInc/compound-engineering-plugin/blob/c2bf6a991a5a47864e6802a5babad02bf958a6b3/skills/ce-doc-review/references/cross-model-review.md)),
which sends company pages off the machine. Admitted variance: "Across 7+ runs on the rename fixture, the same document
produced `safe_auto`-applied counts of 0, 1, 2, 3 and total user-decision counts of 14, 19, 6, 12, 8, 6."
([calibration notes](https://github.com/EveryInc/compound-engineering-plugin/blob/c2bf6a991a5a47864e6802a5babad02bf958a6b3/docs/solutions/skill-design/ce-doc-review-calibration-patterns.md)).
About 182 KB of prompt text on the non-interactive path.

**8. council + cross-critique.** Out of scope by its own words: "Don't bother when the proposals already strongly agree,
or when the question has an objective answer you can verify directly"
([cross-critique](https://github.com/warpdotdev/common-skills/blob/main/.agents/skills/cross-critique/SKILL.md)). It
reuses the same subagents, so it is not a fresh review.

**9. santa-method.** "Why both must pass: if only one reviewer catches an issue, that issue is real."
([SKILL.md](https://github.com/affaan-m/ECC/blob/main/skills/santa-method/SKILL.md)). No step checks a finding, so one
reviewer's misreading forces a fix round. Unsourced claim in the text: "catching >90% of systematic issues" (same file).

## 3. Recommendation

**Short answer:** nothing found beats agent-review outright. No candidate is measured; neither is agent-review. One new
skill is better for the fresh final review (e), mainly because it is maintained, small, and runs on Codex. No upstream
does double extraction with a reconcile step (a).

**(a) Double extraction.** No maintained upstream does it. Every candidate extracts once, or compares opinions instead of
reconciling against the source (see §2). Keep agent-review's L2 idea, but as a step in our own
[spec-compliance.md](../../../plugins/flows/references/spec-compliance.md) (step 1): two extractors with the same brief
and no shared context, a third agent that settles every difference against the saved page text, and a script check that
each quote appears verbatim in the page. Optionally hand both extractors docs-guard's
[verification.md](https://github.com/amElnagdy/guard-skills/blob/master/skills/docs-guard/references/verification.md) as
the claim checklist; that is the only part of docs-guard worth vendoring. If you want the L2 wording vendored rather than
written, move agent-review's
[level-2-brief.md](../../../plugins/shared/agent-review/skills/agent-review/references/level-2-brief.md) into
`plugins/flows/packs/` and read it by path. Note: L2 has never run here, so this step has no track record either way.

**(e) Fresh final review of the verdict page.** Vendor addyosmani's
[doubt-driven-development](https://github.com/addyosmani/agent-skills/tree/main/skills/doubt-driven-development) as a
pack (MIT, one SKILL.md, generic, Codex manifests upstream). ARTIFACT = the verdict page; CONTRACT = the Confluence text
plus the code excerpts each verdict cites. It needs two `overrides` markers: the mandatory per-cycle cross-model question
(L126) and "This is not `/review`." (L12). Its weak point is that the author session classifies findings. For
`/evaluate`, let the reviewer's findings re-enter the existing refuter step instead.

Also close the tob gap in our procedure: send "implemented" verdicts that rest on one evidence entry or a name match to a
refuter too, with an `overrides` marker quoting L451. This needs no pack edit.

**General "check before the user sees it".**

- For code: what is already vendored is enough. superpowers' final review plus verification-before-completion for the
  "done" claim, pstack interrogate when findings must be proven by a run.
- For a decision or prose result mid-flow: doubt-driven-development, read by path from the conductor, run only from the
  main session.
- Cross-model review (second-opinion) only if the user wants code sent to another vendor. Skip for now.

**Drop agent-review?** Yes, as a plugin and a bundle dependency, on this usage evidence: never invoked by the model,
the rules.md nudge ignored about 16 times, 72 minutes for one PR, mostly rewording, no Codex. Concretely:

- remove it from the dead-skills bundle's dependencies ([plugin.json](../../../plugins/default/plugin.json)) and
  [catalog.json](../../../plugins/catalog.json);
- replace the line-6 nudge in [rules.md](../../../plugins/default/rules.md) ("suggest `/agent-review` (Level 3)"),
  since the user never acts on it;
- keep only `level-2-brief.md` as a pack file if (a) should stay vendored text.

The one run did find 3 real bugs, so this drops a working-but-unused tool, not a broken one. Say that in the removal
commit.

**Still uncovered:**

- No upstream does double extraction plus reconcile; we write that step.
- No candidate, vendored or new, has outcome data. Nothing shows any of them beats one careful plain review on a
  doc-vs-code page. Measure on a seeded page before trusting the gate.
- Refuting "implemented" verdicts is ours to add.
- On Codex, doubt-driven's cross-model step and pstack's Claude-only seat lists need host wording.

## 4. Dropped candidates

- **levnikolaevich ln-614-docs-fact-checker:** a worker inside a larger ln-* suite with shared dependencies, about 235
  installs; docs-guard covers the same check with less coupling.
- **github/awesome-copilot doublecheck:** checks claims against web sources, extracts once, last changed Mar 2026.
- **openai/codex-plugin-cc adversarial-review:** full plugin with a JS broker and hooks, Claude only, needs a Codex
  login, diff-centred, not pushed since July.
- **mattpocock/skills code-review:** diffs only, needs its tracker config; superpowers already covers code review.
- **riekelt/multi-agent-review:** no license file, so not vendorable.
- **bluesky-social/roast:** Go binary, needs model API keys, diffs only, license NOASSERTION.
- **Anthropic code-review plugin:** PR-only and may already be installed; its validate-each-finding step is a pattern.
- **Anthropic claude-security verifier panel:** "All rights reserved", security only.
- **trailofbits fp-check:** security false-positive triage, not doc review.
- **openai codex-security validation:** security only, same-agent check.
- **Anthropic math-proof siege:** maths only.
- **anthropics/skills skill-creator grader/comparator:** a measuring tool, not a runtime gate; useful later to compare
  agent-review with its replacement.
- **andrewstellman quality-playbook challenge gate:** large, opinionated full audit, small upstream.
- **pedrohcgs verify-claims:** lives inside an academic template repo; CoVe packages the same idea.
- **vertti/se-cove-claude-plugin:** 20 stars, no push since Jan 2026.
- **NeoLabHQ context-engineering-kit sadd/reflexion:** GPL-3.0, writes to `.specs/reports`.
- **hamelsmu/evals-skills:** builds judges, not a runtime verifier; useful later to measure `/evaluate`.
- **BeehiveInnovations pal-mcp-server:** heavy Python MCP, per-provider API keys, unclear license.
- **conorbronsdon/fact-check:** 0 stars, two weeks old, web-source oriented.
- **Fission-AI OpenSpec /opsx:verify:** only checks OpenSpec's own format, single pass.
- **github/spec-kit converge/analyze:** tied to spec-kit's layout, no refute or double extraction.
- **199-biotechnologies claude-deep-research-skill:** no license.
- **Socialpranker/deepdive:** very large, docs mostly in Russian, web research.
- **Imbad0202/academic-research-skills:** heavy academic pipeline, unclear license.
- **zoharbabin/web-researcher-mcp:** web and paper citations only, overlaps web-mcp.
- **jakubsuplicki/codument:** needs its own registry and in-repo docs, doesn't fit Confluence.
- **doc-detective:** AGPL, tests only procedural docs by running them.
- **AlexZio00/sovereign-skills doc-drift:** scoped to agent context files, not product docs.
- **Duplicates merged:** two spec-to-code-compliance entries, superpowers/pstack entries, two skill-creator entries.
