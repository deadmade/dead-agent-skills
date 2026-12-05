import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCatalog } from '../system/catalog.ts';
import { PKG } from '../context.ts';
import { readFileSync } from 'node:fs';
import { installedCodex, codexPlan, recoverableContext7, withoutNightCityTheme } from './codex.ts';

// Captured from Codex CLI 0.167.0's `mcp list --json` on 2026-11-06.
const URL7 = 'https://mcp.context7.com/mcp';
const context7 = JSON.parse(readFileSync(new URL('./fixtures/codex-mcp-list.json', import.meta.url), 'utf8'))[0];
test('recover default Context7 without accepting conflicting or customized connections', () => {
  assert.equal(recoverableContext7(context7, URL7), true);
  for (const change of [
    { name: 'another-server' },
    { enabled: false },
    { startup_timeout_sec: 30 },
    { transport: { ...context7.transport, url: 'https://example.com/mcp' } },
    { transport: { ...context7.transport, bearer_token_env_var: 'CONTEXT7_KEY' } },
    { transport: { ...context7.transport, http_headers: { Authorization: 'custom' } } },
    { transport: { ...context7.transport, type: 'stdio' } },
  ])
    assert.equal(recoverableContext7({ ...context7, ...change }, URL7), false);
  assert.equal(recoverableContext7({ name: context7.name }, URL7), false);
  assert.equal(recoverableContext7(null, URL7), false);
});
test('native discovery preserves foreign plugins and rejects unknown discovery', () => {
  assert.deepEqual(installedCodex({ installed: [{ id: 'foreign@other' }, { id: 'dead-skills@dead-agent-skills' }] }), [
    'dead-skills',
  ]);
  assert.throws(() => installedCodex({}), /Unrecognized/);
  assert.deepEqual(codexPlan(readCatalog(PKG), [], ['foreign'], '1').remove, []);
});
test('a rerun removes graphify, which left the catalog, and reports it as retired', () => {
  const plan = codexPlan(readCatalog(PKG), ['flows'], ['dead-skills', 'flows', 'graphify', 'web-mcp'], '1');
  assert.ok(plan.remove.includes('graphify'));
  assert.deepEqual(plan.retired, ['graphify']);
  assert.deepEqual(codexPlan(readCatalog(PKG), [], ['foreign'], '1').retired, []);
});
test('a rerun removes serena, which left the catalog, and reports it as retired', () => {
  const plan = codexPlan(readCatalog(PKG), ['flows'], ['dead-skills', 'flows', 'serena', 'web-mcp'], '1');
  assert.ok(plan.remove.includes('serena'));
  assert.deepEqual(plan.retired, ['serena']);
});

const THEME = 'theme = "night-city"';
test('withoutNightCityTheme drops the exact line from [tui], with its own line break', () => {
  assert.equal(withoutNightCityTheme(`model="x"\n[tui]\n${THEME}\nalt = 1\n`), 'model="x"\n[tui]\nalt = 1\n');
  assert.equal(withoutNightCityTheme(`a = 1\r\n[tui]\r\n${THEME}\r\nb = 2\r\n`), 'a = 1\r\n[tui]\r\nb = 2\r\n');
  assert.equal(withoutNightCityTheme(`[tui]\n  ${THEME}\n`), '[tui]\n');
});
test('withoutNightCityTheme takes the break before a last line that has none', () => {
  assert.equal(withoutNightCityTheme(`a = 1\n[tui]\n${THEME}`), 'a = 1\n[tui]');
  assert.equal(withoutNightCityTheme(`a = 1\r\n[tui]\r\n${THEME}`), 'a = 1\r\n[tui]');
});
test('withoutNightCityTheme leaves everything but the exact line in [tui], and is idempotent', () => {
  const keep = [
    'a = 1\n',
    `[tui.notifications]\n${THEME}\n`,
    `[tui]\n[mcp_servers.x]\n${THEME}\n`,
    'tui.theme = "night-city"\n',
    '[tui]\ntheme = "other"\n',
    "[tui]\ntheme = 'night-city'\n",
    `[tui]\n${THEME} # x\n`,
  ];
  for (const raw of keep) assert.equal(withoutNightCityTheme(raw), raw);
  const once = withoutNightCityTheme(`[tui]\n${THEME}\nalt = 1\n`);
  assert.equal(withoutNightCityTheme(once), once);
});
