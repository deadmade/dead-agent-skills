import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(import.meta.dirname, '..');
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const frontmatter = (text) => text.split(/^---\r?$/m)[1].split(/\r?\n/);
const AGENTS = ['plugins/flows/agents/tidy.md', 'plugins/flows/agents/tidy-docs.md'];
const ACTIONS = ['fix', 'delete', 'merge', 'add', 'close', 'remove', 'promote'];

for (const file of AGENTS) {
  test(`${file} can only read`, () => {
    assert.ok(frontmatter(read(file)).includes('tools: Read, Grep, Glob'));
  });

  test(`${file} has no memory field`, () => {
    assert.ok(!frontmatter(read(file)).some((line) => line.startsWith('memory:')));
  });
}

test('the command is manual only', () => {
  assert.ok(frontmatter(read('plugins/flows/skills/tidy/SKILL.md')).includes('disable-model-invocation: true'));
});

test('the command handles every action the agents propose', () => {
  const command = read('plugins/flows/skills/tidy/SKILL.md');
  for (const action of ACTIONS) assert.ok(command.includes(`\`${action}\``), action);
});

test('the docs agent proposes only fix', () => {
  const docs = read('plugins/flows/agents/tidy-docs.md');
  for (const action of ACTIONS.filter((a) => a !== 'fix')) assert.ok(!docs.includes(`\`${action}\``), action);
});

test('the command starts the docs agent and runs the audit', () => {
  const command = read('plugins/flows/skills/tidy/SKILL.md');
  assert.ok(command.includes('flows:tidy-docs'));
  assert.ok(command.split(/\r?\n/).includes('{{instruction-audit}}'));
  assert.ok(command.includes('](references/checks.md)'));
  assert.ok(existsSync(join(ROOT, 'plugins/flows/skills/tidy/references/checks.md')));
});

const flat = (file) => read(file).replace(/\s+/g, ' ');
const SKILL = 'plugins/flows/skills/tidy/SKILL.md';
const CHECKS = 'plugins/flows/skills/tidy/references/checks.md';

test("backups go into the project, out of git's sight", () => {
  const command = flat(SKILL);
  const parts = [
    '.tidy-backups/<time>/memory/',
    '.tidy-backups/<time>/files/',
    '.tidy-backups/.gitignore',
    '`test -L .tidy-backups`',
    '`test -L .tidy-backups/.gitignore`',
    '.tidy-backups/<time>/files/x',
    'git check-ignore',
  ];
  for (const part of [...parts, 'private notes', 'git clean -dx']) assert.ok(command.includes(part), part);
  assert.doesNotMatch(command, /memory-backup-|files-backup-/);
  for (const file of [CHECKS, ...AGENTS]) assert.ok(flat(file).includes('.tidy-backups'), file);
});

test('the docs agent gets the symbolic links and evidence behind one is dropped', () => {
  assert.ok(flat(SKILL).includes('120000'));
  assert.ok(flat('plugins/flows/agents/tidy-docs.md').includes('never open one of them or anything under it'));
  assert.ok(flat(CHECKS).includes('Before you open the evidence file'));
});

test('the flows:tidy agent names differing copies instead of picking one', () => {
  const agent = flat('plugins/flows/agents/tidy.md');
  assert.ok(!agent.includes('the newest counts'));
  assert.ok(agent.includes('name every copy'));
  assert.ok(flat(SKILL).includes('**Differing copies.**'));
  assert.ok(flat(SKILL).includes('the question names the copies'));
  assert.ok(flat(SKILL).includes("a worktree's path holds a single quote (run nothing on it)"));
  assert.ok(flat(SKILL).includes('A `remove` whose newest copy is unsettled is dropped, never asked about.'));
});
