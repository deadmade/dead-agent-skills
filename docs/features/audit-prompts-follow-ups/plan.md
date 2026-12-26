# Audit-prompts follow-ups: plan

<!-- glance -->

```
Plan: Audit-prompts follow-ups: plan · 5 tasks · ~700 lines · 16 files
 1  [1 Count only what the use…]
 2  [2 Hide more secrets and f… ←1]
 3  [3 Make the extract's acco… ←2]
 4  [4 Lose no finding between… ←3]
 5  [5 Bring the command's tex… ←4]

#  does                                                          files  adds                            size
1  Drops other agents' messages and host notices from the type…  4      in `prompts.mjs`, not exporte…  ~220
2  Hides the token forms and written-out passwords the items n…  3      in `prompts.mjs`, not exporte…  ~150
3  Lists only the folders of counted sessions, keeps prompts w…  2      nothing new                     ~120
4  Puts every habit and repeat the report can't back under Not…  3      nothing new                     ~120
5  Makes a report complete before anyone answers, gives the co…  4      glossary entries **Prompt ext…  ~90
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                                | what                                                                                  | req     |
| --------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------- |
| entry point     | `plugins/flows/skills/audit-prompts/SKILL.md:42`                     | Phase 1 runs `extract`, Phase 3 runs `cite`                                           | R7, R8  |
| module touched  | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:30`          | texts nobody typed, dropped by how they start                                         | R1, R11 |
| module touched  | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:44`          | the secret masks                                                                      | R4, R5  |
| module touched  | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:107`         | which turn a tool call and a reply are credited to                                    | R2      |
| module touched  | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:213`         | the extract: order, copies, folders, window names                                     | R6, R11 |
| module touched  | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:309`         | the report's quotes, counts and Not checked lines                                     | R3, R11 |
| module touched  | `plugins/flows/skills/audit-prompts/references/criteria.md:19`       | what the judge leaves out                                                             | R1      |
| module touched  | `plugins/flows/skills/audit-prompts/references/audit-template.md:25` | the Applied and Parking lot sections                                                  | R7      |
| module touched  | `docs/components/flows.md:235`                                       | what was measured, and the known gap at line 300                                      | R10     |
| module touched  | `GLOSSARY.md:100`                                                    | the entries the items name                                                            | R10     |
| must not change | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:57`          | the 40-character cap on a key name's prefix: without it the mask takes quadratic time | R5      |
| must not change | `plugins/flows/skills/audit-prompts/references/criteria.md:70`       | the `<id>.<field>` form of a cite                                                     | R3      |
| must not change | `plugins/flows/skills/audit-prompts/scripts/prompts.mjs:96`          | typed T3 Code prompts still count, scripts' prompts still don't                       | R1      |
| must not change | `scripts/factory.test.mjs:129`                                       | no skill text names T3 Code                                                           | R1      |

### Flow

```flow
files  @1,1  Transcripts                       {db, stage 1}
pick   @2,1  Pick typed prompts | extract      {key, stage 1}
mask   @3,1  Mask secrets                      {key, stage 2}
judge  @4,1  Judge | one fresh agent           {stage 3}
cite   @4,2  Quote and count | cite            {key, stage 4}
report @3,2  Report                            {stage 4}
you    @2,2  You                               {stage 5}
files -> pick: records                         {hot, stage 1}
pick -> mask: typed prompts                    {hot, stage 2}
mask -> judge: extract                         {hot, stage 3}
judge -> cite: findings                        {hot, stage 4}
cite -> report: quotes                         {hot, stage 4}
report -> you: rules to pick                   {hot, stage 5}
stage 1: The script keeps what you typed and drops what other agents and the host wrote.
stage 2: Secrets are masked, ordinary words stay readable.
stage 3: One fresh agent grades the prompts and cites them by id.
stage 4: The script turns the cites into quotes and counts, and lists what it could not back.
stage 5: You pick the rules to write down. Nothing picked leaves the report complete.
```

### Files

```files
~ plugins/flows/skills/audit-prompts/scripts/prompts.mjs  the script fixes, the masks and the renames
    ~ isTypedPrompt  drops messages another agent wrote
    ~ sessionPrompts  credits work to the prompt that started it
    ~ extract  order, copies, folders, window names
    ~ cite  an empty cite list, extra segments, double lines, a repeat without a clear yes or no
~ plugins/flows/skills/audit-prompts/tests/prompts.test.mjs  a test per fix and the missing tests
~ plugins/flows/skills/audit-prompts/tests/fixtures/current.jsonl  an agent's message and a measured caveat record
~ plugins/flows/skills/audit-prompts/SKILL.md  one exit rule, "none" from the start, no pointer to /learn
~ plugins/flows/skills/audit-prompts/references/criteria.md  what the judge still has to leave out
~ plugins/flows/skills/audit-prompts/references/audit-template.md  Applied and Parking lot say none
~ docs/components/flows.md  what was measured, the closed gap
~ GLOSSARY.md  the entries the items name
```

### Seams

- Who wrote a message (the user, another agent, the host): resolved in `prompts.mjs`; never seen by SKILL.md, the judge or the report.
- Secrets: resolved in `prompts.mjs`; never seen by the judge or the report.

### Decisions

- **D1** Which work counts for a typed prompt? (ap-4) → Work after a background task reports back still counts; work after another agent's, a peer's or a script's message doesn't. The user, 2026-12-24.
- **D2** When is the value after a secret-sounding name hidden? (ap-5a) → `pat` and `pwd` must stand alone or follow `_` or `-`; every other name may end a longer word. The user.
- **D3** Is a password written in a sentence hidden? (ap-5c) → Yes when the word holds a digit or a symbol inside. The user.
- **D4** When is the word after "bearer" hidden? (ap-15) → Unless it is one plain word. The user.
- **D5** Do ordinary hyphenated words stay readable? → Yes, when each part is an ordinary word: capitalised, lower-case or all capitals (`JWT-based`, `Read-Only`, `Correct-Horse-Battery`), after "bearer" and in a sentence. A part in mixed case (`GitHub-hosted`) hides the word. The user, widened from lower-case parts at Gate 2, 2026-12-24.
- **D6** How much of a key block is hidden? (ap-15) → Public keys stay readable; a private key cut off before its last line hides the rest of the text. The user.
- **D7** Are T3 Code's "Delegated task" and "Update on pull request" texts dropped too, though no item names them? → Yes. The user. Work after them counts like work after a background task (230 tool calls on this machine): seen by the user at Gate 2, 2026-12-24, and left as it is.
- **D8** What happens to a repeat whose `inInstructions` is not true or false? (ap-12j) → It goes to Not checked; the report stays. The user.
- **D9** How is an agent's message told apart? (ap-10, ft-1) → By its fixed first line: 16 of 16 carry it and no field differs (measured). This run's call.
- **D10** How strictly is a pull request notice matched? → By its whole opening, link and "T3 Code is watching" included, so a prompt you type about a pull request still counts. This run's call.
- **D11** How do the two empty sections get their "none"? (ap-7b, ap-12e, ap-14) → The report template itself says "none" in both, and Phase 4 replaces it. This run's call; the user agreed to the change from "Phase 3 writes it", 2026-12-24.
- **D12** How does the test data show the caveat? (ap-m1) → A record in the measured form is added; the old one without `isMeta` stays as a guard for the prefix and is called that. This run's call.
- **D13** What are the new names? (ap-12f, ap-12g, ap-12h) → `oneLineMasked`, `resolveCites`, `comparablePath`, `windowTo`. This run's call, from the review's suggestions.
- **D14** Which words does the glossary get? (ap-12i) → **Prompt extract** and **Findings (audit-prompts)**; the Conductor entry says report for /audit-prompts. This run's call.
- **D15** Is an ADR needed? → No: every choice here is easy to reverse. This run's call.
- **D16** May a token made only of letters show after "bearer"? (plan review) → Yes, as D4 says: a word in one case, or one capital followed by lower-case letters (`Token`, `Qabcdefghijklmnopqrst`), stays readable, however long. A mix of cases such as `aBcDeF123` stays hidden. The user; the capital was added at Gate 2, 2026-12-24. Exception, the user, 2026-12-24, on the review: behind a secret name in an assignment (`token: Bearer mysecrettoken`, also `password:` or `api_key=`), "Bearer" and the word after it are hidden together.
- **D17** Do `dbPwd=` and `adoPat=` keep hiding their value? (plan review) → No, as D2 says: only `_` and `-` are breaks. The user.
- **D18** Are contractions and short numbers after "password is" spared? (plan review) → No, D3 stays as it is. The user.
- **D19** Are the reviewers' six other corrections applied? (plan review) → Yes: the missing tests, only backed repeats offered, a skill fix only under Parking lot, "none" in the template, three more sentences on the component page, clearer names. The user.
- **D20** Are the supervisor's twelve points at Gate 2 right? → Yes, all twelve; the plan, two lines of the spec and flow.md are corrected. The user asked for the correction, 2026-12-24. The third sort key, the optional colon after "is" and the dotted end of `glpat-` are gone: nobody asked for them.
- **D21** Do longer names such as `db_password` count in sentences too? → Yes: sentences and assignments use one list of names. The user, 2026-12-24.
- **D22** Do D4, D5 and D16 hold for words in other languages and for words in quotes, backticks or brackets? → Yes, they are ordinary words like any other; only the plan's pattern was too narrow. The user saw the examples at Gate 2 and had it corrected, 2026-12-24. Asterisks around a word are not in it, so `**word**` stays hidden.

## Global Constraints

- Who wrote a message (the user, another agent, the host): resolved in `prompts.mjs`; never seen by SKILL.md, the judge or the report.
- Secrets: resolved in `prompts.mjs`; never seen by the judge or the report.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- `prompts.mjs` imports Node built-ins only and runs on Windows and Linux. The key name's prefix in the assignment mask stays capped at 40 characters.
- "T3" stands in no `.md` or `.toml` under `plugins/flows/skills`, `steps` or `references` (`scripts/factory.test.mjs`).
- Token-shaped and key-block test strings are built at run time, never written whole. Fixture records hold invented text, ids and paths only; copy nothing from a real transcript.
- The tasks run in order, one at a time: each one edits `prompts.mjs` or reads what the one before it made. Never edit `.claude-plugin/` or `.agents/`.
- Test command, from the repository root: `node --test plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`. Format only the changed files: `treefmt <files>` inside `nix develop`.
- Prose checks use this shell function, which counts a phrase across line breaks: `has() { tr -s '[:space:]' ' ' < "$1" | grep -oF -- "$2" | wc -l; }`. `A` is `plugins/flows/skills/audit-prompts`.
- Commit messages are one sentence with no co-author line; stage by path. This checkout has no git identity, so take it from the user's last commit: `git -c user.name="$(git log -1 --author=deadmade --format=%an)" -c user.email="$(git log -1 --author=deadmade --format=%ae)" commit …`. Never write it to the git config.
- No stack pack applies (plain Node `.mjs` and Markdown).

## Test seams

- `prompts.mjs`'s exports (`isTypedPrompt`, `sessionPrompts`, `maskSecrets`, `inProject`): catch a wrong sender, wrongly credited work, a missed or needless mask; miss how files are found.
- `prompts.mjs`'s `main(argv, io)`: catches the extract's order, folders, ids and skip reasons and the report's quotes, counts and Not checked lines; misses the judge's judgement.
- `node scripts/test.mjs repo` and `npm run scan-skills`: catch a skill that no longer builds, names a host, or trips the scanner; miss how well the wording leads a model.

## Review Focus

- A background task that reports back after another agent's message: still that agent's work, so it doesn't count for the typed prompt. Test: Task 1.
- A typed prompt that quotes an agent's message further down: still typed. Test: Task 1.
- A very long prompt full of key names or "token is": masked in well under a second. Test: Task 2.
- A password in backticks or before a full stop in a sentence: hidden. Test: Task 2.
- The same unknown citation twice in one habit: one Not checked line, not two. Test: Task 4.

---

### Task 1: Count only what the user typed

**Does:** Drops other agents' messages and host notices from the typed prompts, and stops counting their work for the prompt before them.
**Delivers:** R1, R2, R9, R11
**Depends on:** none
**Adds:** in `prompts.mjs`, not exported: constants `AGENT_MARK` and `PULL_REQUEST_NOTICE`, function `senderOf`; fixture records `c23`, `c24`
**Size:** ~220

**Files:**

- Modify: `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- Modify: `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- Modify: `plugins/flows/skills/audit-prompts/tests/fixtures/current.jsonl`
- Modify: `plugins/flows/skills/audit-prompts/references/criteria.md`

**Interfaces:**

- Produces: `isTypedPrompt(record): boolean` and `sessionPrompts(records)` keep their signatures. `senderOf(record): 'user' | 'other' | 'host' | null`.

- [ ] **Step 1: Add the fixture records** to `current.jsonl`, each cut to the fields its neighbours have:
  - `c23`: `entrypoint: "t3-code"`, `turnOrigin: "sdk"`, `promptSource: "sdk"`, `rowSource: "local"`, string content `[T3 Code: the agent in T3 thread "00000000-0000-4000-8000-000000000000" sent this message, not the user.]\n\nSupervisor (start/base-moved): rebase the branch.`
  - `c24`: `entrypoint: "t3-code"`, `isMeta: true`, `rowSource: "harness"`, string content `<local-command-caveat>Caveat: invented</local-command-caveat>`. `c22` stays: without `isMeta` it is the only record that tests the prefix.

- [ ] **Step 2: Write the failing tests.** `AGENT` is `rec('c23').message.content`; `t3 = { entrypoint: 't3-code', turnOrigin: 'sdk' }`; `work(text)` returns an assistant record with that text and one `tool_use` (move the `reply` helper out of the subagent test and reuse it).

```js
test("another agent's message and T3 Code's own notices are not typed", () => {
  for (const text of [
    AGENT,
    'Delegated task node:delegated-task:x is blocked on a question.',
    'Update on pull request #17 (https://example.test/pull/17), which T3 Code is watching for you:\n- All checks passed.',
  ])
    assert.equal(isTypedPrompt(user(text, t3)), false, text);
});
test('a typed prompt about a pull request or quoting an agent still counts', () => {
  assert.equal(isTypedPrompt(user('Update on pull request #12, please', t3)), true);
  assert.equal(isTypedPrompt(user('Update on pull request #7 (https://example.test/pull/7): please merge', t3)), true);
  const notice = 'Update on pull request #17 (https://example.test/pull/17), which T3 Code is watching for you:';
  assert.equal(isTypedPrompt(user(`Why did I get this?\n${notice}`, t3)), true);
  assert.equal(isTypedPrompt(user(`Why did I get this?\n${AGENT}`, t3)), true);
});
test('a harness tag in another letter case is not typed', () => {
  assert.equal(isTypedPrompt(user('<SYSTEM-REMINDER>x')), false);
  assert.equal(isTypedPrompt(user('<Bash-Input>ls')), false);
});
test('a peer message without isMeta is not typed', () => {
  assert.equal(isTypedPrompt(user('Please look at this.', { origin: { kind: 'peer' } })), false);
});
test('turnOrigin wins over origin.kind', () => {
  assert.equal(isTypedPrompt(user('Hi', { turnOrigin: 'human', origin: { kind: 'peer' } })), true);
  assert.equal(isTypedPrompt(user('Hi', { turnOrigin: 'peer', origin: { kind: 'human' } })), false);
});
test('a record with any other origin is not typed', () => {
  assert.equal(isTypedPrompt(user('Hi', { turnOrigin: 'task_notification' })), false);
});
test("an older build's script prompt is not typed", () => {
  assert.equal(isTypedPrompt(user('Review this change.', { entrypoint: 'sdk-py' })), false);
});
test("work another agent, a peer or a script started doesn't count for the typed prompt", () => {
  const notification = user('<task-notification>done</task-notification>', { turnOrigin: 'task_notification' });
  const interruption = user('[Request interrupted by user]');
  for (const other of [
    user(AGENT, t3),
    user('Another session sent you a message.', { isMeta: true, turnOrigin: 'peer' }),
    user('Review this change.', { entrypoint: 'sdk-py', turnOrigin: 'sdk' }),
    user('Review this change.', { entrypoint: 'sdk-py' }),
  ]) {
    const [first, second] = sessionPrompts([
      user('Fix it.'),
      other,
      work('Theirs.'),
      interruption,
      notification,
      work('Still theirs.'),
      user('Next.'),
      work('Mine.'),
    ]);
    assert.deepEqual([first.toolCalls, first.reply, first.interrupted, first.nextPrompt], [0, '', false, 'Next.']);
    assert.deepEqual([second.toolCalls, second.reply], [1, 'Mine.']);
  }
});
test('work after a host notice counts for the typed prompt', () => {
  for (const notice of [
    user('<task-notification>done</task-notification>', { turnOrigin: 'task_notification' }),
    user('Something new.', { turnOrigin: 'some_new_kind' }),
    user('Delegated task node:delegated-task:x is blocked on a question.', t3),
    user(
      'Update on pull request #17 (https://example.test/pull/17), which T3 Code is watching for you:\n- Passed.',
      t3,
    ),
  ])
    assert.equal(sessionPrompts([user('Fix it.'), work('On it.'), notice, work('Done.')])[0].toolCalls, 2);
});
test('an interruption in another letter case still marks the prompt', () => {
  assert.equal(sessionPrompts([user('Fix it.'), user('[REQUEST INTERRUPTED BY USER]')])[0].interrupted, true);
});
```

Add `c23` and `c24` to the ids of the "are not typed" fixture test, and replace the file's header comment (the four lines that start `// D18. Measured`) with: `// Measured 2026-12-24 on one machine: a message another T3 Code agent sent has the same fields as a typed prompt; only its first line marks it. c19 to c22 are invented from known record shapes; c24 has the measured shape of c22's caveat.`

- [ ] **Step 3: Run the tests.** Expected: the "are not typed" fixture test (`c23`), the agent, both letter-case, the host-notice and the "doesn't count" tests fail. The peer, other-origin, `turnOrigin`, older-build and "still counts" tests pass already; they hold the rules in their new place, which Task 4's mutation run shows.

- [ ] **Step 4: Implement in `prompts.mjs`.**
  - Declare `INTERRUPTED` first and use it in `GENERATED_PREFIXES`; add `'Delegated task node:'`. Compare prefixes, and `INTERRUPTED` in `sessionPrompts`, in lower case on both sides.
  - `AGENT_MARK = '[T3 Code: the agent in T3 thread'`; `PULL_REQUEST_NOTICE = /^Update on pull request #\d+ \(\S+\), which T3 Code is watching for you:/`.
  - `senderOf(record)`, first match wins: not `user`, sidechain, compact summary or a tool result → `null`; text starts with `AGENT_MARK`, or origin (`turnOrigin ?? origin?.kind`) is `peer` → `'other'`; `isMeta`, a generated prefix or the notice → `'host'`; empty text or a built-in command → `null`; origin `human` → `'user'`; origin `sdk` or none → `'other'` when `entrypoint` starts `sdk-`, else `'user'`; any other origin → `'host'`.
  - `isTypedPrompt` is `senderOf(record) === 'user'`.
  - In `sessionPrompts`, an `'other'` record ends the crediting of tool calls, reply and interruption until the next typed prompt, and a `'host'` record doesn't; `nextPrompt` still links typed prompts.

- [ ] **Step 5: Run the tests.** Expected: all pass. Task 4's mutation run shows that the tests hold each rule.

- [ ] **Step 6: Edit `criteria.md`.** `toolCalls` becomes "the tool calls it led to before the next prompt; work, replies and interruptions that another agent's or a script's message started aren't counted". The second kind to leave out becomes: "A session's first prompt that reads as another agent's brief (a long, structured task handed over by a script or a conductor). The script drops the agent messages it can recognise; judge any other by how it reads."

- [ ] **Step 7: Check and commit.** Run `node --test scripts/factory.test.mjs` (expected: pass) and `grep -c 'Request interrupted by user' $A/scripts/prompts.mjs` (expected: 1; today 2). `grep -c 'D18. Measured' $A/tests/prompts.test.mjs` gives 0 and `grep -c 'Measured 2026-12-24 on one machine' $A/tests/prompts.test.mjs` gives 1 (today 1 and 0). `has $A/references/criteria.md` gives 1 for "message started aren't counted" and for "drops the agent messages it can recognise", and 0 for "No field tells" (today 0, 0, 1). Then commit the four files: `fix(flows): count only the prompts the user typed in /audit-prompts`.

### Task 2: Hide more secrets and fewer ordinary words

**Does:** Hides the token forms and written-out passwords the items name, and keeps `compat:`, ordinary sentences and public keys readable.
**Delivers:** R4, R5
**Depends on:** Task 1
**Adds:** in `prompts.mjs`, not exported: constants `STANDALONE_KEY`, `SECRET_NAME`, `WORD`, `PLAIN_WORD`, `PASSWORD_LIKE`; seven mask patterns new or changed
**Size:** ~150

**Files:**

- Modify: `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- Modify: `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- Modify: `plugins/flows/skills/audit-prompts/references/audit-template.md`

**Interfaces:**

- Produces: `maskSecrets(text: string): string`, unchanged signature.

- [ ] **Step 1: Write the failing tests.** `readable(text)` asserts `maskSecrets(text) === text`.

```js
test('GitLab, GitHub OAuth and npm tokens are masked', () => {
  for (const [prefix, n] of [
    ['glpat-', 20],
    ['gho_', 36],
    ['npm_', 36],
  ])
    assert.equal(maskSecrets(`use ${prefix + 'a'.repeat(n)} now`), 'use [masked] now');
});
test('account and access key assignments are masked', () => {
  assert.equal(maskSecrets('AccountKey=' + 'q'.repeat(40) + ';x'), 'AccountKey=[masked];x');
  assert.equal(maskSecrets('AWS_SECRET_ACCESS_KEY=' + 'q'.repeat(40)), 'AWS_SECRET_ACCESS_KEY=[masked]');
  readable('primary key = id');
});
test('pat and pwd need a break before them, longer names do not', () => {
  readable('compat: true');
  readable('dbPwd=q1 adoPat=q2 ADOPAT=q3');
  assert.equal(maskSecrets('pat=q1 my-pwd: q2 dbpassword=q3'), 'pat=[masked] my-pwd: [masked] dbpassword=[masked]');
});
test('a password written in a sentence is masked when it looks like one', () => {
  assert.equal(maskSecrets('the password is hunter2.'), 'the password is [masked]');
  assert.equal(maskSecrets('the token is `ab$cd` now'), 'the token is [masked] now');
  for (const word of ['über-secure', 'zeit-abhängig', '`read-only`', '"read-only"', '(read-only)', 'la\u0308uft'])
    readable(`the password is ${word}`);
  for (const word of ['Read-Only', 'JWT-based', 'E-Mail-gebunden', 'Correct-Horse-Battery'])
    readable(`the password is ${word}`);
  assert.equal(maskSecrets('the password is GitHub-hosted'), 'the password is [masked]');
  assert.equal(maskSecrets('the password is a\u0308$b'), 'the password is [masked]');
  readable('the password is McLa\u0308uft');
  readable('the token is OAuth');
  assert.equal(maskSecrets('the password is a$$b'), 'the password is [masked]');
  readable('the password is <read-only>');
  assert.equal(maskSecrets('das Passwort lautet hunter2'), 'das Passwort lautet [masked]');
  assert.equal(maskSecrets('das Passwort ist hunter2'), 'das Passwort ist [masked]');
  for (const name of ['client_secret', 'db_password', 'access_token', 'ADO_PAT', 'AWS_SECRET_ACCESS_KEY'])
    assert.equal(maskSecrets(`the ${name} is hunter2`), `the ${name} is [masked]`);
  readable('the compat is es5');
  for (const text of [
    'the password is wrong.',
    'the token is expired, right',
    'das Passwort ist gültig',
    'The password is case-sensitive.',
  ])
    readable(text);
});
test('the word after bearer stays readable when it is a plain word', () => {
  for (const text of [
    'the bearer of bad news',
    'Bearer token rotation',
    'use bearer authentication. Then',
    'bearer token-based login',
  ])
    readable(text);
  for (const word of ['läuft', 'für', 'gültig', '`authentication`', '"token-based"']) readable(`der Bearer ${word} ab`);
  for (const text of [
    'BEARER TOKEN',
    'Bearer <token>',
    'bearer „gültig“',
    'bearer »gültig«',
    'bearer [token]',
    'bearer {token}',
  ])
    readable(text);
  for (const word of ['Token', 'JWT-based', 'URL-encoded', 'Read-Only', 'Token-Header', 'E-Mail-gebunden'])
    readable(`bearer ${word}`);
  // no letter case, a letter mark, a titlecase letter, combining marks, brackets of another script, a leading letter mark, curly quotes
  for (const word of [
    '認証',
    'データ',
    '\u01c5ep',
    'la\u0308uft',
    'U\u0308BER',
    'U\u0308ber',
    '「認証」。',
    'ʻokina',
    '“token”',
  ])
    readable(`bearer ${word}`);
  readable('Bearer Q' + 'q'.repeat(20)); // D16: one capital, then lower case
  assert.equal(maskSecrets('bearer GitHub-hosted'), '[masked]');
  assert.equal(maskSecrets('bearer a--b'), '[masked]');
  assert.equal(maskSecrets('Bearer `hunter2`'), '[masked]');
  assert.equal(maskSecrets('Bearer <abc123>'), '[masked]');
  readable('Bearer ' + 'q'.repeat(30)); // D16: a one-case word stays readable, however long
  assert.equal(maskSecrets('Bearer ' + 'q'.repeat(20) + '=='), '[masked]');
  assert.equal(maskSecrets('bearer aB' + 'cD'.repeat(9)), '[masked]');
});
test('a public key block stays readable', () => {
  for (const label of [['PUBLIC', 'KEY'].join(' '), ['RSA', 'PUBLIC', 'KEY'].join(' ')])
    readable(`-----BEGIN ${label}-----\nMIIB\n-----END ${label}-----\nfix this`);
});
test('a cut-off private key hides a public key block after it too', () => {
  const label = ['PUBLIC', 'KEY'].join(' ');
  const text = `-----BEGIN ${KEY}-----\nMIIB\n-----BEGIN ${label}-----\nMIIB\n-----END ${label}-----\nafter`;
  assert.equal(maskSecrets(text), '[masked]');
});
```

Extend `a long hyphen-joined run is masked quickly` with `'token is '.repeat(12_000)`, `'pat '.repeat(25_000)`, `'token is ' + 'a'.repeat(100_000)` and `'bearer ' + 'A\u0301-'.repeat(30_000) + '1'`, each under 500 ms.

- [ ] **Step 2: Run the tests.** Expected: the new ones fail.

- [ ] **Step 3: Implement in `prompts.mjs`.**
  - Token shapes: `/\bglpat-[\w-]{20,}/g`, `/\bgho_[A-Za-z0-9]{20,}/g`, `/\bnpm_[A-Za-z0-9]{20,}/g`.
  - `KEY` loses `pwd`, `pat` and `client_secret` (`SECRET_NAME`'s prefix covers it), and gains `access[-_]?key` and `account[-_]?key`; `STANDALONE_KEY = 'pat|pwd'`. `SECRET_NAME` is `[\w-]{0,40}(?:KEY)|(?:[\w-]{0,40}[-_])?(?:STANDALONE_KEY)`; the assignment and the sentence mask both use it as their name group (D21).
  - Key block: the BEGIN label may not end in `PUBLIC KEY` (`(?![A-Z ]*PUBLIC KEY)` after `BEGIN `), and neither may the END label (the same lookahead after `END `). Keep the pattern's `|$` end: a private key without its END line still hides everything after BEGIN. The existing test `a PEM block cut off before its END line is masked` holds it; add `\nand then this` to its input, with the same expected result.
  - `WORD` is one ordinary word, `PLAIN_WORD` one or more joined by hyphens, with quotes, backticks or brackets around them (D4, D5, D16, D22). `WORD`'s two halves share no text on purpose: with overlapping ones, accents and hyphens make the match take exponential time.

    ```js
    const WORD = String.raw`(?:[\p{Lu}\p{Lt}]?\p{M}*[\p{Ll}\p{Lo}\p{Lm}][\p{Ll}\p{Lo}\p{Lm}\p{M}]*|\p{Lu}[\p{Lu}\p{M}]*)`;
    const PLAIN_WORD = new RegExp(
      String.raw`^[\p{Ps}\p{Pi}\p{Pf}"'\x60<]*${WORD}(?:-${WORD})*[\p{Pe}\p{Pi}\p{Pf}"'\x60>.,;:!?…。、，；：！？]*$`,
      'u',
    );
    const PASSWORD_LIKE = /\p{N}|[\p{L}\p{M}][^\p{L}\p{M}\p{N}]+\p{L}/u;
    ```

  - Bearer: `/\bbearer (\S+)/gi` with a replacer that keeps the match when the word is a `PLAIN_WORD`.
  - Sentence: `\b((?:SECRET_NAME)\s+(?:is|ist|lautet)\s+)(\S+)` with flags `gi` and a replacer that masks the word when it is `PASSWORD_LIKE` and no `PLAIN_WORD`. It stands last in `MASKS`.

- [ ] **Step 4: Run the tests.** Expected: all pass, the older mask tests unchanged.

- [ ] **Step 5: Edit `audit-template.md`.** The Masking line loses its "only", and its bracket becomes "(tokens, keys, passwords in assignments, and words with a digit or symbol after "password is" and the like)".

- [ ] **Step 6: Check and commit.** `has $A/references/audit-template.md` gives 1 for "words with a digit or symbol after" and 0 for "named shapes only" (today 0 and 1). Commit the three files: `fix(flows): hide more secrets and fewer ordinary words in /audit-prompts`.

### Task 3: Make the extract's account of what it read right

**Does:** Lists only the folders of counted sessions, keeps prompts without an id, orders sessions the same on every machine and says plainly why a file was skipped.
**Delivers:** R6, R9, R11
**Depends on:** Task 2
**Adds:** nothing new
**Size:** ~120

**Files:**

- Modify: `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- Modify: `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`

**Interfaces:**

- Produces: the extract's field `to` is now `windowTo`; `normalize` is now `comparablePath`.

- [ ] **Step 1: Write the failing tests,** each with `setup()`:
  - `a session without a counted prompt adds no folder`: `mine` in `t.root` with `prompts('m', t.root, 2)`; a worktree session holding only a typed prompt from `ago(40)`; another worktree session holding only copies of `mine`'s records with its own `cwd` and a later first record. `folders` equals `[t.root]`.
  - `prompts without a uuid all count`: three `typed(undefined, …)` prompts give `prompts.length === 3`.
  - `sessions that start at the same moment are ordered by name`: two worktree paths `one` and `two`, both sessions starting at the same timestamp. Run it twice, each time in a fresh `setup()`: `a` in `one` and `b` in `two`, then `a` in `two` and `b` in `one`. The order of the sessions in `prompts` is `a`, then `b`, both times, so whichever folder is listed first, one of the two runs fails without the second key.
  - `a session whose working folder is not text is skipped with a readable reason`: a file whose only record has `cwd: 7`, next to `mine`. `skipped` holds one entry with `reason === 'its working folder is not text'`.
  - `the extract drops what the fixtures mark as not typed`: `current`'s records plus a typed-looking one with `isSidechain: true`, one with `turnOrigin: 'peer'` and one with only `origin: { kind: 'peer' }`, each with `cwd: t.root` and a timestamp in the window, as one session. The extract's uuids are `c01`, `c05`, `c16`, `c17`. It passes already; it fails when `KEPT` loses `isMeta`, `isSidechain`, `isCompactSummary`, `turnOrigin`, `origin` or `entrypoint`.
  - `on Windows the project match ignores letter case`: import `inProject`; set `process.platform` to `win32` with `Object.defineProperty` and restore it in `finally`; `inProject('C:\\Users\\Dev\\repo\\src', { root: 'c:/users/dev/repo', worktrees: [] })` is `true`; with `linux` it is `false`.
  - In `the extract gives ids, sessions, folders and both dates`, read `extract.windowTo`.

- [ ] **Step 2: Run the tests.** Expected: all but the Windows and the fixtures one fail. The Windows one passes already; Task 4's mutation run shows that it holds the rule.

- [ ] **Step 3: Implement.** Collect `folders` in the loop that skips sessions with no fresh prompt; dedupe only when `uuid` is set; add the session name as the second sort key; throw `new Error('its working folder is not text')` in `readSession` when the first `cwd` is no string; rename `normalize` and `to`; drop `cwd` from the `io` object at the end of the file and from the test's `setup()`, keeping the local `cwd` for git and the Stryker comment.

- [ ] **Step 4: Run the tests** (expected: all pass) and `grep -nE "normalize|^    cwd,$|cwd: root" $A/scripts/prompts.mjs $A/tests/prompts.test.mjs` (expected: no line; today 6 or more, one of them the unused `cwd,`).

- [ ] **Step 5: Commit** both files: `fix(flows): list only what the /audit-prompts extract really read`.

### Task 4: Lose no finding between the judge and the report

**Does:** Puts every habit and repeat the report can't back under Not checked with its reason, and prints each quote once.
**Delivers:** R3, R9, R11
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~120

**Files:**

- Modify: `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`
- Modify: `plugins/flows/skills/audit-prompts/tests/prompts.test.mjs`
- Modify: `plugins/flows/skills/audit-prompts/references/criteria.md`

**Interfaces:**

- Produces: `say` is now `oneLineMasked`, `quotes` is now `resolveCites`, both local to `cite`.

- [ ] **Step 1: Write the failing tests** with `runCite`:
  - `cite lists a habit without a usable citation under Not checked`: `cites: []` and `cites: ['s9p9.text']` each give a line that contains `Habit "Vague asks"`, and no `###` under Habits.
  - `cite refuses a citation with extra parts`: `s1p2.text.zzz` stands under Not checked and in no quote.
  - `cite prints a citation given twice once`: `['s1p2.text', 's1p2.text', 's9p9.text', 's9p9.text']` in a habit gives one quote line for `s1p2.text` and one Not checked line for `s9p9.text`.
  - `cite sets aside a repeat that does not say whether it is written down`: `inInstructions` as `'true'`, `'false'` and left out, each: exit 0, the repeat is under Not checked with "didn't say whether the project's instructions already hold it", and not under Repeated instructions. `false` still gives "Not in the project's instructions yet." This replaces the `repeat('false')` assertion in `cite says a repeat already in the instructions is not followed`; that test uses `false`.
  - In `cite counts a habit's prompts and a repeat's sessions`, the Repeated instructions section also holds `` `s1p2.text` `` and `` `s2p1.text` `` (passes already: no test checked a repeat's quotes).
  - `cite with findings of the wrong shape exits 2`: `{}`; `{ rewrites: [], repeats: [] }`; `{ habits: [], repeats: [] }`; `{ habits: [], rewrites: [] }`; a habit without `cites`; a repeat with `cites: 's1p1.text'`; a rewrite with `cite: 5`; `null`.

- [ ] **Step 2: Run the tests.** Expected: all but the wrong-shape one fail. Step 6's mutation run shows that the wrong-shape one holds each line of `isFindings`.

- [ ] **Step 3: Implement in `cite`.** Rename the two helpers. `resolveCites` reads each distinct cite once and accepts exactly two parts. A habit with no resolved quote pushes `- Habit "<habit>": no citation gives a prompt text.` A repeat cited from two sessions or more whose `inInstructions` is no boolean pushes `- Repeat "<instruction>": the judge didn't say whether the project's instructions already hold it.` `isFindings` stays as it is (D8).

- [ ] **Step 4: Run the tests.** Expected: all pass.

- [ ] **Step 5: Edit `criteria.md`.** After "`inInstructions` is true when AGENTS.md or CLAUDE.md already says it" add ", else false; a repeat without a plain true or false is set aside".

- [ ] **Step 6: Mutation run over the script:** `npm run mutate:node -- --mutate plugins/flows/skills/audit-prompts/scripts/prompts.mjs`. It exits 0 also when mutants survive, so list them:

  `node -e "const r=JSON.parse(require('fs').readFileSync('reports/mutation/mutation.json','utf8'));for(const f of Object.values(r.files))for(const m of f.mutants)if(m.status==='Survived'||m.status==='NoCoverage')console.log(m.location.start.line,m.status,m.mutatorName,m.replacement)"`

  Look at each one in the code this plan changes: `senderOf` and the crediting in `sessionPrompts`, the masks this plan adds or changes, `extract`'s folders, ids and both sort keys, `comparablePath`, the working-folder check, `isFindings` and `cite`. One that changes what the script does gets an assertion, and the run is repeated. The others go into the task's report, grouped by kind, each kind with why it is harmless. `reports/` is not committed.

- [ ] **Step 7: Check and commit.** `grep -cE '\b(say|quotes)\(' $A/scripts/prompts.mjs` gives 0 (today 9). `has $A/references/criteria.md "without a plain true or false is set aside"` gives 1 (today 0). Commit the three files: `fix(flows): list every finding /audit-prompts could not back`.

### Task 5: Bring the command's text and the documents up to date

**Does:** Makes a report complete before anyone answers, gives the command one rule per case, and corrects the glossary and the component page.
**Delivers:** R7, R8, R10
**Depends on:** Task 4
**Adds:** glossary entries **Prompt extract** and **Findings (audit-prompts)**
**Size:** ~90

**Files:**

- Modify: `plugins/flows/skills/audit-prompts/SKILL.md`
- Modify: `plugins/flows/skills/audit-prompts/references/audit-template.md`
- Modify: `docs/components/flows.md`
- Modify: `GLOSSARY.md`

- [ ] **Step 1: Edit `SKILL.md`.**
  - Phases 1 and 3, instead of both exit sentences: "Any exit but 0: say its output and stop, with no report." The "Exit 0:" sentence in Phase 1 stays after it.
  - Phase 3's list of what to fill ends with: "Leave the "none" under **Applied** and **Parking lot** for Phase 4."
  - Phase 4 starts: "Offer each instruction under the report's **Repeated instructions** that isn't already in the project's instructions as a rule, with its home." (so nothing under **Not checked** is offered). The next sentence ("Ask with {{ask-user}}, several choices allowed, at most four rules per question and several questions when there are more.") stays. Then "No repeat to offer, nothing picked, or no answer: write no rule and leave both sections as they are." Then "Write each picked rule to its home:" with the three bullets unchanged and no pointer to /learn. Then "Replace the "none" under **Applied** with each picked rule for the first two homes and where it went, and the one under **Parking lot** with each picked skill fix; a section without any keeps its "none"." That sentence replaces "Fill **Applied** with each picked rule and where it went, or "none"."; the closing one after it ("End with the report's path…") stays.
  - Phase 4's `<!-- runs: … -->` comment: "one pick · output: the picked rules written, Applied and Parking lot filled".

- [ ] **Step 2: Edit `audit-template.md`.** The body under Applied and under Parking lot is the plain word `none`, with no placeholder.

- [ ] **Step 3: Edit `docs/components/flows.md`,** section /audit-prompts:
  - The typed-prompt paragraph names other agents' messages and T3 Code's own notices (a child's report, a pull request update) among what drops first, and says work after another agent's, a peer's or a script's message isn't credited, while work after a background task's report or one of those notices "still counts for the typed prompt before it".
  - The two sentences "The bash-mode and local-command error and caveat shapes were added …" and "The rule was measured on 90 days …" go. "What was measured" replaces them: on 2026-12-24, on one machine, 640 transcripts with 14,309 `user` records (T3 Code, print mode and one terminal session, builds up to 2.1.353) were grouped by origin, entry point and first tag. The caveat's shape was measured there (35 records, all `isMeta`); bash mode (T3 Code has none) and the local-command error were not, their shapes come from known records, and fixture `c22` is a guard without `isMeta`.
  - The paragraph on agent-started threads becomes: 16 messages from another agent, none with a field that differs from a typed prompt, all with the same first line, which is what the script goes by. Other hosts' agent messages were not measured, so `criteria.md` still tells the judge to leave out a first prompt that reads as a brief.
  - Say that T3 Code 0.1.14 was installed on the day of the measurement (flow.md, **Grounding**); the transcripts can hold texts of older versions. Add that its three texts are matched word for word at their start: when T3 Code rewords one, those messages count as typed again and no test fails.
  - The masking clause becomes "masked by named shapes, and in sentences like "the password is …" by how the word looks".
  - The fixtures sentence: captured records from three kinds of build, cut to the fields the script reads and a few it doesn't (such as `promptSource` and `rowSource`), except `c19` to `c22`, which are invented from known record shapes; text, ids and paths are invented in all of them, as the page says today.
  - Delete "Known gap: `/audit-prompts` counts a supervisor's messages to its workers as typed prompts."
  - Under **Trying a conductor**, the example in brackets becomes "(a gate's line) stays pending; /audit-prompts' report already says "none" under **Applied** and **Parking lot**".

- [ ] **Step 4: Edit `GLOSSARY.md`.**
  - **Uncovered mutant**: "including, for StrykerJS, code the tests reach only by starting it as a separate process".
  - **Conductor**: "an audit file for /review-code, a report for /audit-prompts" in place of "an audit file for the first two".
  - **Session (Claude Code)**: "/audit-prompts counts only the files that hold a **Typed prompt** in its window that no earlier file held."
  - **Question line**: "(Problem, Your call, Approval or Wrap-up)".
  - **Run** (web-mcp) _Avoid_: "session (a browser, **Session (web-mcp)**, or a conversation, **Session (Claude Code)**)".
  - **Search profile** _Avoid_: "session (alone: **Session (web-mcp)** or **Session (Claude Code)**), user profile".
  - New, after **Session (Claude Code)**: **Prompt extract**: "The file /audit-prompts' script writes for its judge: the **Typed prompts** of one project in a window of days, each with what followed it, secrets masked." _Avoid_: transcript (the file it is made from), prompt list. **Findings (audit-prompts)**: "What /audit-prompts' judge writes about a **Prompt extract**: habits, rewrites and repeats, each citing prompts by id, without quotes or counts." _Avoid_: report (what the user reads), findings (alone, where a review's are meant).

- [ ] **Step 5: Check each edit** with `has <file> '<phrase>'`, in single quotes, since some phrases hold `"` or a backtick (the one with an apostrophe in double quotes):

| file                              | phrase                                                              | today | after |
| --------------------------------- | ------------------------------------------------------------------- | ----- | ----- |
| `$A/SKILL.md`                     | `Any exit but 0: say its output and stop, with no report.`          | 0     | 2     |
| `$A/SKILL.md`                     | `Any other exit`                                                    | 2     | 0     |
| `$A/SKILL.md`                     | `Exit 2 or 3: say`                                                  | 1     | 0     |
| `$A/SKILL.md`                     | `Exit 2: say`                                                       | 1     | 0     |
| `$A/SKILL.md`                     | `Offer each repeated instruction`                                   | 1     | 0     |
| `$A/SKILL.md`                     | `fill **Applied** and **Parking lot** with "none"`                  | 1     | 0     |
| `$A/SKILL.md`                     | `Fill **Applied** with each picked rule`                            | 1     | 0     |
| `$A/SKILL.md`                     | `Applied and Parking lot filled`                                    | 0     | 1     |
| `$A/SKILL.md`                     | `one line per written rule`                                         | 1     | 1     |
| `$A/SKILL.md`                     | `/learn`                                                            | 3     | 0     |
| `$A/SKILL.md`                     | `several choices allowed, at most four rules per question`          | 1     | 1     |
| `$A/SKILL.md`                     | `Offer each instruction under`                                      | 0     | 1     |
| `$A/SKILL.md`                     | `Leave the "none" under **Applied**`                                | 0     | 1     |
| `$A/SKILL.md`                     | `leave both sections as they are`                                   | 0     | 1     |
| `$A/SKILL.md`                     | `keeps its "none"`                                                  | 0     | 1     |
| `$A/references/audit-template.md` | `## Applied none ## Parking lot none ## Not checked`                | 0     | 1     |
| `docs/components/flows.md`        | `90 days`                                                           | 1     | 0     |
| `docs/components/flows.md`        | `assumed, not measured`                                             | 1     | 0     |
| `docs/components/flows.md`        | `error and caveat shapes were added`                                | 1     | 0     |
| `docs/components/flows.md`        | `was measured there`                                                | 0     | 1     |
| `docs/components/flows.md`        | `all with the same first line`                                      | 0     | 1     |
| `docs/components/flows.md`        | ``Known gap: `/audit-prompts` ``                                    | 1     | 0     |
| `docs/components/flows.md`        | `14,309`                                                            | 0     | 1     |
| `docs/components/flows.md`        | `0.1.14, a Fable`                                                   | 1     | 1     |
| `docs/components/flows.md`        | `T3 Code 0.1.14`                                                    | 0     | 1     |
| `docs/components/flows.md`        | `by how the word looks`                                             | 0     | 1     |
| `docs/components/flows.md`        | `still counts for the typed prompt before it`                       | 0     | 1     |
| `docs/components/flows.md`        | `matched word for word`                                             | 0     | 1     |
| `docs/components/flows.md`        | `a pull request update`                                             | 0     | 1     |
| `docs/components/flows.md`        | `Other hosts' agent messages were not measured`                     | 0     | 1     |
| `docs/components/flows.md`        | `report already says "none"`                                        | 0     | 1     |
| `docs/components/flows.md`        | `bash mode (T3 Code has none) and the local-command error were not` | 0     | 1     |
| `docs/components/flows.md`        | `are invented from known record shapes`                             | 0     | 1     |
| `docs/components/flows.md`        | `an **Applied** section`                                            | 1     | 0     |
| `GLOSSARY.md`                     | `for StrykerJS, code the tests reach`                               | 0     | 1     |
| `GLOSSARY.md`                     | `a report for /audit-prompts`                                       | 0     | 1     |
| `GLOSSARY.md`                     | `that no earlier file held`                                         | 0     | 1     |
| `GLOSSARY.md`                     | `(Problem, Your call, Approval or Wrap-up)`                         | 0     | 1     |
| `GLOSSARY.md`                     | `that word belongs to the browser`                                  | 1     | 0     |
| `GLOSSARY.md`                     | `session (one browser)`                                             | 1     | 0     |
| `GLOSSARY.md`                     | `**Prompt extract**: The file`                                      | 0     | 1     |
| `GLOSSARY.md`                     | `**Findings (audit-prompts)**:`                                     | 0     | 1     |
| `GLOSSARY.md`                     | `or a conversation, **Session (Claude Code)**`                      | 0     | 1     |
| `GLOSSARY.md`                     | `session (alone: **Session (web-mcp)**`                             | 0     | 1     |
| `GLOSSARY.md`                     | `transcript (the file it is made from)`                             | 0     | 1     |
| `GLOSSARY.md`                     | `report (what the user reads)`                                      | 0     | 1     |
| `docs/components/flows.md`        | `masked by named shapes before`                                     | 1     | 0     |
| `docs/components/flows.md`        | `held 17 sessions and 40 typed prompts`                             | 1     | 0     |
| `docs/components/flows.md`        | `no field was found that marks one`                                 | 1     | 0     |
| `docs/components/flows.md`        | `agent-started thread would settle it`                              | 1     | 0     |
| `docs/components/flows.md`        | `reads and with invented text`                                      | 1     | 0     |
| `GLOSSARY.md`                     | `counts sessions by those files`                                    | 1     | 0     |
| `GLOSSARY.md`                     | `an audit file for the first two`                                   | 1     | 0     |

Then `npm run build:harnesses` and read `.claude-plugin/flows/skills/audit-prompts/SKILL.md`: each phase reads in order. `git diff | sha256sum` is the same before and after `node scripts/flows-uses.mjs`. `nix develop -c npm test` passes. `nix shell nixpkgs#pipx -c npm run scan-skills` exits 0.

- [ ] **Step 6: Commit** the four files: `docs(flows): bring /audit-prompts' text, glossary entries and component page up to date`.

- [ ] **Step 7: Count over this machine's transcripts** (goal G1; counts only, no prompt text). Save this outside the repository and run `node <file> "$PWD/plugins/flows/skills/audit-prompts/scripts/prompts.mjs"`:

```js
import { readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const { isTypedPrompt, recordText } = await import(pathToFileURL(process.argv[2]));
const base = join(homedir(), '.claude', 'projects');
const marks = {
  agent: /^\[T3 Code: /,
  child: /^Delegated task node:/,
  pullRequest: /^Update on pull request #\d+ \(\S+\), which T3 Code/,
};
const n = { typed: 0, agent: 0, child: 0, pullRequest: 0 };
for (const folder of readdirSync(base))
  for (const file of readdirSync(join(base, folder)).filter((name) => name.endsWith('.jsonl')))
    for (const line of readFileSync(join(base, folder, file), 'utf8').split('\n')) {
      let record;
      try {
        record = JSON.parse(line);
      } catch {
        continue;
      }
      if (!record || !isTypedPrompt(record)) continue;
      n.typed++;
      for (const mark in marks) if (marks[mark].test(recordText(record))) n[mark]++;
    }
console.log(n);
```

Expected: `agent`, `child` and `pullRequest` are 0 and `typed` is over 800. The script before Task 1 gives more than 0 for all three (915 typed, 16, 43 and 22 on 2026-12-24 at one moment; the numbers grow while agents work on this machine, so compare with 0, not with them).

- [ ] **Step 8: Try the whole command** once in print mode, as **Trying a conductor** in `docs/components/flows.md` says: `/flows:audit-prompts 30` on this project. Expected: a report in `docs/audits/` whose Applied and Parking lot say "none", one judge agent in the stream, and `sha256sum AGENTS.md CLAUDE.md` the same before and after. Delete the report: it quotes the user's prompts.
