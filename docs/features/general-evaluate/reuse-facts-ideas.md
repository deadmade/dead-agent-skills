Source check on the [source] claims: 55 confirmed, 1 not supported, 0 couldn't open; corrected below.

**Gaps:** one GitHub sweep, not exhaustive; web search mostly failed. Klein's premortem article showed only its abstract and the studies on it wouldn't open, so whether premortems work is unchecked. Nothing was run. Debate skills are in [reuse-debate.md](reuse-debate.md).

# Reuse: is it true, is it good

Table facts are [source], verdicts [inferred]. Stars are for the whole repository. "Alone" = works when copied word for word.

## Is a claim true?

| Skill                                         | Stars, last change, licence | Length, needs                           | Alone                | Conflicts                                                                                                                        | Verdict                                           |
| --------------------------------------------- | --------------------------- | --------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| [spec-compliance-checker][sc] (Trail of Bits) | 9.1k; 2026-08; CC-BY-SA-4.0 | 95 lines, four references               | **already vendored** | writes a file                                                                                                                    | **use as is**                                     |
| [the-fool: evidence-audit][ea]                | 12.8k; 2026-11; MIT         | 196 lines; nothing                      | yes                  | A–F grades; made for proposals; marks a vendor's own docs as weak; asks the user when a claim can't be tested; own output format | **vendor this file**                              |
| [fp-check][fp] (Trail of Bits)                | 9.1k; 2026-06; CC-BY-SA-4.0 | 112 lines, six references, three agents | no                   | security bugs only; may ask the user                                                                                             | idea: restate the claim exactly first             |
| [doublecheck][dc] (GitHub's awesome-copilot)  | 42k; 2026-03; MIT           | 277 lines, one template                 | yes                  | "Provide links, not verdicts"; passes unsourced claims as PLAUSIBLE                                                              | idea: "searched, found nothing" is its own result |
| [evidence-ladder][el] (same repository)       | 42k; 2026-08; MIT           | 40 lines; written for its parent skill  | nearly               | talks of map nodes                                                                                                               | idea: its ranking                                 |
| [source-driven-development][sd]               | 126k; 2026-11; MIT          | 218 lines                               | yes                  | about writing code; asks about versions                                                                                          | idea: check the docs of the installed version     |
| [scientific-critical-thinking][ct] (K-Dense)  | 61k; 2026-10; MIT           | 235 lines, eight references             | yes                  | medical trial tools; asks to cite its paper                                                                                      | skip                                              |
| [newsjack fact-check][nj]                     | 1.8k; 2026-10; MIT          | 442 lines                               | nearly               | press releases                                                                                                                   | skip                                              |
| [sift-source-check][ss]                       | **12**; 2026-08; MIT        | 133 lines                               | nearly               | names sibling skills                                                                                                             | not established; use SIFT itself                  |

Also skipped: Trail of Bits' [validate-bug][vb] (needs its own scripts) and K-Dense's [peer-review][pr], [scholar-evaluation][se] and [hypothesis-generation][hg] (research papers). No repository dedicated to a fact-check skill looked established (count not traceable). Anthropic's skills repository has none, by file name.

**Why the checker fits claims about code.** It says a function's name is no evidence, every path must be read, and "absent" needs a record of the searches. Its verdicts are implemented, partial, contradicted, stronger-than-spec, absent and undecidable. [source] Implemented maps onto yes, contradicted and absent onto no, undecidable onto can't tell. Partial means it fails on named paths, so it is a no that names them, not a yes-if. [inferred, corrected] One agent per claim once cost eight times as much for the same score ([flow.md](flow.md)), so let the session follow the file itself. [inferred]

**Also vendored:** `how` explains code, `why` answers from commits; use both as they are. `interrogate` keeps only what a run proves, so it suits claims a command can settle. superpowers' `verification-before-completion` is about finished work; borrow its "What command proves this claim?". [inferred]

## Is an idea good?

| Skill                                                   | Stars, last change, licence   | Length, needs              | Alone                           | Conflicts                                                                                                                                       | Verdict                             |
| ------------------------------------------------------- | ----------------------------- | -------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| [idea-refine: refinement-criteria][rc]                  | 126k; 2026-02; MIT            | 113 lines; nothing         | the file yes, [SKILL.md][ir] no | SKILL.md interviews the user and writes a page; the file leans to products, names phases of that SKILL.md and words its questions as a dialogue | **vendor this file, skip SKILL.md** |
| [thinking-steel-manning][sm], [thinking-pre-mortem][tp] | 1.8k; 2026-07; MIT            | 52 and 45 lines; nothing   | yes                             | pre-mortem demands plan changes                                                                                                                 | backup for the-fool's longer files  |
| [decide][de] (makerskills)                              | 1.0k; 2026-11; MIT            | 216 lines, a question list | no                              | interviews the user, writes an archive, never hedges                                                                                            | idea: name the downside accepted    |
| [architecture][ar] (Anthropic)                          | 38.6k; 2026-03; Apache-2.0    | 85 lines                   | nearly                          | a decision-record template, no way to judge                                                                                                     | skip                                |
| [gstack office-hours][oh]                               | 145k; 2026-12; MIT            | gstack's own tools         | no                              | interviews the user                                                                                                                             | skip                                |
| [what-if-oracle][wi] (K-Dense)                          | 61k; 2026-10; **CC BY-NC-SA** | 122 lines                  | yes                             | not for software; non-commercial                                                                                                                | skip                                |

The thinking skills' own [audit][au] forbids claiming they improve anything: steel-manning and pre-mortem were never measured, and its best directional result, +4 points for another skill, missed its own bar. [source]

## Methods to follow by name

| Method             | What it says [source]                                                           | Helps here? [inferred]                                                                |
| ------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [SIFT][si]         | Stop, investigate the source, find better coverage, trace to the original       | **Yes**, for web claims: one line                                                     |
| [FEVER labels][fe] | supported, refuted, not enough info, with the evidence sentences                | **Yes**: the same three answers; yes-if is ours                                       |
| [PolitiFact][pf]   | burden of proof on the speaker; "Is there another way to read the statement?"   | Those rules yes, its six ratings no                                                   |
| [Premortem][hb]    | assume the plan has failed, then explain why                                    | Yes, for the case against an idea                                                     |
| [GRADE][gr]        | four certainty levels, set by five kinds of doubt such as bias and indirectness | Mostly no: built for medical trials. Keep "indirect" for evidence from other projects |

## Recommendation

**Add two files and use one we have:**

1. **Claims about code:** open the vendored `spec-compliance-checker`.
2. **Claims about the world and tools:** name SIFT, and take the order from evidence-ladder: seen directly, primary source, independent sources, inference, proxy, bare assertion. Don't use evidence-audit's grades here: an official page is a "single source", so it would get a C.
3. **Ideas:** vendor `refinement-criteria` and judge user value, feasibility and "must be true" assumptions; an unproven one becomes the yes-if. Skip differentiation and MVP for work inside a project. Vendor `evidence-audit` to test the reasons given: what would disprove them, what else explains them. It is in the pack reuse-debate.md already proposes.

**Replaces:** our own rules for proving a code claim, criteria for ideas, and the evidence check. The [judging report](prior-art-judging.md) found no test of criteria a judge makes up itself, so ready-made ones are safer.
**Still ours:** sorting the question, the four answers and their mapping, no questions to the user, and the source order in one credited line.
**Test first** against one careful prompt, on questions with known answers. If it ties, drop the vendored files.

[sc]: https://github.com/trailofbits/skills/blob/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/spec-to-code-compliance/agents/spec-compliance-checker.md
[ea]: https://github.com/Jeffallan/claude-skills/blob/2a775921812cc1621a104c29adc2a72d0d243b9d/plugin/skills/the-fool/references/evidence-audit.md
[fp]: https://github.com/trailofbits/skills/blob/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/fp-check/skills/fp-check/SKILL.md
[dc]: https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/skills/doublecheck/SKILL.md
[el]: https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/skills/build-evidence-map/references/evidence-ladder.md
[sd]: https://github.com/addyosmani/agent-skills/blob/702dac3bb2282d8c88c003acb15070e21331cd08/skills/source-driven-development/SKILL.md
[ct]: https://github.com/K-Dense-AI/scientific-agent-skills/blob/e4e38c16181e688f379e7fbe287a9fae882b447d/skills/scientific-critical-thinking/SKILL.md
[nj]: https://github.com/elvisun/newsjack/blob/48e6e82083657ef140d86a1e276e58d541c42bfe/skills/fact-check/SKILL.md
[ss]: https://github.com/radarist/structured-analytic-skills/blob/d503ff5b164a6bed567a9c48214fd0517cad64dd/skills/sift-source-check/SKILL.md
[vb]: https://github.com/trailofbits/skills/blob/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/patching-bugs/skills/validate-bug/SKILL.md
[pr]: https://github.com/K-Dense-AI/scientific-agent-skills/blob/e4e38c16181e688f379e7fbe287a9fae882b447d/skills/peer-review/SKILL.md
[se]: https://github.com/K-Dense-AI/scientific-agent-skills/blob/e4e38c16181e688f379e7fbe287a9fae882b447d/skills/scholar-evaluation/SKILL.md
[hg]: https://github.com/K-Dense-AI/scientific-agent-skills/blob/e4e38c16181e688f379e7fbe287a9fae882b447d/skills/hypothesis-generation/SKILL.md
[rc]: https://github.com/addyosmani/agent-skills/blob/702dac3bb2282d8c88c003acb15070e21331cd08/skills/idea-refine/refinement-criteria.md
[ir]: https://github.com/addyosmani/agent-skills/blob/702dac3bb2282d8c88c003acb15070e21331cd08/skills/idea-refine/SKILL.md
[sm]: https://github.com/tjboudreaux/cc-thinking-skills/blob/7b8fece345dfaa11773be7152ccd194589cb5437/skills/thinking-steel-manning/SKILL.md
[tp]: https://github.com/tjboudreaux/cc-thinking-skills/blob/7b8fece345dfaa11773be7152ccd194589cb5437/skills/thinking-pre-mortem/SKILL.md
[au]: https://github.com/tjboudreaux/cc-thinking-skills/blob/7b8fece345dfaa11773be7152ccd194589cb5437/analysis/AUDIT.md
[de]: https://github.com/coreyhaines31/makerskills/blob/d1ca17e61d017b2c68570e7b5261546efcda88d2/skills/decide/SKILL.md
[ar]: https://github.com/anthropics/knowledge-work-plugins/blob/cda82fc853026cda5cfac488ea6d931cf5c89859/engineering/skills/architecture/SKILL.md
[oh]: https://github.com/garrytan/gstack/blob/bc08421d88ec3893fe40090d989327ce57ca2709/office-hours/SKILL.md
[wi]: https://github.com/K-Dense-AI/scientific-agent-skills/blob/e4e38c16181e688f379e7fbe287a9fae882b447d/skills/what-if-oracle/SKILL.md
[si]: https://hapgood.us/2019/06/19/sift-the-four-moves/
[fe]: https://aclanthology.org/N18-1074/
[pf]: https://www.politifact.com/article/2018/feb/12/principles-truth-o-meter-politifacts-methodology-i/
[hb]: https://hbr.org/2007/09/performing-a-project-premortem
[gr]: https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-14
