# Lean and spec review

Lens: ponytail-review §2 item 6 (Lean), the plan's `Adds:`/`Size:` per task, and the spec. Diff: `git diff 559c7380`.

Checked with nothing found: every new export, type, field, token and file is named by an `Adds:` or a task's `Files:`
(`renderSkillHooks`, `Target.pluginRoot`, `write-block`, `denyReason`, the fixtures, `leakFlags`, `isolatedFlows`,
inline `PRESSURES`; the `.github/skill-scanner.yaml` suppression is the one Task 3 Step 5 allows). No new dependency
(`tutor-leaks.mjs` reuses `which`/`start` from `tools/installer/system/proc.ts`, as the plan said). No unused import or
dead code in the changed files. Tasks 1, 3 and 4 are within twice their `Size:` (about 135/110, 190/200, 365/190).
The plan deviations in `tutor-leaks.mjs` (turns sent one by one with `start` instead of queued through `startSync`;
the copy renamed `flows-live`) each carry a comment saying what measurement forced them. R1 to R10 each have text or
code that does what the requirement says.

## 1. The network-path rules refuse reads and the record for a project on a UNC path (spec: R3, R7)

- Where: `plugins/flows/skills/tutor/scripts/write-block.mjs:73-78` (Read/Grep/Glob with a `//` or `\\` path),
  `:91` (Write/Edit), `:62` (a Bash word starting `//`).
- What breaks: a learner on Windows whose project lives on a share or in WSL opened from Windows
  (`CLAUDE_PROJECT_DIR` = `\\wsl.localhost\Ubuntu\home\me\proj`) runs `/tutor`. Every `Read` of their own code
  (`\\wsl.localhost\...\search.py`) is refused by line 75, and every write of `\\wsl.localhost\...\TUTOR.md` by line 91.
  R3 says reading the learner's code goes through, R7 says the record is kept; neither holds there. `flows.md` lists it
  as an open known gap.
- Why it's a lean/spec finding: neither the spec nor the plan asks the write block to guard against NTLM leaks. The
  plan's allowlist is "`Read`, `Grep`, `Glob` ... (exact)". A Read of `\\attacker\share` reaches SMB just as well in
  every session without `/tutor`, so this hook isn't where that risk gets closed. Meanwhile the rule takes reading away
  from a real group of learners.
- Fix (smallest, deletes code): drop the Read/Grep/Glob network-path branch (lines 72-78) and its test
  (`write-block.test.mjs:71-86`). Keep line 91 only if realpath from the hook itself is the worry, and then let a path
  through when it starts with `projectDir`. If the user wants the NTLM guard, the smaller alternative is to exempt
  paths under `projectDir` in lines 75 and 91. That adds one condition and leaves the existing rule in place.
- Sure: high that the WSL/share case is refused (the code and `flows.md`'s gap note agree). Medium that deleting is
  right, because the rule was added on purpose after a security pass.

## 2. Task 2 is about 2.9x its planned size

- Where: Task 2 planned `**Size:** ~170`. It came to about 495 lines: `write-block.mjs` 126,
  `tests/write-block.test.mjs` 303, the three fixtures 66.
- What breaks: nothing at runtime. The script itself is within budget. The overrun is the test file (the plan's test
  is about 55 lines). It grew from rows the plan didn't list (network paths, `..` segments, a symlinked `TUTOR.md`, a
  symlinked project folder, a symlinked script launch, Kelvin-sign case folding, case-sensitive folders, relative paths
  under `chdir`, the SKILL.md hooks-line pin) and from prettier's one-item-per-line arrays. Unplanned script rules
  behind those rows: the `..` refusal, the `TUTOR.md` symlink refusal, real-path comparison instead of a case fold, the
  realpath-both-sides entry check, `^`/`#` as globs, and the option list (`ALLOWED`) in the Bash refusal. Each one
  except `ALLOWED` closes a concrete bypass recorded in its comment.
- Fix: no code change beyond finding 1 (which removes about 20 test lines). Record the overrun and the added rules
  under **Tasks** in the run's flow.md, so the plan's size reads true.
- Sure: high on the counts (`git diff 559c7380 --stat`).
