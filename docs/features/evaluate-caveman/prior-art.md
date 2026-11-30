# Prior art: say less, read less

Source check: 46 confirmed (3 more partly supported), 4 not supported, 0 couldn't open. Corrections applied below.

Gaps: only READMEs and an abstract were read for RTK, Headroom and LLMLingua, not their source files. Their savings figures are self-reported; no independent measurement of them was found. OSV was queried by API POST, not its web UI.

## Tool facts (caveman)

- What it is: a skill (/caveman, /ultracave, /megacave) plus a local proxy/CLI that shrinks tool output with every original recoverable [source: https://api.github.com/repos/JuliusBrussee/caveman]; the CLI also routes models ("Auto") and sends telemetry [source: README, Auto and Privacy].
- Licence: Apache-2.0 for repo and npm package [source: https://api.github.com/repos/JuliusBrussee/caveman, https://registry.npmjs.org/@caveman-ai/cli].
- Latest release: v5.1.0, 2026-11-30 [source: https://api.github.com/repos/JuliusBrussee/caveman/releases/latest].
- Activity: pushed 2026-11-30, about 124k stars, 122 open issues, created 2026-04-04, one main author (partly supported: last 3 commits and the one npm maintainer) [source: https://api.github.com/repos/JuliusBrussee/caveman/commits?per_page=3].
- Needs: Node.js 22.13+ for the CLI; skills need Node.js 18+ for the all-agents install (the earlier "skill alone needs no runtime" was not supported); Auto needs a free Caveman account [source: https://raw.githubusercontent.com/JuliusBrussee/caveman/main/README.md, Install and Auto].
- Telemetry: the CLI sends usage stats by default (commands, token counts, install ID, OS, IP); Auto sends your latest ask and attachments to Caveman Cloud [source: README, Privacy].
- Security: no published advisories [source: https://api.github.com/repos/JuliusBrussee/caveman/security-advisories]; OSV returned no records for npm `@caveman-ai/cli` [source: https://api.osv.dev/v1/query].
- Outside mention (vendor blog): JetBrains, 86 SkillsBench tasks, activation forced: 8.5% fewer output tokens vs 65% advertised, no detectable quality loss (p=0.82) [source: https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/, Findings 1-2].
- Claim check, /caveman vs "Answer concisely.": the harness's honest delta is skill vs the terse control [source: https://raw.githubusercontent.com/JuliusBrussee/caveman/main/evals/README.md, The three arms]. Measured median: caveman 3%, ultracave 35%, megacave 9%; n=10, single run, output length only, 3.1.0 text not re-run since 3.2.0 [source: https://raw.githubusercontent.com/JuliusBrussee/caveman/main/docs/HONEST-NUMBERS.md, The measured numbers]. Verdict: stated honestly; /caveman is about a plain "be concise" prompt, the 35% is /ultracave. No fidelity snapshot is committed, so no quality claim [source: evals/README.md, Fidelity]. The rules cost about 1,160 input tokens [source: README, Say less].

## Approaches

### A. Instruction-level terseness (say less)

Shape: a style prompt tells the model to answer shortly. Used by Claude Code's Concise style, caveman, Headroom's verbosity steering.
- Concise: result first, no preamble or recap, full content kept for errors, failing tests, safety warnings; v2.1.237+ [source: https://code.claude.com/docs/en/output-styles, Concise]. A style is an instruction, not a guarantee [source: same, intro note].
- Headroom appends a terse note to the end of the system prompt so the cache still hits; off by default [source: https://github.com/headroomlabs-ai/headroom, Output token reduction].
Good at: no infrastructure. Costs: input tokens each turn; small gain on agent work. Bad fit: pay-per-request billing and terse coding Q&A [source: HONEST-NUMBERS, When caveman loses; reporter estimated, not measured, a net loss in https://github.com/JuliusBrussee/caveman/issues/145]. [inferred] Output is a minor share of agent cost, and Concise already exists, so a new skill adds little.

### B. Per-command filters via hook (read less, deterministic)

Shape: a hook rewrites shell commands so known tools emit summaries. Used by RTK.
- RTK: 100+ filters, failures only for test commands, "never blocks", raw output via `rtk bypass`; Claude Code and Codex hooks [source: https://github.com/rtk-ai/rtk, Out of the box and Works in your agent]. It claims no prompt-cache break because output is filtered once before entering the conversation [source: same, callout].
- Claude Code supports it natively: PostToolUse `updatedToolOutput` replaces the result; a wrong shape is ignored for built-in tools; MCP output is not schema-checked [source: https://code.claude.com/docs/en/hooks, PostToolUse decision control].
Good at: predictable, fast. Costs: one filter per tool. Bad fit: [inferred] unlisted commands and Read/Grep output (RTK passes built-in tools through by default).

### C. Local proxy or content-aware compressor

Shape: loopback proxy or library compresses tool output by content type, originals retrievable. Used by Headroom, caveman proxy, and this repo's headroom-trim.
- Headroom: routes JSON, code (AST) and text to different compressors; compresses only new bytes so the prefix stays identical; retrieval tool for originals [source: Headroom README, What's inside]. 21-57% input savings on four scenarios, little on prose [source: same, Proof].
- caveman trim-2: query-aware line selection; 42.9% cheaper over 32 tasks, n=1 each, vendor benchmark [source: caveman README, Read less].
Good at: breadth. Costs: a daemon and model dependencies. Bad fit: [source] gateways that strip `cache_control` bill the whole history uncached [source: https://code.claude.com/docs/en/prompt-caching, Where the cache lives]; [inferred] anything that must not see full requests, as caveman's proxy does.

### D. Learned prompt compression

Shape: token-level iterative compression with a budget controller (the earlier "small LM drops low-information tokens" was not supported); LLMLingua claims up to 20x with little loss on GSM8K, BBH, ShareGPT, Arxiv-March23 [source: https://arxiv.org/abs/2310.05736]. Good at: long prompts, RAG. Bad fit: [inferred] code and exact error text, and agent tool loops it was not tested on.

## Constraints from official docs

- Cache is exact-prefix; a system prompt change invalidates all after it. Output-style switches arrive as a conversation message and keep the cache; plugin skills and hooks append without invalidating; changing the tool-definition set can invalidate [source: prompt-caching page, Actions that invalidate the cache; Changing output style].
- Cache read is 0.1x base input on most models, 0.05x on Sonnet 5.5 and Opus 5.5; 5-minute write 1.25x [source: https://platform.claude.com/docs/en/about-claude/pricing, Prompt caching]. [inferred] Rewriting old results costs a cache write, so trimming fresh output is the safe move.
- PostToolUse runs after the tool; telemetry keeps the original, and stripped error detail can mislead Claude [source: hooks page, PostToolUse warning]. A failing hook is non-blocking by default [source: hooks page, Exit code output].

## Pitfalls

- Oversold savings: 65% advertised vs 8.5% measured [source: JetBrains blog]; one Cursor A/B showed 4.3M vs 1M tokens, not reproducible [source: HONEST-NUMBERS, #550 item].
- Lost information: caveman's benchmark needed 3 `caveman_retrieve` recoveries in 32 tasks [source: caveman README, Read less].
- Noise: JetBrains' first 10-task run showed -29.5%, gone at scale [source: JetBrains blog, Finding 1].
