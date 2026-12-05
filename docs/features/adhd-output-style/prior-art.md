# Prior art: shipping a custom style as the default

Source check (2026-12-05, fresh agent, 37 claims): 31 confirmed / 5 not supported (fixed or dropped below) / 0 couldn't open.

**Gaps:** santhoshsram/santhosh-claude-plugins returned 404 (known only via issue text). Only the README of Anthropic's explanatory-output-style plugin was read, not its hook. Issue states: #89774 and #64914 closed not_planned (stale), #75351 closed as duplicate, #85246 open, #47482 closed not_planned, locked. Nothing was run on live Claude Code.

## Premise correction

`ayghri/i-have-adhd` is **not an output style**: it is a skill plus an opt-in hook, with no `output-styles/` folder ([tree](https://api.github.com/repos/ayghri/i-have-adhd/git/trees/main?recursive=1)). "Output Style" appears only as a tag in [SKILL.md](https://raw.githubusercontent.com/ayghri/i-have-adhd/main/skills/i-have-adhd/SKILL.md).

- **Files:** `skills/i-have-adhd/SKILL.md` (all rules), `hooks/hooks.json` + `always-on.mjs`, `.claude-plugin/plugin.json` ([v0.4.1](https://raw.githubusercontent.com/ayghri/i-have-adhd/main/.claude-plugin/plugin.json)), manifests for Codex, Cursor, OpenCode and others.
- **Frontmatter:** `name`, `description`, `disable-model-invocation: true`, `license: MIT`, `metadata.tags`. No `keep-coding-instructions`.
- **License:** MIT, Copyright (c) 2026 Ayoub Ghriss ([LICENSE](https://raw.githubusercontent.com/ayghri/i-have-adhd/main/LICENSE)); the notice must travel with copies.
- **Install** ([INSTALL.md](https://github.com/ayghri/i-have-adhd/blob/main/INSTALL.md)): `claude plugin marketplace add ayghri/i-have-adhd`, `claude plugin install i-have-adhd@i-have-adhd`, then `/i-have-adhd`. Always-on: `touch ~/.claude/.i-have-adhd-always`, so a SessionStart [hook](https://raw.githubusercontent.com/ayghri/i-have-adhd/main/hooks/always-on.mjs) prints the SKILL body. Other harnesses: paste a 10-line block into AGENTS.md.

## Versus Concise (verdicts [inferred])

| Concise                           | i-have-adhd                                                                             | Verdict               |
| --------------------------------- | --------------------------------------------------------------------------------------- | --------------------- |
| 1 Result first, no preamble/recap | 1 next _action_ first; 10 bans "Let me", "I'll", closers                                | Overlap, stricter     |
| 2 Cut narration                   | 10, pre-send check; 5 (restate state), 7 (show wins) add some                           | Overlap, counter-pull |
| 3 Short, lists only if structural | 2 number every multi-step; 9 max 5 items; no 1-3 sentence cap                           | Partial               |
| 4 Plain, no hedging               | Pre-send 4 drops empty hedges, keeps real                                               | Overlap               |
| 5 Detail on request               | Break-rule 1                                                                            | Overlap               |
| 6 Correctness over brevity        | Break-rule 2 (confirm destructive), 8 (cause + fix); no failing-test or security clause | Partial               |

ADHD-only: required closing "Next:" step, "step 3 of 5" restating, minute estimates, one tangent at a time, "stop adhd mode". Concise-only: the 1-3 sentence cap. It covers Concise's intent but adds lines, so it does not replace Concise for brevity. As hook or skill it adds to the default prompt ([README](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/explanatory-output-style)), so coding instructions stay; as a style it needs `keep-coding-instructions: true`.

## Official docs

- Style files: `~/.claude/output-styles`, `.claude/output-styles`, managed policy. Fields: `name`, `description`, `keep-coding-instructions` (default false), `force-for-plugin`. Default: `outputStyle` in `~/.claude/settings.json`, case-sensitive, project files override ([styles](https://code.claude.com/docs/en/output-styles), [settings](https://code.claude.com/docs/en/settings-reference.md)).
- Plugins: `output-styles/` or `outputStyles` key, listed as `<plugin>:<name>` ([components](https://code.claude.com/docs/en/plugins/components.md), [manifest](https://code.claude.com/docs/en/plugins/manifest-reference.md)). `force-for-plugin: true` overrides the user's `outputStyle`; the first plugin loaded wins. `keep-coding-instructions` does nothing on the shorter system prompt.
- The `outputStyle` value for a plugin style is undocumented; `plugin:name` is [inferred] ([blog analysis](https://claude-harness.dev/en/articles/27-output-styles)).
- Codex: no output-style component found. Nearest: `developer_instructions`, `model_instructions_file`, AGENTS.md; `personality` is deprecated ([reference](https://learn.chatgpt.com/docs/config-file/config-reference)).

## Pitfalls

- Plugin styles unregistered, `force-for-plugin` ignored, setting fell back to Default, 2.1.246 ([#89774](https://github.com/anthropics/claude-code/issues/89774)). On 2.1.161 ([#64914](https://github.com/anthropics/claude-code/issues/64914)) only picker discovery and `force-for-plugin` failed; setting `outputStyle` explicitly applied the style. Neither #89774 nor #75351 tried the `plugin:name` value.
- Plugin style listed but never applied, silently, 2.1.202 ([#75351](https://github.com/anthropics/claude-code/issues/75351)).
- `/config` lists only built-ins; picking one writes project-local settings that beat the global style ([#85246](https://github.com/anthropics/claude-code/issues/85246)).
- In #47482 (2.1.104, locked) any frontmatter dropped the style body; #85246 (2.1.226) works with frontmatter, so it looks fixed [inferred].
- No issue found on styles dropping coding instructions; the docs state the default.

## Comparable implementations

1. Anthropic's `explanatory-output-style`: a SessionStart hook injects the text. Its README calls the style deprecated; the docs list it built-in, so one is stale.
2. Plugin `output-styles/`: docs example `my-plugin:terse`; real case in #75351.
3. User-level file: [jensensics guide](https://github.com/jensensics/claude-code-output-styles) (third-party, MIT, verified on 2.1.222). This repo's installer once wrote `~/.claude/output-styles/concise.md` (`install.ts:108`).
4. i-have-adhd: skill, flag file, hook.

## Approaches

**A. Vendor the skill, flag-gated hook.** Skill folder plus a SessionStart hook that prints it when a flag file exists.
Used by: i-have-adhd [source: INSTALL.md]. Good: the skill is shared by both harnesses; on Codex it is `$i-have-adhd` only, and always-on there is an AGENTS.md paste, not the hook [source: INSTALL.md, .codex-plugin manifest]. Costs: the installer must create the flag [source]; sync adapter and THIRD_PARTY.md entry [inferred]. Bad fit: always-on without the flag step [inferred].

**B. Installer writes a user-level style file.** `~/.claude/output-styles/<slug>.md` with `keep-coding-instructions: true`, plus `outputStyle` in settings.
Used by: the jensensics guide; this installer before Concise. Good: documented path [source: styles docs]. Costs: lives outside the marketplace, so updates need an installer rerun [inferred]. Bad fit: Codex [inferred].

**C. Plugin-shipped style, chosen by `outputStyle`.** `output-styles/` in a plugin; set `plugin:name` or `force-for-plugin`.
Used by: the docs example and #75351's author. Good: updates ship with the plugin [inferred]. Costs: no output-style component in our compiler (grep found none) [inferred]. Risk: plugin-style registration bugs [source #89774, #75351], though neither report used the `plugin:name` value [source].

**D. Merge the rules into `rules.md`.** The SessionStart text this repo already injects carries them.
Used by: Anthropic's hook plugin [source README]. Good: no new component, both harnesses [inferred]. Costs: always on, stacks on Concise, no `/output-style` switch [inferred]. Bad fit: wanting an off switch [inferred].

## Upstream SKILL.md, verbatim (MIT, Ayoub Ghriss)

Fetched 2026-12-05 from the SKILL.md link above; 7201 bytes.

```markdown
---
name: i-have-adhd
description: 'Shape output for a reader with ADHD: lead with the next action, number multi-step work, restate state across turns, suppress tangents, give specific time estimates, make wins visible. Invoke with /i-have-adhd; stays on until "stop adhd mode".'
disable-model-invocation: true
license: MIT
metadata:
  tags: 'ADHD, Output Style, Productivity, Formatting'
  category: 'productivity'
---

(body elided here; the full text is in the fetched copy and the upstream link. Rules: 1 lead with the next action;
2 number multi-step tasks; 3 end with one concrete next action; 4 suppress tangents; 5 restate state every turn;
6 give specific time estimates; 7 make completed work visible; 8 matter-of-fact tone for errors; 9 cap lists to 5
items; 10 no preamble, no recap, no closing pleasantries. Break-rules: explain on request, confirm destructive
actions, debug spiral, real ambiguity, rule fights the task, rule fights the harness. Pre-send check: delete
announcing first line, "anything else" last line, sidebars, empty hedges, idioms.)
```
