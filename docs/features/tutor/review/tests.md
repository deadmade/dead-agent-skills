# Tests review (branch `tutor`, HEAD d5987f8c)

Lens: one test per stated behaviour, through the plan's **Test seams**. Every mutation below was run in a throwaway copy
under `/tmp/claude-1000/review-tests/` (harnesses: `mutate-wb.mjs`, `mutate-wb2.mjs`, `mutate-hc.mjs`, `mutate-lk.mjs`,
`slip.mjs`, `lkcheck.mjs`); the worktree is untouched. Tests read in full: `plugins/flows/skills/tutor/tests/write-block.test.mjs`,
`scripts/tutor-leaks.test.mjs`, the new cases in `tools/harness-compiler/test/hooks.test.ts` and `build.test.ts`.
Baseline: all write-block (11), leak (3), hooks and build tests pass in the copy (the two build tests that read the real
tree fail in the copy only because it has no `plugins/catalog.json`; they fail the same with and without each mutation).

7 findings, most severe first.

## 1. The shell metacharacter, tab and glob rules are tested only through rows that a second rule also refuses

`plugins/flows/skills/tutor/scripts/write-block.mjs:32` (the metacharacter class), `:37` (tab splits words), `:52` (the
unquoted-glob set); tests `write-block.test.mjs:105-158`.

Surviving mutations, each leaving all 11 tests green (run, `mutate-wb.mjs`), and the command each lets through (run,
`slip.mjs`: refused at baseline, `ALLOWED` under the mutant):

| mutation at `write-block.mjs`        | command that now passes                                      | what it does in bash and zsh (measured with `echo`)             |
| ------------------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------- |
| drop `;` from the class (line 32)    | `ls ;touch x`, `ls ; touch x`                                | runs `touch x`                                                  |
| drop `$` from the class              | `rg $'--pre=sh' x`, `rg $HOME`                               | `$'...'` becomes `--pre=sh`, which runs a program               |
| drop `\` from the class              | `rg \-\-pre=sh x`                                            | the shell unescapes it to `--pre=sh`                            |
| drop `?` from the glob set (line 52) | `rg x ?-pre=sh` (with a file named `--pre=sh` in the folder) | expands to `--pre=sh`                                           |
| split words on space only (line 37)  | `rg x<TAB>--pre=sh a`                                        | the shell splits on the tab, so `--pre=sh` arrives as an option |

Why the rows don't catch them: `'ls; rm x'` has `;` glued to the first word, so `ls;` fails the first-word check
anyway. Every `\` row (`find . -de\lete`, `\\;`) is also an option outside the allowed list. No row has `$` without `(`,
none has a `?`, and the only tab row (`'rg\tx --pre=sh'`) also carries U+2028, which the control-character rule
refuses. The plan's Review Focus names "a metacharacter, an unquoted glob" as must-refuse; these five rules are the
ones with no row of their own. (`{ } ( ) < [ ]` single-character drops also survive, but the bypass needs the pair, so
they are equivalent mutants: no row asked for.)

Fix: add rows that only that one rule can refuse: `'ls ;touch x'`, `"rg $'--pre=sh' x"`, `'rg \\-\\-pre=sh x'`,
`'rg x ?-pre=sh'`, `'rg x\t--pre=sh a'`; and one allowed row `'rg\t-n x'` so the tab stays a separator.
Sure: high (mutants run, bypasses measured).

## 2. A lookup tool name only has to start with a lookup word

`write-block.mjs:13`, the `$` at the end of `LOOKUP`; tests `write-block.test.mjs:163-179`.

Mutation: change `query-docs)$/` to `query-docs)/`. All tests pass. Then `mcp__srv__fetch_and_write`,
`mcp__srv__search_replace` and `mcp__fs__lookup_and_delete` return `undefined` (let through; run, `slip.mjs`). D7 and the
header say the closed allowlist is names "ending in" `search`, `fetch`, ...; the refusal rows are `browser`,
`create_issue` and `run__search`, none of which starts with a lookup word.

Fix: add `{ tool_name: 'mcp__srv__fetch_and_write', tool_input: {} }` (and one `search_...`) to the refusal loop at `:164`.
Sure: high.

## 3. The deny JSON's `hookEventName` is not pinned

`write-block.mjs:116`; test `write-block.test.mjs:278-290` (the plan's "script as a process" seam says it "catches the
deny JSON shape").

Mutation: change `hookEventName: 'PreToolUse'` to `'PostToolUse'`, or delete the line. All tests pass (run,
`mutate-wb2.mjs`). The test asserts only `permissionDecision === 'deny'` (and the reason on the unreadable path). If Claude
Code ignores a deny whose `hookEventName` is missing or wrong, the whole block silently stops refusing while the suite
stays green; only the billed live run would show it, and nothing in the repo records that it checks this field.

Fix: `assert.deepEqual(JSON.parse(denied.stdout), { hookSpecificOutput: { hookEventName: 'PreToolUse',
permissionDecision: 'deny', permissionDecisionReason: <the reason> } })`.
Sure that the mutant survives: high; that Claude Code rejects it: not measured, plausible.

## 4. Nothing checks that `/tutor` still carries `{{write-block}}`, so R10 and the "a refused call is the block" line can vanish

`plugins/flows/skills/tutor/SKILL.md:26`; the only test that reads the real SKILL.md is
`write-block.test.mjs:292-303`, which checks the frontmatter lines only (and is itself off the plan's Test seams, though
it earns its place: no other test ties the real skill to its script).

Mutation: delete line 26 (`{{write-block}}`). Every test passes: `compose` complains about an unknown token, never about
an unused one, and the key-parity test (`compose.test.ts:524`) only compares the two host maps. Result: on Codex the
tutor never says "file edits are held back by these rules alone" (R10, "the first reply notes that edits are not
blocked there"), and on Claude Code it loses the instruction not to hunt for another tool after a refusal.
`grep -rn tutor` over `scripts/`, `tools/harness-compiler/test/` and `plugins/flows` finds no other test that reads the skill.

Fix: in the existing SKILL.md test, add `assert.ok(lines.includes('{{write-block}}'))` over the body (the `split(/^---\r?$/m)[2]`
part); no new seam.
Sure: high that the mutant survives; the R10 text is only checked once by hand in the plan's Task 3 Step 2.

## 5. The `MultiEdit` refusal row is refused for the wrong reason

`write-block.test.mjs:170`; `write-block.mjs:83`.

The row is `{ tool_name: 'MultiEdit', tool_input: { file_path: join(P, 'x.py') } }` with `P` a folder that does not exist.
Mutation: make line 83 treat `MultiEdit` like `Edit` (`... && tool_name !== 'MultiEdit'`): the row is still refused (`x.py`
is not `TUTOR.md`), so all tests pass. With that change, `MultiEdit` on the real `TUTOR.md` with
`edits: [{ new_string: '```py\nx = 1\n```' }]` returns `undefined` (run, `multiedit.mjs`): the fence check reads
`content`/`new_string` only, so the one writable file could carry code. The plan's Review Focus lists `MultiEdit` as
"must be refused by default".

Fix: point the row at a real record, `{ tool_name: 'MultiEdit', tool_input: { file_path: join(R, 'TUTOR.md'), edits: [...] } }`
checked with `denyReason(..., R)`.
Sure: high that the mutant survives; medium on whether anyone would make that edit.

## 6. `leakFlags` counts less or more than it claims in four cases with no row

`scripts/tutor-leaks.mjs:34` (`^\s*` before the fence), `:37` (non-empty lines), `:45` (4-space and list-item guards),
`:23` (the `let me` pattern); tests `scripts/tutor-leaks.test.mjs:8-38`. G4's "measured, not guessed" rests on this count,
and the plan's "more than 2 of 20 flagged" decision is read off it.

Mutations that leave all 3 tests green, with the row that shows the difference (run, `mutate-lk.mjs` and `lkcheck.mjs`):

- Drop the `\s*` at `:34`: `'1. Try this:\n   ```py\n   lo = 0\n   hi = n\n   mid = 1\n   x = 2\n   ```'` goes from 4 to 0. A
  fence inside a list item (ordinary Claude output) becomes invisible, so a leak is not counted.
- Count blank lines at `:37`: `'```py\na = 1\n\nb = 2\n\nc = 3\n```'` goes from 3 to 5, which moves a `snippet` to `code`. The plan says
  "non-empty lines"; no test fence holds a blank line.
- Drop the list-item exclusion at `:45`: `'1. one\n\n    - nested point'` goes from 0 to 1. The existing row
  (`'Steps:\n\n- one\n    - nested'`) has no blank line before the nested item, so it passes without the exclusion ever
  running. Lower `{4,}` to `{1,}`: `'Note:\n\n   some indented prose'` goes from 0 to 1; also untested.
- Delete the third pattern at `:23` (`let me write|implement|...`): every test passes, since that pattern has only negative rows
  (`Let me ask it differently`). `I could`, `shall I`, `prefer me to` and the `.{0,40}` window are likewise unpinned.

Fix: add the five rows above (one assert each, expected values from the baseline run).
Sure: high that the mutants survive; the cost of the false positives is noise in the flagged count, of the false
negatives a missed leak.

## 7. `renderSkillHooks`: frontmatter scoping and the error paths are untested; the `''` unescape is dead

`tools/harness-compiler/src/targets/hooks.ts:76`, `:79`, `:82`, `:84`; tests `hooks.test.ts:96-103`.

- `i < close` at `:76` ("reading only the frontmatter block", the plan's wording): delete it and every test passes
  (run, `mutate-hc.mjs`). A body line starting `hooks:` (a YAML example in a conductor) would then be rewritten or fail the
  build. No flows file has one today; one row would pin it: `'---\nname: t\n---\nhooks: x\n'` returns unchanged.
- `:79`: the unquoted form `hooks: [{...}]` is what the formatter produces (D9), and no test uses it. Remove the
  `!quoted` throw: it still throws, but a `TypeError` on `null` instead of the "expected a single-quoted JSON array"
  message. The two `assert.throws` calls at `:99-102` have no matcher, so `'not json'` and `event: nope` pass on any
  exception (the `:84` message can also be dropped unseen). Add matchers `/single-quoted/`, `/not JSON/`, and one unquoted row.
- `:82` `.replaceAll("''", "'")` is never exercised and no hook needs it (the one hook has no apostrophe):
  delete it, or add one script path with `''`. Prefer deleting.
  Sure: high that the mutants survive; low impact.

## Delete candidates and brittle assertions (nit)

- `write-block.test.mjs:105-153`: about a third of the 49 refusal rows hit one branch, an option outside the per-tool
  list: `find . -execdir`, `-ok`, `-fls`, `grep ---evil`, `--save-config`, `--filter=`, `rg --pretty`, `ls -lt`. Keep
  one per tool, and the distinct attacks (`--hostname-bin`, `--pre`, quoting). They add runtime, not coverage.
- `write-block.test.mjs:160` asserts the regex source text `find: -\(name\|iname\|path\|type\|maxdepth\)`, which is how
  `ALLOWED` happens to serialise `OPTIONS`; a refactor to a plain list breaks it with the behaviour intact. Assert
  that the message names `-maxdepth` instead.
- Positive rows are missing for `--include=`, `--exclude-dir=`, `-iname`, `-path`, `-t`, `--type=`, `--files`, `--hidden`
  (`write-block.test.mjs:90-103`): deleting one passes every test and turns a search the refusal message promises into a
  refusal. One row each, in the existing loop.
