import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { RULES, applyEdit, applyRules } from '../src/transforms/rules.ts';
import { transformMarkdown } from '../src/transforms/text.ts';

test('line, bullet, paragraph and section edits remove only what they name', () => {
  assert.equal(applyEdit('a\nX one\nb', { kind: 'lines', match: '^X' }), 'a\nb');
  assert.equal(
    applyEdit('- keep\n- X it\n  more\n  still\n- keep2', { kind: 'bullet', match: '^- X' }),
    '- keep\n- keep2',
  );
  assert.equal(applyEdit('p1\n\nX p2\nline\n\np3', { kind: 'paragraph', match: '^X' }), 'p1\n\np3');
  assert.equal(
    applyEdit('# T\n## Drop\ntext\n### sub\nmore\n## Keep\nok', { kind: 'section', match: '^## Drop$' }),
    '# T\n## Keep\nok',
  );
});

const root = join(import.meta.dirname, '../../../plugins');
for (const rule of RULES) {
  test(`rule ${rule.file} (${rule.why}) drops its passage`, () => {
    const text = readFileSync(
      join(root, rule.file.startsWith('packs/') ? 'flows/' + rule.file : lookup(rule.file)),
      'utf8',
    );
    const dropped = applyRules(rule.file, text);
    assert.ok(dropped.length < text.length, 'the rule matches something in the real file');
    assert.ok(!new RegExp(rule.edit.match, 'm').test(dropped), 'the passage is gone');
  });
}
function lookup(file: string) {
  if (file.startsWith('library/')) return 'opt-in/implementation/csharp-skills/' + file;
  throw new Error(file);
}

test("the neutral root token becomes the agent's own root", () => {
  assert.equal(transformMarkdown('x ${PLUGIN_ROOT}/p', '/o/agents/a.md', '/o'), 'x ${CLAUDE_PLUGIN_ROOT}/p');
});
