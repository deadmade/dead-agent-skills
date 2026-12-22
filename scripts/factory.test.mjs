import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { composeFlows } from '../tools/harness-compiler/src/flows/compose.ts';
import { TOKENS } from '../tools/harness-compiler/src/templates/hosts/claude-code.ts';

const ROOT = join(import.meta.dirname, '..');
const { files } = composeFlows(join(ROOT, 'plugins/flows'), TOKENS);
const COMMANDS = ['research-feature', 'design-feature', 'implement', 'fix', 'refactor', 'upgrade', 'review-code'];
const KINDS = ['Your call', 'Approval', 'Problem', 'Wrap-up'];

for (const name of COMMANDS)
  test(`/${name} opens its questions with the question line and knows whose answer passes`, () => {
    const text = files.get(`skills/${name}/SKILL.md`).replace(/\s+/g, ' ');
    for (const kind of KINDS) assert.ok(text.includes(`**${kind}**`), kind);
    for (const rule of ['· yes = ', 'Only the user approves.', 'Supervised: table', 'An answer without a mark'])
      assert.ok(text.includes(rule), rule);
  });
