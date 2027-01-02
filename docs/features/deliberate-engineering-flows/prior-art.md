# Prior art: choosing the harder option when it pays off

**Source check:** 30 confirmed, 2 not supported (corrected below), 0 couldn't open.

**Gaps.** Kiro and BMAD were not examined. Ousterhout: only his lecture notes were opened, and they don't cover "design it twice". For arXiv papers only abstracts were read. OpenAI's current guide says nothing on over-engineering. No project among those opened makes a harder option state a checkable payoff (who gains, on which next change); each covers a part.

## Approaches

### A. Challenger beside a small default

**Shape:** show distinct options first, one deliberately higher-upside; recommend after. The small option stays the default.
**Used by:**

- [compound-engineering, ce-brainstorm "Explore Approaches"](https://github.com/EveryInc/compound-engineering-plugin/blob/main/skills/ce-brainstorm/references/approaches.md): the challenger must add usefulness, compounding value or durability "without disproportionate carrying cost". The pick still goes to the least added scope.
- [mattpocock, Design It Twice](https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/DESIGN-IT-TWICE.md): 3+ fresh subagents, each with a different constraint; then one opinionated pick.

**Good at:** making the ambitious option visible; not anchoring the user [source: ce-brainstorm].
**Costs:** extra agents, reading [inferred].
**Bad fit:** work already over-scoped, or one option clearly best [source: ce-brainstorm]. With a least-scope default, the challenger may rarely win [inferred].

### B. Complexity carries the burden of proof

**Shape:** simple is the default; anything more fills a row: why needed, why the simpler one was rejected.
**Used by:**

- [Spec Kit, Complexity Tracking](https://github.com/github/spec-kit/blob/main/templates/plan-template.md#complexity-tracking): filled only for violations of the project's constitution.
- [Google design docs, "Alternatives considered"](https://www.industrialempathy.com/posts/design-docs-at-google/#alternatives-considered) (blog post): shows why the pick is best _given the goals_.

**Good at:** short, auditable reasons [inferred].
**Costs:** one-sided in Spec Kit: nobody must justify the easy option [inferred].
**Bad fit:** an obvious solution without trade-offs [source: [Google docs post](https://www.industrialempathy.com/posts/design-docs-at-google/#when-not-to-write-a-design-doc.)].

### C. Trigger on the cost of doing it later (closest match)

**Shape:** do more only when a named condition holds; scale deliberation with how hard the choice is to undo.
**Used by:**

- [compound-engineering, plan sizing](https://github.com/EveryInc/compound-engineering-plugin/blob/main/docs/solutions/skill-design/right-size-plans-by-subtraction-and-a-usage-first-sizing-test.md): an unrequested mechanism needs an existing contract, harm nobody would catch in time, or expensive later addition (stored data, shared interface, money, security). A reviewer checks for too much and too little.
- [ce-pov tiers](https://github.com/EveryInc/compound-engineering-plugin/blob/main/skills/ce-pov/references/intake.md#tier-sizing-and-the-selection-hatch): three reversibility levels set research depth.
- [mattpocock, improve-codebase-architecture](https://github.com/mattpocock/skills/blob/main/skills/engineering/improve-codebase-architecture/SKILL.md#1-explore): deepening pays off through future changes, so recent git hot spots get the weight.

**Good at:** payoff resting on evidence in the repository [inferred].
**Costs:** conditions need tuning: without a "who uses this" step the test cut needed alerting [source: plan sizing].
**Bad fit:** in a new repository the git-history signal is missing; the other conditions still work [inferred].

### D. "AI makes completeness cheap"

**Shape:** recommend full coverage; state effort in human and agent time.
**Used by:** [gstack, Boil the Ocean](https://github.com/garrytan/gstack/blob/main/ETHOS.md#1-boil-the-ocean): complete in _requirement_, minimal in _mechanism_; at equal coverage the smaller diff wins.
**Good at:** countering shortcuts justified by human-time estimates [inferred].
**Costs:** compound-engineering removed a similar principle; its reviewer now must not recommend handling because it is "cheap to write" [source: plan sizing].
**Bad fit:** options that differ in kind, not coverage [inferred].

## Sources that constrain the design

- [Ousterhout, CS 190 notes](https://web.stanford.edu/~ouster/cgi-bin/cs190-winter18/lecture.php?topic=working): strategic programming means _continual small_ investments, "10-20% overhead?", repaid in perhaps 6-12 months.
- [Fowler, Yagni](https://martinfowler.com/bliki/Yagni.html): presumptive features cost build, delay, carry and repair. Yagni does _not_ cover effort that makes software easier to modify, or work adding no complexity. His test: imagine the later refactoring.
- [Fowler, Design Stamina](https://martinfowler.com/bliki/DesignStaminaHypothesis.html): design pays back in "weeks not months", but he calls it an unproven conjecture.
- [Bezos, 2015 letter](https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm): irreversible decisions deserve slow deliberation; using that process for reversible ones slows invention.
- [Anthropic, Fable 5.2, code ownership](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2#say-who-owns-the-code): on small tasks the model consolidated duplicated code in under 10% of runs; with "You are the owner and long-term maintainer", about 75%. Cost: 70-80% more output tokens and unrequested changes. With a rule that limits scope, the model still consolidated in more than half of the runs.
- [Anthropic, Sonnet 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6#questions-and-changes): "smallest change" text reduced unwanted changes (less so in coding), but sometimes skipped small fixes users wanted.
- [OpenAI, GPT-6.3](https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra.md#prompting-best-practices): remove broad instructions one at a time; compare on the same tasks.

## Pitfalls

- **Too little design:** [SlopCodeBench](https://arxiv.org/abs/2603.24755): structure eroded in 77% of agent runs that extended their own code. Quality prompts improved the start, not the decay rate. [CodeTaste](https://arxiv.org/abs/2603.04177): agents execute specified refactorings well but often miss the ones humans chose; propose-then-implement helps.
- **Too much code:** [Over-Engineering Score](https://arxiv.org/abs/2612.04613): patches 1-1.5x the reference size resolved most often (59.6%; above 10x, 34.8%). A minimality prompt cut the mean score (patch size against the reference) by 40%, much of it tests, without a significant change in how many tasks were solved.
- **Effort estimates:** [one study](https://arxiv.org/abs/2604.00010) found estimates 4-7x too high, at human scale, and poor at _ranking_ tasks. [AgentTime](https://arxiv.org/abs/2610.09944) agrees on overestimates. Opus 5.6 instead [usually assumes the model does the work](https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6), so S/M/L can mean different things per model [inferred].
- **Rationalising:** explanations can [justify a biased answer without naming the bias](https://arxiv.org/abs/2305.04388) (2023 models). Models [stick to their own visible answer](https://www.nature.com/articles/s42256-026-01217-9); the effect vanished when it was attributed to another model. A fresh reviewer should judge payoff [inferred].
- **Stacked prompts:** in compound-engineering, adding "right-size" prose beside "do more" prose did nothing measurable; deleting the conflicting text worked. Downstream skills rebuilt what planning had cut [source: plan sizing].
- **Labels:** mattpocock [rejected impact, reversibility and confidence tags](https://github.com/mattpocock/skills/blob/main/.out-of-scope/grilling-question-metadata.md): longer, and no more reliable than the recommendation.

## Takeaway [inferred]

Combine A's challenger with C's trigger: the harder option names the concrete later change or harm it removes, with repository evidence; otherwise the smallest wins. Put it in the recommendation sentence, not a score. Change "first option that fully works" in the same edit, or builders will undo the choice.
