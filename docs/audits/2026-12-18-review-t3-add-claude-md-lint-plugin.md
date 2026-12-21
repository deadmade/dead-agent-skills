# Review: t3/add-claude-md-lint-plugin

branch: t3/add-claude-md-lint-plugin ← main (dccfd01), 12 files, +282 −44, 4 commits + uncommitted (`claude-code.ts`
token wording); intent: `docs/features/tidy-prompt-audit/spec.md` and `plan.md`. Called inline by /implement.

Verdict: 1 to fix before merge
Lenses: correctness (neutral brief: uncommitted and untracked files rule out the built-in code-review), lean, tests,
docs, security, risk, naming-domain, naming-pattern, naming-meaning; none skipped. Verifier: one fresh agent (opus).

Checks: `npm run typecheck` exit 0; `npm test` 650 pass, 9 fail. 8 also fail on the merge-base (7 symlink `EPERM`,
`writeDeps … byte for byte` from CRLF line endings): pre-existing, measured. The 9th (`runtime.test.mjs:94`, a 10 s
timeout) passes 12/12 alone on this branch.

## Findings

| #   | severity | where                                                         | finding                                                                                                                                                       | evidence                                                                                                                                                                    | fix (recommended)                                                                                                      | bucket           |
| --- | -------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | low      | `plugins/flows/skills/tidy/references/checks.md:10-19, 58-67` | No rule drops an instruction-file target under `docs/features/`, which spec R4 requires; the scope Glob finds AGENTS.md/CLAUDE.md there                       | confirmed: spec.md:66 "under `docs/features/` … dropped and reported"; checks.md:10 "in any folder of the checkout"; the path rules (60-67) have no `docs/features/` clause | Add "or under `docs/features/`" to the target-path rule                                                                | fix before merge |
| 2   | med      | `plugins/flows/skills/tidy/references/checks.md:17-19`        | The scope Glob walks into worktrees nested in the checkout (`.claude/worktrees/*`), so the audit edits other branches' trees and fills the cap with copies    | plausible: checks.md:17 skips only `.git` and `node_modules`; SKILL.md:24 runs `git worktree list` but checks.md never uses it                                              | Leave out every path under a folder `git worktree list` names                                                          | worth doing      |
| 3   | low      | `plugins/flows/skills/tidy/SKILL.md:42-51`                    | Step 3's Target rule ("Drop and report any other proposal") and "missing one of its fields" read literally drop every audit and docs proposal                 | plausible: SKILL.md:45-50; Task 5 measured the model reading it as intended                                                                                                 | Say the Target bullet is for memory and flow proposals; name the audit proposal's fields in checks.md                  | worth doing      |
| 4   | low      | `plugins/flows/agents/tidy-docs.md:22-31`; `checks.md:34`     | Nothing keeps the docs agent's reads inside the checkout or leaves symlinked docs out of its list; a secret it reads can be quoted in "Reported, not offered" | plausible: tidy-docs.md:26 excludes by glob for searches only; checks.md:34 `git ls-files` lists symlinks; `test -L` runs only on proposal targets                          | Leave symlinks out of the docs list; tell the agent to read only paths inside the top folder                           | worth doing      |
| 5   | low      | `plugins/flows/skills/tidy/SKILL.md:116-123`                  | All-or-none covers the re-checks only: a write failing midway, or overlapping edits in one file, leave a proposal half applied                                | plausible: SKILL.md:118 "If a write fails, stop, and report what landed"; :122 "Apply all of its edits, or … none"                                                          | Check all edits against the original text, compute the new contents, then write; a failed write is reported as partial | worth doing      |
| 6   | low      | `plugins/flows/skills/tidy/references/checks.md:17-18`        | `git status --porcelain --ignored` prints a wholly ignored folder as one line, so instruction files inside it can be missed                                   | plausible: checks.md:18, no `-uall`                                                                                                                                         | Use `git status --porcelain --ignored -uall`                                                                           | worth doing      |
| 7   | low      | `plugins/flows/skills/tidy/references/checks.md:34`           | The docs list has no cap; in a large repo the docs agent's report can be cut off and is then dropped whole                                                    | plausible: checks.md:34 no cap; SKILL.md:29-30 drops a cut-off report                                                                                                       | Cap the list given to the agent and report the rest as "Left unread"                                                   | worth doing      |
| 8   | low      | `tools/harness-compiler/test/compose.test.ts:533-539`         | The fixture names both words on one line, so `/claude-api/` alone is never tested                                                                             | confirmed: compose.test.ts:534 one line; compose.ts:385-386 one problem per line                                                                                            | Two fixture lines, two problems, one per name                                                                          | worth doing      |
| 9   | low      | `plugins/flows/skills/tidy/references/checks.md:68`           | Rule stated twice: when the checks re-run is step 7's                                                                                                         | confirmed: checks.md:68; SKILL.md:122                                                                                                                                       | Delete checks.md:68                                                                                                    | worth doing      |
| 10  | low      | `plugins/flows/skills/tidy/references/checks.md:51`           | "/review-code report (`docs/audits/`)" is redundant: the docs list already excludes `docs/audits/`                                                            | confirmed: checks.md:51; :34                                                                                                                                                | "The target is on the docs list and is not an ADR."                                                                    | worth doing      |
| 11  | low      | `plugins/flows/agents/tidy-docs.md:54,61`                     | The held-back count is asked for twice                                                                                                                        | confirmed: tidy-docs.md:54 and :61                                                                                                                                          | Delete "Say how many you held back." from line 54                                                                      | worth doing      |
| 12  | low      | `tools/harness-compiler/src/flows/compose.ts:37-38`           | `/claude-api/` and `/prompt-audit/` are unanchored: text naming `tidy-prompt-audit` (this run's folder) would fail the Codex build; nothing hits today        | confirmed: compose.ts:37-38; :385 `p.exec(line)`                                                                                                                            | Anchor both: `/(?<![\w-])prompt-audit(?![\w-])/`                                                                       | worth doing      |
| 13  | low      | `scripts/tidy.test.mjs:26-31`                                 | Naming (meaning): the test title says SKILL.md handles every action; it also asserts the docs agent names only `fix`                                          | confirmed: tidy.test.mjs:26, :30                                                                                                                                            | Split out "the docs agent proposes only fix"                                                                           | worth doing      |

Dropped: 4 (2 wrong: Windows backslash base folder, measured working in Task 5; AGENTS.md "only"; 2 without a case:
the 15-cap wording, the token test pinning prose).

Settled: report arriving after step 5 is unreachable — `docs/features/tidy-prompt-audit/plan.md` D22
Settled: shadow check misses nested `.claude/skills` below the session's folder — `docs/features/tidy-prompt-audit/plan.md` D8
Settled: scope takes in ignored, vendored instruction files — `docs/features/tidy-prompt-audit/plan.md` D2, D24

Picks: 1-13

- Gate 3, review-code: report approved: 2026-12-18

Fixed 2026-12-18: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 (fix check, fresh opus agent: 13 PASS; `node --test
scripts/tidy.test.mjs` 8/8, `compose.test.ts` 43/43 with #8/#12's test red first, then green). The check found a
regression from #6 (`-uall` unfiltered: 3,802 lines here, 2,282 under `node_modules/`); fixed by applying the name
filter and the folder skips to the status listing, checked PASS by a second fresh agent (sonnet).

## Tasks

- Fix 1-13: base 694e96e (stash snapshot), untracked at start: this audit file and the run folder; files clean
  (6 files, all named by their findings).

## Rulings

- 2026-12-18, Fix 7: the docs list's cap is 40 files, shortest path first — the finding named no number; 40 docs plus
  the code behind them fits one opus agent — too low leaves real stale docs unread (reported as "Left unread").
- 2026-12-18, Fix 6: the regression the fix check found was fixed in the same pass, with a second fresh check — the
  fix of a fix — counts as rework for the run verdict.

## Parking lot

- `plugins/flows/skills/tidy/references/checks.md`: the `docs/features/` rule matches case-sensitively; `Docs/Features/`
  passes on Windows (fix check, finding 1).
- `plugins/flows/agents/tidy-docs.md`: the agent may still open a tracked code symlink that points outside the checkout
  (fix check, finding 4).

## Deviations

## Skipped

- pstack `interrogate` (offered for native execution): skipped by the user.

## Run verdict

Decided in the caller's run: docs/features/tidy-prompt-audit/flow.md (Worked as a whole: yes; clean: no).
