# Risk review (blast radius)

No findings.

## The one fact it is safe because of

`renderSkillHooks` changes only a composed flows `skills/*/SKILL.md` whose frontmatter has a `hooks:` line, and only
`plugins/flows/skills/tutor/SKILL.md` has one. Proven by running the real code (step 4): `buildTree` from
`git archive 559c7380` and from the worktree into two scratch folders, then `diff -rq`. The only differences are
`Only in out-head/.claude-plugin/flows/skills: tutor` and `Only in out-head/.agents/plugins/flows/skills: tutor`.
Every other plugin, skill, manifest and both marketplaces are byte-identical. `problems` is empty on both. The
diagnostics gain one line, `codex flows: Optional hook tool.starting is unavailable on codex`, which is printed and
does not set the exit code (`cli.ts:14`).

## Checked and cleared

- CRLF checkouts: `compose.ts:50` (`read`) normalizes `\r\n` before `renderSkillHooks` sees the text, so the
  `lines[0] === '---'` check holds on a Windows autocrlf checkout. Composed keys use `/` on Windows (`compose.ts:169`).
- Frontmatter detection in `renderSkillHooks` (`hooks.ts:75`) is the same as compose's `frontmatter()`
  (`compose.ts:61`), so a SKILL.md compose reads frontmatter from is the one that gets its hook rendered.
- Built output: Claude Code gets
  `hooks: {"PreToolUse":[{"matcher":"*","hooks":[{"type":"command","command":"node","args":["${CLAUDE_PLUGIN_ROOT}/skills/tutor/scripts/write-block.mjs"]}]}]}`;
  Codex drops the line. The exec form with `args` is new to this repo's Claude Code output (no plugin hooks.json used
  it before), but `flow.md:38-40` records it measured, and `claude plugin validate` ran in the last `npm test` (no
  "skipping" line in `merge-npm-test.log`).
- Script existence: `skills/tutor/scripts/write-block.mjs` is present in both built trees; `tests/` and fixtures are not
  shipped.
- `Target.pluginRoot`: both targets set it to the same `ROOT` they already pass to `nativeHooks`; typecheck is green,
  so no other `Target` exists.
- `write-block` host token: additive; no other conductor uses it, and the build diff shows no other file changed.
- `scripts/tutor-leaks.mjs` runs `main` only when it is the entry script (`:301`); the test imports only pure helpers.
- `.github/skill-scanner.yaml`: the new suppression is scoped to `tutor` and `tests/write-block.test.mjs`.
- Hot path: the hook is one `node` start per tool call, about 50 ms (20 runs: 1.04 s). `denyReason` is linear in its
  input: a 40,000-word Bash command 13.5 ms, a 5 MB `Write` content 5.6 ms. It keeps no state between calls, so nothing
  grows over a session. Missing `CLAUDE_PROJECT_DIR` or bad input denies.
