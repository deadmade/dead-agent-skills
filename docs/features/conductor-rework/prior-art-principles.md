# Prior art: pstack principles

**Source check** ([source-check-prior-art-principles.md](source-check-prior-art-principles.md), opus): every fact in §1-3
confirmed (word counts, refs, poteto-mode, issues 726 and 864, PR 633, PR 1335, the outside sources), 2 not supported (§4
A's churn count and "no measured gain", corrected below), [I] claims 4 follow / 3 partly / 1 doesn't (B's no-overlap
list, corrected). Partly: build-the-lever also says "the smallest script... never a framework", and never-block-on-the-human
also says "Product direction comes from the human", so both clash less with ponytail and our gates than §1 says.

Gaps: GitHub throttled (HTTP 429) mid-run, so reads were retried; all 24 principle SKILL.md were read at upstream commit
`eb55343ae3a4756eb49fee9367d1e870992414b4` (cursor/plugins main, 2026-11-30) through `gh api` contents and a tarball;
links below are blob-URL forms of those paths. Not researched: payoff of any principle in this repo; `anthropics/skills`
(read Anthropic's skill-authoring doc instead); Codex behaviour. Playbooks: grep plus six read. No weak-provenance rows.
Cursor's rules doc URL redirected to docs.grok.com. [S] = a fetched source says it; [I] = my inference.

## 1. The 24 principles

Base: `github.com/cursor/plugins/blob/eb55343.../pstack/skills/principle-<name>/SKILL.md` [S]. Words include frontmatter.
Refs = other pstack skills/playbooks naming it; all 24 also sit in poteto-mode's index and guide ch. 8. Abbreviations:
sp = superpowers, mp = mattpocock-picks, pt = ponytail, tob = tob-picks. Since our pin (6b03002, 115 commits back) upstream shrank five of
the six vendored ones (boundary-discipline 333 words with our port note, 136 now; redesign unchanged) and `architect`
(about 840, now 113) [S].

Vendored:

- **redesign-from-first-principles** (110): integrate a requirement as if foundational. Refs: refactoring, arena,
  no-comments. Phase: spec/plan (used: seams). Overlap: none.
- **boundary-discipline** (136): validate at the edge, trust types inside, pure logic. Refs: typescript-best-practices.
  Phase: spec/review (used). Overlap: mp `codebase-design`; builder-brief "Never cut". Main dropped "policy at the edge",
  which `seams.toml` leans on [I].
- **model-the-domain** (163): state machine or typed model, not scattered booleans. Refs: refactoring, feature.
  Phase: plan/review. Overlap: partial, mp `domain-modeling` (glossary, different).
- **type-system-discipline** (141): brand primitives, parse at boundaries. Refs: typescript-best-practices. Phase:
  build/review in typed stacks (C#). Overlap: none.
- **make-operations-idempotent** (167): converge whatever the partial prior run. Refs: none. Phase: plan/review for
  installer, sync, release scripts. Overlap: none.
- **separate-before-serializing-shared-state** (139): own file/branch per writer before locks. Refs: feature, arena,
  hillclimb. Phase: plan (parallel builders). Overlap: sp `dispatching-parallel-agents`; plan Files lists.

Skipped:

- **fix-root-causes** (188): a guard fixes only legitimate state. Refs: no-comments. Phase: fix. Overlap: sp
  `systematic-debugging` :10,:17; builder-brief root-cause line.
- **attack-the-premise** (167): after two failed fixes, test the shared premise. Refs: none. Phase: fix. Overlap:
  `systematic-debugging` :195-212.
- **prove-it-works** (119): verify the real artifact before done. Refs: arena, figure-it-out, 4 playbooks. Phase: build/fix. Overlap:
  sp `verification-before-completion`.
- **test-behavior-not-implementation** (228): break behaviour, change internals. Refs: none. Phase: build/review.
  Overlap: sp `test-driven-development/writing-good-tests.md`, mp `codebase-design`, builder-brief Tests, tob
  `mutation-testing`.
- **explain-the-number** (198): find what limits a measured number, what else it measured. Refs: none; it points to
  benchmark-checklist (skipped). Phase: evaluate. Overlap: none found.
- **sequence-verifiable-units** (147): small units, each checked. Refs: 7 playbooks. Phase: plan/build. Overlap: sp
  `writing-plans`, plan-shape `Size`.
- **subtract-before-you-add** (132): remove dead weight first. Refs: refactoring. Phase: plan. Overlap: pt "Deletion
  beats addition" (builder-brief), `ponytail-audit`.
- **laziness-protocol** (80): smallest diff. Refs: 3. Phase: build. Overlap: pt fully; builder-brief paraphrases it.
- **minimize-reader-load** (160): count layers and hidden state. Refs: refactoring. Phase: review. Overlap:
  `ponytail-review`, mp `improve-codebase-architecture`.
- **foundational-thinking** (111): data shape before logic. Refs: 2. Phase: plan. Overlap: `codebase-design`.
- **exhaust-the-design-space** (54): 2-3 prototypes; body is one sentence. Refs: prototype. Phase: spec. Overlap: sp
  `brainstorming` :156, vendored `arena`.
- **experience-first** (178): delight over convenience. Refs: none. Phase: UI specs only. Overlap: none.
- **migrate-callers-then-delete-legacy-apis** (90): applies "when no external users depend". Refs: refactoring. Phase:
  refactor. Unsafe for work repos with consumers [I].
- **outcome-oriented-execution** (136): planned intermediate breakage is fine. Refs: none. Phase: none; clashes with
  per-task green in /implement [I].
- **encode-lessons-in-structure** (83): repeated instruction becomes lint/check. Refs: show-me-your-work, 3 more.
  Phase: learn. Overlap: sp `writing-skills` "automate it".
- **build-the-lever** (193): write the rerunnable tool. Refs: hillclimb, worktree-cleanup. Phase: none; fights pt's
  smallest change [I].
- **guard-the-context-window** (69): one bullet. Refs: 5 playbooks. Phase: none (conductors already delegate).
- **never-block-on-the-human** (136): proceed on reversible work. Refs: figure-it-out. Phase: none; opposes Gates 1-2 [I].

Our vendored skills already name nine unvendored principles (architect, arena, no-comments, show-me-your-work at our
pin); at main three (fix-root-causes, prove-it-works, encode-lessons-in-structure) [S, local grep].

## 2. How pstack uses them

- [poteto-mode](https://github.com/cursor/plugins/blob/eb55343ae3a4756eb49fee9367d1e870992414b4/pstack/skills/poteto-mode/SKILL.md)
  inlines a 24-line index (trigger each), says read the leaf "in full for any principle you apply", and to cite only
  principles read. Leaves are `disable-model-invocation`, so `Read` by path is the only load. [S]
- [README](https://github.com/cursor/plugins/blob/eb55343ae3a4756eb49fee9367d1e870992414b4/pstack/README.md): files
  exist so skills "reference a principle by name"; poteto-mode stays in context every turn only as a Cursor custom mode;
  setup-pstack writes only a model-choice rule, no principles; "i don't believe in planning". MIT. [S]
- [LICENSE](https://github.com/cursor/plugins/blob/eb55343ae3a4756eb49fee9367d1e870992414b4/pstack/LICENSE): MIT,
  Copyright (c) 2026 Lauren Tan. [S]
- [Issue 726](https://github.com/cursor/plugins/issues/726): audit of 18 Claude Code runs: 0 read a principle. Follow-up
  (one model, 72 runs per arm): base 0/72; an unconditional per-playbook read list 68/72. Reads are not quality, nobody
  graded replies. [S]
- [Issue 864](https://github.com/cursor/plugins/issues/864): delegates read exactly the principles their brief named;
  three with no list read none, one read five. [S]
- [PR 633](https://github.com/cursor/plugins/pull/633) (maintainer's eval, 180 runs): the no-principle arm scored 117/132
  on cases the text "already covers", old text 119; rule-style text deleted a needed test. [S]
- [PR 1335](https://github.com/cursor/plugins/pull/1335) (open): moves all 24 under `poteto-mode/references`; our
  `pstack.ts` would fail "not found". [S+I]

## 3. Elsewhere

- [Claude Code best practices](https://code.claude.com/docs/en/best-practices): "Almost every guideline has exceptions"; write
  only what Claude can't find in the repo; a long file loses lines; rules that can't bend belong in a hook. [S]
- [Vercel](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals): skill never invoked in 56% of runs;
  an 8KB always-on index hit 100% against 79% for skills with explicit prompts. Next.js docs only. [S]
- [arXiv 2602.11988](https://arxiv.org/abs/2602.11988): context files did not raise success, cost +20%; they help for
  non-standard practices. [arXiv 2610.11007](https://arxiv.org/abs/2610.11007): irrelevant always-loaded rules lower
  compliance. [HumanLayer](https://www.humanlayer.dev/blog/writing-a-good-claude-md): about 150-200 instructions, system
  prompt takes about 50. [S]
- [SkillsBench](https://arxiv.org/abs/2602.12670): curated skills +16.6 points; focused skills of at most three modules
  beat exhaustive bundles. [S]
- [sp writing-skills](https://raw.githubusercontent.com/obra/superpowers/22f0b463e7a5e579904dd6211a520321035526f7/skills/writing-skills/SKILL.md):
  automate mechanical constraints; "no skill without a failing test first"; soft "prefer" wording fails under pressure. [S]
- [Cursor-style rules](https://docs.grok.com/build/agents-window/rules): four modes (always, by description, by glob,
  manual); rules under 500 lines; add one after a repeated mistake. [S]

## 4. Approaches

**A. Vendor all 18, load per phase.** Steps name two to four principles each, read by path. Good at: full vocabulary;
no dangling references. Costs: 2,469 more words on disk (about 3.3k tokens), each named one adds instructions and a
step to maintain, 8 of 18 largely duplicate packs we have, upstream churn (9 commits touched `pstack/` since our pin, e.g. #1249 "shorter
skill texts"; the 115 is the whole repository, corrected after the source check). Bad fit: little measured gain: issue
726 measured reads, not quality; PR 633 found a near-tie (119 vs 117) on cases the text already covers, but one leaf
(attack-the-premise) beat no principle by 29 points on its own skill (corrected; the report first said "no measured
gain").

**B. Curate three to five, name them in steps.** Candidates with no overlap in our packs: explain-the-number in
/evaluate, make-operations-idempotent as a plan-review lens; with partial overlap: encode-lessons-in-structure in /learn
(sp `writing-skills` "automate it") and model-the-domain (mp `domain-modeling`) (corrected: the report first listed all
four as no-overlap); plus
fix-root-causes and prove-it-works if dangling references matter. Good at: matches the evidence that named,
unconditional reads get read [S]; small. Costs: a trial per addition. Bad fit: wanting a general vocabulary.

**C. Fold gists into step text with override markers.** Quote the sentence, write our line (like `seams`). Good at:
nothing loaded, drift caught by check-repo. Costs: our wording to keep; needs the file vendored to quote; quoted lines
upstream dropped (e.g. "policy at the edge") must be re-quoted at sync [I].

**D. Skip, repair references.** Keep six; vendor or strip the three dangling ones. Good at: least context and upkeep,
best fit with the evidence above. Bad fit: nothing else covers numbers in /evaluate or lessons in /learn [I].
