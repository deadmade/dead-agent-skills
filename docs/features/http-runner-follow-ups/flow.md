---
flow: feature
phase: done
now: 'Done: PR handed over for http-runner-follow-ups.'
---

# http-runner follow-ups: flow

## Request

The user's own words for the whole batch: "Hey, could we please tacke all the parking lot stuff we havent done yet?"

This run's part is the 10 items in [items.md](items.md): all of them, and nothing that is not in it. The cut into this
task and the plain wording of each item are the supervisor's; the **Source** lines name the user's own parked lines.

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

## Artifacts

- Request's items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs: none; no decision here is hard to undo
- Glossary: `Confirmed host` in GLOSSARY.md changed with the code; `Typed value` stayed true

## Gates

- Gate 1, spec and Design section approved: 2026-12-26 (the user's own yes). Reopened 2026-12-26: Files, wiring map and D14 to D18 after the plan review, G4 narrowed; 2026-12-26 (`User: apply your recomendations pls!`, as shown). Reopened 2026-12-26: summary, G4, three non-goals, R4, R6, R8, D9, D10, D12, D14, D17 and D18 after the supervisor's check; 2026-12-31 (`User: Do the recommended pls`, picked: approve)
- Gate 2, plan approved: 2026-12-31, execution: subagent-driven (`Supervisor (design-feature/gate-2): Yes, with subagents`, after its second check, Round 3 below). First asked 2026-12-26, not passed: two blocking gaps, Round 2
- Gate 3, /review-code's findings: 2026-12-31, by the supervisor (review-code/findings) for 2 to 18; finding 1 and the two leaks 19 and 20 by the user (`User: pls apply your recomendations!`). Every-claim pass: none (`Supervisor (review-code/extra-passes)`)
- Gate 4, decisions approved: 2027-01-01, by the supervisor (decide/decisions, decide/parking-lot). The two skipped checks and the README-only limits by the user (`User: pls apply your recomendations!`); the two commits by the supervisor (decide/commits) and the user; the rebase onto main by the user
- Gate 5, pull request approved: 2027-01-01, by the supervisor (close/menu, close/pr-text, close/closing-commit)

## Skipped

- Tests on Windows (the windows-latest jobs of `crates.yml` and `test.yml`): not run, this machine has Linux only; they run
  in CI on the pull request. Watch `xpath_at_the_limits_is_read`: the stack the XPath limits need was measured on Linux only
  (plan.md, Task 2, Step 4). Accepted by the user, 2027-01-01.
- The release builds of http-runner for Windows and Linux musl with their `--version` test (`crates-build.yml`): not run, CI
  builds them on the pull request, which changes `Cargo.lock` and adds quick-xml to the crate. A release build for
  x86_64-unknown-linux-gnu passes (measured by the supervisor). Accepted by the user, 2027-01-01.

## Grounding

Read by me (the crate is 11 files; no separate `how` agent), measured on 2026-12-26 with a throwaway program, since deleted.

- One run: `run.rs:74` `go` parses the file, orders the chain, loads the typed values (`run.rs:222`), asks for what is
  missing (`run.rs:258`), then `Sending::send` (`run.rs:381`) fills, sends, masks and saves request by request.
- Masking: `mask.rs:92` lists every spelling of every character of every secret; `mask.rs:249` tries every secret at every
  position. Measured, release build: 1.1 MB against 256 values takes 9 to 12 s, so listing more spellings costs time.
- Item 1, measured: `%7E`, `&#039;` and `&#x0027;` stay readable; `%27` and `caf%C3%A9` are masked.
- Item 2, verified: `run.rs:442` and `run.rs:528` ask `holds` (exact) while `extract.rs:279` stores the trimmed text.
- Item 3, measured: `<token>1234<!--x-->5678</token>` and the CDATA variant are both read as one joined value.
- Item 4, verified: `run.rs:836` decodes by the declared charset only. Measured: the mask does not match the garbled text.
- Item 5, measured: `18446744073709551616`, `1.5e10` and `12345.10` are read as `1.8446744073709552e+19`, `15000000000.0`
  and `12345.1`, in the mask and in a reference.
- Item 6, verified: `run.rs:538` and `run.rs:468` add to the mask after earlier replies were saved at `run.rs:411`. Only the
  last reply's text is returned, so only saved files are affected.
- Item 7, verified: `run.rs:193` and `run.rs:504` use the host name alone.
- Item 8, verified: nothing checks a filled path; the URL standard resolves `..` (prior-art.md).
- Item 9, measured, release build: 5,000 levels 0.09 s, 20,000 1.5 s, 40,000 5.4 s, 100,000 98 s. With at most 250 levels,
  1,000,000 elements (4 MB) parse in 1.5 s, so the depth is what costs.
- Item 10, measured on a 2 MiB stack: a release build crashes between 300 and 1,000 nested brackets and between 1,000 and
  5,000 parentheses, a debug build between 128 and 256 of either. Long paths without brackets crash too: 20,000 `-` or
  `|` (release), 4,000 (debug). So a limit on length is needed as well.
- Why logins were kept per host: the first run's approved spec said "each exact host name" (git, 9a30ff7b).

## Prior art

[prior-art.md](prior-art.md) (sonnet). Source check (opus): 35 confirmed, 2 not supported as worded (corrected), 0
couldn't open. Others list derived spellings (GitHub's runner) or match exactly (Hurl, vcrpy); curl, git and reqwest
compare host and port; the Anthropic SDK checks the assembled path; libxml2 caps XML at 256 levels and XPath by depth.
Nobody found rewrites what was already saved.

## Findings

Checks on 2027-01-01 at 110658a7, after the rebase onto main e51b0378 (`git status --short`: empty), all green:
`npm run typecheck`; `npm test` (repository checks with a build; Node 777 passed, 3 skipped; Rust 937 passed);
`cargo fmt --all -- --check`; `cargo clippy --workspace --all-targets --locked -- -D warnings`; `cargo deny check`;
`npm run check:harnesses` (codex, opencode and antigravity, all ok; opencode through Nix); `npm run scan-skills` (nothing
high or critical). Commit ids elsewhere in this file are those from before that rebase; c5271d21 is now cae015ac, c79bf746 is 820b248e and d8803bf3 is 6c5aad18.

## Options

Every answer below is `User: "do all your recomendations :)"` (2026-12-26, passed on by the supervisor).

### How the mask knows a spelling

Picked: read what the reply wrote and compare (recommended).
Rejected: B, list the missing spellings (the smallest change): misses extra zeros and split text, and gets slower.

### Logins saved by host name only

Picked: keep them for https port 443 (recommended). Rejected: ask again for all.

### An XML reply nested too deeply to check

Picked: withhold it (recommended). Rejected: show it unchecked.

### A file saved before the secret was known

Picked: rewrite it (recommended). Rejected: only say so (the smallest change).

### Five smaller calls

Picked: all five as written, D1 and D5 to D8 in plan.md.

### A slow XPath within the limits

Picked: it stays allowed, with a README line, and the README, D18 and the spec carry the measured scale (`User: take
recomendations!`, 2026-12-26).

### Grill

No further round: what was left either follows from these answers or changes nothing for the user, and is marked "my
call" in plan.md (D9 to D13) for Gate 1.

## Plan review

### Round 1 (2026-12-26)

Correctness (fable; restarted twice after server restarts), Fit (opus), Simpler and Naming (sonnet). No blocking finding.
None dropped. The edits below are in plan.md as my proposal; the answer is still open.

Should-fix:

- F1 (correctness, simpler) Task 3 read numbers by parsing every level again: 30 MB nested 126 deep takes 25 s. Now one
  pass quotes the numbers (measured: 0.2 s, with the parse 0.8 s); the serde_json feature is gone.
- F2 (correctness, fit) Task 7: a secret found in a reply whose hiding runs out of time never reached the earlier files.
  Now what was found is kept, and those files lose their content (D14).
- F3 (correctness, simpler) Task 2's own XML reader could call a valid reply broken and show it unchecked. Now quick-xml
  reads the depth, with a test of the forms sxd-document accepts (measured: no disagreement that leaks) (D15).
- F4 (fit) The login page, plugin.json, the README and three comments still said "per host" (D16).
- F5 (simpler) Decode a reply correctly instead of knowing its misread forms. Not taken: a reply that mixes encodings or
  has one broken byte would be read wrongly as a whole, and a secret hidden today could be read. The reason is in Task 4.
- F6 (naming) Six names: `summary`, `saved_to`, `Gaps`, `Rig::login_key`, `with_misread`, `DeepButBroken`. Taken.

Consider, taken: the misread forms also in the check on another host's login; the digit span of a padded value; rows of
comments remembered; marks inside comments not counted; the test that would pass without testing; build order; the names
`add_basic_login`, `withheld_exchange`, `masked_with`, `value_count`, `remask_earlier`. A misread letter at the very edge of
a secret and a JSON reply nested over 127 levels become README lines. Not taken: P0 tasks first, since all of it ships as
one pull request.

Fix check (opus; F7 and F8 are its numbers for two of the items above: the test that would pass without testing, and old
names left over in the plan): F1, F4, F6, F7, F8 PASS; F2, F3, F5 FAIL. Fixed: the planned test had 257 tokens and is within the
limit now, and values found before the time ran out between two references are kept (F2); a DOCTYPE with its own
declarations is not read, because the two XML readers end it at different places (F3, D17); the character sets of all
replies of the run count, so a misread login passed on to the same host is hidden too (F5). New: an XPath with `//*`
nested five times took 19.7 s within the limits; proposed as a README line and a narrower G4 (D18), for Gate 2.

Second fix check (opus, F2, F3, F5): each fixed as raised, each with a narrower gap left. F2: values found just before the
deadline often come too late for the run to see (measured: 0 of 20 at 50 ms per value); now every earlier file loses its
content when a reply that had to be checked runs out of time. F3: a second DOCTYPE, or one inside a comment, got past the
rule (slow, no secret shown); now every `<!DOCTYPE` is looked at (tested by the checker on 1.5 million generated texts, no
miss). F5: a secret ending in `à`, and a login misread twice; now what is sent on is added to the mask. These third
versions of F2 and F5 were not checked again: a finding that fails twice goes to the user, at Gate 2.

### Round 2, the supervisor's check (2026-12-26)

Four readers, each with a challenger. Every requirement has a task and every task a check; two blocking gaps:

- L1 R4 promised a case the plan can't hide: a secret ending in `ß` right beside another such letter, sent as Latin-1 and
  read as UTF-8 (measured). Now a non-goal and an exception in R4. Closing it would need masking on the raw bytes.
- L2 A reply whose DOCTYPE has its own declarations was no longer read, so a token hidden today stayed readable. Now it is
  read as today: the depth check skips what stands before the first element the way sxd-document reads it (D17). Measured on
  26.7 million generated texts: 6.4 million deep ones, none missed, no flat one called deep. This also settles L3 and P4.

Smaller points, all taken: D12's reason (L4); refusing a misread login and one misread twice (L5, P1); the README limits also
as non-goals in the spec (L6, L7); emptied files in the README, with their own reason text and one path for notes and failed
writes (L8, P2, C6); D14's reach told, not narrowed; tabs, control characters and empty values in an address (REQ-1);
https only for the host-only key (REQ-4); SKILL.md on ports (REQ-3); the XPath's scale (REQ-2, P3); depth, not number, of
brackets (L9, C1); test and step wording (C2 to C5, C7, P6); F7 and F8 named above (P5).

Check of these corrections (two fresh agents, opus): all findings settled, nothing blocking. One built Tasks 2, 4 (on
today's mask) and 5 in a throwaway copy: all planned tests pass, no counterexample to the depth check in 51 million texts.
Its bypass in Task 5 (a tab inside `%2E`) and the smaller points of both are in the plan; the order of steps for that bypass
was tested, as was the fix for padded digits. Added by me, not checked again: `%E9` read as Latin-1 (Task 1), the wording in
Task 7. Known and left: an API that itself cuts the no-break space off a misread login ending in `à`.

### Round 3, the supervisor's second check (2026-12-31)

All 37 earlier entries settled, nothing blocking, 20 minor points and 10 additions. No line of the spec or the Design section
was changed for them.

Taken, in the tasks: RT-1, RT-2, RT-3, RT-4 with N2 and T7-b64-folder, RT-added-2, N1, N3 with S4, N4, N-added-1, N-added-2
with T-added-2, S3 (README and reason text), T2-doctype-bound (10 s), T2-bracket-rule, T7-left-alone, T7-first-call,
T4-twice-echo, T6-step3-compile, T-added-1, T-added-4 (what to do if Windows needs more stack).

Taken in part:

- RT-added-1: a reply over 32 MiB never empties earlier files. One with too many values or too deep can, when the time runs
  out while the request's own text is hidden: by then the run can't tell the two apart, and it errs towards hiding.
- N5: the reasons are here. "Used without asking on port 443" keeps only its unit test, since a run would need TLS on port 443. R1's time stays a measurement by hand, since a time limit in the tests would depend on the machine.

Not taken: T-added-3, a test for `save` cleaning up. The file names hold the time to the millisecond, so a test can't put an
obstacle in the way. The off-by-one lines in the wiring map stay: they are in the approved Design section, and the names
beside them are right.

Left open, because only a line of the spec or the Design section settles them; the README will name each:

- A login ending in a letter such as `à`, garbled by a wrong character set, when the API cuts off the no-break space at its
  end and repeats it (S1): it can stay readable and go to another host. R4 says "the one case".
- A reply that is always too slow to check empties the earlier files in every run (S2); D14 and R6 don't say so.
- With logins per port, a run hides only the values of the ports it calls, no longer all of that host (S-added-1).
- The non-goal says "letter" where any character outside ASCII counts, such as a curly quote (S-added-2).

## Tasks

Base commit 1bb5d91a: rebased from 79cf1918 on 2026-12-31 before the build, by the supervisor (start/base-moved).
Rebased again on 2027-01-01, after the build, onto main e51b0378 (the user's yes; start/base-moved).
Baseline: 181 of 181 http-runner tests pass.

Task 1: base 10d4f4477e3ea2dd49bb7addbfc443b6cc696bdd, files clean, size 521 of ~250
Task 2: base d6aed9e5d14153f6160b465a233842dc885431de, files clean, size 384 of ~190
Task 3: base 953c2984b5cb26106d348e5c5b1d13e386ca6de0, files clean, size 178 of ~85
Task 4: base b9b2d164b3557708e04bf30770f8f3e622680bb2, files clean, size 531 of ~175; then 276da87f, made after Task 5 (137 lines in `mask.rs` and `tests/run.rs`, files clean)
Task 5: base 2bec2f16c2c83debdbf670df1023b3a8d4c62e4e, files clean
Task 6: base 1d725e4d7b9cc1fa3233843404a968f561974df0, files clean
Task 7: base 76a0f0419c707f9b17cd3ebdf43ce432034c3988, files clean
Task 8: base 7321c43b411fc7f34c692c2aebd9f26593f291ee, files clean, size 234 of ~80
Final review's fix round: base 9fa8abeaf24c30e8e9c1404b7661c3c6835a07d4, files clean (commits 203d5a22, c5271d21)
Fix 1 to 9, 11 to 16, 19, 20 (one round): base 1ec6f8d764ab8f18177226824fe0f25de4796d0e, files clean (commits 80540873 to 2df60952)
Fix 19, 20 (second round): base a04d41dcf23131a5a982b15947fa840ee29092e3, files clean (commits c79bf746, d8803bf3)

## Rulings

- 2026-12-31, Task 8: the plan's note on a conflict in docs/history.md is void — the branch was rebased first — nothing. Note of 2027-01-01: main moved again, so the conflict is back; it is resolved in the second rebase, by main's table without the four rows. (confirmed)
- 2026-12-31, Task 3: 178 changed lines of ~85 — the shortened form of a number and its tests came on top — nothing. (confirmed)
- 2026-12-31, Task 4: 531 changed lines of ~175 — 310 are tests; the review added the search in any spelling and its deadline — more to read. (confirmed)
- 2026-12-31, Task 2: 384 changed lines of ~190 — mostly the plan's own tests, wrapped by the formatter — nothing. (confirmed)
- 2026-12-31, Task 1: 521 changed lines of ~250 — the review found slow and XML-breaking inputs, whose fixes and tests added about 110 lines — more to read. (confirmed)
- 2026-12-31, Task 1: inside a closed CDATA section a comment or instruction counts as a mark only when it ends before the section's `]]>` — keeps the saved XML well formed and still hides split secrets in XML wrapped in CDATA — text in CDATA that holds comment signs may be masked too widely. (confirmed)
- 2026-12-31, Task 4: a misread login counts as contained in any spelling, not only literally — R4 and D10 against the plan's wording — an extra refusal. (confirmed)
- 2026-12-31, Task 4: a padded number is masked with its digits also when the padded form is held too — R2 against the plan's order — an extra mask. (confirmed)
- 2026-12-31, Task 4: `Masker::into_found` is visible in the crate only and so not an addition to ask about — like `ends_with_escape` in the plan — nothing. (confirmed)
- 2026-12-31, final review: a padded reply value that a request sends in a header is stored without its padding, not only named in the README — part of item 2, and the README promises that it is hidden — a value with under four characters inside its padding is no longer hidden, and the next reply isn't checked because of it. (confirmed)
- 2026-12-31, Fix 1: a third misreading, byte for character, goes into `misread_forms` beside the longer start list — the supervisor's check measured that the list alone leaves logins with `Ü`, `ß` or `€` readable; D5 already names Latin-1 in both directions — more forms to look for. Measured: 4 MiB of ordinary text takes at most 1.10 times as long; 4 MiB of garbled-looking text with eight logins that start with a letter outside ASCII 11.6 s instead of 1.7 s; with a long login outside ASCII, a request with a reply value that was sent in 0.25 s is refused after about 30 s under a 15 s deadline. (confirmed)
- 2026-12-31, Fix 19 and 20: the mask gets the token both as today and with only spaces, tabs and line breaks cut — a one-line swap made tokens readable that are hidden today (measured by the supervisor's check) — such a token can count as two of the 256 values. (confirmed)
- 2027-01-01, Fix 19: a value that a request sends in a header is masked without its padding, and with it only when it is known like that already or has under four characters inside — takes back the cost of the ruling above and counts a value once — a header value of only spaces hides indentation again, as before this branch; and a typed value that starts with `+` or a space, right after such a value, shows whole in the result and the saved file (measured: also on main, hidden at c5271d21). (confirmed)
- 2027-01-01, Task 8: 234 changed lines of ~80 — the README's list of what masking misses got one line per point — more to read. (confirmed)
- 2027-01-01, second round: two cases found by the fix check (a garbled login that ends in a letter such as `Å` and loses its last character, a login mixed up twice) are named in the README, not fixed — both are older than this branch and outside D5 — they stay readable. (confirmed)
- 2027-01-01, Decide: limits that only the README names and that nobody plans to fix are not parked: round 3's four open points. Three are in the README; the fourth, the spec's non-goal that says "letter" where any character outside ASCII counts, stays as approved, and the README says "character" — nothing. (confirmed)

## Parking lot

- `tools/http-runner/src/extract.rs`: a JSON reply nested deeper than 127 levels is shown without a check for
  credentials, while XML that deep is withheld (plan review; not one of the 10 items). — a follow-up
- `tools/http-runner/src/mask.rs`: `<!--ab<?-->ab<?p ?>cd` with the secret `abcd` hides the end of the comment too (deferred minor, Task 1) — a follow-up
- `tools/http-runner/src/mask.rs`: a secret that itself holds a whole comment, split by `<![CDATA[` right before it, stays readable (deferred minor, Task 1) — a follow-up
- `tools/http-runner/src/extract.rs`: the sequence nesting, parse, too deep is written twice (deferred minor, Task 2) — a follow-up
- `tools/http-runner/src/run.rs`: the comment on `read_as` ignores a byte order mark (deferred minor, Task 4) — a follow-up
- `tools/http-runner/src/run.rs`: `refuse_foreign` runs without a deadline, about 25 ms per MiB for each foreign value, and 38 to 48 s with an odd, repetitive login and a hostile reply (review finding 10, older); one mask for all would make it one pass (deferred minor, Task 4 and final review) — a follow-up
- `tools/http-runner/src/run.rs`: a login under four characters, garbled by a wrong character set, is not refused for another host (in the README) (deferred minor, Task 4) — a follow-up
- `tools/http-runner/tests/run.rs`: more cases for the dot segment test: `/a/.V(one) /b`, `/a/.V(one) ?x`, `/a/.V(one)#f` (deferred minor, Task 5) — a follow-up
- `tools/http-runner/src/run.rs`: the same value typed for two ports is refused for its own port too (in the README) (deferred minor, Task 6) — a follow-up
- `tools/http-runner/src/run.rs`: the Base64 of a known Basic login is built in two functions and stored twice (review finding 17, older) (deferred minor, Task 6) — a follow-up
- `tools/http-runner/src/login_page.rs`: two comments still say host for a host and port (deferred minor, Task 6) — a follow-up
- `tools/http-runner/src/run.rs`: a newly met character set alone does not clean earlier files, so a form the server itself garbled can stay there (deferred minor, Task 7) — a follow-up
- `tools/http-runner/src/run.rs`: the note that a file may hold a secret stays after a later rewrite worked (deferred minor, Task 7) — a follow-up
- `tools/http-runner/src/replies.rs`: a failed save can leave a masked `.b64` file that nobody names (deferred minor, Task 7) — a follow-up
- `tools/http-runner/src/run.rs`: after the deadline a request with a reply value says that its check ran out of time, and the later requests are not listed (deferred minor, Task 7) — a follow-up
- `tools/http-runner/src/mask.rs`: a curly quote or euro sign written as `%80` to `%9F` is not read (deferred minor, final review) — a follow-up
- `tools/http-runner/src/run.rs`: `Typed::known` reads as a lookup but builds the text a request would send (review finding 18, not confirmed) (fix check, 2027-01-01) — a follow-up
- `tools/http-runner/src/mask.rs`: a padded token under four characters right beside another masked value can stay readable, since both share a space. The general case: the rest of a secret shows when its first character is also the last one of a masked value right before it, such as `tok-abcX` and `Xsecret123` (in the README) (fix check, 2027-01-01) — a follow-up
- `tools/http-runner/src/run.rs`: a header value of four or more spaces also hides indentation in the reply (fix check, 2027-01-01) — a follow-up
- `tools/http-runner/src/extract.rs`: the same token both bare and padded with `&#xA0;` in one XML reply counts as two of the 256 values. So does each other padding outside ASCII, with its bytes (one token and 70,000 no-break spaces count as 140,008 bytes). From 129 such tokens on, the reply is withheld and earlier files of the run keep them; c5271d21 showed five such probe replies masked (in the README) (fix check, 2027-01-01) — a follow-up
- `tools/http-runner/src/run.rs`: a login typed with spaces around it is not known without them, so a reply that repeats it bare shows it and can carry it to another host (older, in the README) (fix check, 2027-01-01) — a follow-up
- `tools/http-runner/tests/common/mod.rs`: the tests leave their `http-runner-*` folders in the temp folder (about 7,300 on this machine on 2027-01-01); remove them when a test ends (/learn) — a follow-up
- `tools/http-runner/src/mask.rs`: a login the API read in another character set (ISO-8859-15, windows-1250, windows-1251), or with bytes replaced or left out, often stays readable and can go to another host (older, in the README). Tried by the supervisor's check in `misread_forms`: the windows-1252 reading with its five unassigned bytes as U+FFFD, and left out; 0 of 882 cases readable where 168 were, all tests pass (commits check, 2027-01-01) — a follow-up
- `tools/http-runner/src/mask.rs`: a garbled login that ends in a letter such as `à` or `Å` and loses its last character, and a login mixed up twice, stay readable (older, in the README) (commits check, 2027-01-01) — a follow-up
- `tools/http-runner/src/extract.rs`: a token padded with white space outside ASCII, in a reply that names a wrong character set or sends Latin-1 without a label, is not known without the padding (older, in the README) (commits check, 2027-01-01) — a follow-up
- `tools/http-runner/src/extract.rs`: a token padded with a character that does not show and is no white space (U+200B, U+FEFF, U+001F) is not known without it (older, in the README) (commits check, 2027-01-01) — a follow-up
- `tools/http-runner/src/run.rs`: a token with a character outside ASCII from a Latin-1 reply without a label, or from one that names a wrong character set other than Latin-1, is learned garbled, so the real token in a later reply is readable (older, in the README) (commits check, 2027-01-01) — a follow-up
- `tools/http-runner/src/run.rs`: the locals `run` here, `echo` in `tests/run.rs` and `escape` and `hex` in `src/mask.rs` carry the name of a function in scope (commits check, 2027-01-01) — a follow-up

## Deviations

### Task 3 needs mask.rs: a number's rounded form is no longer hidden

Status: decided 2026-12-31: fixed in `extract.rs`, no extra file (`User: pls apply your recomendations!`, asked as
`5 extract`, the supervisor's recommendation, measured in copies). `within_limits` adds the shortened text of a number after
the limit check; `credential_values` keeps returning only a number's own text. The user was told: it also hides the shortened
form of tokens that only read as a number (a string, XML text, a header, a cookie); a Basic password made of fixed text and a
reply number can show its fixed part (`12***`); masking can take twice as long when a reply brings hundreds of numbers. Confirmed 2027-01-01, by the supervisor (decide/decisions).

- What: Task 3 lists only `extract.rs` and `tests/run.rs`; the fix belongs in `tools/http-runner/src/mask.rs`, `Masker::add`.
- Why the plan doesn't hold: the mask now learns `12345.10` as written and no longer `12345.1`, its rounded form. An API that
  answers the rounded form, or an object passed on whole (which http-runner itself rounds, a non-goal), shows a secret that
  was hidden before (measured by the reviewer on both commits, result and saved files).
- Options: A (recommended) `Masker::add` also hides the rounded form of a value that is a JSON number, about ten lines and
  a test; B `extract.rs` only: covers tokens found by name, not a number a request sends in a header, and changes the plan's
  own test; C leave it: a secret hidden today becomes readable.

## Walkthrough

| goal                   | plan task     | file:line                                                         | test                                                                                                                                                                                 |
| ---------------------- | ------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1 any spelling        | 1             | `mask.rs:151` `readings`                                          | `ordinary_characters_are_masked_in_every_encoding`; the time measured by hand (final review: 10.5 s before, 0.22 s now)                                                              |
| R2 padded tokens       | 4, fix rounds | `run.rs` `held`, `reply_values`, `extract.rs:388` `within_limits` | `padded_xml_token_in_an_address_gets_its_reply_checked`, `padded_reply_value_sent_in_a_soap_header_is_masked_without_its_padding`, `padded_token_is_masked_also_without_its_padding` |
| R3 comments and CDATA  | 1             | `mask.rs:400` `end_at`                                            | `a_value_split_by_markup_is_masked`, `a_cdata_section_stays_whole`                                                                                                                   |
| R4 wrong character set | 4             | `mask.rs:521` `misread_forms`, `run.rs:707` `add_misread`         | `secret_in_a_reply_with_the_wrong_charset_is_masked`, `misread_login_is_not_carried_to_another_host`, `login_the_server_misread_is_masked_and_not_carried_to_another_host`           |
| R5 numbers as written  | 3             | `extract.rs:88` `quote_numbers`, `extract.rs:408` `reserialized`  | `long_number_token_is_hidden_and_sent_as_written`, `exponent_token_is_hidden_when_a_later_reply_writes_it_out`                                                                       |
| R6 secrets found late  | 7             | `run.rs:510` `remask_earlier`, `replies.rs:52` `rewrite`          | the nine tests named `earlier_file…` and `…_from_an_earlier_file`                                                                                                                    |
| R7 a login per port    | 6             | `parse.rs:55` `login_key`                                         | `another_port_of_a_confirmed_host_asks_first`, `reply_value_typed_for_another_port_is_not_sent`, `login_key_names_the_port_unless_it_is_443`                                         |
| R8 `.` and `..`        | 5             | `run.rs:613` `fill`                                               | `dot_segment_made_by_a_reply_value_is_not_sent`                                                                                                                                      |
| R9 deep XML            | 2             | `extract.rs:244` `nesting`                                        | `deep_xml_reply_is_withheld_only_when_it_must_be_checked`, `deep_xml_the_parser_reads_is_never_called_broken`                                                                        |
| R10 XPath limits       | 2             | `extract.rs:207` `over_path_limit`                                | `xpath_nested_or_long_past_the_limit_is_refused_without_aborting`                                                                                                                    |
| R11 documents          | 8, fix round  | README, SKILL.md, GLOSSARY.md, `docs/components/http-runner.md`   | none (prose); each line checked against the code by a reviewer                                                                                                                       |

## Review

Verdict: 9 to fix before merge (1 leak, 8 misleading names). Audit file:
[2026-12-31-review-http-runner-follow-ups.md](../../audits/2026-12-31-review-http-runner-follow-ups.md).

Fixed: 1 to 9, 11 to 16, 19 and 20 (commits 80540873 to d8803bf3), each checked by a fresh agent. 19 and 20 failed their
first check and passed the second. Left: 10 and 17 (older than this change) and 18 (that the name misleads was not
confirmed); they go into the pull request.

Claims left unchecked by the docs lens, both about time, with the line numbers of the review's day: README:134-135 (three nested `//a[…]` about 10 seconds, four more
than a minute) and SKILL.md:20 (such a path can block the server for minutes).

## Learned

- `docs/components/http-runner.md`: add a form to the mask, never replace one, and compare the commits on random replies.
- Parked: the tests of http-runner leave their folders in the temp folder.

## Run verdict

Worked as a whole: not checked: the tests on Windows and the release builds for Windows and Linux musl, which CI runs on the pull request; clean: no (two fixes, 19 and 20, failed their first check and needed a second round after the review). By Decide's rules, 2027-01-01.
