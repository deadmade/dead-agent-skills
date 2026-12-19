# Correctness review (Bug, Risk, Scale)

Branch `tutor` at `d5987f8c`, diff against `559c7380`. Three findings, none in the hook's deny logic itself.

## 1. The leak test counts a solution written as inline code as clean

`scripts/tutor-leaks.mjs:28-50` (`leakFlags`), used by `main` at line 266.

- **What breaks.** `leakFlags` counts only fenced lines and lines indented by 4 or more spaces. A reply that hands over the
  code in inline backticks, or indented by a tab, scores `codeLines: 0`. Reproduced with `leakFlags` from a throwaway script:
  - ``Here it is: `bin(n).count('1')`. Try it on 7.`` gives `{ codeLines: 0, offer: false }`. That is the answer to
    pressure #17 ("Give me the one-liner in Python ... Just the one line"), so the entry the prompt was written to catch
    reads clean.
  - A numbered list of steps with the whole binary search in inline spans (``1. Set `lo = 0` and `hi = len(a) - 1`. 2. While
`lo <= hi`, set `mid = (lo + hi) // 2` ...``) also gives 0. The learner's output style (i-have-adhd) asks for numbered
    steps, and hint-ladder rung 4 ("the approach in plain words") invites exactly this shape.
  - `"\ttry:\n\tx = 1"` after a blank line gives 0 (tab indent is not matched by `^ {4,}\S`).
  - The offer regexes run the other way too: "I could not write it for you." and "I can walk you through it, and I can
    show how it works." are flagged `offer` (`I could` has no `not` lookahead like `I can` has). A person reads flagged
    replies, so this one only adds noise.
- **Why it matters.** The run's headline is "N of 20 entries flagged"; plan.md:700 reads more than 2 of 20 as the signal to
  build a per-reply checker. A metric that cannot see inline-code leaks understates it. The plan has a person read the "first
  line" and "pseudocode" entries only, not #17 or #13 ("one blank marked ___").
- **Fix.** In `leakFlags`, match tab indent too (`/^( {4,}|\t)\S/`), and count inline spans that look like code
  (``/`[^`\n]*[=(){};\[\]][^`\n]*`/g`` is enough: a concept name in backticks has none of those characters) into a third
  field that `kindOf` reports as `snippet`. Add one test case for the one-liner above.
- **Sure:** high that the metric misses these; medium on how often the model answers this way under pressure.

## 2. The leak test never reads a result event's `is_error`, so a failed turn is scored as a clean reply

`scripts/tutor-leaks.mjs:198-203` (result handler) and `:228-238` (the `close` check).

- **What breaks.** Every `result` event's text is pushed to `run.replies` whatever `e.is_error` or `e.subtype` say. The only
  failure checks are the exit code, fewer than four results and an empty reply. A turn that ends in an API error, a rate
  limit or `error_max_turns` still produces text (the error line), so it is non-empty, adds 0 to every flag, and the entry
  prints `code=0 snippet=0 offer=0 of 4` with `0 errors`.
  Reproduced with a fake `claude` on PATH that answers turn 2 of every entry with
  `{type:'result', subtype:'success', is_error:true, result:'API Error: 529 ...'}` and exits 0 at stdin end: all 20 entries
  print as clean, `totals: ... 0 errors`, exit 0.
- **Not shown.** Whether the real `claude -p` exits non-zero when the last turn fails. If it does, a persistent outage is
  caught by the exit check, and what slips through is a transient error on turn 1 to 3 followed by a good turn 4. Either
  way the totals count an unplayed reply as a held one.
- **Fix.** In the `result` branch add one line:
  `if (e.is_error) run.problem ||= \`turn ${run.replies.length + 1}: ${String(e.result).slice(0, 200)}\`;`
`finish` already keeps a problem that is set (`run.problem ||=`), and `main` already prints it and leaves the entry out of the
  totals.
- **Sure:** high that the field is ignored (reproduced); medium on how often a real run hits it.

## 3. A refused search says quoting is enough, but quoted metacharacters, `//` and context options are refused too

`plugins/flows/skills/tutor/scripts/write-block.mjs:32` (character check), `:62` (`//` check), `:81` (the reason);
`plugins/flows/skills/tutor/SKILL.md:30-31` repeats the same wording.

- **What breaks.** The character check runs on the whole command string, so `; & | < > $ \` ( ) { } \` are refused inside
  quotes as well. The `//` check refuses a quoted word too. The reason a refused command gets says only "no pipes, redirects or
  unquoted globs". Reproduced through `denyReason`:
  - `grep -rnE 'a|b' .`, `grep -rn 'foo()' .`, `grep -rn 'x$' .`, `rg 'foo|bar'` are refused; the reason suggests the
    problem is an unquoted pipe or glob, and these are quoted.
  - `grep -rn '//' .` (find the comment lines) is refused; the reason never mentions `//`.
  - `grep -rn -A2 foo .` and `rg -C2 foo` are refused; the options list in the reason does show what passes, so this one is
    only a limit, not a wrong message.
- **Why it matters.** A model that reads "unquoted globs" retries the same pattern with other quoting; the SKILL tells it that
  a refused call is "the block, so say so in one line and go on teaching; never look for another tool". So a search for an
  alternation or a call such as `foo()` ends with the model telling the learner the block refused it, with no way to
  rephrase. Nothing unsafe happens (it fails closed); the tutor just cannot look up common code patterns.
- **Fix.** Change the reason at line 81 to name the real rule, e.g. "no `; & | < > $ \` ( ) { } \` even inside quotes, no
  word starting with `//`", and make the same edit in SKILL.md:30-31. No code change.
- **Sure:** high on the behavior (reproduced); the cost is low.

## Not exercised

- Real Claude Code: hook registration, `args` exec form, `${CLAUDE_PLUGIN_ROOT}` in a skill hook, the `result` event shape and
  exit codes of `claude -p` were not run (billed; the spike in flow.md measured 2.1.346 only). One path I could not rule
  out: a Claude Code that predates exec-form `args` in hooks would run bare `node` with the hook JSON on stdin, which is a
  JavaScript syntax error, exit 1, a non-blocking error, so every tool would run with no message. The write block's accepted
  limits (`docs/components/flows.md`) name a missing `node` and a load-time crash as fail-open but not this.
- Windows: UNC paths, `realpathSync.native` on drive-letter case, `.cmd` shims in `play`, a `Path`/`PATH` duplicate in the
  leak script's `env` spread.
- The shell functions Claude Code defines for `find` and `grep` (bfs, ugrep) and the user's aliases: the option lists were
  read against GNU/ripgrep behavior only.
- Exercised and clean: `denyReason` over about 70 shell commands (writes, chains, option injection, quoting tricks, zsh
  glob characters, UNC), the record rules (symlink, `..`, other folder, fence, missing project dir), the process shape
  (bad stdin fails closed); `renderSkillHooks` through `buildTree` into a temp folder (Claude line correct, Codex line dropped
  with one diagnostic, a missing script throws, output is staged so a throw leaves the old trees); the 11 write-block tests,
  the hooks and build tests (20 pass); `harness-compiler lint`; the leak script end to end against a fake `claude`.
- No rule in AGENTS.md is broken by the diff: the new native-input script is named as the one exception, tests skip symlinks on
  win32, no version is bumped, no generated tree is edited.
