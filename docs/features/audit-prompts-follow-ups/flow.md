---
flow: feature
phase: done
now: 'Done: PR handed over for audit-prompts-follow-ups.'
---

# Audit-prompts follow-ups: flow

## Request

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The user's own words for the whole batch: "Hey, could we please tacke all the parking lot stuff we havent done yet?"

The supervisor's task (not the user's words): do the parked follow-ups of /audit-prompts (its extract and report script,
its tests, its skill text and its glossary entries): the 38 items in [items.md](items.md), all of them, and nothing that is
not in it.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none (every choice is easy to reverse)
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2026-12-24. Reopened 2026-12-24: D11 changed (the report template says "none" itself), and the spec says judge for grader: 2026-12-24. Reopened 2026-12-24: two spec lines now say what D16 and D19 decided, a third what D21 decided, and D20 and D21 are new: 2026-12-24. Reopened 2026-12-24: D5, D16 and D22 and the spec's lines on readable words changed, and two non-goals are new: 2026-12-24. Reopened 2026-12-24: D16 and one line of the spec got the exception for assignments that the user decided on the review (finding 2): 2026-12-24
- Gate 2, plan approved: 2026-12-24, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2026-12-24, all eight. Finding 2 by the user; the others by the supervisor
  (review-code/findings, for 4 also decide/parking-lot).
- Gate 4, decisions approved: 2026-12-25, by the supervisor (decide/decisions, decide/parking-lot); the checks that did not
  run, by the user.
- Gate 5, pull request approved: 2026-12-26, the text's corrections by the user, the rest by the supervisor (close/menu,
  close/closing-commit).

## Skipped

- The extra check of the six claims the review couldn't check: no, by the supervisor (review-code/extra-passes).
- Review lens risk: no migration, public interface, config or hot path in the diff.
- The separate explaining agent of pstack `how`: the main session read the whole script, its tests, the skill text and the
  docs itself (one script of 420 lines).
- `npm run check:harnesses` (no target or server changed), the installer package step (no installer file changed) and
  Windows (this machine is Linux; CI runs it).

The checks that did not run (the last line and the extra check of the six claims) are accepted by the user, 2026-12-25.

## Grounding

- Everything the script decides is in `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`: which records are typed
  (`isTypedPrompt`, :85), what followed (`sessionPrompts`, :107), masks (`MASKS`, :44), the project match (`inProject`,
  :146), the extract (`extract`, :213) and the report's quotes and counts (`cite`, :309). 53 tests pass on the base
  (measured).
- The transcript format may be named only in that file and its tests: `scripts/factory.test.mjs:129` fails on "T3" in any
  Markdown or TOML file of the skills (verified).
- Measured 2026-12-24 on this machine, field names and counts only, no prompt text copied: 640 transcripts, 14,309 `user`
  records, all with a `uuid`; 883 count as typed today. (All
  figures here are from the first count of the day; later counts are a little higher, because agents kept working on this
  machine.)
- Messages one T3 Code agent sends another (ap-10, ft-1): 16 records, 9 of them a session's first prompt. Every one starts
  `[T3 Code: the agent in T3 thread "<uuid>" sent this message, not the user.]`. No field differs from a typed prompt
  (`turnOrigin: sdk`, `entrypoint: t3-code`, `promptSource: sdk`, `rowSource: local`, and the same keys), so that line is
  the only mark.
- Two more texts T3 Code writes itself count as typed today and are in no item: 36 records starting `Delegated task node:`
  (a child reports back) and 22 starting `Update on pull request #`.
- Turns nobody typed (ap-4): of 10,559 tool calls credited to typed prompts, 4,713 (45%) came after a task notification, on
  101 prompts; 6 after another agent's message; 10 after a peer message. No prompt got its `reply` from such a turn.
- T3 Code's server gave its version as 0.1.14 on 2026-12-24. The transcripts can hold texts of older versions.
- Caveat records (ap-m1): 35, every one `isMeta: true`, 217 characters.
- Masks: every probe in items.md for ap-5a, ap-5b, ap-5c and ap-15 gives the result named there (measured). In the 883 typed
  prompts, no PEM block occurred, and "token is ..." occurred 30 times. A later count with the final word pattern (929
  typed by the old rule, agents' messages included) found 15 words after "bearer", all of them plain.

## Prior art

Approaches: a rule per token prefix (gitleaks, trufflehog), a secret-sounding name plus a separator (gitleaks' generic rule,
detect-secrets, Sentry), and rules on the value's structure (Sentry Relay). None masks a cut-off PEM block. No precedent for
crediting tool calls.

Source check: 4 confirmed (2 corrected) / 0 not supported / 0 couldn't open among the `[source]` claims; 2 unmarked claims
not supported and removed.

## Findings

Checks on b865ad4a, the last code commit, tree clean but for this run's notes (2026-12-25): `nix develop -c npm test` green
(repo, Node 688 passed, Rust 859 passed), `npm run typecheck` green, `npm run scan-skills` green (0 critical, 0 high). Not run: Windows, `npm run
check:harnesses` (no target or server changed), the installer package step (no installer file changed).

Trial run (Task 5, Step 8) on 229a0337: `/audit-prompts 30` in print mode on a renamed copy of the build, 156 prompts, one
judge agent, "none" under Applied and Parking lot, AGENTS.md, CLAUDE.md and memory unchanged, $1.09. Its report was
deleted, since it quotes the user's prompts.

Final review of the branch (opus): one important finding, fixed in d2a064b3 and confirmed by a second agent.

## Options

Every answer below is the user's own, marked `User:`, 2026-12-24.

### Which work counts for a prompt (ap-4)

Picked: keep work after background tasks, drop work after another agent's or a script's message.
Offered: that (recommended); only direct work; leave as is.

### When a secret-sounding name hides its value (ap-5a)

Picked: only `pat` and `pwd` need a break before them.
Offered: that (recommended); every name needs one; leave as is.

### Passwords in sentences (ap-5c)

Picked: hide only words with a digit or a symbol inside.
Offered: that (recommended); leave as is; hide every word.

### The word after "bearer" (ap-15)

Picked: plain words stay readable.
Offered: that (recommended); leave as is.

### Key blocks (ap-15)

Picked: public keys stay readable, a cut-off private key still hides the rest.
Offered: that (recommended); also stop after the key text; leave as is.

### Two host texts outside the 38 items

Picked: add both to the skip list, with a test.
Offered: that (recommended); park them.

### A repeat without a clear yes or no (ap-12j)

Picked: move it to Not checked, keep the report.
Offered: that (recommended); stop the whole audit; leave as is.

### Hyphenated ordinary words

Picked: they stay readable.
Offered: that (recommended); hide them.

## Plan review

### Round 1 (2026-12-24)

Four reviewers. 0 blocking; none dropped. Correctness and fit built the planned code in a copy: the plan's assertions pass,
the 53 existing tests hold, no slow mask, and over 640 transcripts only the named texts drop out.

| #   | from             | severity   | finding                                                                                                        | decision                                                                                         |
| --- | ---------------- | ---------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | correctness      | should-fix | Five rules moved into `senderOf`, or compared in lower case, had no test that fails without them               | fix: assertions added to Task 1                                                                  |
| 2   | correctness, fit | should-fix | The wrong-shape test let `isFindings` lose its `rewrites` line                                                 | fix: one input per missing list                                                                  |
| 3   | correctness      | should-fix | A one-case letter token after "bearer" becomes readable                                                        | keep (D16); closing it was recommended                                                           |
| 4   | fit              | should-fix | Phase 4 could offer a repeat that stands under Not checked                                                     | fix: it offers only what is under Repeated instructions                                          |
| 5   | correctness, fit | consider   | `dbPwd=` and `adoPat=` become readable                                                                         | keep (D17); counting capitals was recommended                                                    |
| 6   | correctness      | consider   | The sentence mask hides contractions, numbers and forms like `base64`, and misses "the api key is …"           | keep (D18); sparing the first two was recommended                                                |
| 7   | correctness      | consider   | Work after T3 Code's own notices is credited to the prompt before them: 230 tool calls here                    | D7; seen by the user at Gate 2 and left                                                          |
| 8   | fit              | consider   | A picked skill fix would be named under Applied; the closing sentence wasn't mentioned                         | fix                                                                                              |
| 9   | fit              | consider   | Two sentences of the component page (masking, fixtures) would be untrue                                        | fix                                                                                              |
| 10  | fit              | consider   | T3 Code's texts can be reworded without a test failing                                                         | fix: said on the component page, with the version                                                |
| 11  | simpler          | consider   | A dozen remove-the-rule edits by hand repeat what a mutation run does                                          | fix: one mutation run in Task 4; the last hand edits went with the supervisor's points at Gate 2 |
| 12  | simpler          | consider   | "none" was written in the template and again in Phase 3                                                        | fix: only the template (D11)                                                                     |
| 13  | naming           | consider   | `senderOf` returned null for the host; `SHORT_KEY`, `ODD_WORD` don't say what they do; "grader" beside "judge" | fix                                                                                              |

The decisions on 3, 5 and 6 are the user's own picks; the fixes are the ones the user approved as a list.

Fix check (opus, a fresh agent, on a built copy): 4 PASS, 0 FAIL, one wrong sentence and three wording gaps, all fixed. No
fresh-eyes round: no decision changed the plan's shape.

### Gate 2, first answer (2026-12-24): fix first

The user chose to have twelve points of the supervisor's own check corrected. All twelve hold, checked against the code and
the plan: `client_secret` in a sentence was run and stayed readable; the count over all transcripts was run before (16, 43
and 22 host or agent texts typed) and on a built copy (0, 0, 0). One addition to point 3: the T3 Code version came from its
server's own answer, but it was recorded nowhere; it is now under **Grounding**.

Fix check of the twelve (opus, a fresh agent, on built copies): 11 PASS, 1 FAIL. Point 6: two phrases in Task 5's check table
broke in double quotes and four edits had no row; both fixed, and every row's "today" count was run again. It also found that
names such as `db_password` stayed readable in a sentence: the user had them covered (D21).

### Gate 2, second answer (2026-12-24): fix first

The user's own answer again ("fix first"), on seven points of the supervisor's second check. All seven hold; the word patterns and every count were run. The one that
changes what gets hidden: the plain-word pattern knew only a to z and no opening quote, so `läuft` after "bearer" and
`über-secure` or a quoted `read-only` after "password is" would have been hidden, against D4 and D5 (now D22).

Dry build (opus, a fresh agent, 2026-12-24): all five tasks built from the plan alone in a throwaway copy, with the build,
the repository and Node checks, the skill scanner and a mutation run. Every expected failure, grep and count came out as
the plan says; nothing blocking. Fixed in the plan: assertions for rules the mutation run showed unheld, a test that the
extract keeps the fields that decide the sender, `<token>` as a word in brackets (D22), a cut-off private key followed by a
public one (D6), a bound for the mutation step, four wordings, eight check rows.

### Gate 2, third answer (2026-12-24): change something

The user's own answer: "Let's take all recommendations!", relayed as "Change something", so the plan isn't approved by it.
It settles two points: a word of one capital and lower-case letters stays readable after "bearer" (D16), and a hyphenated
word stays readable when each part is an ordinary word (D5).

The supervisor's third check came with it, and every point holds. Corrected: tests for each letter class of the word
pattern, seven "old text gone" rows, letters without case and brackets of other scripts, "one terminal session", the two
line numbers, the count of mask patterns, the two parked forms as non-goals, how to commit without a git identity, and
two entries of this file. Taken out, since no item or decision asks for them: the reworded closing line of the script and
the asterisks around a word.

### Gate 2, passed (2026-12-24)

Gate 1's changed lines: the user's own yes. Gate 2: by the supervisor, on its fourth check of the plan (three readers, a
second agent on each objection; none blocking). That check also built Tasks 1 to 4 from the plan's text on copies. Its
notes, each run again here on the test copy (Tasks 1 and 2 only); all hold, and the approved plan is unchanged:

- For Task 2's tests. These parts of the patterns can be removed, and every planned test still passes: the single quote
  before and after the word; the trailing `,` `;` `:` `!` `?` `…` and `、，；：！？`; repeated opening marks; repeated accents
  after a capital; the first class and the closing letter of `PASSWORD_LIKE`; `access[-_]?key` without a separator. Adding
  `*` to the quotes breaks no test either. One word each in the planned lists would hold them. Task 4's mutation run may
  not show them, since the pattern is built from strings (inferred).
- D22's "`**word**` stays hidden" is true only after "bearer". In a sentence `**wrong**` stays readable, and
  `**case-sensitive**` becomes hidden, which it isn't today.
- The spec says nothing on asterisks, quotes, backticks or brackets; only D22 does. `Bearer <token>` staying readable is
  D22, no miss of R5.
- Ordinary words a correct build hides: after "bearer" `user's`, `n/a`, `and/or`, `e.g.`, `YOUR_TOKEN`, `<your_token>`,
  `$TOKEN`; after "the password is" `n/a`, `e.g.`, `read/write`, `config.json`, `not_set`. Not to be changed without the
  user.

## Tasks

- Task 1: base 244d7039f24a7671799312bb86164a4882e8d877, files clean; commit c537e720, review clean
- Task 2: base 81e84d02ba5ecde035525d20c5997236abd63dcd, files clean; commit ea4ba72e, review clean
- Task 3: base 08d6a0f6c6e57d6c92e60a31e801eb5590581564, files clean; commit 3354c5ba, review clean
- Task 4: base e4a15d3c028fc22ca83a62f2c5c4a999db562cf0, files clean, size 249 of ~120; commit 327330b4, review clean
- Task 5: base d1b8b29650725a9584493e9bf6b23240ce5c0499, files clean; commits af456dfe, 229a0337, review clean
- Fix 1, 2, 3, 5, 6, 7, 8 (one agent, one commit): base fceb86ae28fbe3ba449064da1e30caf265721614, files clean; commit 9a7ae6ca: 3, 5, 6, 7, 8 pass; 1 and 2 fail the check (other forms)
- Fix 1, 2, second attempt: base 5a6c36300b980df391fd31b85fd0faa4d88fb4da, files clean; commit ab61d8dc: 1 passes, 2 fails the check again (a string `"Bearer "` of its own opens a new gap); with the user
- Fix 2, third attempt: base d672536228a7daa1827a7bd367c39d76ab6e699f, files clean; commit b865ad4a: passes the check of a fresh agent

## Rulings

- 2026-12-24, Task 2: also one test word for each pattern part the supervisor's fourth check found unheld — goal G4, same file and seam, the script stays as planned — a few needless assertions if wrong. **confirmed**
- 2026-12-24, Task 4: 249 lines of ~120 kept — whole-section assertions the mutation run asked for, all in the test file — a longer test file if wrong. **confirmed**
- 2026-12-24, final review: `client_secret` goes back into `KEY`, although the plan took it out — the plan's reason (the prefix covers it) fails at the 40-character cap, so names of 47 to 53 characters showed a value that was hidden before (measured) — one redundant word in the list if wrong. **confirmed**
- 2026-12-24, final review: the closing line "citations not checked" stays as it is — no item asks for it and it came out of the approved plan; it is parked — a console line that miscounts if wrong. **confirmed**
- 2026-12-24, Fix 1 and 2: the assignment mask looks back at the name instead of consuming it, not the report's patch — in none of the 300,000 generated snippets of the later comparison does the password behind a `"Bearer "` string show where the old script hid it; known exceptions are the limits under **Review** and the user's decisions — a second name behind an empty one is hidden with its value if wrong. **confirmed**
- 2026-12-25, Fix 2, third attempt: what its check found beside the finding stays as it is and is named under **Review** — the harmless words were hidden before this branch too; worse than before are the forms **Review** names as hidden before this branch and the slow text in the parking lot, and a fourth change to the pattern risks a new gap — a readable word hidden, or a slow run on a paste of 100,000 "=", if wrong. **confirmed**

## Parking lot

- `prompts.mjs`: "bearer" followed by two spaces, a tab or a line break, then a token, still shows the token, as today. **A follow-up.**
- `prompts.mjs`: a name in quotes or backticks isn't matched in a sentence (``the `db_password` is hunter2``). **A follow-up.**
- `prompts.mjs`: `cite`'s closing line says "citations not checked", though the number counts other findings too. **A follow-up.**
- `prompts.mjs`: a password of several words in a sentence is masked by its first word only: `the password is "hunter2 foo"`
  is half hidden, `the password is "correct horse 42"` and `the password is correct horse 42` stay readable, as before
  (deferred minor, Task 2). **A follow-up.**
- `prompts.mjs`: names written with a space ("the access key is …", "api key = …") aren't matched (deferred minor, Task 2). **A follow-up.**
- `prompts.mjs`: no test for the empty text `cite` prints when the judge leaves out `instead`, `rewrite` or `home`
  (deferred minor, Task 4). **A follow-up.**
- `prompts.mjs`: a name with more than 40 characters before the key word (`password`, `token`, `client_secret` …) still shows
  its value, as before: the cap on the prefix (deferred minor, final review). **A follow-up.**
- `GLOSSARY.md`, `docs/components/flows.md`: long unwrapped lines in the Conductor entry and in Trying a conductor (deferred
  minor, Task 5). **A follow-up.**
- `prompts.test.mjs`: the header comment is one long line (deferred minor, Task 1). **A follow-up.**
- `prompts.mjs`: sessions that start together are ordered by `localeCompare`; the names are ids, so harmless (deferred minor,
  Task 3). **A follow-up.**
- `prompts.mjs`: `token += "Bearer mysecrettoken"`, with a space before `+=`, shows a token of plain words. So do the other
  operators, `token value: Bearer …`, `the token is Bearer …` and a token that itself ends in a secret name before `:`
  (**Review**). **A follow-up.**
- `prompts.mjs`: the made-up forms under **Review** that show a value with a digit, and text behind a public key block without
  its END line. **A follow-up.**
- `prompts.mjs`: `{"token": "Bearer ","password": "hunter2x"}` shows the password, as before. **A follow-up.**
- `prompts.test.mjs`: the tests leave their `audit-prompts-*` folders in the system's temp folder, as before. **A follow-up.**
- `prompts.mjs`: a quoted value that ends in a secret name plus `=` or `:` shows when text follows its closing quote directly:
  `export AUTH_SECRET="hunter2x&token="$T`. The cause is the look-ahead in `QUOTED`. **A follow-up.**
- `prompts.mjs`: runs of `=` or `:` with "bearer" behind them on the same line are slow, by their total length: one of 100,000
  about 2 seconds, 5 to 7 with several "bearer", 1,000 lines of 70 about 0.6 seconds; before this branch 1 or 2 ms. **A follow-up.**
- `prompts.test.mjs`: no test fails when the first limit of 40 in the "Bearer" mask is taken away. **A follow-up.**
- `prompts.test.mjs`: the older masks `github_pat_`, `sk-`, `xox`, `AKIA` and `eyJ` have no test. **A follow-up.**

## Deviations

### Finding 2 failed its check twice

Status: decided 2026-12-25, the user ("Apply recommended"): the third way, the option below, with tests for the code examples
and a fresh check; its limits go into the pull request by name. First attempt (9a7ae6ca): "Bearer" was hidden only right behind the separator, not in backticks, brackets or
after `=>`. Second (ab61d8dc): those are hidden, but `token := "Bearer " + jwt` followed by `{"password": "…"}` shows the
password, which the old script hid. The option, first tried on a copy and now b865ad4a: take the word after "Bearer" up to the next space,
as the old script did, and look past a YAML `|` or `>-`. Measured on 300,000 generated code
snippets: how often the password behind a `"Bearer "` string shows though the old script hid it: 0 (ab61d8dc: 10,658; before
the fixes: 1,270). The figure doesn't count the token after "Bearer" itself, which D16 leaves readable behind `Authorization`.
Confirmed 2026-12-25.

### A token of plain words after "Bearer" behind a secret name

Status: decided 2026-12-24, the user: hidden, as before this branch. An exception to D16 for assignments (`token: Bearer
mysecrettoken`); `Authorization: Bearer mysecrettoken` stays readable. Its cost: `password: bearer JWT-based` is hidden too.
Confirmed 2026-12-25.

## Walkthrough

| goal                                                | plan task | file:line                                                                    | test                                                                                                                                                        |
| --------------------------------------------------- | --------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1 only typed prompts count                         | 1         | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:133` (`senderOf`)    | `another agent's message and T3 Code's own notices are not typed`; counted over this machine's transcripts: 16, 57 and 22 before, 0, 0 and 0 now, 845 typed |
| G2 named secrets hidden, harmless examples readable | 2         | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:47-105` (`MASKS`)    | the ten mask tests from `GitLab, GitHub OAuth and npm tokens are masked` on                                                                                 |
| G3 no finding lost                                  | 4         | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:391`, `:408`, `:440` | `cite lists a habit without a usable citation under Not checked`, `cite sets aside a repeat that does not say whether it is written down`                   |
| G4 a test for each untested rule                    | 1 to 4    | `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`                  | mutation run: 660 of 783 caught; no survivor in the changed code changes a rule of the plan                                                                 |
| G5 glossary and component page true                 | 5         | `docs/components/flows.md:252`, `GLOSSARY.md:156`                            | the plan's check table, 53 of 53                                                                                                                            |
| R6 the extract's account                            | 3         | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:322`, `:330`         | `a session without a counted prompt adds no folder` and the four after it                                                                                   |
| R7, R8 the command's text                           | 5         | `plugins/flows/skills/audit-prompts/SKILL.md`                                | trial run: "none" in both sections, one judge agent                                                                                                         |

## Review

Verdict: 3 to fix before merge (`/review-code`, a fresh agent, 2026-12-24, verified; 8 findings, and 5 more
candidates that a recorded decision settles). Audit: [2026-12-24-review-audit-prompts-follow-ups.md](../../audits/2026-12-24-review-audit-prompts-follow-ups.md).
Findings 1 to 3 were run again here on the old and the new script and hold.

Fixed: 1, 2, 3, 5, 6, 7 and 8, each confirmed by an agent that wrote none of them; 4 is a note in the parking lot. Finding 2
took three attempts (**Deviations**). Known limits of the masking, all for the pull request:

- `token: Bearer "my secret words"` hides only the first word; in `token = "Bearer " + "mysecret"` the second text shows.
  Both as before this branch.
- A token of plain words after "Bearer" (letters in one case or one capital and then lower case, also several such words joined by hyphens, also in quotes: `my-secret-token`, `"mysecrettoken"`) is still hidden behind a secret name and its `:` or `=`. It shows when, between the name's separator and "Bearer", a comma, a semicolon or a line break stands
  behind another word, or more than about 40 characters: `token = os.getenv("TOKEN", "Bearer mysecrettoken")`. It also shows
  without a separator behind the name: `os.getenv("TOKEN", "Bearer mysecrettoken")`. Hidden before this branch.
- The same token also shows, hidden before this branch:
  - behind another operator with a space before it: `token += "Bearer mysecrettoken"`, also `?=`, `.=`, `!=`, `|=`, `-=`, `~=`,
    `->` and others; `token += "mysecrettoken"` was never hidden
  - with a word between the name and its separator, or without a separator: `token value: Bearer mysecrettoken`,
    `the token is Bearer mysecrettoken`
  - when it ends in a secret name with `:` or `=` behind it: `token = cond ? "Bearer mysecrettoken" : null`
  - without a secret name (D16): `Authorization: Bearer mysecrettoken`, `auth = "Bearer mysecrettoken"`, the two words alone
- A password whose name follows a `"Bearer "` string without a space shows: `{"token": "Bearer ","password": "hunter2x"}`.
  As before.
- After an empty value the word behind a later "bearer" is hidden too: `{"token": "", "type": "bearer token"}`. As before.
- A quoted value that ends in a secret name plus `=` or `:`, with a character other than a space or one of `"',;&)}]` right
  behind its closing quote, shows in full: `export AUTH_SECRET="hunter2x&token="$T`. With a space behind the quote, or
  without the inner name, it stays hidden. Hidden before this branch.
- Made-up text in which a second secret name follows an empty one, with a stray quote behind it, can show the value
  (`kennwort: secret="credential=" zebra9"`). So can
  a stray quote behind one of the new names (`access_key="token=" hunter2"`), and "Bearer" or a second name right behind
  `token=Bearer` (`bearer token=Bearer bearer hunter2`). Hidden before this branch.
- Text behind a public key block without its END line shows. Hidden before this branch, by accident.

Claims left unchecked by the review: the six on the component page and in a test comment that rest on private transcripts
or on the installed T3 Code. The design phase measured them (**Grounding**).

## Learned

- [a-mask-pattern-fix-shows-a-secret-it-hid-before.md](../../solutions/a-mask-pattern-fix-shows-a-secret-it-hid-before.md):
  compare a changed mask with the old script on generated texts before committing it.

## Run verdict

Worked as a whole: not checked: the tests on Windows, which this branch touches and only CI runs; clean: no (finding 2's fix
failed its check twice, and the review's fixes took more than one round).
By Decide's rules, 2026-12-25.
