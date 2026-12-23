# How each program loads a skill

2026-12-22. Claude Code 2.1.353, Codex 0.179.0, agy 1.5.13, opencode 2.3.0, each run in a throwaway home against a fake
local model. Test skill: 60,076 bytes, numbered 100-byte lines, so every cut shows. No real model ran: this says what
reaches the model, not how well it follows a split skill.

Labels: **M** measured, **V** verified (source line or docs page), **I** inferred.

|                                | Claude Code                                           | Codex                                                   | agy                                         | opencode                                     |
| ------------------------------ | ----------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------- | -------------------------------------------- |
| Skill the user starts          | whole (M)                                             | whole, **or first 8,000 bytes in a neutral plugin** (M) | not pasted in; the model reads the file (M) | whole when attached to the prompt (V)        |
| Skill the model picks          | whole (M)                                             | the model reads the file with a shell command (V)       | same (V, docs)                              | skill tool: first 51,200 bytes (M)           |
| Model told of the cut          | -                                                     | no, only the user gets a warning (M)                    | yes, with the offset to go on from (M)      | yes, with a path to the full text (M)        |
| One file read                  | 25,000 tokens or more by default (V); 60 KB whole (M) | 40,000 bytes, **middle cut out** (M)                    | 46,080 bytes or 800 lines, tail cut (M, V)  | 51,200 bytes or 2,000 lines, tail cut (M, V) |
| Model knows the skill's folder | yes, first line (M)                                   | yes, `<path>` (M)                                       | yes, in the skill list (M)                  | yes, but on the last line, lost when cut (M) |
| Reading the plugin's folder    | **asks in the default mode** (M)                      | allowed in `workspace-write` (M)                        | allowed in `-p` (M)                         | allowed in `run` (M)                         |
| Skill after a compaction       | first ~5,000 tokens (M)                               | **gone** (M)                                            | **gone** (M)                                | **gone** (M)                                 |
| Files read, after a compaction | only their paths (M)                                  | gone (M)                                                | gone (M)                                    | gone (M)                                     |

## Two corrections to the background

**Codex's 8,000 is not a general limit.** It applies only to a plugin whose root `plugin.json` names the Agent Plugins
schema. Same skill, six packagings (M):

| packaging                                                | reached the model |
| -------------------------------------------------------- | ----------------- |
| Claude plugin (`.claude-plugin/`)                        | all 600 lines     |
| `.codex-plugin/plugin.json`                              | all 600 lines     |
| `.codex-plugin/` plus a root `plugin.json`, no `$schema` | all 600 lines     |
| skill folder in `$CODEX_HOME/skills`                     | all 600 lines     |
| root `plugin.json` with the schema                       | first 80 lines    |
| the last one plus `.codex-plugin/`                       | first 80 lines    |

Source (V, tag `rust-v0.179.0`): `ext/skills/src/render.rs:25` (`MAX_SKILL_PROMPT_BYTES = 8_000`, bytes, head kept);
`ext/skills/src/host_prompt.rs:84` cuts only `is_agent_plugin_skill`; `utils/plugins/src/plugin_namespace.rs:22` decides
by `$schema`. The second-model-family plan (D5) picks exactly the format that triggers the cut. The other way to lift it
is to package for Codex with `.codex-plugin/`.

**agy's 24,000 is not what `/fix` meets.** It covers bodies agy pastes in itself, "for example, for preloaded skills"
(V, antigravity.google/docs/skills). For `/bigone` the request held only that text and a list of skills with paths; the
model then opened SKILL.md with `read_file` and got lines 1-439 of 600 (M). `agy plugin validate` still warns for six
flows (M). The 46,080 bytes include agy's line numbers (M), about 5 bytes a line, so all of the big five need a second
read today (I).

## 1. Limits, further detail

- Claude Code's guidance: under 500 lines, details in separate files (V, code.claude.com/docs/en/skills). The big five
  have 574-619 (M).
- opencode's skill tool goes through the general output limit (V, `core/src/tool-output.ts:13-14`), wrapper included.
  All flows fit today, upgrade with about 3 KB to spare (I).

## 2. Reading `<folder>/phases/4-fix.md`

Works in all four, with two catches:

- **Codex**: `cat` of a 60 KB file gave lines 1-200 and 401-600, headed "Warning: truncated output" (M). Asking for more
  output helped only partly (1-240 and 362-600, M). Files under 40,000 bytes arrive whole (M: 8 KB and 20 KB).
- **Claude Code**: `Read` on a file in the plugin's folder was refused in `-p` as "outside allowed working directories",
  for an installed plugin, a `--plugin-dir` one, and in `acceptEdits` and `plan` (M). Interactively that is a question
  to the user (I). `cat` was refused too (M). The flows already read packs this way; a split adds more such reads.
  - In auto mode such reads pass by default (V, docs/en/permission-modes). Not measured: my auto run fell back to the
    default mode.
  - `allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**)` in the frontmatter lets them through (M). The extra `/` matters:
    without it, and with `${CLAUDE_PLUGIN_ROOT}`, the read was refused (M).
  - That grant ends with the user's next message (V, docs/en/skills), so after a typed answer at a gate it is gone. An
    allow rule in the user's settings lasts.

## 3. After a compaction

- **Claude Code**: each invoked skill returns with its first ~19,900 characters (199 of 600 lines), then a note that it
  was cut and that the full text is in SKILL.md (M). Docs: 5,000 tokens per skill, 25,000 shared, newest first, older
  ones dropped (V). Files that were read return only as a note with their path (M); the docs say up to five (V).
  - When `/compact` ran in a new process after `--continue`, no skill came back at all (M, once).
- **Codex**: the user's message, a summary and the skill list remain; `<skill>` and all reads are gone (M, local
  compaction). OpenAI's remote compaction keeps user messages by a check that does not count skill text as one
  (V, `compact_remote_v2.rs`, `contextual_user_message.rs`), so probably the same (I).
- **agy**: summary, the user's requests and a path to the log (M). **opencode**: summary only (M); its setting to keep
  15,000 recent tokens kept nothing in this test (M).

What that means for today's flows (M, section offsets): Claude Code's ~20,000 characters end inside Phase 4 of `/fix`,
Phase 2 of `/implement` and Phase 2 of `/upgrade`. The shared rules and "Start or resume" use the first 15,000-16,000.
In the other three nothing survives, whatever the size.

## 4. A skill read by path (`/fix` reads `review-code/SKILL.md`)

It is a plain file: the read limit applies, never the skill limit (M in all four; Codex even at 60 KB gave 40,000 bytes,
not 8,000).

- Codex: review-code (45,125 bytes) loses about 5 KB **from its middle** (I from the 40,000 measured; the flow itself was
  not run). upgrade, refactor, implement and fix are over 40,000 too.
- agy: needs a second read, and the model is told so (I). opencode: fits in one (I).
- Claude Code: it fits, but it is not an "invoked skill", so after a compaction only its path returns (M).

## What a split has to respect

1. No file over 40,000 bytes; under 20,000 leaves room (I). This alone fixes the reads in all four.
2. SKILL.md under ~19,000 characters, so Claude Code restores all of it. Under 8,000 bytes only if the Codex package
   stays in the neutral format.
3. Rules that hold for the whole run go in SKILL.md. The phase files do not come back anywhere.
4. The run's `flow.md` should name SKILL.md and the current phase file, with "read both again after a compaction". In
   Codex, agy and opencode that sentence cannot live only in the skill, because the skill is gone; the always-loaded
   rules are one place (I).
5. In Claude Code's default mode each phase file can raise a permission question; settle that first.

## Not known

- Whether a real model opens each phase file at the right moment and reads on after a cut.
- The permission questions in interactive agy and opencode, and Codex in `read-only`.
- When agy preloads a skill.

## Correction, 2026-12-22, from the other-harnesses session (its measurement, not repeated here)

In agy 1.5.13's normal window, typing `/<plugin>:<skill>` pastes the SKILL.md and cuts it after 24,000 bytes, ending in
`<truncated N bytes>`. So 24,000 does meet `/fix` there; what this file says holds only for `agy -p`, which doesn't expand
slash commands. The 19,000 character limit stays under it.
