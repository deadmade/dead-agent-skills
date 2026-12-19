import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Hook } from '../src/model.ts';
import { nativeHooks, renderSkillHooks, selectHooks } from '../src/targets/hooks.ts';
import { TARGETS, targetById } from '../src/targets/index.ts';

const hook = (over: Partial<Hook>): Hook => ({
  event: 'session.started',
  required: false,
  background: false,
  handler: 'rules',
  ...over,
});
const claude = targetById('claude-code'),
  codex = targetById('codex');

test('a required hook the target lacks fails the build, an optional one is reported', () => {
  assert.throws(
    () => selectHooks([hook({ event: 'notification.received', required: true })], codex, 'p'),
    /Required hook/,
  );
  const r = selectHooks([hook({ event: 'notification.received' })], codex, 'p');
  assert.deepEqual(r.hooks, []);
  assert.equal(r.diagnostics.length, 1);
});
test('runtime handlers get the harness, event and plugin root of the target', () => {
  const c = nativeHooks([hook({ background: true, timeoutSeconds: 10 })], claude, '${CLAUDE_PLUGIN_ROOT}');
  assert.deepEqual(c, {
    SessionStart: [
      {
        hooks: [
          {
            type: 'command',
            command:
              'node "${CLAUDE_PLUGIN_ROOT}/hooks/runtime/run.mjs" --harness claude-code --event session.started --handler rules',
            async: true,
            timeout: 10,
          },
        ],
      },
    ],
  });
  assert.match(
    JSON.stringify(nativeHooks([hook({})], codex, '${CODEX_PLUGIN_ROOT}')),
    /CODEX_PLUGIN_ROOT.*--harness codex/,
  );
});
test('tool hooks map neutral tool names', () => {
  const h = hook({
    event: 'tool.completed',
    handler: undefined,
    script: 'hooks/p.mjs',
    tools: ['file.write', 'file.edit'],
  });
  const r = nativeHooks([h], claude, 'ROOT') as any;
  assert.equal(r.PostToolUse[0].matcher, 'Write|Edit');
  assert.equal(
    (
      nativeHooks(
        [hook({ event: 'tool.completed', handler: undefined, http: 'http://x', tools: ['*'] })],
        claude,
        'R',
      ) as any
    ).PostToolUse[0].matcher,
    '*',
  );
});
test('every target maps each tool and the shared events agree on names', () => {
  for (const t of TARGETS)
    for (const tool of ['*', 'shell', 'file.write', 'ask-user'] as const) assert.ok(t.tools[tool], `${t.id} ${tool}`);
  assert.equal(claude.events['question.asked']!.matcher, '^AskUserQuestion$');
  assert.equal(codex.events['question.asked']!.matcher, '^request_user_input$');
});

const dir = mkdtempSync(join(tmpdir(), 'skill-hooks-'));
mkdirSync(join(dir, 'skills/t/scripts'), { recursive: true });
writeFileSync(join(dir, 'skills/t/scripts/w.mjs'), '');
const HOOKED = `---\nname: t\nhooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/t/scripts/w.mjs"}]'\n---\n# t\n`;
test('renderSkillHooks writes the native skill hook for Claude Code', () => {
  const { text, diagnostics } = renderSkillHooks(HOOKED, claude, dir);
  assert.equal(
    text.split('\n')[2],
    'hooks: {"PreToolUse":[{"matcher":"*","hooks":[{"type":"command","command":"node","args":["${CLAUDE_PLUGIN_ROOT}/skills/t/scripts/w.mjs"]}]}]}',
  );
  assert.deepEqual(diagnostics, []);
});
test('renderSkillHooks drops the line on Codex and says so', () => {
  const { text, diagnostics } = renderSkillHooks(HOOKED, codex, dir);
  assert.doesNotMatch(text, /hooks:/);
  assert.equal(diagnostics.length, 1);
  assert.match(diagnostics[0].message, /tool\.starting is unavailable on codex/);
});
test('renderSkillHooks leaves other text alone and refuses a bad hook', () => {
  assert.equal(renderSkillHooks('---\nname: t\n---\n', claude, dir).text, '---\nname: t\n---\n');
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
  // a handler's runtime isn't copied for skills, and a background hook can't deny
  for (const hook of [
    '{"event":"tool.starting","handler":"h"}',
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
