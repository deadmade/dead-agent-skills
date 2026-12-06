# Prior art: explain vs teach skills

Source check (2026-12-05, live `main` of every repo): 25 [source] claims confirmed, 2 partly supported (corrected
below), 0 not supported, 0 couldn't open. Of the [inferred] claims, 1 was overstated, 1 weak and 1 partly contradicted
by a cited source; all are corrected below. One claim that cited nothing turned out unsupported and is removed.

Gaps: Cursor, Windsurf, Continue prompt libraries and Codex slash commands were not checked. Every's coding-tutor: only the opening of its SKILL.md loaded (GitHub paths 404, DeepWiki 429). cstack's `how` critic panel: README only, file 404. PNAS and SAGE papers returned 403; I read the PMC copy and the APS summary. The output-styles page lists Explanatory and Learning as built-in, while the plugin READMEs call the style "deprecated"; unresolved. `obra/superpowers` and `anthropics/skills` ship no explain or teach skill (README skill list and folder listing checked).

## Answer first

[inferred] Where explain and tutor combine (Learning style, study mode), it is a session mode, not a skill. Skills split them by routing text, by always-on style versus on-demand skill, or by layering. The one-shot explainers have diagrams in common. Only pstack `teach` gives the smallest answer first and adds layers on request. explain-code opens with an analogy, and only pstack `how` names a read-only subagent (corrected after the source check).

## Four approaches

**A. Inline insights (session style).** Instructions injected each session add 2-3 point `Insight` blocks around normal task output; Learning also leaves a `TODO(human)` for you. [Docs](https://code.claude.com/docs/en/output-styles#learning), [hook source](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/learning-output-style/hooks-handlers/session-start.sh). Used by Claude Code's built-ins and official plugins.

- Good: points are codebase-specific, not generic [source: [README](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/explanatory-output-style/README.md)].
- Costs: longer output by design; instructions, not guarantees [source: docs, "How output styles work"]. One user found the plugin "too textbook-like" [source: [issue 10782](https://github.com/anthropics/claude-code/issues/10782)].
- Bad fit: explaining a topic when no task is running [inferred].

**B. One-shot explainer skill, chat output.** The user invokes it; it reads code and answers in chat. [explain-code](https://skillmd.com/skills/helderberto/explain-code): analogy, ASCII diagram, walkthrough, gotcha. pstack [`how`](https://github.com/backnotprop/pstack/blob/main/skills/how/SKILL.md): one read-only subagent writes for a senior engineer, presented without substantial rewriting. [`why`](https://github.com/backnotprop/pstack/blob/main/skills/why/SKILL.md): answers from commits and PRs, marks inferences. [`teach`](https://github.com/backnotprop/pstack/blob/main/skills/teach/SKILL.md): runs both, weaves one answer, "No quizzes". Copilot [`/explain`](https://docs.github.com/en/copilot/reference/chat-cheat-sheet) is the thin version: a one-line description, selection in [source]; the page says nothing about depth control.

- Good: cheap; depth on request [source: teach step 3]; rationale kept apart from mechanism [inferred].
- Costs: level is read from the conversation, "not quizzed out of them" [source: teach step 1]; for `how`, correctness rests on one subagent's reading, while `teach` also reads the code itself [inferred].
- Bad fit: the reader must retain it [inferred].

**C. One-shot explainer as a rendered page.** [visual-explainer](https://github.com/nicobailon/visual-explainer/blob/main/plugins/visual-explainer/SKILL.md) writes one self-contained HTML page: figures lead, text captions, first viewport is the answer, a render script checks the page. `/fact-check` checks a document against code [source: [README](https://github.com/nicobailon/visual-explainer)]. Popularity not checked.

- Good: replaces ASCII art and box-drawing tables; paragraphs of 1-3 sentences [source].
- Costs: must read a style guide before writing the HTML and run a render script after it [source]; heavier per explanation [inferred].
- Bad fit: quick questions; sessions with no browser [inferred].

**D. Stateful tutor.** Persisted state plus retrieval practice. [mattpocock `teach`](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/teach/SKILL.md): MISSION.md, learning records, lessons. [claude-tutor](https://github.com/kubilaiswf/claude-tutor): syllabus, cards, mastery gates, separate `/teach /quiz /exam /review`. [coding-tutor](https://www.skills.sh/everyinc/compound-engineering-plugin/coding-tutor): `/teach-me` and `/quiz-me`. [ChatGPT study mode](https://openai.com/index/chatgpt-study-mode/): asks questions to calibrate level; toggles on and off mid-conversation. Audience is asked for up front (study mode's calibrating questions, claude-tutor's placement diagnostic).

- Good: retention; practice tests rate high utility, rereading low [source: [APS summary](https://www.psychologicalscience.org/publications/journals/pspi/learning-techniques.html)].
- Costs: multi-session state. claude-tutor calls its gates "strong defaults, not hard guarantees" and warns long sessions drift [source]; OpenAI admits "inconsistent behavior and mistakes" [source].
- Bad fit: a one-off question; claude-tutor says it "will sometimes feel harder" than asking an AI [source].

## How they separate the two

- Routing text: explain-code's description says not for "multi-session concept learning (use /teach)" [source].
- Always-on versus on-demand: output style for every response, skill for one kind of task [source: [docs table](https://code.claude.com/docs/en/output-styles#choose-between-an-output-style-and-other-features)].
- Layering: pstack `teach` sits on `how` and `why`; no quizzes [source].
- Carve-out: anthropics/skills [discernment-nudge](https://github.com/anthropics/skills/blob/main/skills/discernment-nudge/SKILL.md) skips "purely educational explanations" [source]. That shows only that this one optional skill stays silent on explanations, not that explainers lack a fact-check.

## Pitfalls

- Wall of text: pstack `teach`: "Never a wall of text" [source]. (Issue 10782 is about tone, "textbook-like", not length.)
- Unsourced claims: asked "What is the answer?", GPT-4 was right 51% of the time on practice problems; the tutor variant embedded verified solutions [source: [Bastani, PNAS](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/)]. mattpocock `teach`: "Never trust your parametric knowledge" [source]. [academy-guide](https://github.com/anthropics/skills/blob/main/skills/academy-guide/SKILL.md): never name content not read this conversation [source].
- Wrong level: claude-tutor's README says over-explaining after competence hurts (expertise reversal) [source: README claim, not checked against Sweller].
- Illusion of understanding: in Anthropic's [RCT](https://www.anthropic.com/research/AI-assistance-coding-skills) (n=52) AI users scored 50% versus 67%; the best AI users asked for explanations or conceptual questions; no causal link drawn, quiz minutes later [source]. Bastani's students did not notice their lower learning [source]. mattpocock `teach`: fluency gives "an illusory sense of mastery" [source]. An explain-only skill sits closer to rereading (low utility) [inferred], but the RCT ties _asking for explanations_ while coding to higher scores (65% or more) [source], so explaining helps retention when the reader is also doing something.

## For this repo [inferred]

- Approach B fits, layered like pstack (mechanism, then rationale, then depth on request); `/understand` stays approach D.
- Say in the description what it is not for, and end with a hand-off to `/understand`.
- Require file or commit citations and marked inferences.
