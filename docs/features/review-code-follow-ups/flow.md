---
flow: feature
phase: done
now: 'Done: PR handed over for review-code-follow-ups.'
---

# /review-code follow-ups: flow

## Request

> Hey, could we please tacke all the parking lot stuff we havent done yet?

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The supervisor's cut, not the user's words: this run does the 27 items in [items.md](items.md), all of them and nothing
that is not in it.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md), with its text checks in [check.mjs](check.mjs)
- ADRs:
- Glossary:

## Gates

<!-- One line per gate: `- Gate <n>, <what>: <date>[, <extra>]`. The date stays empty while the gate is open; a
reopening is appended as `Reopened <date>: <why>`. A plan gate adds `, execution: subagent-driven | native`. -->

- Gate 1, spec and Design section approved: 2026-12-25. Reopened 2026-12-26: the plan review changed the wiring map, the
  Files, a seam and D8, and added D9 and D10; approved: 2026-12-26
- Gate 2, plan approved: 2026-12-26, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2026-12-26, by the supervisor (review-code/findings), picks 1, 2, 4, 5, 7 to 12; finding 3 by
  the user (both stop tables); 6 goes into the pull request
- Gate 4, decisions approved: 2026-12-26, by the supervisor (decide/decisions, decide/parking-lot, decide/commits); the skipped
  Windows tests accepted by the user
- Gate 5, pull request approved: 2026-12-26, by the supervisor (close/menu, close/pr-text, close/closing-commit), after the text was
  corrected once on the user's answer "correct"

## Skipped

<!-- Phases the user chose to skip, and why. -->

- `test (windows-latest)` (`.github/workflows/test.yml`): it runs the changed test in `tools/upstream-sync`, and this machine
  can't run it; the pull request's checks do. Accepted by the user, 2026-12-26 ("apply recomendations!").
- In /review-code: `claude plugin validate`, the build and the links of the docs, so that no second build ran. The later
  `npm test` and `npm run check:harnesses` did build the packages.
- /review-code's extra pass over 6 unchecked statements: declined by the supervisor (review-code/extra-passes).

## Grounding

Read at 79cf1918. Paths without a folder are in `plugins/flows/skills/review-code/`.

- All 27 items still hold in the code (verified against the text). ff-9 repeats ff-7, sf-22 repeats sf-20.
- The skill is text only: `SKILL.md`, seven files in `references/`, `steps/finish.toml` for a build flow's review, and
  Claude Code's wording in `tools/harness-compiler/src/templates/hosts/claude-code.ts` (`review-host`). The only script is
  `plugins/flows/scripts/snapshot.mjs`. The build strips override markers and checks their quotes (`checkOverrides`).
- Claude Code's `security-review` (measured, read in the 2.1.353 binary) loads `git diff origin/HEAD...` from the
  session's folder before the agent does anything. So it misses uncommitted work, ignores the review's own base, and shows
  another branch when the tree is another worktree. It also tells its reader to skip denial of service, resource use, old
  libraries and missing hardening.
- The security pack's review of one change ships as one file without scripts, `diff-review/instructions.host.md`: any
  diff, a threat model, severity and confidence, no code run.
- The pack's default audit confirms findings by reading alone (`unit-review/verify.md`); only its six-phase audit wants a
  reproduction for `confirmed` (`VALIDATION-AND-REPORTING.md:66`).
- `/code-review` has `--max-findings <n>|all|default` since Claude Code 2.1.288 and hides bugs older than the change
  below `max` effort (verified, code.claude.com/docs/en/code-review-local). "Later reviews reuse the value you typed";
  whether that also holds when Claude calls the skill is not documented.
- One plain prompt found 40 of 40 planted claims in a 4,300-line example, for $1.42 to $1.60. One agent per claim cost
  $2.28 to $3.14 for 15 claims, against $0.33 to $0.35 for the plain prompt, both 15 of 15 (measured 2026-12-01,
  `git show c295e707:docs/features/evaluate-doc-vs-code/measurement.md`). Documents larger than one context were not tried.
- `snapshot.mjs` saves a tree with `git commit-tree`, which runs no commit hook (verified, `snapshot.mjs:50`).
- A fix can come back as a snapshot from a worktree whose commit hook refuses every commit, and move to a new base with
  `git reset --hard <its id>`, `git checkout --detach <new base>`, `git cherry-pick --no-commit <its id>` (measured
  2026-12-25 in a scratch repository, with a conflict, a new file and an untracked file in the base).
- `finish.toml:35` starts the same verifier for a combined review and names no model either.

## Prior art

[prior-art.md](prior-art.md). Four shapes: one reviewer over the change and a filter; parallel lenses and a verifier (what
/review-code is); a whole-repository audit in units; one agent per claim. On bugs older than the change: Anthropic's
plugin and security review drop them, its hosted review marks them, Cloudflare parks them against a baseline.
Source check of the [source] claims: 9 confirmed, 0 not supported, 0 couldn't open. Two inferences were dropped, and the
untagged claims that were wrong are corrected in the report.

## Findings

<!-- /fix's reproduction and its output, when /review-code runs /fix inline. -->

### Trials of Task 7, 2026-12-26

One run each, on opus, with the package built at 0ee63eba and projects made for it in the scratchpad.

- **Every-claim pass: passed.** 63 claims in 86 lines of docs. All 8 wrong ones are findings, 5 of them among the last 15, and so is
  the undocumented command; the 5 claims no test checks are named. No right claim is called wrong: the ten `partial` ones
  and "the installed command does nothing" are real faults of the example nobody had planted. The project's tree is unchanged and the
  agent's record shows no agent started. It did run the example and 24 mutants in copies of its own in the scratchpad,
  although docs.md says it writes no file.
- **Security lens without a threat model: passed.** Shell injection (critical) and the missing size limit (medium) are
  findings with path and attacker; the old path traversal is reported as older. It also found an old crash nobody had planted.
- **Security lens with a threat model: passed, but for one word of the plan's condition.** No finding on the body's size;
  the shell injection stays critical. The agent read the file with `git show <merge-base>:THREAT-MODEL.md` (in its record).
  The plan wanted the finding to name no entry; it names the one the change adds, to say that it doesn't count
  because only the change adds it. That is the behaviour the condition was meant to show.

### Checks, 2026-12-26, at 0317d65e

`git status --short`: only this folder, untracked.

- `npm test`: green for the repository checks and Node (654 passed, 3 skipped). The Rust part didn't run, cargo-nextest isn't on
  PATH; no Rust file changed.
- `npm run typecheck`, `nix shell nixpkgs#pipx -c npm run scan-skills`: green.
- `npm run check:harnesses`: green for Codex and Antigravity; opencode skipped, not on PATH.
- check.mjs 1 to 7: ok.

The build's own final review (opus): 0 critical, 3 important, 4 minor. Six are fixed in 0317d65e and passed a second reader; the seventh became the deviation on copies, decided below.

### Checks after the fixes, 2026-12-26, at 0317d65e with the fixes uncommitted

- `npm test`: green for the repository checks and Node (655 passed, 3 skipped). One earlier run had seven red tests, all in
  `render.test.mjs` of the diagrams plugin, which this branch doesn't touch; the machine was under heavy load, and the next two
  runs were green on the same code.
- `nix develop -c node scripts/test.mjs rust`: green.
- `npm run typecheck`, `npm run scan-skills`: green.
- `npm run check:harnesses`: green for Codex, Antigravity and, through `nix shell nixpkgs#opencode`, opencode 2.3.0.
- check.mjs 1 to 7: ok.

## Options

The user answered these four on 2026-12-25 with one sentence, "Apply recommended", through the supervisor. The seams named
in **Seams** of plan.md follow from them.

### How every statement of a document is checked (items 4, 14, 15, 21, 22)

Picked: one agent checks all statements in one go and says which ones no test checks when that was asked for too; a second
agent rechecks what it found wrong; a set too large for one agent is split.

- One agent for all (recommended): as good as one per statement at about an eighth of the price (measured 2026-12-01).
  Documents larger than the 4,300-line example are untried.
- Your session checks, as /evaluate does: cheapest, but fills the session, which often wrote the code.
- Keep one per statement (the smallest): only say that the agents write no file.

### What checks the security of a change (items 5, 13, 23, 24)

Picked: the security pack's review of one change, in every harness, with the project's threat model file when it has one.

- The pack's review (recommended): exactly the change under review (verified). It may report more small findings than the
  built-in; nobody has compared the two on real changes.
- Built-in when folder and branch fit, else the pack's: two ways to maintain.
- Keep the built-in (the smallest): only tell the agent to use the right diff.

### Possible security holes nobody tried out (items 2, 3, 7)

Picked: check once, by reading: the review's final check reads the whole path, and what holds goes into the normal table
with a severity, `confirmed` or `plausible`.

- Check once, by reading (recommended): the pack's default audit confirms by reading too (verified, `unit-review/verify.md`).
- Keep both checks: one more agent for each hole.
- Keep the pack's rule (the smallest): untried holes stay in a side list, and the offer says so.

### A bug that was there before the change (item 10)

Picked: show and mark it: under "Worth doing", marked as older than the change, never blocks the merge, left out of
`all fix`, can be picked.

- Show and mark it (recommended).
- Move to the parking lot.
- Drop and count (the smallest).

### The grill's four (items 5, 7, 8, 9, 11, 16, 18 to 21, 25, 26)

Picked: all four as recommended, D5 to D8 in plan.md's **Decisions**: the built-in review reports every finding; a
whole-repository review checks security and skips risk; the doubled `interrogate` offer goes; the five smaller calls stand.

The user, 2026-12-25: "apply all recomendations pls!", through the supervisor. Rejected: leaving copied files out of the
snapshot, only documenting the limit; skipping both lenses, adapting both; keeping both copies.

## Plan review

**Round 1, 2026-12-25.** Four fresh reviewers: Correctness on opus, Fit and Naming on fable, Simpler on sonnet. 0 blocking,
20 should-fix (17 after merging duplicates), 26 consider. None dropped as untraceable. C = Correctness, F = Fit, S = Simpler,
N = Naming, with the reviewer's own number.

Should-fix, to correct:

1. C1: "older than the change" also marks a doc line, a caller or a stored value the change broke. Define it by cause.
2. C2: when a pull request's base isn't fetched, git's message is the same as for a missing file, so a glossary or threat
   model is silently skipped (measured by the reviewer). Fetch and check the base; say so when it fails.
3. C3: "read-only git is the one command" forbids `gh pr diff`, the only source when the head couldn't be fetched.
4. C4, F3: under `all` the security lens inherits a budget of 40 calls and a stop rule about hunks.
5. C5: hunters and verifier get the threat model without the rules for using it.
6. C6, F4: the verifier isn't given the rule files for severities; the pack has two scales; `report.md:8` still says high,
   med or low.
7. C7: Phase 4 would drop architecture findings, untested claims and undecidable ones, since they have no failing case.
8. C8: the claim agent can't find behaviour no doc mentions, since it works claim by claim.
9. C9: the mutants' worktree is removed before the Fill step uses it.
10. C10, C22, S3: the trials in Task 7 can pass without showing anything (12 claims, the size limit).
11. C11: check.mjs misses four steps and one check passes already.
12. C12, F9: Claude Code's own text says the findings limit stays until it is reset; the planned sentence says that isn't
    documented.
13. F1: five texts outside the plan become untrue (THIRD_PARTY.md, README.md, `docs/components/packs.md`, comments in
    `simple.ts` and `tob.ts`). Changes the Design section's Files.
14. F2: the weekly sync doesn't notice when a heading of the pack's diff instructions moves. Changes what `sources.ts` does.
15. F5: `docs.md` doesn't say what the verifier of a flow's claim check gets and returns.
16. S2: the seam says the lenses never see "older than the change", but the shared tail asks them for it. Changes a seam.
17. N1, N2: "final check" is the verifier's third name; `<base>` means a ref in one file and a snapshot in another.

Should-fix, recommended to leave: S1 (the closing sentence stands in `docs.md` and SKILL.md): a flow's session opens
`docs.md` without SKILL.md, so it has to stand in both (`docs/components/flows.md`).

Consider, to correct with them: C13 to C21, F6, F7, F8, F10 (a line in flows.md), N3 to N6, N8 to N10. Recommended to leave:
S4 (fewer runs of the checks), S5 (two pull requests), S6 (the comment and the message), S7 (the rule for older runs), S8
(hunters and verifier on one model, the user's D8), N7 ("pre-existing" is the word for a red check), N11 (the slug).

Decision, the user, 2026-12-26, through the supervisor: "Apply your recommended". All 17 and the listed consider findings
are corrected, S1 and the rest are left. With it, D9 (a pull request whose target branch can't be fetched: neither glossary
nor threat model, both under "Not checked") and D10 (a fix that changes nothing counts as resolved). The user was told that
five more files are corrected, that the weekly sync can newly fail when the security pack's headings move and loses its check
of `report-schema.json`, that the sharp-edges and architecture agents also run on the strongest model, and that
`--max-findings all` may stay set, which is only documented.

The supervisor's notes that bind the corrections: the verifier gets the rule files' paths, a security finding keeps its own
words (no mapping); the drop rule lets architecture, untested and undecidable findings pass; the search for behaviour no doc
names stands inside question 1; the limit's stickiness gets one sentence in `flows.md`; the spec stays as it is; "older than
the change" lifts only the age limit of the pack's rule, not that an attacker gains something.

What changed in plan.md: the Design section as named on the Gate 1 line, Tasks 1 to 7 in the places the findings name, no task
added, removed or moved. check.mjs tests the added sentences.

Fix check, 2026-12-26: a fresh agent on opus checked the 17 findings and the smaller ones. PASS but for finding 10 (the second
security trial also passed with the tampered threat model) and one leftover "statement check"; it also found that the new drop
rule would lose property candidates, undocumented behaviour and code to delete (should-fix), and seven smaller points. All
corrected; one adds a file, `docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md`, to the Design section. A second
fresh agent on sonnet passed all ten, with two loose wordings, corrected after it and checked by the session only. No
fresh-eyes round: the plan's shape didn't change.

After Gate 2, 2026-12-26: the supervisor's check named small points, "None changes what users get; correct them in the plan
before the task they belong to is built". All are in plan.md and check.mjs: the sync check is seen failing on a copy after a
build; the main session runs the trials, with model, threat model and attacker named; a hunter's candidate gets its severity
by the pack's anchors; the recheck writes no file and dropped findings stay out of the table; `packs.md` says which part
reads what; where the conventions come from; the checks of Tasks 1 to 7 run together at the end; rows for R5 and R7. In the
Design section two lines are put right without a new meaning (the README line of Files, the date in D8). The session checked
these corrections, no fresh agent did.

## Tasks

<!-- One line per task: `Task <N>: base <id>`, then `files clean` or `deviation` (see Deviations), then
`size <n> of ~<N>` when it is more than twice as big. -->

- Task 1: base 3cf7a5b5342f9cf5cf9fc348d104372984b6a3ce, files clean
- Task 2: base 69ee8797fd19480800f3d5a37c150c72db83fa79, files clean
- Task 3: base 554233ac19df12c41da44f21c04bd9a37177e58b, files clean
- Task 4: base 1ac9ae2bf9634377e3cd95229ae963f265ba45b4, files clean
- Task 5: base 43631f33d05403488425af8ae4514b1a4eb886f9, files clean
- Task 6: base 636bb0591f933ed046ea406237059088ba846529, files clean
- Task 7: base 6350edb7b15732e40603894c852f2e7ec4aa522c, files clean, size 126 of ~60
- Fix 1 to 5 and 7 to 12, made one after another: base 16e09e9e8f449179d542ac9ae9b874b572567c29, files clean

## Rulings

<!-- Calls the build made on its own (not deviation-class), one line each, as they are made. -->

- 2026-12-26, Tasks 1, 4 and 6: the session wrapped paragraphs itself, or read a fix of a few words itself, with a word diff in
  place of a second review — no other word changed, and the final review read them — nothing but line breaks — confirmed
- 2026-12-26, Task 4: the verifier of a flow's claim check also returns whether a finding is older than the change — the report
  needs that mark (D4, R7) — a few words too many if wrong — confirmed
- 2026-12-26, Task 7: its builder did steps 1 to 5 and the commit, the session ran the trials and the suite — the plan says so —
  nothing — confirmed
- 2026-12-26, Task 7: size 126 of ~60 stands — the formatter realigned the table in history.md, six lines without it — nothing — confirmed
- 2026-12-26, final review: the screen gives a finding its number and the file's table keeps it, out of order there, instead of a
  new table order — audit-template.md is in no Files list and its comment stays true — a user may wonder about the order — confirmed
- 2026-12-26, Fix 1 to 5 and 7 to 12: one base for all — made in this session, none in parallel — nothing — confirmed
- 2026-12-26, Fix 9: the rule stands in docs.md, for the pass's findings only — a verifier may still reproduce another finding in
  a scratch folder — nothing — confirmed

## Parking lot

<!-- Cleanups and ideas outside a task, one line each (`file`: what); not done. The user picks at Decide. -->

- `plugins/flows/skills/review-code/references/lenses.md`: the pack's own "Use of the threat model" and the new paragraph say
  the same twice (deferred minor, Task 1) — a follow-up
- `plugins/flows/skills/review-code/SKILL.md`: Phase 4's first sentence chains five inputs with "and" (deferred minor, Task 3) — a follow-up
- `plugins/flows/skills/review-code/references/docs.md`: question 2 doesn't name the specs tests-all.md adds (deferred minor, Task 4) — a follow-up
- `plugins/flows/skills/review-code/references/tests-all.md`: the Probes introduction gives each agent "the pack file it
  follows", the Requirements probe follows docs.md (deferred minor, Task 4) — a follow-up
- `plugins/flows/skills/review-code/references/fix.md`: "its id" could say "the id it returned" (deferred minor, Task 5) — a follow-up
- `THIRD_PARTY.md`, `docs/components/packs.md`, `tools/upstream-sync/src/adapters/simple.ts`: the security lens also reads domain
  files that fit a changed file, and the verifier the severity anchors in the pack's SKILL.md (deferred minor, Task 7) — a follow-up
- `plugins/flows/skills/review-code/references/report.md`: doesn't say that the screen gives the numbers (deferred minor, final
  review) — a follow-up
- `plugins/flows/skills/review-code/references/lenses.md`: the one agent for a small diff isn't told to name the lens of each
  finding, which the verifier expects (fix check) — a follow-up
- `plugins/flows/skills/review-code/references/tests-all.md`: steps after a deletion and at the end don't repeat that their new
  scratch worktree is removed (fix check) — done with the review's fixes
- `tools/upstream-sync/src/sources.ts`: no test fails when the check of the spec checker's headings (tob-picks) is weakened; the
  new test for the security pack renames only the first heading (fix check) — a follow-up
- `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`: seven tests failed once while the machine was heavily loaded, and
  passed on the next run; they fail with "Cannot read properties of null" instead of saying that nothing was drawn (this run) — a follow-up

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the plan doesn't hold and the options with a recommendation. -->

### May the every-claim agent work in copies?

Status: decided 2026-12-26: `reading`, by the user ("apply all recomendations"), confirmed at Decide. What it says about code when it runs is
then read, not measured, and says so.

In its trial the agent changed nothing in the project, but it ran the example and 24 mutants in copies in the scratch folder. R1 says
that neither agent writes a file, and `docs.md` says so too. The plan calls a text change after a trial a deviation.

- `reading` (recommended): `docs.md` says "runs nothing from the project and writes no file, not in a copy either". Keeps R1 and the
  promised cost; the deep tests pass already runs mutants. It finds fewer faults nobody asked about.
- `copies`: `docs.md` allows copies outside the tree, except under `pr`. More thorough (it found a real fault in the example by
  running it), slower and dearer, and R1's sentence changes.

### May the stop table's findings line change (finding 3)?

Status: decided 2026-12-26: both files, by the user ("both"), confirmed at Decide

Bugs older than the change are now shown, and the line told the supervisor to fix every confirmed finding. Neither file is in
the plan. Now: "… except one marked `Older than the change:`", in `docs/stop-table.md` and the template of /factory.

## Walkthrough

<!-- One row per goal: the spec goal, the ticket criterion or the fixed cause. -->

| goal                                                        | plan task | file:line                                                      | test                                              |
| ----------------------------------------------------------- | --------- | -------------------------------------------------------------- | ------------------------------------------------- |
| G1 a document check costs one agent and one recheck         | 4         | `plugins/flows/skills/review-code/references/docs.md:37`       | check.mjs 4, trial of the every-claim pass        |
| G2 security findings are about the change and can be picked | 1, 2      | `references/lenses.md:71`, `references/harden-all.md:25`       | check.mjs 1 and 2, both security trials           |
| G3 one rule for how bad, and whether the change caused it   | 3         | `SKILL.md:134`, `SKILL.md:142`                                 | check.mjs 3, first security trial                 |
| G4 fixes side by side land or come back with a reason       | 5         | `references/fix.md:26`                                         | check.mjs 5, the commands in a scratch repository |
| R9, R12, R14, R17, R18 (no goal names them)                 | 6         | `tools/harness-compiler/src/templates/hosts/claude-code.ts:22` | check.mjs 6, `npm run check:harnesses`            |

## Review

<!-- /review-code's verdict and what it fixed. -->

- Verdict: 2 to fix before merge
- Report: `docs/audits/2026-12-26-review-review-code-follow-ups.md`
- Claims left unchecked: 6 (`docs/components/flows.md:155`, `:156`, `:158-160`, `:161`, `:168-169` with `fix.md:20-23`;
  `README.md:227-228`); the extra pass was declined by the supervisor
  (review-code/extra-passes)
- Fixed 2026-12-26: 1 to 5 and 7 to 12, each passed by a fresh agent. Not fixed: 6, by the supervisor (review-code/findings), who
  couldn't confirm it; it goes into the pull request

## Learned

<!-- What /learn kept, and where. -->

- `docs/solutions/git-diff-into-git-apply-depends-on-the-users-git.md`: why a skill or script feeds `git apply` from `git diff-tree` and not from `git diff`

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->

Worked as a whole: not checked: `test (windows-latest)` not run, and it applies to the changed test in tools/upstream-sync;
clean: not checked: as worked as a whole (one round of fixes after the build's final review and one after /review-code; in the
build, Task 4 was amended with a real change in 10 files and got one more fix commit). By Decide's rules, 2026-12-26.
