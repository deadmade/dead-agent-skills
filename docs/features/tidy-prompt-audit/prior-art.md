# Prior art: instruction-file audit inside a cleanup command

Source check (2026-12-18, fresh agent, all 14 cited pages opened): 2 not supported (fixed below), 7 partly confirmed (narrowed below), 2 couldn't be verified (marked [inferred]), the rest confirmed.

Gaps: no issue-tracker threads about audits deleting load-bearing lines were found (searched, nothing). Pitfall evidence is the audit's own keep list plus two blogs. I did not open `harness-audit.md`, the `skillOverrides` settings page, or `/init` source; `/init` and `/doctor` are described only through the docs below. Claude Code docs were fetched at the current version only.

## Constraints from the official docs

- Default scope: CLAUDE.md, CLAUDE.local.md, AGENTS.md, plus rules, skills, commands, subagents and output styles under `.claude/` and `~/.claude/`. Pass a path to narrow it. [Memory docs, "Audit your instruction files"](https://code.claude.com/docs/en/memory)
- Output: findings with proposed edits; nothing changes until you ask. Needs v2.1.283+. Off when `/claude-api` is off via `skillOverrides` or `disableBundledSkills` (same section).
- `/doctor` stays typable under `disableBundledSkills`; hide it with `DISABLE_DOCTOR_COMMAND` or `"doctor": "off"`. [Skills docs, "Bundled skills"](https://code.claude.com/docs/en/skills)
- A project skill named `doctor` replaces the bundled one (skills docs, "Resolve skills that share a name"). [inferred] A repo can shadow it by accident.
- [prompt-audit.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/shared/prompt-audit.md), preamble: two deliverables, always (report with `file:line`, pattern, confidence, action; proposed diff). Edits are applied only if the request explicitly asks (Step 6; the preamble says "Propose - never apply edits without the user's consent").
- Same file, Step 0: non-interactive by design; it states scope and target model and proceeds. It says "Do Steps 0 to 6 and Step 7's search yourself: a sub-agent does not get this file's rules." [inferred] So the session that runs /tidy has to run it, not a subagent.
- Same file, Step 1: skips settings, `.env` and `.mcp.json`; its only built-in exclusions are `.git` and `node_modules`. It names no vendored-content exclusion. [inferred] Scope vendored packs out by passing paths.
- Same file, "What not to flag": context, fragile exact scripts, tool contracts, working redundancy and safety checks stay. "An audit that finds nothing should change nothing." Low-confidence findings stay out of the diff.
- Best practices: `/doctor prompt-audit` flags older-model text, dead file references and contradictions. [Best practices, "Keep CLAUDE.md short"](https://code.claude.com/docs/en/best-practices)
- [Blog (Anthropic), Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/), "Applying this guidance": the audits are meant to be re-run as guidance changes, and the authors advise running evals before and after. They also say the cost gains come from audits of anti-patterns they planted themselves.

## Comparable implementations

1. **prompt-audit (bundled, claude-api skill).** Logic is one long Markdown file run by the main session. Non-interactive; report plus diff; no apply by default. Decisions that matter: confidence tiers decide what enters the diff, and a keep list protects load-bearing text.
2. **claude-md-improver and revise-claude-md** ([improver SKILL.md](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/claude-md-management/skills/claude-md-improver/SKILL.md), [revise command](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/claude-md-management/commands/revise-claude-md.md)). CLAUDE.md files only. Interactive: scored report first (Phase 3), then "ask user for confirmation", then Edit. Mostly adds content; `revise-claude-md` is additions-only. Not a staleness-first design.
3. **godstale/agent-lint** ([SKILL.md](https://raw.githubusercontent.com/godstale/agent-lint/main/SKILL.md)). Four phases; 1 to 3 are read-only. A zero-dependency Python scanner finds candidates, then a model checks each in context. Findings are numbered and the user approves by number. Relocates (rules, skills, local file) rather than deleting; re-runs the scanner afterwards. Covers settings and hooks too. Closest to your approve/apply step.
4. **kcotias/agentlint** ([README](https://github.com/kcotias/agentlint)) and **0xmariowu/AgentLint** ([README](https://github.com/0xmariowu/agentlint)). Deterministic linters (VS Code extension; CLI plus Claude Code plugin) over CLAUDE.md, AGENTS.md, Cursor and Copilot files. kcotias adds an optional model pass (needs an API key) for conflicts and stale references. AgentLint auto-fixes what it can.
5. **Luciomaier context-rot-audit** ([task file](https://github.com/Luciomaier/claude-commands/blob/main/claude-code-mastery/tasks/context-rot-audit.md)). A six-phase staleness audit of CLAUDE.md, rules and auto-memory, closest in shape to `/tidy`. Greps each reference; computes a rot score; applies P0 fixes only when `fix_automatically` is set.
6. **/doctor** ([skills docs](https://code.claude.com/docs/en/skills)). Reports first, asks before changing, and offers to migrate always-loaded guidance into skills and nested CLAUDE.md files.

## Approaches

**A. Call the host's bundled audit.** (prompt-audit via `/doctor` or `/claude-api`.)
- Shape: the cleanup command hands off to the host skill and merges its report. Users: Claude Code users and the vendor's own blog advice. Good at: Anthropic updates the commands "to capture our best, current guidance" [source: blog]; no text to maintain.
- Costs: the host decides what the audit says. Each finding comes with location, pattern, reason and confidence [source: preamble], so it maps onto an approve list. It cannot run inside a subagent [inferred from the preamble]. [inferred] Claude Code only, not Codex. It disappears when `/claude-api` is disabled. [source: memory docs]
- Bad fit: [inferred] a Codex-compatible `/tidy`, or a repo whose conductors must not depend on a host command name.

**B. Vendor the audit text.** (copy `prompt-audit.md` into a pack, read by path.)
- Shape: the conductor reads the vendored file and runs it in the main session. Users: [inferred] none found doing this. Good at: [inferred] works on both harnesses and offline, and you can pin a version.
- Costs: [inferred, repo fact from AGENTS.md] a weekly sync PR and a license review. The file is ~96 KB of prose, mostly path and git hardening, so every run pays its token cost.
- Bad fit: [inferred] a repo that wants one small check list.

**C. Write your own checks.** (agent-lint, context-rot-audit.)
- Shape: a cheap deterministic scan (paths exist, size, emphasis grep) feeds a model pass. Users: agent-lint, kcotias, AgentLint. Good at: structured, numbered findings that drop straight into an approve/apply list, and you choose scope and exclusions.
- Costs: [inferred] you own the heuristics and their false positives. Regex matches miss context; agent-lint itself says "treat its output as candidates".
- Bad fit: [inferred] chasing model-specific advice, which goes stale each release.

**D. Hybrid: own mechanical checks, borrow the judgment.** [inferred] No source describes this exactly. Your `/tidy` verifies facts (paths, commands) itself, and pointers to prompt-audit cover the older-model patterns. Good at: reuses `/tidy`'s verify-then-apply step. Costs: two overlapping check sets.

## Pitfalls

- The audit's own rules: removal is risky. Safety checks and fragile exact scripts are on its keep list; human-set approval gates are routed to `flag`, not removal, and it advises one change at a time with before/after measurement. [source: prompt-audit.md, "What not to flag" and Step 7]
- Duplicated or overlapping text that works counts as a refactoring preference, not a finding (keep-list item 8). [source]
- A request to apply is needed before edits happen, and flagged or low-confidence items stay out of any applied set (Step 6). [source] So the calling command, not the audit, owns the apply decision.
- [Blog (third party), note.com](https://note.com/ryohonma/n/ncd27ecfe6c42?hl=en): a run with `-p` could not read files under `~/.claude` or parent directories and marked them unaudited. Instructions that ask for reasoning output can make a request be refused on Opus 5.5; the author isolates this with `--safe-mode`. Single-author report.
- [Blog (third party), traversaal](https://blog.traversaal.ai/claude-code-audit-command-find-fix-stale-prompting-patterns-claude-md-skills-files/): "Flag first, modify second"; deleting everything at once breaks commands in ways hard to trace. Author inference, not measured.
- [Inferred] Cost: one pass reads every instruction file with git blame per file. With a repo this size, that is several minutes and many tokens (Flavio Copes reports about one minute on one small CLAUDE.md, [blog](https://flaviocopes.com/claude-code-prompt-audit/)).
- [Inferred] Running over vendored packs produces findings you can never apply (sync overwrites them); scope paths explicitly.
