# Prior art: keeping staged skills small

**Gaps:** no reproduction in our flows; Task Master has no `SKILL.md`, so it is left out; no report found of an automatic prompt optimiser used on a gated flow. Papers read in part.

Labels: **M** measured by me, **V** verified in a fetched source, **I** inferred. Repositories read at their 2026-12-22 HEAD.

**Source check** (fresh agent, other model, 2026-12-22): 41 sourced claims, 39 confirmed, 2 not supported (corrected
below), 0 couldn't open. Of 10 inferences 4 follow from the pages, 2 partly, 4 rest on our own measurements only.

## Check first: the Codex limit

In 0.179.0 the core path cuts at [8,000 bytes](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/ext/skills/src/render.rs#L25) [only for "agent plugin" skills](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/ext/skills/src/host_prompt.rs#L84); a second path cuts [every skill it injects](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/ext/skills/src/extension.rs#L456) (V). compound-engineering ties that to a root `plugin.json` with an agent-plugins.org `$schema`, and [omits it](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/docs/specs/agent-plugins.md) (V). An [open issue](https://github.com/openai/codex/issues/37463) asks to cap every skill. Our measured cut came from that field (M, [grounding/limits.md](grounding/limits.md)).

## Approaches

### A. Small kernel, required read per phase

`SKILL.md` keeps outcome, order, gates and stop rules. Each phase's rules sit in a file named at the step.

- **compound-engineering**: `ce-plan` 7,890 bytes, `lfg` 7,928; `ce-plan`'s references total 398 KB (M). Decisions: a [ratchet test](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/tests/codex-skill-prompt-budget.test.ts) at 8,000 bytes; ["a read made before that phase does not satisfy it"](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/skills/ce-plan/SKILL.md).
- **GSD Core**: 5 KB command, but it eagerly includes a 98 KB workflow (M). Its ADR calls eager includes [gaming the metric](https://github.com/open-gsd/gsd-core/blob/83604648bcfb09ff72c706d214ba37ced47e0df9/docs/adr/1610-workflow-agent-size-budget-ratchet.md#decision); only reads at the step count (V). Splitting out optional detail saved [9-35% per workflow, 16.5% overall](https://github.com/open-gsd/gsd-core/blob/83604648bcfb09ff72c706d214ba37ced47e0df9/tests/fixtures/compact-content-benchmark-baseline.json) (V).
- **Good at:** can fit every host limit when each file stays under the read limits [inferred]; one build step can emit the files [inferred].
- **Costs:** full runs can read [as many bytes as before](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/docs/solutions/skill-design/size-driven-skill-restructure.md) [source].
- **Bad fit:** text every run needs, or [safety-critical logic](https://github.com/open-gsd/gsd-core/blob/83604648bcfb09ff72c706d214ba37ced47e0df9/docs/PARTITION-RULES.md) [source].

### B. Chain of step files

A stub starts a renderer; each step names the next file.

- **BMAD** `bmad-build`: [stub](https://github.com/bmad-code-org/BMAD-METHOD/blob/466d3822ba28eeff215d08a52500b2aa4df06cf3/skills/method/bmad-build/SKILL.md) 1,839 bytes, workflow 5,197, steps 1,264-12,202; a full route is 43 KB (M). Decisions: [one step file at a time](https://github.com/bmad-code-org/BMAD-METHOD/blob/466d3822ba28eeff215d08a52500b2aa4df06cf3/skills/method/bmad-build/workflow.md#workflow-architecture), progress in the plan's frontmatter (V).
- **Good at:** smallest load at any moment [inferred].
- **Costs:** the renderer needs `uv`, else the skill stops [source]; rules spanning steps must be repeated or stay in the kernel [inferred].
- **Bad fit:** flows that jump between phases or call each other [inferred].

### C. A program owns the sequence

An engine holds state and gates; the agent gets one command at a time.

- **spec-kit**: commands of 8-22 KB (M). A [80-line YAML workflow](https://github.com/github/spec-kit/blob/571736d35db0f0611f2faf90bc0703f2eb632670/workflows/speckit/workflow.yml) runs specify, gate, plan, gate, tasks, implement; each step [calls the agent's CLI](https://github.com/github/spec-kit/blob/571736d35db0f0611f2faf90bc0703f2eb632670/docs/workflow-steps/types.md#command-steps-default); gates [pause and resume](https://github.com/github/spec-kit/blob/571736d35db0f0611f2faf90bc0703f2eb632670/docs/workflows/overview.md#run-review-and-resume) (V).
- **Good at:** steps can't be skipped [inferred].
- **Costs:** a runtime per host; conversation is lost between steps [inferred].
- **Bad fit:** flows that ask the user mid-phase [inferred].

### D. One file, trimmed to the limit

- **superpowers**: largest skills 19,980 and 19,928 bytes (M); a [test fails at 20,000](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/tests/skill-size/test-skill-size.sh); rarely needed text moves to references (V).
- **Good at:** few extra reads [inferred].
- **Costs:** stays above Codex's 8,000 where that applies (M).
- **Bad fit:** our big five, which need more than half cut [inferred].

Counterexample: Anthropic's own `claude-api` `SKILL.md` is 114,747 bytes; [`skill-creator`](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/skill-creator/SKILL.md) 33,168 (M).

## Official docs (V)

- [Agent Skills](https://agentskills.io/specification#progressive-disclosure): under 5,000 tokens and 500 lines recommended; references one level deep.
- [Anthropic](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices#avoid-deeply-nested-references): nested files may be read only in part; evaluations come first.
- [Claude Code](https://code.claude.com/docs/en/skills#skill-content-lifecycle): after compaction, the first 5,000 tokens per skill, 25,000 for all; rules that must always hold belong in a [hook](https://code.claude.com/docs/en/skills#claude-stops-following-a-skill).
- [Codex](https://learn.chatgpt.com/docs/build-skills): reads the full `SKILL.md`; doesn't mention the cut.
- [Antigravity](https://antigravity.google/docs/skills/#size-limits-and-token-budgets): 24,000 bytes when preloaded; 800 lines or 46,080 bytes per file read.
- [opencode](https://opencode.ai/docs/skills/#loading): loads the body plus up to ten file paths; no size limit stated.

## Evidence

- **Split versus flat, same content** ([SkillJuror](https://arxiv.org/abs/2606.11543), GPT-5.4 in Codex, 82 tasks): 189 against 172 passes of 410, interval ±6 points, so not significant. Worse where exact formats or thresholds decide.
- **Loading on demand** ([Skill Blocks](https://arxiv.org/abs/2608.14943), GPT-5.5): 53-73% less effective input on large multi-turn skills; no quality difference detected, equivalence not shown.
- **Compression** ([SkillZip Pro](https://arxiv.org/abs/2608.30785), Qwen and Kimi): 38% off without loss; an unprotected 71% cost up to 26 points.
- **Length** ([SkillsBench](https://arxiv.org/abs/2602.12670)): gains of 19-21.5 points for shorter skills, 0.7 for the longest (five tasks, different tasks per group).
- **Instruction count** ([IFScale](https://arxiv.org/abs/2507.11538), 20 models of 2025): best model 68% at 500 instructions; earlier ones favoured. Keyword task only.
- **Skill compliance** ([Skill-Use](https://arxiv.org/abs/2608.04828), eight models): at best 0.638 once triggered.
- **Are files opened?** [compound-engineering](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/docs/solutions/skill-design/size-driven-skill-restructure.md#pointer-following-measured), 44 runs on Claude Code, Codex and Grok: no needed file was missed. Project's own test, not independent.

## Pitfalls (V)

- **A stub that summarises suppresses the read:** [0/5 against 5/5 inline](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/docs/solutions/skill-design/post-menu-routing-belongs-inline.md); naming what only the file holds gave 48/48.
- **Loading everything early:** Claude read 15 references up front, losing the saving (same restructure document).
- **Silent cuts in reads:** Codex drops the middle of [outputs over 10,000 tokens](https://github.com/EveryInc/compound-engineering-plugin/issues/2030), often when files are joined.
- **Compaction:** a "five rounds maximum" rule past 20,000 characters vanished; [one task ran 18+ rounds](https://github.com/obra/superpowers/issues/2481). In our /fix, /implement, /refactor, /upgrade and /review-code, the last two or three phases start past byte 20,000 (M).
- **Shortened rules turn absolute,** and a gate stated in both kernel and reference asks twice or drifts ([restructuring rules](https://github.com/EveryInc/compound-engineering-plugin/blob/624c2b9dc361fc1def4a6fbee9886f607bdf5ab1/.agents/skills/ce-skill-work/references/edit-skill.md)).
- **Skipped setup:** BMAD agents [guessed variables and skipped steps](https://github.com/bmad-code-org/BMAD-METHOD/blob/466d3822ba28eeff215d08a52500b2aa4df06cf3/CHANGELOG.md#L345).
- **Permission prompts:** Claude Code [asks before reading files outside the project](https://github.com/anthropics/claude-code/issues/15757#issuecomment-5310077558) unless `allowed-tools` permits it.
