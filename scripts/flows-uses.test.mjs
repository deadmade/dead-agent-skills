import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { composeFlows, isConductor } from '../tools/harness-compiler/src/flows/compose.ts';
import { TOKENS } from '../tools/harness-compiler/src/templates/hosts/claude-code.ts';
import {
  FLOWS,
  checkOverrides,
  checkPackPaths,
  checkSkillPaths,
  checkUseNames,
  currentDeps,
  expectedDeps,
  packs,
  writeDeps,
} from './flows-uses.mjs';

const ROOT = join(import.meta.dirname, '..');

// A conductor's SKILL.md using `uses` (`plugin:name, …`): only skills with `disable-model-invocation: true` are conductors.
const conductor = (uses, body = '') => `---\nname: fix\ndisable-model-invocation: true\nuses: ${uses}\n---\n${body}`;

// A repo with one conductor `fix` (`skillText`), local plugins picks (a skill, an agent, an MCP server) and web (an
// MCP server), and the pack superpowers (a skill, no marketplace entry). `files` adds more ({ path: text }).
function repo(skillText, files = {}) {
  const fx = mkdtempSync(join(tmpdir(), 'fu-'));
  const put = (p, s) => (mkdirSync(dirname(join(fx, p)), { recursive: true }), writeFileSync(join(fx, p), s));
  put('plugins/flows/skills/fix/SKILL.md', skillText);
  for (const [p, s] of Object.entries(files)) put(p, s);
  put('plugins/picks/skills/how/SKILL.md', '');
  put('plugins/picks/agents/reviewer.md', '');
  put('plugins/picks/plugin.json', JSON.stringify({ mcpServers: { docs: { url: 'https://x.invalid' } } }));
  put('plugins/web/plugin.json', '{}');
  put('plugins/flows/packs/superpowers/skills/writing-plans/SKILL.md', '');
  put(
    'plugins/catalog.json',
    JSON.stringify([
      { name: 'picks', source: './plugins/picks' },
      { name: 'web', source: './plugins/web' },
    ]),
  );
  return fx;
}

// checkUseNames on a repo whose conductor uses `uses`, fed the composed uses.
function fixture(uses, files) {
  const fx = repo(conductor(uses), files);
  return checkUseNames(fx, composeFlows(join(fx, FLOWS), TOKENS).uses);
}

test('isConductor reads only frontmatter and trims values across line endings', () => {
  for (const value of ['true', ' true', 'true ']) {
    for (const newline of ['\n', '\r\n']) {
      assert.equal(isConductor(['---', `disable-model-invocation: ${value}`, '---', 'body'].join(newline)), true);
    }
  }
  assert.equal(isConductor('---\ndisable-model-invocation: false\n---\n'), false);
  assert.equal(isConductor('disable-model-invocation: true\n'), false);
  assert.equal(isConductor('---\nname: plain\n---\ndisable-model-invocation: true\n'), false);
});

test('every flows skill is a conductor, so none starts on its own', () => {
  const dir = join(ROOT, FLOWS, 'skills');
  for (const name of readdirSync(dir))
    assert.equal(isConductor(readFileSync(join(dir, name, 'SKILL.md'), 'utf8')), true, name);
});

test('a valid map has no problems: local skill and agent, MCP tool, official, builtin', () => {
  const uses =
    'picks:how, picks:reviewer, web:search, claude-security@claude-plugins-official:deep, claude-code:general-purpose';
  assert.deepEqual(fixture(uses), []);
});

test('a pack resolves to its folder under plugins/flows/packs, with no marketplace entry', () => {
  assert.deepEqual(fixture('superpowers:writing-plans'), []);
  assert.deepEqual(fixture('superpowers:nope'), [
    'plugins/flows/skills/fix/SKILL.md: superpowers has no skill, agent or workflow nope',
  ]);
});

test("an MCP server of a plugin that also has skills counts as that plugin's", () => {
  assert.deepEqual(fixture('picks:how, picks:docs'), []);
});

test('each kind of problem is reported', () => {
  assert.match(fixture('nope:how')[0], /nope is not a plugin/);
  assert.match(fixture('picks:gone')[0], /picks has no skill, agent or workflow gone/);
});

test("uses names none of flows' own skills, existing or not", () => {
  assert.deepEqual(fixture('flows:fix, flows:nope'), [
    "plugins/flows/skills/fix/SKILL.md: flows:fix: flows' own skills aren't listed in uses",
    "plugins/flows/skills/fix/SKILL.md: flows:nope: flows' own skills aren't listed in uses",
  ]);
});

test('a conductor that still has a uses.json is reported', () => {
  assert.deepEqual(fixture('picks:how', { 'plugins/flows/skills/fix/uses.json': '{"picks":["how"]}' }), [
    "plugins/flows/skills/fix/uses.json: move it into SKILL.md's uses: frontmatter",
  ]);
});

test('a skill folder without SKILL.md is reported', () => {
  const files = { 'plugins/flows/skills/gone/references/x.md': '' };
  assert.deepEqual(fixture('picks:how', files), ['plugins/flows/skills/gone: no SKILL.md']);
});

test('expectedDeps: every plugin once, sorted, builtins and packs left out', () => {
  const all = { a: { z: ['x'], 'claude-code': ['y'], superpowers: ['p'] }, b: { m: ['x'], z: ['q'] } };
  assert.deepEqual(expectedDeps(all, ['superpowers']), ['m', 'z']);
});

test('expectedDeps takes the composed uses, host text included', () => {
  const fx = repo(conductor('picks:how', 'Ask how.\n{{review-host}}\n'));
  const { uses } = composeFlows(join(fx, FLOWS), TOKENS);
  assert.deepEqual(expectedDeps(uses, []), ['anthropic-picks', 'picks']);
});

test('packs lists the folders under plugins/flows/packs', () => {
  const fx = mkdtempSync(join(tmpdir(), 'fu-'));
  mkdirSync(join(fx, 'plugins/flows/packs/b'), { recursive: true });
  mkdirSync(join(fx, 'plugins/flows/packs/a'), { recursive: true });
  writeFileSync(join(fx, 'plugins/flows/packs/notes.txt'), '');
  assert.deepEqual(packs(fx), ['a', 'b']);
});

// #235: the catalog and flows' plugin.json are prettier-formatted (arrays that fit on one line), and a rerun with
// unchanged dependencies must leave them as they are.
test('writeDeps with the current dependencies leaves catalog.json and plugin.json byte for byte', () => {
  const fx = mkdtempSync(join(tmpdir(), 'wd-'));
  const files = ['plugins/catalog.json', `${FLOWS}/plugin.json`];
  for (const f of files) cpSync(join(ROOT, f), join(fx, f), { recursive: true });
  writeDeps(fx, currentDeps(ROOT));
  for (const f of files) assert.equal(readFileSync(join(fx, f), 'utf8'), readFileSync(join(ROOT, f), 'utf8'), f);
});

// A repo whose conductor (or `file`) quotes `quote` from a pack file that reads `pack`.
function overrides(quote, pack = 'Always **write the\nplan** first.\n', file = 'plugins/flows/skills/fix/SKILL.md') {
  const fx = mkdtempSync(join(tmpdir(), 'ov-'));
  const put = (f, s) => (mkdirSync(dirname(join(fx, f)), { recursive: true }), writeFileSync(join(fx, f), s));
  put('plugins/flows/packs/p/skills/s/SKILL.md', pack);
  put(file, `intro\n<!-- overrides p/skills/s/SKILL.md: "${quote}" -->\n`);
  return checkOverrides(fx);
}

test('checkOverrides: a found sentence passes, also across a wrap and bold in the pack', () => {
  assert.deepEqual(overrides('Always write the plan first.'), []);
});

test('checkOverrides: a changed sentence fails, naming file and line', () => {
  assert.deepEqual(overrides('Never write the plan.'), [
    'plugins/flows/skills/fix/SKILL.md:2: p/skills/s/SKILL.md no longer contains "Never write the plan."',
  ]);
});

test('checkOverrides: a changed sentence in a steps/*.toml fails', () => {
  assert.deepEqual(overrides('Never write the plan.', undefined, 'plugins/flows/steps/x.toml'), [
    'plugins/flows/steps/x.toml:2: p/skills/s/SKILL.md no longer contains "Never write the plan."',
  ]);
});

test('checkOverrides: *emphasis*, _emphasis_ and __strong__ in the pack are ignored', () => {
  assert.deepEqual(overrides('Write the plan now.', 'Write *the* _plan_ __now__.\n'), []);
});

test('checkOverrides: a marker naming a directory is a problem, not a crash', () => {
  const fx = mkdtempSync(join(tmpdir(), 'ov-'));
  mkdirSync(join(fx, 'plugins/flows/packs/p/skills'), { recursive: true });
  mkdirSync(join(fx, 'plugins/flows/skills/fix'), { recursive: true });
  writeFileSync(join(fx, 'plugins/flows/skills/fix/SKILL.md'), '<!-- overrides p/skills: "x" -->');
  assert.equal(checkOverrides(fx).length, 1);
});

test('checkOverrides: a marker it cannot read is reported, not skipped', () => {
  const fx = mkdtempSync(join(tmpdir(), 'ov-'));
  mkdirSync(join(fx, 'plugins/flows/skills/fix'), { recursive: true });
  writeFileSync(
    join(fx, 'plugins/flows/skills/fix/SKILL.md'),
    'intro\n<!-- overrides ponytail/skills/ponytail/SKILL.md: lite level, unquoted -->\n',
  );
  assert.deepEqual(checkOverrides(fx), [
    'plugins/flows/skills/fix/SKILL.md:2: an overrides marker that cannot be read: <!-- overrides ponytail/skills/ponytail/SKILL.md: lite level, unquoted -->',
  ]);
});

test('checkOverrides: a missing pack file fails', () => {
  const fx = mkdtempSync(join(tmpdir(), 'ov-'));
  mkdirSync(join(fx, 'plugins/flows/skills/fix'), { recursive: true });
  writeFileSync(join(fx, 'plugins/flows/skills/fix/SKILL.md'), '<!-- overrides p/gone.md: "x" -->');
  assert.equal(checkOverrides(fx).length, 1);
});

// A repo whose conductor (or `file`) reads `text`, with one pack file p/skills/s/SKILL.md; packs/ and agents/ name a
// missing path.
function packPaths(text, file = 'plugins/flows/skills/fix/SKILL.md') {
  const fx = mkdtempSync(join(tmpdir(), 'pp-'));
  const put = (f, s) => (mkdirSync(dirname(join(fx, f)), { recursive: true }), writeFileSync(join(fx, f), s));
  put('plugins/flows/packs/p/skills/s/SKILL.md', '`<packs>/p/gone.md`');
  put('plugins/flows/agents/a.md', '`${CLAUDE_PLUGIN_ROOT}/packs/p/gone.md`');
  put(file, text);
  return checkPackPaths(fx);
}

test('checkPackPaths: existing paths in both spellings pass, placeholders are skipped', () => {
  const text =
    'Read `<packs>/p/skills/s/SKILL.md`, then ${CLAUDE_PLUGIN_ROOT}/packs/p/skills/s/SKILL.md.\n' +
    '`<packs>/<pack>/skills/<name>/SKILL.md` and `<packs>/…` are not paths.';
  assert.deepEqual(packPaths(text), []);
});

test('checkPackPaths: a missing path fails, naming file and line', () => {
  assert.deepEqual(packPaths('intro\nby `<packs>/p/skills/gone.md` and ${CLAUDE_PLUGIN_ROOT}/packs/q/x.md.'), [
    'plugins/flows/skills/fix/SKILL.md:2: <packs>/p/skills/gone.md does not exist',
    'plugins/flows/skills/fix/SKILL.md:2: <packs>/q/x.md does not exist',
  ]);
});

test('checkPackPaths: a missing path in a steps/*.toml fails', () => {
  assert.deepEqual(packPaths("text = '''\nRead `<packs>/p/gone.md`.\n'''\n", 'plugins/flows/steps/x.toml'), [
    'plugins/flows/steps/x.toml:2: <packs>/p/gone.md does not exist',
  ]);
});

test('checkSkillPaths: a named file of another skill must exist, also across a line break', () => {
  const found = (text, files) => checkSkillPaths(repo(conductor('picks:how', text), files));
  const file = { 'plugins/picks/skills/how/references/form.md': '' };
  const problem = (line, plugin = 'picks') =>
    `plugins/flows/skills/fix/SKILL.md:${line}: ${plugin}:how has no references/form.md`;
  assert.deepEqual(found('Read `references/form.md` of `picks:how`.', file), []);
  assert.deepEqual(found('Read `references/form.md` of `picks:how`.'), [problem(6)]);
  assert.deepEqual(found('Read `references/form.md`\nof `picks:how`.'), [problem(6)]);
  assert.deepEqual(found('Read `references/form.md` of `nope:how`.', file), [problem(6, 'nope')]);
  // Names with a hyphen, as in the one mention the conductors have.
  assert.deepEqual(
    checkSkillPaths(repo(conductor('picks:how', 'Read `references/gate-page.md` of `my-picks:how-to`.'))),
    ['plugins/flows/skills/fix/SKILL.md:6: my-picks:how-to has no references/gate-page.md'],
  );
});
