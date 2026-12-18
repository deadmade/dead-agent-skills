// D18. Measured on this machine's transcripts: every T3 Code prompt has turnOrigin "sdk" and entrypoint "t3-code";
// promptSource and rowSource only vary with the build. No agent-started T3 Code thread was available to compare, so
// that such a thread cannot be told from a typed one is assumed, not measured. Follow-up: capture one agent-started
// thread and check its first prompt's fields; if one differs, drop that prompt in isTypedPrompt and add a test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isTypedPrompt, recordText, maskSecrets, sessionPrompts } from '../scripts/prompts.mjs';

const load = (name) =>
  readFileSync(fileURLToPath(new URL(`./fixtures/${name}.jsonl`, import.meta.url)), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
const current = load('current');
const rec = (uuid) => current.find((r) => r.uuid === uuid);
const user = (content, extra = {}) => ({
  type: 'user',
  entrypoint: 'cli',
  message: { role: 'user', content },
  ...extra,
});

test('human and T3 Code prompts are typed', () => {
  assert.equal(isTypedPrompt(rec('c01')), true);
  assert.equal(isTypedPrompt(rec('c05')), true);
});

test('sdk-py, meta, tool results, notifications, peer, system reminders and compact summaries are not typed', () => {
  for (const id of ['c08', 'c09', 'c03', 'c10', 'c11', 'c18', 'c12', 'c13', 'c07']) {
    assert.equal(isTypedPrompt(rec(id)), false, id);
  }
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
  const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIB\nabc\n-----END RSA PRIVATE KEY-----';
  assert.equal(maskSecrets(`key:\n${pem}\ndone`), 'key:\n[masked]\ndone');
});

test('paths, SHAs and task names are not masked', () => {
  const text = 'see plugins/flows/skills/diagrams/SKILL.md at ' + 'a1b2c3d4e5'.repeat(4) + ' and task-3-brief.md';
  assert.equal(maskSecrets(text), text);
});

test('a long prompt is cut at 2000 characters', () => {
  const [prompt] = sessionPrompts([user('x'.repeat(2500))]);
  assert.equal(prompt.text.length, 2000);
  assert.equal(prompt.cut, true);
  const [short] = sessionPrompts([user('short')]);
  assert.equal(short.cut, false);
});

test('a session of notifications yields no prompt', () => {
  const records = [rec('c10'), rec('c11'), rec('c13'), rec('c18')];
  assert.deepEqual(sessionPrompts(records), []);
});

test('the word Basic in prose is not masked', () => {
  assert.equal(maskSecrets('Basic usage of the tool'), 'Basic usage of the tool');
});
