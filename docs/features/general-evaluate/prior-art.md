Source check on the [source] claims: 15 confirmed, 2 not supported, 0 couldn't open; corrected below. Table cells were only spot-checked.

**Gaps:** GitHub search was sampled, not exhaustive; usage is known only as stars; no maintainer post-mortem of a catch-all evaluate skill turned up; nothing was run.

# Prior art: a general "evaluate this" skill

## Skills read

| Skill (stars)                       | Inputs                                     | Routing and criteria                            | Output                                    | Separate agent       | Licence    |
| ----------------------------------- | ------------------------------------------ | ----------------------------------------------- | ----------------------------------------- | -------------------- | ---------- |
| [roast][gk] (6)                     | code, documents, contracts, designs, plans | one procedure, 4-row table by kind              | findings, A–F or "Not graded"             | no                   | MIT        |
| [critique][ch] (0)                  | ideas, plans, prompts, choices; no diffs   | one procedure, 10 fixed angles, 4 modes         | 4-step verdict, max 150 or 400 words      | optional             | MIT        |
| [devils-advocate][ow] (487)         | decisions, plans, beliefs, work            | one procedure, no checklist                     | max 3 objections, what's right, next step | no                   | MIT        |
| [devils-advocate critique][bs] (31) | code or plan                               | routes: 20 or 22 fixed criteria                 | pass/fail each, verdict, "Unverified"     | if it wrote the work | MIT        |
| [sadd:judge][nl] (1.9k)             | work from this conversation                | one agent writes criteria, another applies them | weighted 1–5 score                        | always two           | GPL-3.0    |
| [second-opinion][zi] (0)            | design, plan, code, decision               | one procedure, only dimensions that apply       | sound / with changes / rethink            | always               | none found |
| [interrogate][in] (27k, whole repo) | change or design                           | one procedure; a run must prove each finding    | proven findings only                      | one per model        | MIT        |
| [roast panel][rz] (31k, whole repo) | business ideas                             | five fixed personas, asks 3–4 questions         | GO / RESHAPE / KILL                       | five                 | MIT        |

None of these names a single sentence or paragraph as input (from the table, not a full search). `interrogate` is already vendored in the flows plugin. By file name, Anthropic's skills and official plugins repositories hold no general evaluator; nearest is a [document-critique page template][dc].

## Approach 1: one procedure, a short table by kind

**Shape:** find the target, its purpose and what "good" means for it; judge with the lenses that fit. One output format.
**Who:** roast (GeekKingCloud), critique, devils-advocate (OneWave).

- Good at: any input, with one file to maintain. [inferred]
- Honesty rules worth copying: narrow the grade when evidence is missing ([roast][gk]); say "solid" without padding, and change the verdict on new facts, not on pressure ([critique][ch]). [source]
- Costs: criteria vary between runs. [inferred]
- Bad fit: when verdicts must be comparable over time. [inferred]

## Approach 2: route to a fixed checklist per kind

**Shape:** detect the kind, load that kind's criteria, answer each one.
**Who:** devils-advocate critique (code or plan). Fabric goes further: one prompt per kind, plus a [prompt that picks prompts][fs].

- Good at: comparable, testable results; it has planted-bug tests, and [replaced 0–100 scores with pass/fail and merged four skills into one][bl]. [source]
- Fits the documented [one reference file per domain][cd], so only the matching file is read. [source]
- Costs: one checklist per kind to write and maintain. [inferred]
- Bad fit: unforeseen kinds. Criteria also carry the author's taste: Fabric's [rate_content][fr] scores by idea count and match with set themes such as AI's future. [source]

## Approach 3: write the criteria for this input first

**Shape:** turn the purpose into specific criteria, then judge against them. The user supplies them or a model drafts them.
**Who:** sadd:judge; [DeepEval G-Eval][ge] (drafts steps from a one-line criterion, returns score plus reason); [promptfoo llm-rubric][pf] (user's criterion in; reason, score, pass out).

- Good at: any input without prepared checklists. [inferred]
- Costs: G-Eval's docs blame [regenerated steps for inconsistent scores][gf] and advise locking them. [source]
- Bad fit: criteria drafted after seeing the answer. The judge's contributor says that when nothing is critical, it [finds criteria that align with the content and calls it good][n53]. [source] Drafting from the purpose first should reduce this. [inferred]

## Approach 4: independent or adversarial reviewers

**Shape:** one or more fresh agents get the facts without the author's reasoning. An add-on to 1–3. [inferred]
**Who:** second-opinion, interrogate, roast panel, sadd:judge.

- Good at: work the same session wrote; [second-opinion][zi] says a reviewer that knows your reasoning confirms it. [source]
- Costs: tokens. One design critique takes [about 200k per run][im]. [source]
- Bad fit: a sentence or small snippet. [inferred] `interrogate` drops whatever a run can't prove, style included, so it can't judge prose. [inferred]

## Pitfalls and official guidance

- **Breadth:** skills scoped too broadly ["become hard to activate precisely"][ab]. [source] Claude Code's fix is a specific description or [manual invocation only][cc], [source] which /evaluate already has, so false triggering doesn't apply. [inferred]
- **Overlap:** confusable skills [play a central role in wrong selection][sk], beside the number of skills (preliminary report). [source] Several skills above say what they are not for; send branch and pull request review to the neighbour likewise. [inferred]
- **Generic output:** skills written from general knowledge give ["vague, generic procedures"][ax]. [source]
- **Grading:** OpenAI advises [pass/fail or pairwise for reliability, reasoning first, and warns of length bias][oa]. Anthropic: [vague rubrics give inconsistent judgments; allow "Unknown"][an]. [source]
- **Flattery:** assistants [consistently show sycophancy][sy]. [source]

## Reuse

Nothing fits whole. [inferred] Most reusable (MIT): roast's kind table and evidence rules, critique's word caps and verdict and pushback rules, the "Unverified" section from devils-advocate critique. sadd:judge is GPL-3.0: take the idea, not the text. [inferred]

Suggested fit: approach 1 as the core, a few approach 2 reference files where depth pays (tool, code, text, idea), criteria stated before the verdict, and a second agent only for work this session wrote or facts that need sources. [inferred]

[gk]: https://github.com/GeekKingCloud/skills/blob/main/roast/SKILL.md
[ch]: https://github.com/Christoffer91/ai-coding-skills/blob/main/critique/claude/skills/critique/SKILL.md
[ow]: https://github.com/OneWave-AI/claude-skills/blob/main/devils-advocate/SKILL.md
[bs]: https://github.com/brandonsimpson/devils-advocate/blob/main/plugin/skills/critique/SKILL.md
[bl]: https://github.com/brandonsimpson/devils-advocate/blob/main/CHANGELOG.md
[nl]: https://github.com/NeoLabHQ/context-engineering-kit/blob/master/plugins/sadd/skills/judge/SKILL.md
[n53]: https://github.com/NeoLabHQ/context-engineering-kit/issues/53
[zi]: https://github.com/zirkelc/skills/blob/main/second-opinion/SKILL.md
[in]: https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md
[rz]: https://github.com/alirezarezvani/claude-skills/blob/main/productivity/roast/skills/roast/SKILL.md
[dc]: https://github.com/anthropics/claude-plugins-official/blob/main/plugins/playground/skills/playground/templates/document-critique.md
[fr]: https://github.com/danielmiessler/Fabric/blob/main/data/patterns/rate_content/system.md
[fs]: https://github.com/danielmiessler/Fabric/blob/main/data/patterns/suggest_pattern/system.md
[ge]: https://deepeval.com/docs/metrics-llm-evals#how-is-it-calculated
[gf]: https://deepeval.com/docs/metrics-llm-evals#faqs
[pf]: https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/#how-it-works
[im]: https://github.com/pbakaus/impeccable/issues/1691
[cd]: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices#progressive-disclosure-patterns
[ab]: https://agentskills.io/skill-creation/best-practices#design-coherent-units
[ax]: https://agentskills.io/skill-creation/best-practices#start-from-real-expertise
[cc]: https://code.claude.com/docs/en/skills#skill-triggers-too-often
[sk]: https://arxiv.org/abs/2601.04748
[oa]: https://developers.openai.com/api/docs/guides/evaluation-best-practices#llm-as-a-judge-and-model-graders
[an]: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
[sy]: https://arxiv.org/abs/2310.13548
