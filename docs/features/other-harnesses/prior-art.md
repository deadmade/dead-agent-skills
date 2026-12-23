# Prior art: depending less on one model family

**Source check (fresh agent, other model, 2026-12-22):** 41 claims: 37 confirmed, 4 narrower than first written
(corrected below), 0 not supported, 0 couldn't open.

**Gaps:** nothing was installed or run, so compatibility below comes from docs and source. Context7 was out of quota. Some searches timed out, so there may be comparison studies of skills across models that I missed. Cursor's docs URLs served Grok Build pages, so Cursor is unverified. Antigravity: only its migration page and Google's announcement. The LiteLLM and Claude Code issues are reporters' accounts; fix status unchecked. Section anchors are derived from page headings, not clicked.

## What the official docs allow

- [Agent Skills spec](https://agentskills.io/specification#frontmatter): `name` and `description` required; `allowed-tools` experimental.
- Codex: [accepts Claude-compatible manifests](https://developers.openai.com/plugins/build/plugins#plugin-structure), and its [source on `main`](https://raw.githubusercontent.com/openai/codex/main/codex-rs/core-plugins/src/marketplace.rs) looks for `.claude-plugin/marketplace.json`. [Hooks](https://learn.chatgpt.com/docs/hooks) need user trust, skip `prompt`/`agent` handlers, and give `apply_patch` a `command`, not a file path. [Custom subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) are TOML.
- Copilot CLI: [reads `.claude-plugin` manifests](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference#file-locations); for `PreToolUse` and `PermissionRequest`, [PascalCase hooks](https://docs.github.com/en/copilot/reference/hooks-reference) get Claude tool names.
- opencode: [reads `.claude/skills`](https://opencode.ai/docs/skills/#discovery) and [falls back to CLAUDE.md](https://opencode.ai/docs/instructions/); [plugins are JS/TS](https://opencode.ai/docs/plugins/).
- Gemini CLI: own [extensions](https://geminicli.com/docs/extensions/reference/) and [`.agents/skills`](https://geminicli.com/docs/cli/skills/). It [stopped serving consumer plans](https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/) in June 2026; [Antigravity](https://antigravity.google/docs/cli/gcli-migration/) is the successor.
- Claude Code: Anthropic [does not support non-Claude models through any gateway](https://code.claude.com/docs/en/llm-gateway).

## Approaches

### A. Let another harness read the same files

**Shape:** point Codex or Copilot CLI at the existing Claude marketplace. No adapter.
**Who:** [Superpowers' Qwen Code install](https://github.com/obra/superpowers#qwen-code); [compound-engineering on Copilot CLI](https://github.com/EveryInc/compound-engineering-plugin#github-copilot).
**Good:** close to no code [inferred].
**Cost:** subagents, hook inputs and tool names differ per harness [inferred from the docs above].
**Bad fit:** if the value is in conductors and hooks [inferred].

### B. One skill tree, thin per-harness adapters

**Shape:** shared skills; per harness a manifest, maybe a tool mapping and bootstrap.

- **[superpowers](https://github.com/obra/superpowers/blob/main/docs/porting-to-a-new-harness.md):** skills name actions, not tools; a session-start bootstrap is the integration. About 74 KB of per-harness files across all harnesses ([tree](https://api.github.com/repos/obra/superpowers/git/trees/main?recursive=1), my sum).
- **[compound-engineering](https://github.com/EveryInc/compound-engineering-plugin#codex-app):** reviewer prompts live inside skills, so no per-harness agent files; native loading, [converter only for development](https://github.com/EveryInc/compound-engineering-plugin#limitations). About 24 KB of adapter files, 8 KB of it code ([tree](https://api.github.com/repos/EveryInc/compound-engineering-plugin/git/trees/main?recursive=1), my sum).
- **[rulesync](https://rulesync.dyoshikawa.com/guide/plugin-packaging)** / **[ruler](https://github.com/intellectronica/ruler#core-features):** a generator holds the harness logic; you hold one source format. rulesync emits plugin components, no marketplace files.

**Good:** native behaviour per harness [inferred].
**Cost:** skill changes [must work on every supported agent](https://github.com/obra/superpowers#contributing) [source]; checking that needs evals [inferred].
**Bad fit:** one user signed into one vendor: the adapters go unexercised [inferred].

### C. Claude stays in charge and delegates some jobs

**Shape:** a plugin or MCP server calls another vendor's CLI for review or rescue.

- **[codex-plugin-cc](https://github.com/openai/codex-plugin-cc#what-you-get):** OpenAI's review and delegate commands over the local Codex. About 160 KB of JS, maintained by OpenAI; you write none. Needs a ChatGPT account or API key.
- **[PAL MCP](https://github.com/BeehiveInnovations/pal-mcp-server#-now-with-cli-to-cli-bridge):** `clink` runs other CLIs as subagents.

**Good:** second opinion with an install, not code [inferred].
**Cost:** the optional review gate [can loop and drain limits](https://github.com/openai/codex-plugin-cc#enabling-review-gate) [source]; PAL's [tools take context](https://github.com/BeehiveInnovations/pal-mcp-server#tool-configuration) [source].
**Bad fit:** if work must continue without Claude [inferred].

### D. Swap the model under Claude Code

**Shape:** set `ANTHROPIC_BASE_URL` to a gateway; plugins stay unchanged.
**Who:** [claude-code-router](https://github.com/musistudio/claude-code-router#how-it-works), LiteLLM.
**Good:** no plugin changes [inferred].
**Cost:** unsupported [source, above]; while a gateway credential or `apiKeyHelper` is set, it [replaces the subscription](https://code.claude.com/docs/en/llm-gateway#subscriptions-and-gateways) [source]; the gateway must [keep up with new request fields](https://code.claude.com/docs/en/llm-gateway-protocol.md#feature-pass-through) [source].
**Bad fit:** unattended or multi-step runs [inferred].

## Known pitfalls

- A LiteLLM regression [emptied Gemini tool inputs](https://github.com/BerriAI/litellm/issues/25321).
- A small local model given 259 tools [wrote text instead of calling them](https://github.com/anthropics/claude-code/issues/25857).
- Codex CLI [omits skill descriptions from its initial list by default](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli), so description-triggered skills may not fire [inferred].
- Superpowers on Codex: [implementers spawned duplicate reviewers, many waits timed out, and tool guidance was wrong](https://raw.githubusercontent.com/obra/superpowers/main/docs/superpowers/specs/2026-07-30-codex-efficiency-fixes-design.md).
- Anthropic: [test skills with every model you use](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices#test-with-all-models-you-plan-to-use) (its examples are Claude models). OpenAI: [audit skills for conflicting instructions](https://developers.openai.com/plugins/build/skills#review-instruction-following), said for GPT-6 Astra.

## Cheapest next checks [inferred]

Install C. Separately, try the built marketplace in Codex: it may load without any build code (untested).

## Added by the main session (pages fetched 2026-12-22, not covered by the source check)

- opencode [signs in with a ChatGPT Plus or Pro plan](https://opencode.ai/docs/providers/#chatgpt), takes
  [Gemini by AI Ultra sign-in (a pilot, prompts logged for training) or API key](https://opencode.ai/docs/providers/#google),
  and can [run Claude Code](https://opencode.ai/docs/providers/#claude-agent).
- Antigravity: [`agy plugin import claude`](https://antigravity.google/docs/migration/claude-code/#import-plugins-via-cli-optional)
  converts installed Claude Code plugins: manifest, `skills/`, commands, `.mcp.json` (resolving `${CLAUDE_PLUGIN_ROOT}`)
  and supported hooks. It names no other plugin folders, so flows' `packs/` and `references/` may be left out
  (inferred). Wrong: measured 2026-12-22, both are copied.
