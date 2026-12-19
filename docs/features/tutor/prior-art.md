# Prior art: tutor mode (Socratic, never writes the learner's work)

Source check (opus, 2026-12-14): 45 [source] claims: 41 confirmed, 2 partly supported, 2 imprecise, 0 not opened; 1
not supported as worded (EPFL judge). 1 [inferred] claim did not follow (training needs a GPU). All fixed below,
marked (corrected).

Gaps: Context7 quota exhausted (docs read by fetch instead). Anthropic's Learning style source (GitHub 404) and Claude.ai's Learning prompt text not found. ACM, PNAS, SSRN returned 403; the ACM answer-leakage paper is not cited. The study-mode prompt is a community extraction, not OpenAI-confirmed. No Codex skill tool-restriction field and no Codex output-style equivalent found. Codex docs came via learn.chatgpt.com redirects. Community repos were read, not run.

No widely used project does exactly "never write, never edit, never offer" on a coding agent. The closest are two community Claude Code repos (README claims only).

## Four approaches

**A. Prompt-only (system prompt, skill, CLAUDE.md).** One persona prompt; nothing enforces it.

- Used by: Khanmigo ([prompt tells the model to ask questions and give "not the answer itself"](https://blog.khanacademy.org/how-we-built-ai-tutoring-tools/)); ChatGPT study mode ([custom system instructions, "inconsistent behavior and mistakes"](https://openai.com/index/chatgpt-study-mode/)); [rafaelmmiller/Claude-Socratic](https://github.com/rafaelmmiller/Claude-Socratic/tree/main/) (CLAUDE.md forbids Edit/Write).
- Good at: cheap, one text file; portable to Codex via SKILL.md or AGENTS.md [inferred].
- Cost: leaks [source]. [Help Center](https://help.openai.com/en/articles/11780217-using-study-mode-in-chatgpt): study mode "may sometimes provide a direct answer". [CS50 2025](https://cs.harvard.edu/malan/publications/fp0627-liu.pdf): "instruction dilution"; 22% of 10M duck messages and 48% of conversations had code blocks, worse after GPT-4 to GPT-4o (20% to 25% of messages). [SHAPE](https://aclanthology.org/2026.acl-long.529.pdf): Claude Opus 4.5 safety 93.82 by default, 31.59 under refusal suppression, 24.23 under role play (corrected). After compaction a skill keeps only its first 5,000 tokens ([skills](https://code.claude.com/docs/en/skills)).
- Bad fit: any hard "never" [inferred from the above].

**B. Output style (session persona).** A Markdown style file replaces the coding persona.

- Used by: Claude Code Learning and Explanatory ([output styles](https://code.claude.com/docs/en/output-styles)); Claude.ai Learning style ([Engadget, news](https://www.engadget.com/ai/anthropic-brings-claudes-learning-mode-to-regular-users-and-devs-170018471.html)).
- Good at: persists, since instructions are "sent with every request"; plugins ship `output-styles/`; `force-for-plugin` auto-applies; `keep-coding-instructions: false` (the default) leaves out only the software-engineering section of the full system prompt (corrected) [all source, output styles].
- Cost: the docs say a style "doesn't guarantee that something always happens or never happens" [source]. Built-in Learning still does routine implementation and leaves `TODO(human)` [source], the opposite of "never write". No Codex equivalent found [inferred].
- Bad fit: Codex parity; hard guarantees [inferred].

**C. Prompt plus hard tool restriction.** A persona prompt plus deny rules or hooks.

- Used by: [socratiskill](https://github.com/VicBa2000/socratiskill) (README: PreToolUse gate on Write/Edit/MultiEdit/NotebookEdit for files that already exist; new skeleton-shaped files up to 80 lines are allowed and level 1 has no gate (corrected); Bash `>`, `tee`, `sed -i`, `git apply`; per-turn reminder injected because soft rules "drift"; hint ladder).
- Good at: [permission rules are "enforced by Claude Code, not by the model"](https://code.claude.com/docs/en/permissions); [deny rules block in every mode](https://code.claude.com/docs/en/permission-modes) [source].
- Cost: socratiskill's README: "The gate blocks tools, not text", so code pasted into chat is not stopped [source]. [Bash deny rules are "not a security boundary"](https://code.claude.com/docs/en/permissions) [source]. A plugin hook fires whenever the plugin is enabled, so it would need a state gate; but hooks declared in a skill's frontmatter run only once the skill is invoked and are removed on exit, `/clear` or `/resume` ([hooks](https://code.claude.com/docs/en/hooks)) [source] (corrected: left out before). Codex: hooks need `/hooks` trust review, are ["a useful guardrail, not a complete enforcement boundary"](https://learn.chatgpt.com/docs/hooks) [source].
- Bad fit: leak prevention in chat text [source, socratiskill].

**D. Fine-tuned or architecture-gated.** Train a tutor, or wrap stock models in extra agents.

- Used by: [SocraticLM](https://github.com/Ljyustc/SocraticLM) (35K-dialogue SocraTeach, math); CS50 V3 (GPT-4o-mini tuned on 50 conversations); SHAPE's mastery gate; [EPFL](https://arxiv.org/html/2604.18660v1) judge plus refiner; [LearnLM](https://arxiv.org/html/2407.12687v3) (prompting "limits" and drops as conversations grow).
- Good at: robust. SHAPE's training-free gate lifts Opus 4.5 worst-case safety 24.23 to 92.25 (Pedagogy score 82.35 to 68.70); EPFL reason-first cut leakage 88% to 10% on MCQ but only 88% to 41% on coding; with Qwen-32B as the tutor, leakage fell 46% to 4% with a judge plus refiner and 46% to 2% with reason-first (corrected) [source].
- Cost: SocraticLM leaked after about 2.37 turns (EPFL) and scored 2-6 safety in SHAPE [source]. SocraticLM trained on local GPUs, but CS50 V3 fine-tuned GPT-4o-mini through OpenAI's API, no own GPU (corrected) [source]; Claude offers no such fine-tune here [assumed].
- Bad fit: stock Claude, no GPU. The non-training parts (reason first, judge) are reachable at prompt time [inferred].

## Constraints from the docs

- Skill restricts tools? Only for one turn. `disallowed-tools` applies "during the turn in which you or Claude invoke the skill"; `allowed-tools` only pre-approves ([skills](https://code.claude.com/docs/en/skills)).
- Style persists? Yes, every request; a switch applies on the next message ([output styles](https://code.claude.com/docs/en/output-styles)).
- Block writes in Claude Code: a PreToolUse hook returning `permissionDecision: "deny"` or exit 2 ([hooks](https://code.claude.com/docs/en/hooks)); `permissions.deny` on `Edit` covers all built-in editing tools ([permissions](https://code.claude.com/docs/en/permissions)); `claude --agent` or the `agent` setting applies an agent's `disallowedTools` to the whole session, but Bash needs its own deny rules ([sub-agents](https://code.claude.com/docs/en/sub-agents)). Plan mode is not enough: shell commands can change files ([permission modes](https://code.claude.com/docs/en/permission-modes)).
- Codex: `sandbox_mode = "read-only"` ([approvals](https://learn.chatgpt.com/docs/agent-approvals-security)); PreToolUse can deny `apply_patch` and Bash ([hooks](https://learn.chatgpt.com/docs/hooks)); AGENTS.md loads at session start ([AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)); custom prompts are deprecated for skills ([custom prompts](https://learn.chatgpt.com/docs/custom-prompts)).

## Mitigations and a conflict

- Few-shot examples, a small fine-tune and model-graded evals ([CS50 2025](https://cs.harvard.edu/malan/publications/fp0627-liu.pdf)); per-turn reminder injection (socratiskill); reason before replying and a leak judge (EPFL) [source].
- Khan Academy found ["the rule needed more nuance"](https://blog.khanacademy.org/built-in-the-open-how-pilot-districts-shaped-the-reimagined-khan-academy/); Claude-Socratic gives a direct hint after failed exchanges [source]. Both conflict with a strict "never" [inferred].
