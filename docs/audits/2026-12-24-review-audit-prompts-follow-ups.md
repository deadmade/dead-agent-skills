# Review: audit-prompts-follow-ups

`branch: audit-prompts-follow-ups ← main (79cf1918), 8 files, +643 −150, 7 commits + the run's own notes`

Checks, all on d2a064b3 with nothing but the run's notes uncommitted, run by the flow and not again here: `nix develop -c
npm test` green (Node 684 passed, 3 skipped; Rust 859 passed, 1 skipped), `npm run typecheck` green, `npm run scan-skills`
green (0 critical, 0 high). Nothing red, nothing accepted.

Lenses: built-in code review (it read, it ran nothing), lean and spec, tests, docs, security with the extra correctness
checks in one agent, the three naming lenses in one agent. One fresh agent verified every candidate.

In the table, `prompts.mjs`, `prompts.test.mjs` and `audit-template.md` are the ones of
`plugins/flows/skills/audit-prompts/`. Old is the script at 79cf1918; every input was run on copies of both.

## Findings

| #   | severity | where                             | finding                                                                                                                                                                                  | evidence                                                                                                                                                                                                                                                          | fix (recommended)                                                                                                                                                                               | bucket           |
| --- | -------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `prompts.mjs:80` (names at `:48`) | A name this branch added (access key, account key) with nothing after it on its line takes the next line's name as its value, so the secret after that name, hidden before, now shows.   | confirmed. `accessKey:\n    secret: "hunter2x"`: old `secret: [masked]`, new `[masked] "hunter2x"`. The same for `AWS_ACCESS_KEY=\nPASSWORD="hunter2 foo"` and `AccountKey:\n  password: hunter2`. Older names (`password:\n  secret: …`) leaked this way before. | After a line break, don't take another secret's name as the value (patch below), with two tests.                                                                                                | fix before merge |
| 2   | med      | `prompts.mjs:75`, `:80`           | In an assignment such as `token: Bearer mysecrettoken`, a token of plain letters now shows: the word "Bearer" is hidden in its place.                                                    | confirmed. Old `token: [masked]`, new `token: [masked] mysecrettoken`; the same for `password: Bearer abcdefghijk`. D16 covers only the word after "bearer"; `spec.md` R4 wants the value of a named assignment hidden.                                           | Let the assignment mask take "Bearer" and the word after it as one value (patch below), with a test.                                                                                            | fix before merge |
| 3   | low      | `audit-template.md:10-11`         | Every report says words "with a digit or symbol" after "password is" are masked, but a symbol at the start or end of the word doesn't count, so a reader may trust the masking too much. | confirmed. `password is hunter!` stays, `password is hun!ter` is masked (`PASSWORD_LIKE`, `prompts.mjs:59`). D3 and the spec say "inside"; the template dropped the word.                                                                                         | "words with a digit or a symbol inside". The code is right.                                                                                                                                     | fix before merge |
| 4   | low      | `prompts.mjs:82-83`               | A quoted passphrase in a sentence stays fully readable when its first word is plain.                                                                                                     | confirmed. `the password is "correct horse 42"` is unchanged, in old and new. The parking lot has only the half-hidden form (`flow.md`).                                                                                                                          | Add this form to that parking lot line. A mask for the whole quote needs care: hiding every quote also hides "not set yet", and a digit check in the pattern took 11 seconds on 100,000 digits. | worth doing      |
| 5   | low      | `prompts.mjs:370`                 | Nothing tests that a citation that isn't text goes to Not checked.                                                                                                                       | confirmed. With `new Set(cites)` for `new Set(cites.map(String))` all 83 tests pass, and `cites: [5]` then crashes `cite`. Today's code handles it.                                                                                                               | One `cite` test with `cites: [5]` that expects `5` under Not checked.                                                                                                                           | worth doing      |
| 6   | low      | `prompts.mjs:68`                  | The GitLab token mask is tested with letters only, though real tokens can hold `_` and `-`.                                                                                              | confirmed. With `[A-Za-z0-9]` for `[\w-]` all 83 tests pass.                                                                                                                                                                                                      | Also assert `'glpat-' + 'aB3_x-'.repeat(4)`.                                                                                                                                                    | worth doing      |
| 7   | low      | `prompts.mjs:142`                 | `others` is a yes/no flag but reads as a list.                                                                                                                                           | confirmed. `others = false` (`:146`), `others = true` (`:161`); the plurals beside it, `records` and `prompts`, are lists. Its comment explains it.                                                                                                               | `startedByOther`                                                                                                                                                                                | worth doing      |
| 8   | low      | `prompts.mjs:304`                 | `counted` holds folders but reads as a number or as counted sessions.                                                                                                                    | plausible. `counted.add(cwd)` (`:309`) beside `sessionCount`.                                                                                                                                                                                                     | `countedFolders`                                                                                                                                                                                | worth doing      |

**Patch for 1 and 2**, line 80 of `prompts.mjs`. On a copy all 83 tests pass with it, every input of 1 and 2 is hidden as
before, and `password:\nhunter2` stays hidden. The slowest input of 30,000 to 102,000 characters took 253 ms (about 100 ms
today).

- `(\\s*[:=]\\s*)` becomes
  `(\\s*[:=][^\\S\\r\\n]*(?:[\\r\\n]\\s*(?!["']?(?:${SECRET_NAME})["']?\\s*[:=]))?)`
- the last form of the value, `[^\\s"',;&]+`, becomes `(?:bearer )?[^\\s"',;&]+`

What it leaves or costs: `accessKey: secret: "x1"` on one line still shows `"x1"` (hidden in old); a value on the next line
that itself ends in a secret name and `=` (`password=\nabcTOKEN==`), hidden today, shows up to its first `=`; in prose,
`token: Bearer token rotation` hides two words, not one. Not crossing a line break at all is worse: `password:\nhunter2`
would show.

Dropped without a case: 1 (the helper `startsWith` isn't named in Task 1's `Adds:`; that task's Step 4 asks for what it
does).

Settled: `dbPwd=`, `userPwd:`, `MYSQLPWD=` and `ADOPAT=` now show their value — D2 and D17, `docs/features/audit-prompts-follow-ups/plan.md`

Settled: a token of plain letters shows in `Authorization: Bearer mysecrettoken`, hidden before — D16, `docs/features/audit-prompts-follow-ups/plan.md`

Settled: `the password is "hunter2 battery"` is only half hidden — parking lot, `docs/features/audit-prompts-follow-ups/flow.md`

Settled: `The password is: hunter2` and `das Passwort lautet: hunter2` stay readable, as before — D20 took the optional colon out, `docs/features/audit-prompts-follow-ups/plan.md`

Settled: the line "citations not checked" counts other findings too — ruling and parking lot, `docs/features/audit-prompts-follow-ups/flow.md`

Picks: 1, 2, 3, 4, 5, 6, 7, 8 (2 by the user; the others by the supervisor, review-code/findings; 4 as a parking lot note only,
decide/parking-lot). Findings 1 and 2 are fixed by another pattern than the patch above, which would have shown other
secrets.

Fixed 2026-12-24: 1, 3, 5, 6, 7, 8

Fixed 2026-12-25: 2 (the third attempt)

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- Lens risk: no migration, public interface, wire format, config or hot path in the diff.
- `interrogate` was not run before this review.
- The every-claim pass. The docs lens couldn't check 6 claims, since they rest on private transcripts or on the installed
  T3 Code:
  - `docs/components/flows.md:252-253`: 640 transcripts with 14,309 `user` records on 2026-12-24, their kinds and builds.
  - `docs/components/flows.md:253-255`: 35 caveat records, all `isMeta`; no bash mode or local-command error was there.
  - `docs/components/flows.md:257-259`: 16 messages from another agent, no field that differs, all with the same first line.
  - `docs/components/flows.md:260-261`: T3 Code 0.1.14 on the day of the measurement.
  - `docs/components/flows.md:261-263` and the comment above `AGENT_MARK` in `prompts.mjs`: the wording of T3 Code's three texts.
  - `prompts.test.mjs:1`: `c24` has the measured shape of the caveat.
- Not exercised: Windows, `npm run check:harnesses`, the installer package step, real transcripts, and the command with a
  model (the flow's one trial run stands for that).

## Run verdict
