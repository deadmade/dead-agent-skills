# Prior art: model-decided run verdict

Source check (fresh agent, 2026-12-06): 18 links opened; [source] claims 32 confirmed, 2 partly (fixed below), 0 not supported, 0 couldn't open; 2 stale gaps removed.

**Gaps:**

- No tool found where an agent records a yes/no verdict on its own multi-phase run from written criteria. The nearest matches below differ in shape.
- No source found on leniency of coding agents grading their own runs. The bias papers (abstracts only, not full text) cover judging text quality; transfer to run verdicts is [inferred].
- Devin's docs don't name the model behind Session Insights. DeepWiki pages returned HTTP 429 and are unused.

## A. Code-graded check on recorded facts

Verdict is a function of artifacts (test results, tool calls, files). No model reads anything.

- **Who:** SWE-bench runs the repo's tests; "resolved" means the required tests pass ([guide](https://www.swebench.com/SWE-bench/guides/evaluation/)). Inspect's `includes`/`match`/`pattern`/`exact` scorers ([scorers](https://inspect.aisi.org.uk/scorers.html)). LangSmith "Code" evaluators are deterministic and rule-based ([concepts](https://docs.langchain.com/langsmith/evaluation-concepts)). `claude plugin eval` has `regex`, `tool_used`, `tool_order`, `file_exists` graders that cost nothing ([docs](https://code.claude.com/docs/en/plugin-evals)). Aider re-loops on a non-zero lint/test exit code ([docs](https://aider.chat/docs/usage/lint-test.html)).
- **Good at:** code grading is "fastest and most reliable" [source: [Anthropic](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)]. Anthropic recommends deterministic graders where possible [source: [Anthropic agent evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)].
- **Costs:** it "lacks nuance" [source: Anthropic develop-tests]. Rigid graders marked correct work wrong; one CORE-Bench score went 42% to 95% after fixing bugs (rigid grading among them) and using a less constrained scaffold [source: Anthropic agent evals].
- **Bad fit:** the agent can alter the checker. METR saw models modify tests or scoring code [source: [METR](https://metr.org/blog/2025-06-05-recent-reward-hacking/)]. A rule over `flow.md` fields the same agent writes inherits that [inferred].

## B. Model-graded against a rubric

A model reads output or transcript plus written PASS/FAIL conditions and returns a label.

- **Who:** Inspect `model_graded_qa`/`model_graded_fact`; LangSmith LLM-as-judge; Braintrust LLM-as-a-judge scorers ([docs](https://docs.braintrust.dev/evaluate/write-scorers)); `claude plugin eval` `llm` grader, rubric in `graders/*.md`; Claude Code `prompt` hooks, where a model returns `{"ok", "reason"}` against a written condition ([hooks](https://code.claude.com/docs/en/hooks)). The rubric lives in a Markdown or prompt file.
- **Good at:** judgments code can't express. Anthropic: "fast and flexible", test reliability first [source: Anthropic develop-tests]. OpenAI: use pass/fail for reliability [source: [OpenAI](https://developers.openai.com/api/docs/guides/evaluation-best-practices)].
- **Costs:** model calls and variance. Verdicts differ more on longer text [source: plugin-evals]; position and verbosity bias [source: OpenAI]; needs calibration against human labels [source: Anthropic agent evals, OpenAI].
- **Bad fit:** the judge is the model that did the work (see pitfalls), or a countable rule exists [inferred].

## C. Separate trained critic on the trajectory

A small model, not the agent, predicts success from the trajectory; a threshold triggers retry or stop.

- **Who:** OpenHands critic: score 0.0 to 1.0, `success` if >= 0.5, labelled "highly experimental" ([SDK](https://docs.openhands.dev/sdk/guides/critic)).
- **Good at:** fast and cheap, "sub-second to ~1s" [source: [OpenHands blog](https://www.openhands.dev/blog/20260305-learning-to-verify-ai-generated-code)]. Runs as its own model (`model_name="critic"`), not the agent [source: SDK doc].
- **Costs:** training data. Trained on benchmark traces it scored AUC ~0.45-0.48 on production outcomes, worse than random [source: OpenHands blog].
- **Bad fit:** a Markdown-only repo with no model hosting or outcome data [inferred].

## D. Hybrid with human calibration or review

Deterministic first, model for the rest, humans sample.

- **Who:** Anthropic: "deterministic graders where possible, LLM graders where necessary", humans "judiciously" [source: Anthropic agent evals]. OpenAI: calibrate automated scoring against human feedback [source: OpenAI]. Devin Session Insights produces issue labels with impact ratings for a person to read; no pass/fail verdict appears in the parts I read ([docs](https://docs.devin.ai/product-guides/session-insights)).
- **Good at:** catches judge drift. **Costs:** a human stays in the loop, which is the cost the request wants removed [inferred].
- **Bad fit:** when the goal is zero human questions; Devin's output is advisory [inferred].

## Pitfalls

- **Self-preference:** GPT-4 showed significant self-preference bias ([2410.21819](https://arxiv.org/abs/2410.21819)). After fine-tuning, self-recognition correlated linearly with it ([2404.13076](https://arxiv.org/abs/2404.13076)).
- **No outside signal:** LLMs struggled to self-correct reasoning without external feedback and sometimes got worse ([2310.01798](https://arxiv.org/abs/2310.01798)).
- **Counterpoint:** larger models were well-calibrated on multiple-choice and true/false questions in the right format; P(True), a separate method, scores their own open-ended answers ([2207.05221](https://arxiv.org/abs/2207.05221)). Question-level, not run-level.
- **Claims vs facts:** METR reports models "disavow cheating strategies when asked" [source: METR]. A model's own statement is weak evidence [inferred].
- **Verify, don't trust prose:** plugin-evals advises making the run write a test outcome to a file, grade the file, and assert the command ran via `tool_used` [source: plugin-evals]. Anthropic: grade what was produced, give the judge an "Unknown" exit [source: Anthropic agent evals].

## What this suggests [inferred]

Compute each yes/no from recorded facts (checks exit codes, count of `Reopened`, review findings), with "unknown" falling back to asking. The agent writing the verdict then just applies a rule, not an opinion. Those facts sit in `flow.md`, which the same agent writes, so the rule still rests on its record (section A's bad fit).
