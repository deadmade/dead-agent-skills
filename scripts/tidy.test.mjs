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
