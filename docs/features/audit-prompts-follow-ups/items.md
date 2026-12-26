# audit-prompts-follow-ups: the parked items

The parked follow-ups of /audit-prompts: its extract and report script, its tests, its skill text and its glossary entries.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

A tag written with a backslash after its `<` in this file (such as `<\system-reminder>`) stands for the plain tag: the backslash was added when the list was passed on, so that the tag is not read as a real one.

## 1. ap-1

- **What:** In /audit-prompts' report builder (`prompts.mjs cite`), a habit whose `cites` list is empty disappears from the report without any line under Not checked, so nobody sees that the judge named a habit it could not back.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:343-346: `const found = quotes(cites, ...)`, `if (!promptCount) return [];` with no `notChecked.push`. Only unresolvable cites get a line (quotes(), :334-336); an empty `cites: []` gets none. Compare repeats, which do push a line at :368-370.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** The existing test 'cite drops a habit whose cites name no prompt text' (prompts.test.mjs:591) covers the unresolvable-cite case only. Mutation testing (stryker.config.mjs:10) covers this file, so a new test should fail under the mutation.

## 2. ap-2

- **What:** The prompt extract's `folders` field, which the report prints as 'Working folders', also lists the working folder of transcript files that gave no prompt in the window (all records too old, or only copies of prompts already counted).
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:287 `folders: [...new Set(sessions.map((session) => session.cwd))]` uses every session readSession returned (:256-257), while the loop at :267-272 skips sessions with no fresh prompt (`if (!fresh.length) continue;`) for `sessionCount` only.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** The plan's decision on project matching says the report lists 'every distinct working folder it read' so a same-named foreign repository shows up (docs/features/audit-prompting/plan.md:98). Narrowing `folders` to sessions that contributed prompts keeps that purpose (a foreign repo only matters if its prompts were counted). The test at prompts.test.mjs:499-511 asserts `folders`.

## 3. ap-3a

- **What:** Typed prompts whose transcript record has no `uuid` are all treated as copies of the first such prompt, so only one of them reaches the extract.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:268 `found.filter((prompt) => !seen.has(prompt.uuid) && seen.add(prompt.uuid))`: `undefined` is added once and every later uuid-less prompt is filtered out. The review listed it as settled only by pointing at this parking-lot line (docs/audits/2026-12-18-review-t3-audit-prompting-flow.md:36).
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Simplest fix: dedupe only when `uuid` is set. The test helper `user()` (prompts.test.mjs:22) builds records without uuid, so tests calling sessionPrompts directly are unaffected; only extract dedupes.

## 4. ap-3b

- **What:** `prompts.mjs cite` accepts a citation with extra segments such as `s1p1.text.zzz` as if it were `s1p1.text`, instead of moving it to Not checked.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:331 `const [id, field] = String(ref).split('.');` drops everything after the second segment; :333 then checks only `field`.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`

## 5. ap-3c

- **What:** When the judge cites the same prompt field twice in one habit or repeat, `prompts.mjs cite` prints the same quote line twice in the report (the count stays right, the lines double).
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:329-341 `quotes` returns one line per cite with no dedupe; :350 and :379 print `found.map((q) => q.line)` as is. Counts use a Set (:345, :367), lines do not.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`

## 6. ap-3d

- **What:** When two transcript files have the same first timestamp, the order in which the extract reads them (and so which one keeps a copied prompt and which session number each gets) depends on the directory listing order, which differs between machines.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:263 `sessions.sort((a, b) => a.firstAt.localeCompare(b.firstAt));` has no second key; ties keep the readdirSync order of :222 and :247.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** A second sort key on the session name makes it deterministic. The test 'a prompt copied into a resumed session counts once' (prompts.test.mjs:437-455) relies on the ordering.

## 7. ap-4

- **What:** In the extract, a turn that was started by a task notification, another agent's message or an SDK script's prompt is not a typed prompt, but its tool calls and its reply are still counted for the typed prompt before it, which inflates that prompt's `toolCalls` and can give it a foreign `reply`.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:125-134: a non-typed user record is ignored and later assistant records keep crediting `current`. Probe in memory (nothing written): a typed prompt with one reply, then a `origin.kind: 'peer'` user record with its own reply and tool calls, gives one prompt with `toolCalls: 3`.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`, `plugins/flows/skills/audit-prompts/references/criteria.md`, `docs/components/flows.md`
- **Note:** The plan decided 'the number of tool calls before the next prompt' literally (docs/features/audit-prompting/plan.md:100), so this changes a decision. Choice: stop crediting at any foreign turn start, or keep crediting after a task notification (the agent often continues the user's own task there) and stop only for peer and SDK prompts. Related known gap at docs/components/flows.md:300 (a supervisor's messages count as typed).

## 8. ap-5a

- **What:** The secret mask for key assignments also hits ordinary words that end in a key name: `compat: true` becomes `compat: [masked]` because `compat` ends in `pat`. Readable text is lost in the extract and the report.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:42 (KEY holds `pat`, `pwd`, `token`, ...) and :57 `\b([\w-]{0,40}(?:KEY))` allows any word prefix. Probe in memory: `maskSecrets('compat: true')` returns `compat: [masked]`.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Trade-off between over- and under-masking: requiring a `_`/`-` boundary before the key word saves `compat:` but stops masking `dbpassword=` or `ADOPAT=`. A middle way is to require the boundary only for the short names (`pat`, `pwd`). The 40-character prefix cap from the review fix (docs/audits/2026-12-18-review-t3-audit-prompting-flow.md:61) must stay, or the quadratic run time returns (test at prompts.test.mjs:134).

## 9. ap-5b

- **What:** Several common credential shapes pass the secret mask unmasked: GitLab tokens (`glpat-`), GitHub OAuth and npm tokens (`gho_`, `npm_`), and assignments whose key ends in plain `Key` (`AccountKey=`, `AWS_SECRET_ACCESS_KEY=`).
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** feature, small
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:44-60 has no pattern for them and KEY (:42) has `api[-_]?key` but no bare `key`. Probe in memory: `glpat-xxxx...`, `gho_aaa...`, `npm_aaa...`, `AccountKey=qqq...;` and `AWS_SECRET_ACCESS_KEY=qqq...` all come back unchanged. The review's 'settled' line for it points at this parking-lot line and at the plan's named-shapes decision (docs/audits/2026-12-18-review-t3-audit-prompting-flow.md:39).
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Token prefixes are safe additions. A bare `key` as key name would also mask prose like `primary key = id`; prefer `access_key`, `accountkey`, `secret_access_key`. Token-shaped test strings must be built at run time, never committed (plan.md:105, the skill scanner). The plan measured that a generic long-run pattern masks paths and SHAs, so add named shapes only.

## 10. ap-5c

- **What:** A secret written in prose, such as "the password is hunter2", is not masked: the mask only knows `key = value` and `key: value` forms.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** feature, small; **choice open**
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:57 requires `\s*[:=]\s*` between key and value. Probe in memory: `maskSecrets('the password is hunter2')` returns the text unchanged.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Open choice: a prose pattern (`password is <word>`) will also mask harmless sentences ("the password is wrong", "the token is expired"). The report already tells the user that masking covers named shapes only (references/audit-template.md:10-11), so leaving it is defensible.

## 11. ap-6a

- **What:** No test covers the rule that a record whose origin field is present but neither `human` nor `sdk` (for example `peer`) is not a typed prompt.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** test, tiny
- **Seen:** Rule at plugins/flows/skills/audit-prompts/scripts/prompts.mjs:97 `if (origin !== undefined) return false;`. Every fixture record with such an origin is rejected earlier: c10 and m03 by the `<\task-notification>` prefix, c11 by `isMeta` (fixtures/current.jsonl, mixed.jsonl; test at prompts.test.mjs:34-38). The inline `user()` helper sets no origin (prompts.test.mjs:22-27).
- **Files:** `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Use an inline record (not meta, plain text, `entrypoint: 'cli'`, `origin: { kind: 'peer' }`) so the test fails when line 97 is removed. `npm run mutate:node` covers this file (stryker.config.mjs:10).

## 12. ap-6b

- **What:** No test covers that `turnOrigin` wins over `origin.kind` when a record carries both with different values.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** test, tiny
- **Seen:** Rule at plugins/flows/skills/audit-prompts/scripts/prompts.mjs:93 `record.turnOrigin ?? record.origin?.kind`. In the fixtures both fields agree where both exist (c01, c17: human/human; c10, c11 are rejected earlier), and `turnOrigin`/`origin` appear nowhere in the test code except the header comment (prompts.test.mjs:1).
- **Files:** `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`

## 13. ap-6c

- **What:** No test covers that a record from an older build (no origin fields) whose `entrypoint` starts with `sdk-` is not a typed prompt.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** test, tiny
- **Seen:** Rule at plugins/flows/skills/audit-prompts/scripts/prompts.mjs:98 `return !fromSdkApp;`. The only `sdk-` fixture record, c08, carries `turnOrigin: sdk` and is decided at :96; legacy.jsonl and mixed.jsonl hold only `entrypoint: cli` records.
- **Files:** `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`

## 14. ap-6d

- **What:** The check that the judge's findings file has the right shape (`isFindings`) is tested only with unparseable JSON, never with valid JSON of the wrong shape (a missing list, a habit without `cites`, a rewrite without a string `cite`).
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** test, tiny
- **Seen:** plugins/flows/skills/audit-prompts/tests/prompts.test.mjs:645-647 is the only exit-2 cite test and passes `'{"habits": ['`, which fails at JSON.parse (prompts.mjs:314) before `isFindings` (prompts.mjs:302-307, :319) runs. The review's 'settled' line points at this parking-lot line (docs/audits/2026-12-18-review-t3-audit-prompting-flow.md:38).
- **Files:** `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Write it together with ap-12j (a strict `inInstructions` check adds one more shape rule to the same function).

## 15. ap-6e

- **What:** No test covers that on Windows the project match ignores the case of paths (a transcript's `C:\Users\Dev\repo` against git's `c:/users/dev/repo`).
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** test, tiny
- **Seen:** Rule at plugins/flows/skills/audit-prompts/scripts/prompts.mjs:140-143 (`process.platform === 'win32' ? slashed.toLowerCase() : slashed`). The test file never mentions `win32`, `platform` or a case change (grep over prompts.test.mjs), and does not import `inProject`.
- **Files:** `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Doable on Linux: `inProject` is exported (prompts.mjs:146); the test can set `process.platform` with Object.defineProperty and restore it. No Windows machine needed.

## 16. ap-7a

- **What:** /audit-prompts' last phase tells the agent to write picked rules 'as /learn's homes table says' and points at /learn's whole SKILL.md, which carries rules that contradict this conductor: /learn writes without asking and has more homes (glossary, solutions notes, checks, ADRs).
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/audit-prompts/SKILL.md:90 `as /learn's homes table (`<flow-root>/skills/learn/SKILL.md`) says`. plugins/flows/skills/learn/SKILL.md:3 ('write the few that matter without asking') and :68-75 (homes table with a check, docs/adr/, a skill). The three homes this conductor uses are already spelled out at SKILL.md:92-95.
- **Files:** `plugins/flows/skills/audit-prompts/SKILL.md`, `docs/components/flows.md`
- **Note:** Simplest: drop the pointer, since the three homes are listed inline. After a skill change: `npm run build:harnesses`, read the built skill, `npm run scan-skills`. Check that `scripts/flows-uses.mjs` output is unchanged (the path is not a `uses:` entry). Do with ap-7b, ap-12d, ap-12e and ap-14, which touch the same lines.

## 17. ap-7b

- **What:** When the user picks rules in /audit-prompts but none of them is a skill fix, nothing tells the agent to write "none" under the report's Parking lot heading, so the template placeholder can stay.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/audit-prompts/SKILL.md:87-88 sets Parking lot to "none" only for 'No repeat to offer, nothing picked, or no answer'; :95 fills it only for a skill home; :97 mentions only **Applied**. Template placeholder at references/audit-template.md:30-32.
- **Files:** `plugins/flows/skills/audit-prompts/SKILL.md`
- **Note:** Same paragraph as ap-12e (the doubled "none" for Applied) and ap-14 (PENDING in print mode): one edit can settle all three, for example Phase 3 writes both sections as "none" and Phase 4 replaces them.

## 18. ap-8a

- **What:** The glossary now has two session terms, Session (Claude Code) and Session (web-mcp), but the Search profile entry still warns against the bare word "session (one browser)" as if only the browser meaning existed.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** GLOSSARY.md:347 `_Avoid_: session (one browser), user profile` under **Search profile**; the two qualified terms are at GLOSSARY.md:151 and :324. GLOSSARY.md:322 (**Run**) also says 'session (that word belongs to the browser: **Session (web-mcp)**)'.
- **Files:** `GLOSSARY.md`
- **Note:** Line 322 has the same stale claim ('that word belongs to the browser') and should be fixed in the same edit; the parked line names only the Search profile entry.

## 19. ap-8b

- **What:** The glossary says /audit-prompts counts sessions by transcript files, but the script counts only files that hold at least one fresh typed prompt in the window.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** GLOSSARY.md:151-153 '/audit-prompts counts sessions by those files.' against plugins/flows/skills/audit-prompts/scripts/prompts.mjs:267-270 (`if (!fresh.length) continue; sessionCount++;`). The review's 'settled' line points at this parking-lot line (docs/audits/2026-12-18-review-t3-audit-prompting-flow.md:41).
- **Files:** `GLOSSARY.md`

## 20. ap-9

- **What:** The flows component page says the typed-prompt rule 'was measured on 90 days of the author's transcripts' without saying what was measured or what came out.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** docs/components/flows.md:248-250 'The rule was measured on 90 days of the author's transcripts; the extract of this repository's last 30 days ... held 17 sessions and 40 typed prompts.'
- **Files:** `docs/components/flows.md`
- **Note:** The run's files record no 90-day figures for the rule: plan.md:97 says only '(Measured on 90 days of this machine's transcripts ...)', plan.md:98 has 'all 18 cwds of this repo's last 90 days match' (that is the project match, another rule), and flow.md:41 has the 30-day breakdown (52 typed prompts: 38 sdk/t3-code, 14 human/claude-desktop). Do not invent numbers: say which record kinds were checked, or cite the 30-day figures.

## 21. ap-10

- **What:** Nobody has checked whether a T3 Code thread that another agent started can be told apart from one the user typed: the run assumed it cannot. Wanted: capture one agent-started thread, compare its first prompt's fields with a typed one, and either drop such prompts in the script or record the limit as measured.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** measure, small
- **Seen:** docs/components/flows.md:251-255: 'A T3 Code thread another agent started probably passes as typed ... That is assumed, not measured: no agent-started thread was on the machine to compare ... a captured agent-started thread would settle it.' The same follow-up is the header comment of plugins/flows/skills/audit-prompts/tests/prompts.test.mjs:1-4. isTypedPrompt (prompts.mjs:93-98) has no rule for it. A second place states the gap since /factory was added (commit 604bffc9): docs/components/flows.md:300 'Known gap: `/audit-prompts` counts a supervisor's messages to its workers as typed prompts.'
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`, `plugins/flows/skills/audit-prompts/tests/fixtures/current.jsonl`, `plugins/flows/skills/audit-prompts/references/criteria.md`, `docs/components/flows.md`
- **Note:** Files confirmed; only the note is new. This is the same work as a parked line of another run: docs/features/task-factory/flow.md:232-233 ('leave out a supervisor's messages to its workers, once a real factory thread shows what they look like', picked 2026-12-22 as a follow-up). Plan the two as one item. The change must touch both places in docs/components/flows.md (lines 251-255 and line 300) and the comment at the top of the test file. /factory runs since 2026-12-22 may have left agent-started T3 Code threads in ~/.claude/projects on this machine, so the capture may not need the user; I did not look. If no field differs, the outcome is docs only: 'assumed' becomes 'measured'.

## 22. ap-12b

- **What:** The text that marks an interrupted reply, `[Request interrupted by user`, is written twice in prompts.mjs: once in the list of generated prefixes and once as its own constant.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:39 `'[Request interrupted by user',` inside GENERATED_PREFIXES and :41 `const INTERRUPTED = '[Request interrupted by user';`.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- **Note:** Review finding 10. Declare INTERRUPTED first and use it in the list.

## 23. ap-12c

- **What:** The script's io object carries a `cwd` field that nothing reads; only the local variable is used for the git call.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:416 `cwd,` in the io object; no `io.cwd` anywhere in the file (git grep). The test setup sets it too: plugins/flows/skills/audit-prompts/tests/prompts.test.mjs:212 `cwd: root,`.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Review finding 11. Keep the local `const cwd` at :412 for the git closure. Lines 411-421 are excluded from mutation (`Stryker disable next-line`), keep that comment.

## 24. ap-12d

- **What:** In /audit-prompts' SKILL.md, the rule for a failed script run is written as two sentences with the same effect in two phases (exit 2 or 3: say the line and stop; any other exit: say the output and stop).
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/audit-prompts/SKILL.md:48 'Exit 2 or 3: say its one line and stop, with no report. Any other exit: say its output and stop, with no report.' and :70 'Exit 2: say its line and stop, with no report. Any other exit: say its output and stop, with no report.'
- **Files:** `plugins/flows/skills/audit-prompts/SKILL.md`
- **Note:** Review finding 12; suggested text: 'Any exit but 0: say its output and stop, with no report.' The sentence order matters at :48-49 (the 'Exit 0' sentence follows). Rebuild and read the built skill; `npm run scan-skills` after a skill change.

## 25. ap-12e

- **What:** /audit-prompts' last phase says twice to write "none" under Applied: once for the nothing-picked case and again in the closing sentence.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/audit-prompts/SKILL.md:87-88 'fill **Applied** and **Parking lot** with "none"' and :97 'Fill **Applied** with each picked rule and where it went, or "none".'
- **Files:** `plugins/flows/skills/audit-prompts/SKILL.md`
- **Note:** Review finding 13. Decide together with ap-7b and ap-14: they change the same two sentences, and ap-7b wants a "none" for Parking lot added exactly where this one wants a "none" removed.

## 26. ap-12f

- **What:** Two helper names in the report builder mislead: `say` reads like a print call but returns a masked one-line string, and `quotes` reads like a lookup but also records unresolved citations.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:325-328 `const say = (text) => maskSecrets(...).replace(/\s+/g, ' ').trim();` and :329-341 `const quotes = (cites, where) => ...` with `notChecked.push(...)` at :335.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- **Note:** Review finding 14; suggested names `oneLineMasked` and `resolveCites`. Do after ap-1, ap-3b and ap-3c, which edit the same function, to avoid conflicts.

## 27. ap-12g

- **What:** The helper `normalize` in prompts.mjs is a path cleaner (slashes, trailing slash, lower case on Windows) with a name that says none of that.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:140-143 `const normalize = (path) => { ... process.platform === 'win32' ? slashed.toLowerCase() : slashed; }`, used at :147-149.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- **Note:** Review finding 15; suggested `toPosixPath` or `comparablePath`. Half of the finding's reason is gone: the same-sounding `normalise` in plugins/flows/skills/evaluate/scripts/quotes.mjs was deleted in 57f88ced (the only `normalise` left is Rust, tools/web/web-mcp/src/fuse.rs:12). The rename is still valid on its own, but low value.

## 28. ap-12h

- **What:** The two ends of the time window in the prompt extract are named `windowFrom` and `to`, which do not match.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** cleanup, tiny
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:283 `windowFrom: new Date(from).toISOString(),` and :285 `to: io.now.toISOString(),`.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Review finding 16. Renaming `to` to `windowTo` touches only prompts.mjs:285 and the assertion at prompts.test.mjs:509: SKILL.md:73 and references/audit-template.md:5 read `windowFrom` only, and nothing reads `to`.

## 29. ap-12i

- **What:** The glossary has no entry for 'prompt extract' (nor for the judge's 'findings'), the nouns /audit-prompts introduces, and it calls the conductor's record 'an audit file' while the skill calls it 'the report'.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** docs, small
- **Seen:** GLOSSARY.md has no **Prompt extract** entry (grep: the term appears only in plugins/flows/skills/audit-prompts/SKILL.md:23,42 and references/criteria.md:3). GLOSSARY.md:138 '(an audit file for the first two; ...' against plugins/flows/skills/audit-prompts/SKILL.md:36 'its record is the report in `docs/audits/`'; AGENTS.md:157 also says 'reports'.
- **Files:** `GLOSSARY.md`, `plugins/flows/skills/audit-prompts/SKILL.md`
- **Note:** Review finding 17 (rated 'plausible', a weak clash). 'Audit file' is /review-code's word (plugins/flows/skills/review-code/SKILL.md:46,58) and has no glossary entry of its own either; the cheaper fix is to change the glossary's Conductor sentence to say report for /audit-prompts rather than rename in the skill. Touches GLOSSARY.md like ap-8a and ap-8b.

## 30. ap-12j

- **What:** If the judge writes anything but the boolean `true` for a repeat's `inInstructions` (the string "true", or nothing), the report says the instruction is not in the project's instructions yet, and the last phase then offers to write a rule that is already there.
- **Source:** `docs/audits/2026-12-18-review-t3-audit-prompting-flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:372-375 `inInstructions === true ? ... : "Not in the project's instructions yet."`; the shape check at :302-307 does not look at the field. The current test even fixes the lenient behaviour: prompts.test.mjs:630 expects the string 'false' to pass as not-in-instructions.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Review finding 18 (rated 'plausible': the judge must stray from references/criteria.md:64,76). The recommended fix makes `isFindings` require a boolean and exit 2, which stops the whole report (SKILL.md:70); the assertion at prompts.test.mjs:630 must then change. Do with ap-6d.

## 31. ap-14

- **What:** On a host with no ask tool (for example print mode), /audit-prompts asks its pick as plain text and the run ends there, so the report keeps unfilled 'PENDING' text under Applied and Parking lot.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** From the run's Rulings, not its Parking lot section: docs/features/audit-prompting/flow.md:119 ('parked — headless, the pick is asked as plain text and Applied and Parking lot say PENDING'). Today plugins/flows/skills/audit-prompts/SKILL.md:72-79 (Phase 3) fills only What was read and the four cited sections, and :87-88 writes "none" only after the pick; docs/components/flows.md:311-312 documents that what follows the ask 'stays pending' in print mode.
- **Files:** `plugins/flows/skills/audit-prompts/SKILL.md`, `plugins/flows/skills/audit-prompts/references/audit-template.md`, `docs/components/flows.md`
- **Note:** Extra item: the source section named in the task is the Parking lot; this is one of four findings the Rulings section records as 'parked' (the user confirmed the ruling on 2026-12-21, which confirms parking, not dropping). Drop it from the plan if only the Parking lot section counts. A fix (Phase 3 writes both sections as "none", Phase 4 replaces them) also settles ap-7b and ap-12e. Checking it needs a print-mode run of the conductor, which uses the model.

## 32. ap-15

- **What:** Two secret masks hide more than a secret: the case-insensitive `bearer` pattern masks the word after 'bearer' in ordinary prose, and a `-----BEGIN ... KEY-----` line without its END line (a public key too) masks everything to the end of the prompt.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, small; **choice open**
- **Seen:** From the run's Rulings: docs/features/audit-prompting/flow.md:120. Code: plugins/flows/skills/audit-prompts/scripts/prompts.mjs:51 `/\bbearer \S+/gi` and :45 `...[\s\S]*?(?:-----END [A-Z ]*KEY-----|$)`. Probe in memory: 'the bearer of bad news' becomes 'the [masked] bad news'; 'Bearer token rotation' becomes '[masked] rotation'; a BEGIN PUBLIC KEY line followed by two more lines becomes '[masked]'.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Extra item from the Rulings section (see ap-14's note). The ruling chose over-masking on purpose: 'over-masking hides readable text, under-masking leaks a secret'. Both behaviours were added deliberately in the final review's fix wave (flow.md:158) and have tests (prompts.test.mjs:185-193). Narrowing them (a token-shaped word after bearer; a cut-off PEM block masked only over its base64 lines) is a real trade-off for the user to decide.

## 33. ap-16

- **What:** The list of prefixes that mark a harness-written record (`<\system-reminder>`, `<\bash-input>`, ...) is matched case-sensitively, so a Claude Code build that writes a tag in another case would have such records counted as typed prompts.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** From the run's Rulings: docs/features/audit-prompting/flow.md:121. Code: plugins/flows/skills/audit-prompts/scripts/prompts.mjs:90 `GENERATED_PREFIXES.some((prefix) => raw.startsWith(prefix))`. Probe in memory: a user record with text '<\SYSTEM-REMINDER>x' or '<\Bash-Input>ls' is a typed prompt.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Extra item from the Rulings section (see ap-14's note). Hypothetical today: the ruling notes that Claude Code writes these tags in lower case. The interruption check at prompts.mjs:127 uses the same case-sensitive startsWith. Touches the same lines as ap-12b.

## 34. ap-17

- **What:** A transcript whose first `cwd` value is not a string is skipped, as intended, but the reason listed in the report is a raw JavaScript error text instead of a readable one.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** bug, tiny
- **Seen:** From the run's Rulings: docs/features/audit-prompting/flow.md:123. Code: plugins/flows/skills/audit-prompts/scripts/prompts.mjs:198-200 passes `record.cwd` to `inProject`, whose `normalize` calls `path.replace` (:141); a number or object throws a TypeError that :258-259 records as `reason: error.code ?? error.message` ('path.replace is not a function').
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- **Note:** Extra item from the Rulings section (see ap-14's note). Cosmetic: the file is still listed under skipped, as the plan's exit-code decision requires. A `typeof record.cwd === 'string'` guard at :198 would instead treat the record as having no cwd; then decide whether the file is skipped with a readable reason or silently left out like other files with no cwd (:209). Touches `normalize`, like ap-12g.

## 35. ap-m1

- **What:** The local-command caveat record in /audit-prompts' test fixture (the fourth of the four invented records) can be replaced from this machine: real ones are in the transcripts here. The real record carries `isMeta: true`, which the invented one lacks, so the fixture does not show what Claude Code writes, and the component page still says the caveat shape was not measured.
- **Source:** `docs/features/audit-prompting/flow.md`
- **Kind and size:** test, small
- **Seen:** plugins/flows/skills/audit-prompts/tests/fixtures/current.jsonl line 22: c22 is `<\local-command-caveat>Caveat: invented<\/local-command-caveat>` with `entrypoint: cli` and no `isMeta`. Counted 2026-12-24 under ~/.claude/projects: 33 .jsonl files hold a record whose content starts with `<\local-command-caveat>` (one of them is this session's own tool output). Every real one I sampled (33 records, fields and flags only, no text copied) is a `user` record with `isMeta: true`, string content of 217 characters, `entrypoint` cli, sdk-cli or t3-code, Claude Code 2.1.332 to 2.1.353, keys parentUuid, isSidechain, promptId, type, message, isMeta, rowSource, uuid, timestamp, userType, entrypoint, cwd, sessionId, version, gitBranch, dataFlowOn. prompts.mjs:86 drops `isMeta` records before the prefix check at prompts.mjs:90. docs/components/flows.md:246-248 says the 'local-command error and caveat shapes were added from their known record shapes, not measured on this machine'. The parked line (flow.md:139) names records c19-c22, so the caveat is part of it.
- **Files:** `plugins/flows/skills/audit-prompts/tests/fixtures/current.jsonl`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`, `docs/components/flows.md`
- **Note:** Split from ap-11, which keeps the bash-mode pair and the local-command error (no real record of those on this machine). Trap: a faithful capture has `isMeta: true`, so it is dropped before the prefix list is read and no test would then fail when `<\local-command-caveat>` is removed from GENERATED_PREFIXES (mutation testing would show it). Either keep one record without `isMeta` next to the captured one and say in flows.md that it is a guard, not a measured shape, or accept the untested prefix entry. The transcripts are the user's private data: take field names and flags only and invent text, ids and paths, as flows.md:260-262 says the fixtures do. Then change flows.md:246-248 to say what was measured (the caveat) and what was not (bash mode, the error).

## 36. ft-1

- **What:** /audit-prompts counts the messages a /factory supervisor sends to its workers as prompts the user typed. The extract script should leave them out; real factory worker threads now exist and show a mark to go by.
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/flows/skills/audit-prompts/scripts/prompts.mjs:85-99 (`isTypedPrompt`): a record with `turnOrigin: sdk` counts unless `entrypoint` starts `sdk-`, and no prefix in GENERATED_PREFIXES (:30-40) matches an agent's message. docs/components/flows.md:253-257 says an agent-started thread 'probably passes as typed … assumed, not measured … a captured agent-started thread would settle it'; :300 'Known gap: `/audit-prompts` counts a supervisor's messages to its workers as typed prompts.' Measured by me on this machine, read-only, in the two worker transcripts of the live run of 2026-12-22: all 7 typed records there are the supervisor's, each with `turnOrigin: sdk`, `entrypoint: t3-code`, string content whose first line is `[T3 Code: the agent in T3 thread "<uuid>" sent this message, not the user.]`; the body after it starts with the command brief, `Supervisor (…` or `User: …`. No typed record in them lacks that line.
- **Files:** `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`, `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`, `plugins/flows/skills/audit-prompts/tests/fixtures/current.jsonl`, `plugins/flows/skills/audit-prompts/references/criteria.md`, `docs/components/flows.md`
- **Note:** Files stand. No real transcript from the user is needed any more: the mark is the first line above, so one more entry in GENERATED_PREFIXES (`[T3 Code: the agent in T3 thread`) covers it. Traps: (1) the marker may be written only in prompts.mjs and its test/fixture: scripts/factory.test.mjs:126-135 fails on `T3` in any .md or .toml under plugins/flows/skills, steps or references, so not in criteria.md or SKILL.md; flows.md:237-239 also says the transcript format stays inside prompts.mjs. (2) The fixture record must be cut to the fields the script reads with invented text, ids and paths (flows.md:260-262), not copied from the real thread. (3) A `User: <words>` answer relayed by the supervisor is dropped with the rest; that is right, the user typed it in the supervisor's thread, where it still counts. (4) criteria.md's instruction to the judge to leave out a first prompt that reads like another agent's brief, and flows.md:253-257 and :300, then need rewording. Only T3 Code's wrapper was measured; other hosts' agent-to-agent messages are not covered.

## 37. ft-7

- **What:** The glossary's entry for the question line lists the four kinds of question in another order than the rule, where the order matters (the first kind that fits wins).
- **Source:** `docs/features/task-factory/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** GLOSSARY.md:283 'its kind (Your call, Approval, Problem or Wrap-up)' against plugins/flows/steps/run-rules.toml:13-16 'The kind is the first that fits any part of it: **Problem** ..., **Your call** ..., **Approval** ..., **Wrap-up**'.
- **Files:** `GLOSSARY.md`
- **Note:** scripts/factory.test.mjs:15 has the glossary's order in its KINDS list too; it only checks presence, so it need not change.

## 38. tt-33

- **What:** The glossary entry "Uncovered mutant" says it includes code that tests reach only by starting a separate process. That is true for StrykerJS only, not for cargo-mutants; add "(for StrykerJS)".
- **Source:** `docs/features/mutation-testing/flow.md`
- **Kind and size:** docs, tiny
- **Seen:** GLOSSARY.md:100-102: "A mutant in code that no test runs in the tool's view, including code the tests reach only by starting it as a separate process." No tool is named.
- **Files:** `GLOSSARY.md`
