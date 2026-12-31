import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  mergeSettings,
  SECRET_DENIES,
  hasDcgHook,
  stripDefaults,
  isStripped,
  resetSettings,
  restoreHint,
  CLEAN_TARGETS,
  settingsChange,
  settingsText,
  webBuiltinsDecision,
  isWebBuiltinsOff,
  type Settings,
} from './settings.ts';
import { TOGGLES, HINTS } from './options.ts';

const M = 'dead-claude-skills';
const O = 'claude-plugins-official';

test('merge adds owned keys and keeps foreign ones', () => {
  const out = mergeSettings({ model: 'x', permissions: { allow: ['Bash(ls)'] } }, {});
  assert.equal(out.model, 'x');
  assert.deepEqual(out.permissions!.allow, ['Bash(ls)', 'Read(~/.claude/plugins/**)']);
  assert.equal(out.extraKnownMarketplaces![M].autoUpdate, true);
  assert.equal(out.extraKnownMarketplaces![M].source!.ref, 'release');
  assert.equal(out.cleanupPeriodDays, 36500);
  assert.equal(mergeSettings({ cleanupPeriodDays: 7 }, {}).cleanupPeriodDays, 7);
});

test('keeps what the user chose', () => {
  const chosen: Settings = {
    theme: 'custom:dead-skills:night-city',
    statusLine: { type: 'command', command: 'ccstatusline' },
    preferredNotifChannel: 'notifications_disabled',
    sandbox: { enabled: true },
    outputStyle: 'Concise',
  };
  const out = mergeSettings(chosen, { outputStyleInPlace: true });
  for (const [k, v] of Object.entries(chosen)) assert.deepEqual(out[k], v, k);
});

test('output style switches to i-have-adhd only once the style is in place', () => {
  const inPlace = { outputStyleInPlace: true };
  assert.equal(mergeSettings({}, inPlace).outputStyle, 'i-have-adhd');
  assert.equal(mergeSettings({ outputStyle: 'Explanatory' }, inPlace).outputStyle, 'Explanatory');
  assert.equal(resetSettings({ outputStyle: 'Explanatory' }, inPlace).outputStyle, 'i-have-adhd');
  assert.equal(mergeSettings({}, {}).outputStyle, undefined);
});

test('merge is idempotent', () => {
  const once = mergeSettings({}, {});
  assert.deepEqual(mergeSettings(once, {}), once);
});

test('secret denies are added once and keep existing ones', () => {
  const out = mergeSettings({ permissions: { deny: ['Bash(sudo:*)', 'Read(~/.ssh/**)'] } }, {});
  assert.deepEqual(out.permissions!.deny, [
    'Bash(sudo:*)',
    'Read(~/.ssh/**)',
    ...SECRET_DENIES.filter((d) => d !== 'Read(~/.ssh/**)'),
  ]);
  assert.deepEqual(mergeSettings(out, {}), out);
});

test('dcg hook detection', () => {
  const hook = (command: string) => ({
    hooks: { PreToolUse: [{ matcher: 'Bash|PowerShell', hooks: [{ type: 'command', command }] }] },
  });
  assert.ok(hasDcgHook(hook('/home/me/.local/bin/dcg')));
  assert.ok(hasDcgHook(hook('"C:\\Users\\me\\.local\\bin\\dcg.exe"')));
  assert.ok(!hasDcgHook(hook('node guard.mjs')));
  assert.ok(!hasDcgHook({}));
});

// What dcg's own installers write, not the shapes we assume they write.
const dcgHooks: Record<string, Settings | string> = JSON.parse(
  readFileSync(new URL('./fixtures/dcg-hooks.json', import.meta.url), 'utf8'),
);
test('dcg hook detection reads every hook dcg writes, and a clean slate keeps it', () => {
  for (const [os, settings] of Object.entries(dcgHooks)) {
    if (typeof settings === 'string') continue;
    assert.ok(hasDcgHook(settings), os);
    assert.deepEqual(resetSettings(settings, {}).hooks, settings.hooks, os);
  }
});

test('strip disables defaults, keeps foreign keys, drops other marketplaces', () => {
  const before: Settings = {
    model: 'x',
    env: { FOO: '1' },
    enabledPlugins: { 'a@b': true },
    extraKnownMarketplaces: { [M]: { autoUpdate: true }, [O]: { source: {} }, other: { source: {} } },
  };
  const out = stripDefaults(before);
  assert.ok(isStripped(out) && !isStripped(before));
  assert.equal(out.model, 'x');
  assert.deepEqual(out.env, { FOO: '1' });
  assert.equal(out.enabledPlugins!['a@b'], true);
  assert.equal(out.enabledPlugins!['agents-md@builtin'], false);
  assert.deepEqual(Object.keys(out.extraKnownMarketplaces!), [M, O]);
  assert.deepEqual(stripDefaults(out), out);
  assert.equal(before.enabledPlugins!['agents-md@builtin'], undefined);
});

test("reset keeps only our settings plus dcg's hook", () => {
  const dcgEntry = { matcher: 'Bash|PowerShell', hooks: [{ type: 'command', command: '/home/me/.local/bin/dcg' }] };
  const other = { matcher: 'Edit', hooks: [{ type: 'command', command: 'fmt.sh' }] };
  const before: Settings = {
    model: 'x',
    pluginConfigs: {
      [`mcp-azure@${M}`]: { ado_org_url: 'https://tfs.example/tfs/Coll', binPath: '/bin/ado-mcp' },
      'x@other': {},
    },
    permissions: { allow: ['Bash(ls)'] },
    hooks: { PreToolUse: [other, dcgEntry], Stop: [other] },
    enabledPlugins: { [`dead-skills@${M}`]: true, [`code-review@${O}`]: true, 'x@other': true },
    extraKnownMarketplaces: {
      [O]: { source: { source: 'github', repo: 'anthropics/claude-plugins-official' } },
      other: {},
    },
  };
  const out = resetSettings(before, {});
  assert.equal(out.model, undefined);
  assert.deepEqual(Object.keys(out.pluginConfigs!), [`mcp-azure@${M}`]);
  assert.deepEqual(out.pluginConfigs![`mcp-azure@${M}`], before.pluginConfigs![`mcp-azure@${M}`]);
  assert.equal(out.env?.CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS, '8');
  assert.deepEqual(out.permissions!.allow, ['Read(~/.claude/plugins/**)']);
  assert.deepEqual(out.hooks, { PreToolUse: [dcgEntry] });
  assert.equal(out.enabledPlugins![`dead-skills@${M}`], true);
  assert.equal(out.enabledPlugins![`code-review@${O}`], true);
  assert.deepEqual(Object.keys(out.extraKnownMarketplaces!), [M, O]);
  assert.equal(out.enabledPlugins!['x@other'], undefined);
  assert.ok(isStripped(out));
  assert.deepEqual(resetSettings(out, {}), out);
});

test("a clean slate keeps dcg's command, not the one beside it", () => {
  const dcg = { type: 'command', command: '/home/me/.local/bin/dcg' };
  const other = { type: 'command', command: 'fmt.sh' };
  const reset = (PreToolUse: unknown) => resetSettings({ hooks: { PreToolUse } } as Settings, {}).hooks;
  assert.deepEqual(reset([{ matcher: 'Bash', hooks: [other, dcg] }]), {
    PreToolUse: [{ matcher: 'Bash', hooks: [dcg] }],
  });
  assert.deepEqual(reset([{ matcher: 'Edit' }, { matcher: 'Bash', hooks: [dcg] }]), {
    PreToolUse: [{ matcher: 'Bash', hooks: [dcg] }],
  });
  assert.equal(reset([{ matcher: 'Edit', hooks: [other] }]), undefined);
});

test('settings changes: invalid JSON is never written, unchanged is null, line endings are kept', () => {
  const add = (s: Settings) => ({ ...s, a: 1 });
  assert.equal(settingsChange('{"model": "x",}', add), undefined);
  assert.equal(settingsChange('{"a": 1}', add), null);
  const crlf = settingsChange('{\r\n  "model": "x"\r\n}\r\n', add)!;
  assert.deepEqual(crlf.changed, ['a']);
  assert.equal(crlf.text, '{\r\n  "model": "x",\r\n  "a": 1\r\n}\r\n');
  assert.equal(settingsText('{}', { a: 1 }), '{\n  "a": 1\n}\n');
});

test('clean never targets credentials, plugins or project memory', () => {
  for (const keep of ['.credentials.json', 'plugins', 'projects', 'settings.json', 'keybindings.json']) {
    assert.ok(!CLEAN_TARGETS.includes(keep));
  }
});

test('Code Mode defaults to on and keeps a value the user set', () => {
  assert.equal(mergeSettings({}, {}).env?.CLAUDE_CODE_EXPERIMENTAL_CODE_MODE, '1');
  const off = mergeSettings({ env: { CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: '0' } }, {});
  assert.equal(off.env?.CLAUDE_CODE_EXPERIMENTAL_CODE_MODE, '0');
});

test('commits get no co-author unless the user chose an attribution', () => {
  assert.deepEqual(mergeSettings({}, {}).attribution, { commit: '' });
  for (const own of [false as const, { pr: '' }, { commit: 'By me' }])
    assert.deepEqual(mergeSettings({ attribution: own }, {}).attribution, own);
  assert.equal(mergeSettings({ includeCoAuthoredBy: false }, {}).attribution, undefined);
});

test('workflow concurrency defaults to 8, keeps a number the user set, and no subagent model is ever written', () => {
  assert.equal(mergeSettings({}, {}).env?.CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS, '8');
  const own = mergeSettings({ env: { CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS: '3' } }, {});
  assert.equal(own.env?.CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS, '3');
  assert.deepEqual(
    Object.keys(own.env ?? {}).filter((k) => k.startsWith('CLAUDE_CODE_SUBAGENT_MODEL')),
    [],
  );
});

test('web builtins: tri-state merge keeps other denies, toggle reads deny', () => {
  const base: Settings = { permissions: { deny: ['Bash(sudo:*)'] } };
  const off = mergeSettings(base, { webBuiltinsOff: true });
  assert.ok(['Bash(sudo:*)', 'WebFetch', 'WebSearch'].every((d) => off.permissions!.deny!.includes(d)));
  assert.ok(isWebBuiltinsOff(off));
  assert.deepEqual(mergeSettings(off, { webBuiltinsOff: true }), off);
  assert.deepEqual(mergeSettings(off, {}).permissions!.deny, off.permissions!.deny);
  const back = mergeSettings(off, { webBuiltinsOff: false });
  const denied = back.permissions!.deny!;
  assert.ok(!denied.includes('WebFetch') && !denied.includes('WebSearch'));
  assert.ok(denied.includes('Bash(sudo:*)'));
  assert.ok(!isWebBuiltinsOff(back));
  assert.ok(!isWebBuiltinsOff({ permissions: { deny: ['WebFetch'] } }));
  assert.ok(TOGGLES.includes('web-builtins-off') && HINTS['web-builtins-off']);
});

test('web builtins decision table', () => {
  for (const was of [true, false]) {
    assert.equal(webBuiltinsDecision({ toggle: true, was, healthy: true, installed: true }), true);
    assert.equal(webBuiltinsDecision({ toggle: true, was, healthy: false }), undefined);
  }
  assert.equal(webBuiltinsDecision({ toggle: false, was: true, healthy: true, installed: true }), false);
  assert.equal(webBuiltinsDecision({ toggle: false, was: true, healthy: false, installed: true }), false);
  assert.equal(webBuiltinsDecision({ toggle: false, was: false, healthy: true }), undefined);
  assert.equal(webBuiltinsDecision({ toggle: false, was: false, healthy: false }), undefined);
  // Hand-added denies of someone who never had web-mcp stay.
  assert.equal(webBuiltinsDecision({ toggle: false, was: true, healthy: false, installed: false }), undefined);
});

test('the restore hint is a command for the shell of the platform', () => {
  assert.equal(
    restoreHint('linux', '/home/me/.claude.dead-backup-x', '/home/me/.claude'),
    "cp -a '/home/me/.claude.dead-backup-x/.' '/home/me/.claude/'",
  );
  assert.equal(
    restoreHint('win32', "C:\\Users\\O'Brien\\.claude.dead-backup-x", "C:\\Users\\O'Brien\\.claude"),
    "Copy-Item -Recurse -Force 'C:\\Users\\O''Brien\\.claude.dead-backup-x\\*' 'C:\\Users\\O''Brien\\.claude'",
  );
});
