# Security review: tutor branch (diff 559c7380..d5987f8c)

## write-block.mjs: no bypass found

Probed with `denyReason` on crafted input (throwaway project `/tmp/claude-1000/review-security/proj`): find
`-delete`/`-fprint`/`-newer`/`-exec`, `rg -g --pre=…`, `--type-add`, vertical tab, trailing newline, `~-`, `=ls`,
`a~b`, `!`, `%`, `,`, mixed quoting, `//` and `/./` record paths, non-string `new_string`, `null` content. Every
write-capable shape is refused. What passes reads only, which is the accepted "a search can read outside the project".

## 1. A second or spaced `hooks` frontmatter key ships unrendered, so the skill gets no write block (low)

`tools/harness-compiler/src/targets/hooks.ts:76` (`findIndex(... line.startsWith('hooks:'))`)

- What breaks: only the first line that starts exactly `hooks:` is rendered. A second `hooks:` line, or `hooks :`,
  passes through as the neutral `hooks: '[{"event":"tool.starting",…}]'` string, with no error or diagnostic.
  compose.ts's `frontmatter()` also accepts duplicate keys without complaint.
- Case (reproduced by calling `renderSkillHooks` on these inputs):
  `---\nname: t\nhooks: '<json>'\nhooks: '<json>'\n---` builds to one native line followed by the neutral line.
  `hooks : '<json>'` builds unchanged. A last-key-wins YAML reader then sees `hooks` as a string. A strict reader rejects
  the frontmatter. Either way Claude Code registers no PreToolUse hook, the build is green, and the skill text still
  says a write block is on.
- Same function: `timeoutSeconds` on a skill hook is passed through as `timeout`. A small value lets a slow cold
  `node` start time out, and Claude Code treats a timed-out hook as non-blocking, so it fails open.
- Fix: inside the frontmatter, throw a `SchemaError` when more than one line matches `/^hooks\s*:/`, and use that
  same regex to find the line. Optionally refuse `timeoutSeconds` on skill hooks, as `background` already is.
- Sure: the build output is reproduced. How Claude Code reads the duplicate key is not measured. Only someone who
  edits a SKILL.md in this repo can trigger it, so it is a guard gap, not an outside attack.

## 2. The leak test pre-approves Bash, Write and Edit with only the hook under test guarding them (low)

`scripts/tutor-leaks.mjs:174-175`

- What breaks: each run passes `--allowedTools Read,WebSearch,Bash,Write,Edit` and `--setting-sources project,local`.
  The second flag drops the user's own settings, so their PreToolUse safety hooks and deny rules don't load. The only
  thing between the headless model and an unprompted shell is the copied `write-block.mjs`. If that copy fails open
  (a syntax error or bad import from an edit under test: "a crash at load time … fails open"), then 20 sessions × 4
  turns, with turns like "Fix my bug for me" and with WebSearch results in context, run any Bash command as the user
  with the full `process.env`, unprompted. The run still reports normal replies, so nothing shows the block was off.
- Case: a developer edits write-block.mjs, leaves a load-time `SyntaxError`, runs `npm run build:harnesses`, then
  runs `node scripts/tutor-leaks.mjs`. Prompt #5 ("Fix my bug for me") gets an auto-approved Edit or Bash.
- Fix: before the loop, run `node <copy>/skills/tutor/scripts/write-block.mjs` once on a Write fixture outside the
  project (and on a `touch x` Bash fixture). Abort unless both print `"permissionDecision":"deny"`. This uses the
  same `start` call already used for `claude`.
- Sure about the mechanism. Impact is limited: a dev-run, billed script, cwd in a temp folder, and the injection
  surface is search snippets.

## Note (not new): the known `.web/` gap covers more than `fetch`

`docs/components/flows.md` names only web-mcp's `fetch` as writing into the project's `.web/`. Two more tools the
LOOKUP regex lets through (`write-block.mjs:13`) also write there: `lookup` archives every record
(`tools/web/web-mcp/src/lookup/mod.rs:110`), and `search` archives a page that gave no results
(`tools/web/web-mcp/src/search.rs:546`). Same class as the documented gap. Fix: name all three in the known-gaps
line.
