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
const WORKER_COMMANDS = ['research-feature', 'design-feature', 'implement', 'fix', 'refactor', 'upgrade'];
const KINDS = ['Your call', 'Approval', 'Problem', 'Wrap-up'];

for (const name of [...WORKER_COMMANDS, 'review-code'])
  test(`/${name} opens its questions with the question line and knows whose answer passes`, () => {
    const text = files.get(`skills/${name}/SKILL.md`).replace(/\s+/g, ' ');
    for (const kind of KINDS) assert.ok(text.includes(`**${kind}**`), kind);
    for (const rule of [
      '· yes = ',
      'Only the user approves.',
      '`<flow-root>/references/supervised.md`',
      'or, in a supervised run, as `supervised.md` allows',
    ])
      assert.ok(text.includes(rule), rule);
  });

test("supervised.md holds the rules for a supervisor's answers", () => {
  const text = files.get('references/supervised.md').replace(/\s+/g, ' ');
  for (const rule of [
    'Supervised: batch record',
    'An answer without a mark',
    "never as the user's yes",
    'A gate the supervisor passed gets `, by the supervisor (<stop>, …)`',
    'that line says `fixed` or `check`',
    'as soon as flow.md exists',
    'once for each such answer',
    'a yes marked `Supervisor` does not count',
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
  for (const name of WORKER_COMMANDS)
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
    'factory/overlap',
    'execute/irreversible-or-security',
    'upgrade/gate-1',
    'implement/missing-method',
  ])
    assert.equal(answers[stop], 'user', stop);
});

test('the starting stop table holds the approved rules', () => {
  const rules = Object.fromEntries(rows().map(([stop, , rule]) => [stop, rule]));
  assert.equal(
    rules['implement/gate-1'],
    "the ticket or plan is the one the user named, unchanged or changed only as the user's own answers say, and its files fit it; a plan's method is subagent-driven",
  );
  assert.equal(
    rules['design-feature/findings'],
    'the finding corrects a fact about the code, or the worker wants to leave it out and its reason holds in the code; either way what users get stays the same',
  );
  assert.equal(
    rules['review-code/findings'],
    "fix each finding you can confirm in the code, except one marked `Older than the change:`; the rest go into the pull request; a finding whose fix changes a text the user approved is the user's",
  );
});

test('/factory is started by the user and names what its workers rely on', () => {
  const source = read(SKILL);
  assert.match(source, /^disable-model-invocation: true$/m);
  assert.ok(source.split(/\r?\n/).includes('{{run-workers}}'));
  assert.ok(source.includes('](references/stop-table.md)'));
  const text = files.get(SKILL).replace(/\s+/g, ' ');
  for (const part of [
    ...WORKER_COMMANDS.map((name) => `| \`/${name}\``),
    "holds only this task's commits",
    'The body ends with `## Answers`',
    'then update its title and body',
    "this checkout's table path",
    'ends without a merge',
    'already partly built',
    '`git merge-base origin/<default branch> HEAD`',
    '--path-format=absolute',
    '..refs/heads/<branch>`',
    'git push -u origin refs/heads/<branch>:refs/heads/<branch>',
    '--title "$(cat <title file>)"',
    'respond once, when all of them have an answer',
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
    'ended <date>: <how>',
    'pull request open',
    "the report's absolute path, its branch and its commit",
    "or that it isn't committed",
    'ask the user once whether it ended',
    'not ended, asked <date>',
    "at `phase: done` but that **Finish** hasn't handled goes to **Finish**",
    'reopened <date>: <why>',
    "A task with a `reopened` line isn't ended: go on with that work.",
    'each with its own mark',
  ])
    assert.ok(text.includes(part), part);
});

test("flows' sources name no T3 Code tool", () => {
  for (const folder of ['skills', 'steps', 'references'])
    for (const file of readdirSync(join(FLOWS, folder), { recursive: true }))
      if (/\.(md|toml)$/.test(file))
        assert.doesNotMatch(
          read(join(folder, file)),
          /\bT3\b|\bt3_|delegate_task|task_cancel|task_status|(?:watch_)?pull_request(?:_create)?\b|orchestrator_capabilities/,
          `${folder}/${file}`,
        );
});
