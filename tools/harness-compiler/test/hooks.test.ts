import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Hook } from '../src/model.ts';
import { claudeCode as claude } from '../src/targets/claude-code.ts';
import { nativeHooks, renderSkillHooks } from '../src/targets/hooks.ts';

const hook = (over: Partial<Hook>): Hook => ({
  event: 'session.started',
  background: false,
  script: 'hooks/p.mjs',
  ...over,
});

test('scripts run with node from the plugin root', () => {
  const c = nativeHooks([hook({ background: true, timeoutSeconds: 10 })], claude, '${CLAUDE_PLUGIN_ROOT}');
  assert.deepEqual(c, {
    SessionStart: [
      {
        hooks: [
          {
            type: 'command',
            command: 'node',
            args: ['${CLAUDE_PLUGIN_ROOT}/hooks/p.mjs'],
            async: true,
            timeout: 10,
          },
        ],
      },
    ],
  });
});
test('tool hooks map neutral tool names', () => {
  const h = hook({
    event: 'tool.completed',
    tools: ['file.write', 'file.edit'],
  });
  const r = nativeHooks([h], claude, 'ROOT') as any;
  assert.equal(r.PostToolUse[0].matcher, 'Write|Edit');
  assert.equal(
    (
      nativeHooks(
        [hook({ event: 'tool.completed', script: undefined, http: 'http://x', tools: ['*'] })],
        claude,
        'R',
      ) as any
    ).PostToolUse[0].matcher,
    '*',
  );
});

test('session.compacted runs only after a compaction, not at every session start', () => {
  const c = nativeHooks([hook({ event: 'session.compacted' })], claude, 'R') as any;
  assert.equal(c.SessionStart[0].matcher, 'compact');
});

const dir = mkdtempSync(join(tmpdir(), 'skill-hooks-'));
mkdirSync(join(dir, 'skills/t/scripts'), { recursive: true });
writeFileSync(join(dir, 'skills/t/scripts/w.mjs'), '');
const HOOKED = `---\nname: t\nhooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/t/scripts/w.mjs"}]'\n---\n# t\n`;
test('renderSkillHooks writes the native skill hook for Claude Code', () => {
  assert.equal(
    renderSkillHooks(HOOKED, claude, dir).split('\n')[2],
    'hooks: {"PreToolUse":[{"matcher":"*","hooks":[{"type":"command","command":"node","args":["${CLAUDE_PLUGIN_ROOT}/skills/t/scripts/w.mjs"]}]}]}',
  );
});
test('renderSkillHooks leaves other text alone and refuses a bad hook', () => {
  assert.equal(renderSkillHooks('---\nname: t\n---\n', claude, dir), '---\nname: t\n---\n');
  assert.throws(() => renderSkillHooks(HOOKED.replace('w.mjs', 'gone.mjs'), claude, dir), /gone\.mjs/);
  assert.throws(() =>
    renderSkillHooks(`---\nhooks: '[{"event":"nope","script":"skills/t/scripts/w.mjs"}]'\n---\n`, claude, dir),
  );
  assert.throws(() => renderSkillHooks(`---\nhooks: 'not json'\n---\n`, claude, dir));
  // a second or spaced hooks key would ship unrendered, and the skill would run without its hook
  for (const extra of [`hooks: '[]'`, `hooks : '[]'`])
    assert.throws(
      () => renderSkillHooks(HOOKED.replace('---\n# t', `${extra}\n---\n# t`), claude, dir),
      /one hooks line/,
      extra,
    );
  assert.throws(() => renderSkillHooks(`---\nhooks : '[]'\n---\n`, claude, dir), /one hooks line|single-quoted/);
});
test('renderSkillHooks refuses a hook that would fail open', () => {
  // a background hook can't deny
  for (const hook of [
    '{"event":"tool.starting","command":["true"]}',
    '{"event":"tool.starting","script":"skills/t/scripts/w.mjs","background":true}',
    // a hook that times out doesn't deny
    '{"event":"tool.starting","script":"skills/t/scripts/w.mjs","timeoutSeconds":1}',
  ])
    assert.throws(
      () => renderSkillHooks(`---\nhooks: '[${hook}]'\n---\n`, claude, dir),
      /script hooks only, foreground/,
      hook,
    );
});
