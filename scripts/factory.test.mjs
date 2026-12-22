import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { composeFlows } from '../tools/harness-compiler/src/flows/compose.ts';
import { TOKENS } from '../tools/harness-compiler/src/templates/hosts/claude-code.ts';

const ROOT = join(import.meta.dirname, '..');
const FLOWS = join(ROOT, 'plugins/flows');
const SKILL = 'skills/factory/SKILL.md';
const TABLE = 'skills/factory/references/stop-table.md';
const { files } = composeFlows(FLOWS, TOKENS);
const read = (file) => readFileSync(join(FLOWS, file), 'utf8');
const RUNS = ['research-feature', 'design-feature', 'implement', 'fix', 'refactor', 'upgrade'];
const KINDS = ['Your call', 'Approval', 'Problem', 'Wrap-up'];

for (const name of [...RUNS, 'review-code'])
  test(`/${name} opens its questions with the question line and knows whose answer passes`, () => {
    const text = files.get(`skills/${name}/SKILL.md`).replace(/\s+/g, ' ');
    for (const kind of KINDS) assert.ok(text.includes(`**${kind}**`), kind);
    for (const rule of [
      '· yes = ',
      'Only the user approves.',
      'Supervised: record',
      'An answer without a mark',
      'that line says `fixed` or `check`',
    ])
      assert.ok(text.includes(rule), rule);
  });

const rows = () =>
  read(TABLE)
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) => {
      const cells = line.split('|').slice(1, -1);
      return cells.map((cell) => cell.trim());
    });

test('every line of the starting stop table can be read one way only', () => {
  const stops = rows().map(([stop]) => stop);
  assert.deepEqual(
    stops.filter((stop, i) => stops.indexOf(stop) !== i),
    [],
  );
  for (const row of rows()) {
    const [stop, answer, rule] = row;
    assert.equal(row.length, 3, stop);
    assert.match(stop, /^[a-z-]+\/[a-z0-9-]+$/);
    assert.ok(['fixed', 'check', 'user'].includes(answer), stop);
    if (answer !== 'user') assert.ok(rule, `${stop} has no rule`);
  }
  for (const name of RUNS)
    assert.ok(
      stops.some((stop) => stop.startsWith(`${name}/`)),
      name,
    );
});

test('the starting stop table leaves these stops to the user', () => {
  const answers = Object.fromEntries(rows());
  for (const stop of [
    'design-feature/approach',
    'design-feature/gate-1',
    'research-feature/gate-1',
    'decide/skipped-check',
    'deviations/interface',
    'close/conflict',
    'factory/rules',
  ])
    assert.equal(answers[stop], 'user', stop);
});

test('/factory is started by the user and names what its workers rely on', () => {
  const source = read(SKILL);
  assert.match(source, /^disable-model-invocation: true$/m);
  assert.ok(source.split(/\r?\n/).includes('{{run-workers}}'));
  assert.ok(source.includes('](references/stop-table.md)'));
  const text = files.get(SKILL).replace(/\s+/g, ' ');
  for (const part of [
    ...RUNS.map((name) => `/${name}`),
    'docs/stop-table.md',
    'User:',
    'Supervisor (',
    'never merge',
    'never force-push',
    '"You decide" is no answer',
    'the absolute path of the stop table;',
    'or says anything but `fixed` or `check`',
    'the worker refused your answer to it',
    'Asked as:',
    '`now:` is `Waiting for you: /implement <slug>`',
    'delegate_task',
  ])
    assert.ok(text.includes(part), part);
});

test("flows' sources name no T3 Code tool", () => {
  for (const folder of ['skills', 'steps', 'references'])
    for (const file of readdirSync(join(FLOWS, folder), { recursive: true }))
      if (/\.(md|toml)$/.test(file))
        assert.doesNotMatch(
          read(join(folder, file)),
          /\bT3\b|\bt3_|delegate_task|pull_request_create/,
          `${folder}/${file}`,
        );
});
