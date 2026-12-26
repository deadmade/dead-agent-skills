// Measured 2026-12-24 on one machine: a message another T3 Code agent sent has the same fields as a typed prompt; only its first line marks it. c19 to c22 are invented from known record shapes; c24 has the measured shape of c22's caveat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isTypedPrompt, recordText, maskSecrets, sessionPrompts, inProject, main } from '../scripts/prompts.mjs';

// The PEM label is joined at run time, so the test file holds no key-shaped literal.
const KEY = ['RSA', 'PRIVATE', 'KEY'].join(' ');
const readable = (text) => assert.equal(maskSecrets(text), text);
const load = (name) =>
  readFileSync(fileURLToPath(new URL(`./fixtures/${name}.jsonl`, import.meta.url)), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
const current = load('current');
const rec = (uuid) => current.find((r) => r.uuid === uuid);
const AGENT = rec('c23').message.content;
const t3 = { entrypoint: 't3-code', turnOrigin: 'sdk' };
const user = (content, extra = {}) => ({
  type: 'user',
  entrypoint: 'cli',
  message: { role: 'user', content },
  ...extra,
});

const work = (text, extra = {}) => ({
  type: 'assistant',
  message: {
    role: 'assistant',
    content: [
      { type: 'text', text },
      { type: 'tool_use', id: 't', name: 'Read' },
    ],
  },
  ...extra,
});

test('human and T3 Code prompts are typed', () => {
  assert.equal(isTypedPrompt(rec('c01')), true);
  assert.equal(isTypedPrompt(rec('c05')), true);
  assert.equal(isTypedPrompt(user([{ type: 'text', text: 'Fix it.' }])), true);
});

test('sdk-py, meta, tool results, notifications, peer, system reminders, compact summaries and bash mode are not typed', () => {
  for (const id of [
    'c08',
    'c09',
    'c03',
    'c10',
    'c11',
    'c18',
    'c12',
    'c13',
    'c07',
    'c19',
    'c20',
    'c21',
    'c22',
    'c23',
    'c24',
  ]) {
    assert.equal(isTypedPrompt(rec(id)), false, id);
  }
  assert.equal(isTypedPrompt(user([{ type: 'tool_result' }, { type: 'text', text: 'the result' }])), false);
});

test('named built-in commands are dropped with or without arguments', () => {
  assert.equal(isTypedPrompt(rec('c14')), false);
  assert.equal(isTypedPrompt(rec('c15')), false);
});

test('a plugin command keeps its name and arguments', () => {
  assert.equal(isTypedPrompt(rec('c17')), true);
  assert.equal(recordText(rec('c17')), '/flows:design-feature add a retry to the uploader');
});

test('a command outside the built-in list keeps its arguments', () => {
  assert.equal(isTypedPrompt(rec('c16')), true);
  assert.equal(recordText(rec('c16')), '/code-review high');
});

test("a legacy file's prompts are typed", () => {
  assert.equal(sessionPrompts(load('legacy')).length, 2);
});

test('a file that tags only notifications keeps its prompts', () => {
  assert.equal(sessionPrompts(load('mixed')).length, 2);
});

test('an interruption marks the prompt before it', () => {
  const prompts = sessionPrompts(current);
  assert.equal(prompts.find((p) => p.uuid === 'c05').interrupted, true);
  assert.equal(prompts.find((p) => p.uuid === 'c01').interrupted, false);
  assert.equal(
    prompts.some((p) => p.text.startsWith('[Request interrupted')),
    false,
  );
});

test('nextPrompt, reply and toolCalls follow the prompt', () => {
  const [first, second] = sessionPrompts(current);
  assert.equal(first.uuid, 'c01');
  assert.equal(first.text, 'Rename the helper to loadConfig.');
  assert.equal(first.at, '2026-01-10T09:00:00.000Z');
  assert.equal(first.nextPrompt, 'Now add a test for it.');
  assert.equal(first.reply, 'I will rename it.');
  assert.equal(first.toolCalls, 1);
  assert.equal(second.nextPrompt, '/code-review high');
  assert.equal(second.reply, 'Adding the test.');
  assert.equal(second.toolCalls, 1);
});

test("a subagent's records add no prompt, reply or tool call", () => {
  const prompts = sessionPrompts([
    user('Fix the parser.'),
    user('Search the parser tests.', { isSidechain: true }),
    work('Found three tests.', { isSidechain: true }),
    work('Fixing it.'),
  ]);
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].reply, 'Fixing it.');
  assert.equal(prompts[0].toolCalls, 1);
});

test("another agent's message and T3 Code's own notices are not typed", () => {
  for (const text of [
    AGENT,
    `\n${AGENT}`,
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
  const listNotice = user([{ type: 'text', text: 'Skill text.' }], { isMeta: true });
  assert.equal(sessionPrompts([user('Fix it.'), listNotice, work('\n'), work('Done.')])[0].reply, 'Done.');
});
test('an interruption in another letter case still marks the prompt', () => {
  assert.equal(sessionPrompts([user('Fix it.'), user('\n[REQUEST INTERRUPTED BY USER]')])[0].interrupted, true);
  assert.equal(sessionPrompts([user('Fix it.'), work('[Request interrupted by user] it says.')])[0].interrupted, false);
});

test('a ghp token is masked', () => {
  const token = 'ghp_' + 'a'.repeat(36);
  assert.equal(maskSecrets(`use ${token} now`), 'use [masked] now');
});

test('a secret in command arguments is masked', () => {
  const token = 'ghp_' + 'b'.repeat(36);
  const record = user(`<command-name>/flows:fix</command-name>\n<command-args>login with ${token}</command-args>`);
  const [prompt] = sessionPrompts([record]);
  assert.equal(prompt.text, '/flows:fix login with [masked]');
});

test('a Password= assignment is masked', () => {
  assert.equal(maskSecrets('Password=hunter2 and more'), 'Password=[masked] and more');
});

test('a JSON password is masked', () => {
  assert.equal(maskSecrets('{"password": "x1", "user": "dev"}'), '{"password": [masked], "user": "dev"}');
});

test('a prefix-less PAT assignment is masked', () => {
  const out = maskSecrets('ADO_PAT=' + 'q'.repeat(52));
  assert.equal(out, 'ADO_PAT=[masked]');
});

test('a long hyphen-joined run is masked quickly', () => {
  for (const text of [
    'a-'.repeat(50_000),
    'token is '.repeat(12_000),
    'pat '.repeat(25_000),
    'token is ' + 'a'.repeat(100_000),
    'bearer ' + 'A\u0301-'.repeat(30_000) + '1',
    'token:' + '\n'.repeat(100_000),
    'bearer '.repeat(30_000),
    'token: "' + 'token="'.repeat(30_000),
    'token:' + ' '.repeat(100_000) + 'bearer x',
    'token: bearer '.repeat(10_000),
  ]) {
    const began = performance.now();
    maskSecrets(text);
    assert.ok(performance.now() - began < 500, `took ${Math.round(performance.now() - began)} ms`);
  }
  assert.equal(maskSecrets('ADO_PAT=' + 'q'.repeat(52)), 'ADO_PAT=[masked]');
});

test('URL userinfo is masked', () => {
  assert.equal(
    maskSecrets('clone https://dev:s3cret@example.test/repo.git'),
    'clone https://[masked]@example.test/repo.git',
  );
});

test('Basic auth is masked', () => {
  assert.equal(maskSecrets('Authorization: Basic ' + 'dXNlcjpwYXNz'), 'Authorization: [masked]');
});

test('a PEM block is masked', () => {
  const pem = `-----BEGIN ${KEY}-----\nMIIB\nabc\n-----END ${KEY}-----`;
  assert.equal(maskSecrets(`key:\n${pem}\ndone`), 'key:\n[masked]\ndone');
});

test('paths, SHAs and task names are not masked', () => {
  const text = 'see plugins/flows/skills/diagrams/SKILL.md at ' + 'a1b2c3d4e5'.repeat(4) + ' and task-3-brief.md';
  assert.equal(maskSecrets(text), text);
});

test('a long prompt is cut at 2000 characters, its next prompt at 200 and its reply at 300', () => {
  const reply = {
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text: 'y'.repeat(400) }] },
  };
  const [prompt] = sessionPrompts([user('x'.repeat(2500)), reply, user('z'.repeat(250))]);
  assert.equal(prompt.text.length, 2000);
  assert.equal(prompt.cut, true);
  assert.equal(prompt.nextPrompt.length, 200);
  assert.equal(prompt.reply.length, 300);
  const [short] = sessionPrompts([user('short')]);
  assert.equal(short.cut, false);
});

test('a session of notifications yields no prompt', () => {
  const records = [rec('c10'), rec('c11'), rec('c13'), rec('c18')];
  assert.deepEqual(sessionPrompts(records), []);
});

test('the word Basic in prose is not masked', () => {
  assert.equal(maskSecrets('Basic authentication is used'), 'Basic authentication is used');
});

test('a lowercase bearer token is masked', () => {
  const token = 'abcDEF' + '1'.repeat(20);
  assert.equal(maskSecrets(`authorization: bearer ${token}`), 'authorization: [masked]');
});

test('a PEM block cut off before its END line is masked', () => {
  const pem = `-----BEGIN ${KEY}-----\nMIIB` + 'c'.repeat(20) + '\nand then this';
  assert.equal(maskSecrets(`key:\n${pem}`), 'key:\n[masked]');
});

test('GitLab, GitHub OAuth and npm tokens are masked', () => {
  for (const [prefix, n] of [
    ['glpat-', 20],
    ['gho_', 36],
    ['npm_', 36],
  ])
    assert.equal(maskSecrets(`use ${prefix + 'a'.repeat(n)} now`), 'use [masked] now');
  assert.equal(maskSecrets(`use ${'glpat-' + 'aB3_x-'.repeat(4)} now`), 'use [masked] now');
});

test('account, access key and long client_secret assignments are masked', () => {
  assert.equal(maskSecrets('AccountKey=' + 'q'.repeat(40) + ';x'), 'AccountKey=[masked];x');
  assert.equal(maskSecrets('AWS_SECRET_ACCESS_KEY=' + 'q'.repeat(40)), 'AWS_SECRET_ACCESS_KEY=[masked]');
  for (const name of ['accesskey', 'access-key', 'access_key', 'accountkey', 'account-key', 'account_key'])
    assert.equal(maskSecrets(`${name}=q1`), `${name}=[masked]`);
  assert.equal(
    maskSecrets('AZURE_KEYVAULT_PRODUCTION_WEBAPP_OAUTH_CLIENT_SECRET=hunter2'),
    'AZURE_KEYVAULT_PRODUCTION_WEBAPP_OAUTH_CLIENT_SECRET=[masked]',
  );
  readable('primary key = id');
});

test('a secret after a name without a value of its own is masked', () => {
  for (const [text, masked] of [
    ['accessKey:\nsecret: "hunter2x"', 'accessKey:\n[masked] [masked]'],
    ['AWS_ACCESS_KEY=\nAWS_SECRET_ACCESS_KEY=hunter2x', 'AWS_ACCESS_KEY=\n[masked]'],
    ['accessKey: secret: "hunter2x"', 'accessKey: [masked] [masked]'],
    ['accessKey: {secret: "hunter2x"}', 'accessKey: [masked] [masked]}'],
    ['accessKey:\n#AWS_SECRET="hunter2x"', 'accessKey:\n[masked][masked]'],
    ['accessKey:\ndb.password: hunter2x', 'accessKey:\n[masked] [masked]'],
    ['accessKey:\n$env:PASSWORD="hunter2x"', 'accessKey:\n[masked][masked]'],
    ['api_key:\ntoken:\nspring.datasource.password: hunter2x', 'api_key:\n[masked]\n[masked] [masked]'],
    ['secret =\n  hunter2secret=', 'secret =\n  [masked]'],
    ['echo "accessKey: "; PASSWORD="hunter2x"', 'echo "accessKey: "; PASSWORD=[masked]'],
    [
      'URL="https://h.test/?access_key="; export PASSWORD="hunter2x"',
      'URL="https://h.test/?access_key="; export PASSWORD=[masked]',
    ],
    ['accessKey: "password: "hunter2x"', 'accessKey: "password: [masked]'],
    ['echo "db password": "; PASSWORD="hunter2x"', 'echo "db password": "; PASSWORD=[masked]'],
    ['password: "abcTOKEN="', 'password: [masked]'],
    ['password="hunter2x="', 'password=[masked]'],
    ["echo 'AccountKey='; export TOKEN='hunter2x'", "echo 'AccountKey='; export TOKEN=[masked]"],
  ])
    assert.equal(maskSecrets(text), masked);
  readable('"@inquirer/password": "^5.3.2"');
});

test('the word after Bearer is masked behind a name whose value is hidden', () => {
  for (const [text, masked] of [
    ['token: Bearer mysecrettoken', 'token: [masked]'],
    ['token: Bearer "mysecrettoken"', 'token: [masked]'],
    // A known limit: only the word up to the next space is hidden, because the quote after Bearer may be a closing one.
    ['token: Bearer "my secret words"', 'token: [masked] secret words"'],
    ['password: bearer JWT-based', 'password: [masked]'],
    ['token: Bearer password: hunter2x', 'token: [masked] password: [masked]'],
    ['token: `Bearer mysecrettoken`', 'token: [masked]'],
    ['token: (Bearer mysecrettoken)', 'token: [masked]'],
    ['token: "Bearer mysecrettoken', 'token: "[masked]'],
    ['token := "Bearer mysecrettoken"', 'token :[masked] "[masked]'],
    ["token => 'Bearer mysecrettoken'", "token =[masked] '[masked]"],
    ['const token: string = "Bearer mysecrettoken"', 'const token: [masked] = "[masked]'],
    ['**token**: Bearer mysecrettoken', '**token**: [masked]'],
    ['{"token":"Bearer mysecrettoken","password":"hunter2x"}', '{"token":"[masked]'],
    ['token: |\n  Bearer mysecrettoken', 'token: [masked]\n  [masked]'],
    ['token: >-\n  Bearer mysecrettoken', 'token: [masked]\n  [masked]'],
    ['token: Bearer "password": hunter2x', 'token: [masked] "password": [masked]'],
  ])
    assert.equal(maskSecrets(text), masked);
  // A comma, a semicolon or a line break after the value ends what belongs to the name.
  for (const mark of [',', ';', '\n'])
    assert.equal(
      maskSecrets(`token: x${mark} the bearer of bad news`),
      `token: [masked]${mark} the bearer of bad news`,
    );
  readable('Authorization: Bearer mysecrettoken');
  readable('the token is new: a bearer token helps');
});

test('code that holds "Bearer " as a string of its own keeps hiding the secret behind it', () => {
  for (const text of [
    'token := "Bearer " + jwt\nbody := map[string]string{"password": "hunter2x"}',
    'const token: string = "Bearer " + jwt;\nconst body = {"password": "hunter2x"};',
    "token = auth.removeprefix('Bearer ')\nuser = {'password': 'hunter2x'}",
    "const token = header?.split('Bearer ')[1];\nconst user = {'password': 'hunter2x'};",
    'const token = jwt.startsWith("Bearer ") ? jwt.slice(7) : jwt;\nfetch(url, {body: JSON.stringify({"password": "hunter2x"})})',
    'Token: use the "Bearer " prefix and send {"password": "hunter2x"}',
    '{"access_key": "Bearer " + tok, "password": "hunter2x"}',
  ])
    assert.doesNotMatch(maskSecrets(text), /hunter2x/, text);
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
  // a symbol only before the first letter or only after the last one is no password, though no plain word either
  for (const word of ['$word', '$$word', 'word$', 'word$$']) readable(`the password is ${word}`);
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
  // a single quote, repeated opening marks, a capital with two accents, every closing mark
  for (const word of [`'word'`, '("word")', 'U\u0308\u0301ber']) readable(`bearer ${word}`);
  for (const mark of [...',;:!?…、，；：！？']) readable(`bearer word${mark}`);
  readable('Bearer Q' + 'q'.repeat(20)); // D16: one capital, then lower case
  assert.equal(maskSecrets('bearer GitHub-hosted'), '[masked]');
  assert.equal(maskSecrets('bearer a--b'), '[masked]');
  assert.equal(maskSecrets('Bearer `hunter2`'), '[masked]');
  assert.equal(maskSecrets('Bearer <abc123>'), '[masked]');
  // an asterisk is no quote
  assert.equal(maskSecrets('bearer **word**'), '[masked]');
  assert.equal(maskSecrets('bearer **word'), '[masked]');
  assert.equal(maskSecrets('bearer word**'), '[masked]');
  readable('Bearer ' + 'q'.repeat(30)); // D16: a one-case word stays readable, however long
  assert.equal(maskSecrets('Bearer ' + 'q'.repeat(20) + '=='), '[masked]');
  assert.equal(maskSecrets('bearer aB' + 'cD'.repeat(9)), '[masked]');
});

test('a public key block stays readable', () => {
  for (const label of [['PUBLIC', 'KEY'].join(' '), ['RSA', 'PUBLIC', 'KEY'].join(' ')])
    readable(`-----BEGIN ${label}-----\nMIIB\n-----END ${label}-----\nfix this`);
});

test('a cut-off private key hides a public key block after it too', () => {
  for (const label of [['PUBLIC', 'KEY'].join(' '), ['RSA', 'PUBLIC', 'KEY'].join(' ')]) {
    const text = `-----BEGIN ${KEY}-----\nMIIB\n-----BEGIN ${label}-----\nMIIB\n-----END ${label}-----\nafter`;
    assert.equal(maskSecrets(text), '[masked]');
  }
});

const NOW = new Date('2026-03-01T12:00:00.000Z');
const DAY = 86_400_000;
const ago = (days, minutes = 0) => new Date(NOW.getTime() - days * DAY + minutes * 60_000).toISOString();
const folderName = (path) => path.replace(/[^A-Za-z0-9]/g, '-');

// A temporary home with a transcripts folder, a checkout named dead-claude-skills and a fake git.
function setup() {
  const tmp = mkdtempSync(join(tmpdir(), 'audit-prompts-'));
  const root = join(tmp, 'src', 'dead-claude-skills');
  const home = join(tmp, 'home');
  const projects = join(home, '.claude', 'projects');
  mkdirSync(projects, { recursive: true });
  const worktrees = [root];
  const lines = [];
  const io = {
    home,
    env: {},
    now: NOW,
    out: (line) => lines.push(line),
    git: (args) =>
      args[0] === 'rev-parse'
        ? join(root, '.git')
        : worktrees.map((path) => `worktree ${path}\nHEAD 0000\nbranch refs/heads/main\n`).join('\n'),
  };
  const out = join(tmp, 'prompt-extract.json');
  return {
    tmp,
    root,
    home,
    projects,
    worktrees,
    io,
    lines,
    out,
    // Writes one transcript as Claude Code names it: <projects>/<folder name of cwd>/<name>.jsonl.
    session(cwd, name, records, mtimeDaysAgo = 0) {
      const dir = join(projects, folderName(cwd));
      mkdirSync(dir, { recursive: true });
      const file = join(dir, `${name}.jsonl`);
      writeFileSync(file, records.map((r) => (typeof r === 'string' ? r : JSON.stringify(r))).join('\n') + '\n');
      const mtime = new Date(NOW.getTime() - mtimeDaysAgo * DAY);
      utimesSync(file, mtime, mtime);
      return file;
    },
    extract: async (days) => main(['extract', out, ...(days ? [String(days)] : [])], io),
    read: () => JSON.parse(readFileSync(out, 'utf8')),
  };
}

const typed = (uuid, text, timestamp, cwd) => ({
  type: 'user',
  uuid,
  timestamp,
  cwd,
  entrypoint: 'cli',
  message: { role: 'user', content: text },
});
const answer = (text, timestamp, cwd) => ({
  type: 'assistant',
  timestamp,
  cwd,
  message: {
    role: 'assistant',
    content: [
      { type: 'text', text },
      { type: 'tool_use', id: 't', name: 'Read', input: { file_path: 'x' } },
    ],
  },
});
// n typed prompts, each with a reply, starting `days` days before NOW.
const prompts = (prefix, cwd, days, n = 3) =>
  Array.from({ length: n }, (_, i) => [
    typed(`${prefix}${i + 1}`, `${prefix} prompt ${i + 1}`, ago(days, i * 10), cwd),
    answer(`${prefix} reply ${i + 1}`, ago(days, i * 10 + 1), cwd),
  ]).flat();

test("only this project's sessions are read", async () => {
  const t = setup();
  const other = join(t.tmp, 'src', 'other-app');
  // The first folder a session names decides: records before it have none, and a later one can be elsewhere.
  t.session(t.root, 'mine', [{ type: 'summary' }, ...prompts('m', t.root, 2), answer('moved', ago(1), other)]);
  t.session(other, 'theirs', prompts('o', other, 2));
  t.session(t.root, 'no-cwd', prompts('x', undefined, 2));
  assert.equal(await t.extract(), 0);
  const extract = t.read();
  assert.equal(extract.sessionCount, 1);
  assert.deepEqual(extract.skipped, []);
  assert.deepEqual(
    extract.prompts.map((p) => p.uuid),
    ['m1', 'm2', 'm3'],
  );
});

test("a removed worktree's sessions count", async () => {
  const t = setup();
  const removed = join(t.tmp, '.t3', 'worktrees', 'dead-claude-skills', 't3-x');
  t.session(removed, 'gone', prompts('g', removed, 2));
  assert.equal(await t.extract(), 0);
  assert.equal(t.read().prompts.length, 3);
});

test("a worktree outside the checkout's name is read", async () => {
  const t = setup();
  const elsewhere = join(t.tmp, 'scratch', 'wt1');
  t.worktrees.push(elsewhere);
  t.session(elsewhere, 'wt', prompts('w', elsewhere, 2));
  assert.equal(await t.extract(), 0);
  assert.equal(t.read().prompts.length, 3);
});

test('a sibling folder with a longer name is not this project', async () => {
  const t = setup();
  const sibling = join(t.tmp, 'src', 'dead-claude-skills-old');
  t.session(sibling, 'old', prompts('o', sibling, 2));
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  assert.equal(await t.extract(), 0);
  assert.deepEqual(
    t.read().prompts.map((p) => p.uuid),
    ['m1', 'm2', 'm3'],
  );
});

test('files older than the window are skipped unread', async () => {
  const t = setup();
  t.session(t.root, 'stale', prompts('s', t.root, 2), 31);
  t.session(t.root, 'fresh', prompts('f', t.root, 2));
  assert.equal(await t.extract(), 0);
  assert.deepEqual(
    t.read().prompts.map((p) => p.uuid),
    ['f1', 'f2', 'f3'],
  );
});

test("a recent file's records older than the window are dropped", async () => {
  const t = setup();
  t.session(t.root, 'long-running', [typed('old', 'old prompt', ago(40), t.root), ...prompts('r', t.root, 2)]);
  assert.equal(await t.extract(), 0);
  assert.deepEqual(
    t.read().prompts.map((p) => p.uuid),
    ['r1', 'r2', 'r3'],
  );
});

test('days changes the window', async () => {
  const t = setup();
  t.session(t.root, 'month-old', prompts('a', t.root, 40), 40);
  assert.equal(await t.extract(), 3);
  assert.equal(await t.extract(60), 0);
  assert.equal(t.read().prompts.length, 3);
  assert.equal(t.read().windowFrom, ago(60));
});

test('a partial last line is skipped', async () => {
  const t = setup();
  t.session(t.root, 'running', [...prompts('r', t.root, 2), '{"type":"user","uuid":"r4","message":{"con']);
  assert.equal(await t.extract(), 0);
  assert.equal(t.read().prompts.length, 3);
});

test('a line that is not an object or a null block is skipped, the rest is read', async () => {
  const t = setup();
  const nullBlocks = [
    { ...typed('n', 'x', ago(2, 5), t.root), message: { role: 'user', content: [null] } },
    { ...answer('x', ago(2, 6), t.root), message: { role: 'assistant', content: [null] } },
  ];
  t.session(t.root, 'odd', ['null', '42', ...nullBlocks, ...prompts('m', t.root, 2)]);
  assert.equal(await t.extract(), 0);
  const { prompts: kept, skipped } = t.read();
  assert.deepEqual(
    kept.map((prompt) => prompt.uuid),
    ['m1', 'm2', 'm3'],
  );
  assert.deepEqual(skipped, []);
  assert.equal(isTypedPrompt(user([null])), false);
});

test('schema-odd records do not stop the run', async () => {
  const t = setup();
  const textless = { ...answer('x', ago(2, 1), t.root), message: { role: 'assistant', content: [{ type: 'text' }] } };
  const numericEntry = { ...typed('e', 'from a numeric entrypoint', ago(2, 2), t.root), entrypoint: 7 };
  // A numeric timestamp on each session's first record reaches the sort by first timestamp.
  const first = { ...answer('x', ago(3), t.root), timestamp: 1 };
  t.session(t.root, 'odd', [first, typed('t', 'textless reply next', ago(2), t.root), textless, numericEntry]);
  t.session(t.root, 'mine', [{ ...answer('x', ago(3), t.root), timestamp: 2 }, ...prompts('m', t.root, 2)]);
  assert.equal(await t.extract(), 0);
  const { prompts: kept, skipped } = t.read();
  assert.deepEqual(skipped, []);
  assert.deepEqual(kept.map((prompt) => prompt.uuid).sort(), ['e', 'm1', 'm2', 'm3', 't']);
  assert.equal(kept.find((prompt) => prompt.uuid === 't').reply, '');
});

test('a window that is not a positive finite number of days exits 2', async () => {
  const t = setup();
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  assert.equal(await t.extract('Infinity'), 2);
  assert.equal(await t.extract('1e9'), 2);
  assert.equal(await t.extract('0'), 2);
  assert.equal(await t.extract('-1'), 2);
  assert.match(t.lines.at(-1), /^Usage/);
});

test("a tool result's toolUseResult is not kept", async () => {
  const t = setup();
  const [first, ...rest] = prompts('m', t.root, 2);
  const result = {
    type: 'user',
    uuid: 'r',
    timestamp: ago(2, 2),
    cwd: t.root,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'x'.repeat(100_000) }] },
    toolUseResult: { stdout: 'x'.repeat(100_000) },
  };
  t.session(t.root, 'mine', [first, result, ...rest]);
  // A getter counts reads of toolUseResult: copying the field into the kept record reads it.
  let reads = 0;
  const parse = JSON.parse;
  JSON.parse = (...args) => {
    const value = parse(...args);
    if (value?.toolUseResult) {
      Object.defineProperty(value, 'toolUseResult', { enumerable: true, get: () => (reads++, 'big') });
    }
    return value;
  };
  try {
    assert.equal(await t.extract(), 0);
  } finally {
    JSON.parse = parse;
  }
  assert.equal(reads, 0);
  assert.equal(t.read().prompts.length, 3);
});

test('an unreadable file is listed as skipped', async () => {
  const t = setup();
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  mkdirSync(join(t.projects, folderName(t.root), 'x.jsonl'));
  assert.equal(await t.extract(), 0);
  const { skipped, prompts: kept } = t.read();
  assert.equal(kept.length, 3);
  assert.equal(skipped.length, 1);
  assert.match(skipped[0].file, /x\.jsonl$/);
  assert.ok(skipped[0].reason);
});

test('a prompt copied into a resumed session counts once', async () => {
  const t = setup();
  const first = prompts('a', t.root, 5);
  t.session(t.root, 'b-original', first);
  // The resumed file sorts first by name; its first record is newer, so the original still keeps the copies.
  t.session(t.root, 'a-resumed', [
    answer('picking up', ago(1), t.root),
    ...first.map((r) => ({ ...r })),
    typed('n1', 'new prompt', ago(1, 5), t.root),
  ]);
  assert.equal(await t.extract(), 0);
  const extract = t.read();
  assert.equal(extract.prompts.length, 4);
  assert.deepEqual(
    extract.prompts.map((p) => `${p.session}:${p.uuid}`),
    ['b-original:a1', 'b-original:a2', 'b-original:a3', 'a-resumed:n1'],
  );
  assert.equal(extract.sessionCount, 2);
});

test('no transcripts folder exits 3, and CLAUDE_CONFIG_DIR names it', async () => {
  const t = setup();
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  t.io.home = join(t.tmp, 'empty-home');
  assert.equal(await t.extract(), 3);
  assert.equal(t.lines.length, 1);
  t.io.env.CLAUDE_CONFIG_DIR = join(t.home, '.claude');
  assert.equal(await t.extract(), 0);
});

test('no session in the window exits 3', async () => {
  const t = setup();
  t.session(t.root, 'stale', prompts('s', t.root, 50), 50);
  assert.equal(await t.extract(), 3);
  assert.equal(t.lines.length, 1);
});

test('fewer than 3 prompts exits 3', async () => {
  const t = setup();
  t.session(t.root, 'short', prompts('s', t.root, 2, 2));
  assert.equal(await t.extract(), 3);
  assert.equal(t.lines.length, 1);
});

test('outside a git repository exits 3', async () => {
  const t = setup();
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  t.io.git = () => {
    throw new Error('fatal: not a git repository');
  };
  assert.equal(await t.extract(), 3);
  assert.equal(t.lines.length, 1);
});

test('an unwritable output exits 2', async () => {
  const t = setup();
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  const file = join(t.tmp, 'a-file');
  writeFileSync(file, '');
  assert.equal(await main(['extract', join(file, 'out.json')], t.io), 2);
});

test('the extract gives ids, sessions, folders and both dates', async () => {
  const t = setup();
  const wt = join(t.tmp, '.t3', 'worktrees', 'dead-claude-skills', 't3-y');
  t.session(wt, 'newer', prompts('n', wt, 1, 1));
  t.session(t.root, 'older', prompts('o', t.root, 3));
  assert.equal(await t.extract(), 0);
  const extract = t.read();
  assert.equal(extract.project, t.root);
  assert.equal(extract.windowFrom, ago(30));
  assert.equal(extract.firstPromptAt, ago(3));
  assert.equal(extract.windowTo, NOW.toISOString());
  assert.equal(extract.sessionCount, 2);
  assert.deepEqual(extract.folders, [t.root, wt]);
  assert.deepEqual(extract.skipped, []);
  assert.deepEqual(
    extract.prompts.map((p) => `${p.id} ${p.session}`),
    ['s1p1 older', 's1p2 older', 's1p3 older', 's2p1 newer'],
  );
  assert.equal(extract.prompts[0].text, 'o prompt 1');
  assert.equal(extract.prompts[0].nextPrompt, 'o prompt 2');
  assert.equal(extract.prompts[0].reply, 'o reply 1');
  assert.equal(extract.prompts[0].toolCalls, 1);
  assert.match(t.lines.at(-1), /2 sessions, 4 prompts/);
});

test('a session without a counted prompt adds no folder', async () => {
  const t = setup();
  const old = join(t.tmp, '.t3', 'worktrees', 'dead-claude-skills', 't3-old');
  const copy = join(t.tmp, '.t3', 'worktrees', 'dead-claude-skills', 't3-copy');
  const mine = prompts('m', t.root, 2);
  t.session(t.root, 'mine', mine);
  t.session(old, 'old', [typed('o1', 'too old', ago(40), old)]);
  t.session(copy, 'copy', [answer('resumed', ago(1), copy), ...mine.map((r) => ({ ...r, cwd: copy }))]);
  assert.equal(await t.extract(), 0);
  assert.deepEqual(t.read().folders, [t.root]);
});

test('prompts without a uuid all count', async () => {
  const t = setup();
  t.session(
    t.root,
    'mine',
    [0, 1, 2].map((i) => typed(undefined, `prompt ${i}`, ago(2, i), t.root)),
  );
  assert.equal(await t.extract(), 0);
  assert.equal(t.read().prompts.length, 3);
});

test('sessions that start at the same moment are ordered by name', async () => {
  for (const [a, b] of [
    ['one', 'two'],
    ['two', 'one'],
  ]) {
    const t = setup();
    const dir = (name) => join(t.tmp, '.t3', 'worktrees', 'dead-claude-skills', name);
    t.session(dir(a), 'a', prompts('a', dir(a), 2));
    t.session(dir(b), 'b', prompts('b', dir(b), 2));
    assert.equal(await t.extract(), 0);
    assert.deepEqual([...new Set(t.read().prompts.map((p) => p.session))], ['a', 'b']);
  }
});

test('a session whose working folder is not text is skipped with a readable reason', async () => {
  const t = setup();
  t.session(t.root, 'mine', prompts('m', t.root, 2));
  t.session(t.root, 'odd', [{ type: 'user', timestamp: ago(2), cwd: 7 }]);
  assert.equal(await t.extract(), 0);
  const { skipped } = t.read();
  assert.equal(skipped.length, 1);
  assert.equal(skipped[0].reason, 'its working folder is not text');
});

test('the extract drops what the fixtures mark as not typed', async () => {
  const t = setup();
  const extra = [
    { isSidechain: true, uuid: 'x1' },
    { turnOrigin: 'peer', uuid: 'x2' },
    { origin: { kind: 'peer' }, uuid: 'x3' },
  ].map((mark) => ({ ...typed(mark.uuid, 'looks typed', '', t.root), ...mark }));
  const records = [...current, ...extra].map((r, i) => ({ ...r, cwd: t.root, timestamp: ago(2, i) }));
  t.session(t.root, 'fixture', records);
  assert.equal(await t.extract(), 0);
  assert.deepEqual(
    t.read().prompts.map((p) => p.uuid),
    ['c01', 'c05', 'c16', 'c17'],
  );
});

test('on Windows the project match ignores letter case', () => {
  const project = { root: 'c:/users/dev/repo', worktrees: [] };
  const platform = Object.getOwnPropertyDescriptor(process, 'platform');
  try {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    assert.equal(inProject('C:\\Users\\Dev\\repo\\src', project), true);
    assert.equal(inProject('D:\\Worktrees\\Repo\\t1', project), true);
    assert.equal(inProject('C:\\src', { root: 'C:/', worktrees: [] }), true);
    Object.defineProperty(process, 'platform', { value: 'linux' });
    assert.equal(inProject('C:\\Users\\Dev\\repo\\src', project), false);
  } finally {
    Object.defineProperty(process, 'platform', platform);
  }
});

// Runs cite over a hand-written extract and findings; returns the exit code and the Markdown written.
async function runCite(findings) {
  const t = setup();
  const p = (id, session, text, extra = {}) => ({ id, session, text, nextPrompt: null, reply: '', ...extra });
  writeFileSync(
    t.out,
    JSON.stringify({
      prompts: [
        p('s1p1', 'one', 'x'.repeat(2000), { reply: 'the reply', nextPrompt: 'the next prompt' }),
        p('s1p2', 'one', 'always run the tests first'),
        p('s2p1', 'two', 'run the tests\n\nfirst, as always'),
      ],
    }),
  );
  const findingsFile = join(t.tmp, 'findings.json');
  writeFileSync(findingsFile, typeof findings === 'string' ? findings : JSON.stringify(findings));
  const md = join(t.tmp, 'out.md');
  const code = await main(['cite', t.out, findingsFile, md], t.io);
  return { code, text: code === 0 ? readFileSync(md, 'utf8') : '' };
}
const section = (text, name) => text.split(`## ${name}`)[1].split('\n## ')[0];

test('cite quotes the cited field cut to 200 characters', async () => {
  const { code, text } = await runCite({
    habits: [],
    rewrites: [{ cite: 's1p1.text', rewrite: 'Say what you want.' }],
    repeats: [],
  });
  assert.equal(code, 0);
  assert.equal(
    section(text, 'Rewrites'),
    `\n\n### s1p1\n\n- \`s1p1.text\`: ${'x'.repeat(200)}\n\nRewrite:\n\n> Say what you want.\n`,
  );
});

test("cite counts a habit's prompts and a repeat's sessions", async () => {
  const { code, text } = await runCite({
    habits: [
      { habit: ' Vague\n\nasks ', cites: ['s1p1.nextPrompt', 's1p1.reply', 's1p2.text'], instead: 'Name the file.' },
    ],
    rewrites: [],
    repeats: [
      {
        instruction: 'Run the tests first',
        cites: ['s1p2.text', 's2p1.text'],
        home: 'AGENTS.md',
        inInstructions: false,
      },
    ],
  });
  assert.equal(code, 0);
  assert.equal(
    section(text, 'Habits'),
    [
      '\n\n### Vague asks (2 prompts)\n',
      '- `s1p1.nextPrompt`: the next prompt',
      '- `s1p1.reply`: the reply',
      '- `s1p2.text`: always run the tests first\n',
      'Instead: Name the file.\n',
    ].join('\n'),
  );
  assert.equal(
    section(text, 'Repeated instructions'),
    [
      '\n\n### Run the tests first (2 sessions)\n',
      '- `s1p2.text`: always run the tests first',
      '- `s2p1.text`: run the tests first, as always\n',
      "Home: AGENTS.md. Not in the project's instructions yet.\n",
    ].join('\n'),
  );
  assert.equal(section(text, 'Not checked'), '\n\nNone.\n');
});

test('cite moves an unknown id to Not checked', async () => {
  const { code, text } = await runCite({
    habits: [{ habit: 'Vague asks', cites: ['s1p2.text', 's9p9.text'], instead: 'Name the file.' }],
    rewrites: [{ cite: 's9p9.reply', rewrite: 'Say what you want.' }],
    repeats: [
      {
        instruction: 'Run the tests first',
        cites: ['s1p2.text', 's2p1.text', 's9p9.nextPrompt'],
        home: 'AGENTS.md',
        inInstructions: false,
      },
    ],
  });
  assert.equal(code, 0);
  assert.match(section(text, 'Habits'), /Vague asks \(1 prompt\)/);
  assert.ok(!section(text, 'Habits').includes('s9p9'));
  assert.equal(section(text, 'Rewrites'), '\n\nNone.\n');
  assert.equal(
    section(text, 'Not checked'),
    [
      '\n\n- `s9p9.text` (habit "Vague asks"): no such prompt or text in the extract.',
      '- `s9p9.reply` (rewrite): no such prompt or text in the extract.',
      '- `s9p9.nextPrompt` (repeat "Run the tests first"): no such prompt or text in the extract.\n',
    ].join('\n'),
  );
});

test('cite drops a habit whose cites name no prompt text', async () => {
  const { code, text } = await runCite({
    habits: [{ habit: 'Vague asks', cites: ['s9p9.text', 's1p2.session'], instead: 'Name the file.' }],
    rewrites: [],
    repeats: [],
  });
  assert.equal(code, 0);
  assert.ok(!section(text, 'Habits').includes('###'));
  assert.ok(section(text, 'Not checked').includes('s9p9.text'));
  assert.ok(section(text, 'Not checked').includes('s1p2.session'));
});

test('cite lists a habit without a usable citation under Not checked', async () => {
  for (const cites of [[], ['s9p9.text']]) {
    const { code, text } = await runCite({
      habits: [{ habit: 'Vague asks', cites, instead: 'Name the file.' }],
      rewrites: [],
      repeats: [],
    });
    assert.equal(code, 0);
    assert.equal(section(text, 'Habits'), '\n\nNone.\n');
    assert.ok(section(text, 'Not checked').includes('- Habit "Vague asks": no citation gives a prompt text.'));
  }
});

test('cite moves a citation that is not text to Not checked', async () => {
  const { code, text } = await runCite({
    habits: [{ habit: 'Vague asks', cites: [5], instead: 'Name the file.' }],
    rewrites: [],
    repeats: [],
  });
  assert.equal(code, 0);
  assert.ok(
    section(text, 'Not checked').includes('- `5` (habit "Vague asks"): no such prompt or text in the extract.'),
  );
});

test('cite refuses a citation with extra parts', async () => {
  const { code, text } = await runCite({
    habits: [{ habit: 'Vague asks', cites: ['s1p1.text', 's1p2.text.zzz'], instead: 'Name the file.' }],
    rewrites: [],
    repeats: [],
  });
  assert.equal(code, 0);
  assert.ok(section(text, 'Not checked').includes('s1p2.text.zzz'));
  assert.ok(!section(text, 'Habits').includes('s1p2.text'));
});

test('cite prints a citation given twice once', async () => {
  const { code, text } = await runCite({
    habits: [
      {
        habit: 'Vague asks',
        cites: ['s1p2.text', 's1p2.text', 's9p9.text', 's9p9.text'],
        instead: 'Name the file.',
      },
    ],
    rewrites: [],
    repeats: [],
  });
  assert.equal(code, 0);
  assert.equal(section(text, 'Habits').match(/s1p2\.text/g).length, 1);
  assert.equal(section(text, 'Not checked').match(/s9p9\.text/g).length, 1);
});

test('cite moves a repeat from one session to Not checked', async () => {
  const { code, text } = await runCite({
    habits: [],
    rewrites: [],
    repeats: [
      {
        instruction: 'Run the tests first',
        cites: ['s1p1.text', 's1p2.text'],
        home: 'AGENTS.md',
        inInstructions: true,
      },
    ],
  });
  assert.equal(code, 0);
  assert.equal(section(text, 'Repeated instructions'), '\n\nNone.\n');
  assert.ok(
    section(text, 'Not checked').includes('- Repeat "Run the tests first": cited from 1 session, fewer than two.'),
  );
});

const repeat = (inInstructions) => ({
  habits: [],
  rewrites: [],
  repeats: [
    { instruction: 'Run the tests first', cites: ['s1p2.text', 's2p1.text'], home: 'AGENTS.md', inInstructions },
  ],
});

test('cite says a repeat already in the instructions is not followed', async () => {
  const followed = /typed anyway in 2 sessions: the rule isn't being followed/;
  assert.match(section((await runCite(repeat(true))).text, 'Repeated instructions'), followed);
  const notYet = section((await runCite(repeat(false))).text, 'Repeated instructions');
  assert.doesNotMatch(notYet, followed);
  assert.ok(notYet.includes("Not in the project's instructions yet."));
});

test('cite sets aside a repeat that does not say whether it is written down', async () => {
  for (const inInstructions of ['true', 'false', undefined]) {
    const { code, text } = await runCite(repeat(inInstructions));
    assert.equal(code, 0);
    assert.equal(section(text, 'Repeated instructions'), '\n\nNone.\n');
    assert.ok(
      section(text, 'Not checked').includes(
        `- Repeat "Run the tests first": the judge didn't say whether the project's instructions already hold it.`,
      ),
    );
  }
});

test("cite keeps a rewrite's lines as a blockquote", async () => {
  const { code, text } = await runCite({
    habits: [],
    rewrites: [{ cite: 's1p2.text', rewrite: 'Run npm test in tools/.\n\n## Not checked\npassword=hunter2\n' }],
    repeats: [],
  });
  assert.equal(code, 0);
  assert.ok(text.includes('> Run npm test in tools/.\n>\n> ## Not checked\n> password=[masked]\n\n'));
  assert.equal(text.match(/^## Not checked/gm).length, 1);
});

test('cite with a malformed findings file exits 2', async () => {
  assert.equal((await runCite('{"habits": [')).code, 2);
});

test('cite with findings of the wrong shape exits 2', async () => {
  for (const findings of [
    {},
    { rewrites: [], repeats: [] },
    { habits: [], repeats: [] },
    { habits: [], rewrites: [] },
    { habits: [{ habit: 'Vague asks' }], rewrites: [], repeats: [] },
    { habits: [], rewrites: [], repeats: [{ instruction: 'Run the tests first', cites: 's1p1.text' }] },
    { habits: [], rewrites: [{ cite: 5 }], repeats: [] },
    { habits: [null], rewrites: [], repeats: [] },
    { habits: [], rewrites: [null], repeats: [] },
    null,
  ])
    assert.equal((await runCite(findings)).code, 2, JSON.stringify(findings));
});

test('cite with an extract that holds no prompts exits 2', async () => {
  const t = setup();
  const findingsFile = join(t.tmp, 'findings.json');
  writeFileSync(findingsFile, JSON.stringify({ habits: [], rewrites: [], repeats: [] }));
  assert.equal(await main(['cite', findingsFile, findingsFile, t.out], t.io), 2);
});

test('cite with an unwritable output exits 2', async () => {
  const t = setup();
  const file = join(t.tmp, 'both.json');
  writeFileSync(file, JSON.stringify({ prompts: [], habits: [], rewrites: [], repeats: [] }));
  assert.equal(await main(['cite', file, file, join(file, 'out.md')], t.io), 2);
});
