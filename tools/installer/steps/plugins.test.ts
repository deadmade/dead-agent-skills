import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { done, failures } from '../context.ts';
import { OFFICIAL } from '../core/plugins.ts';
import { marketplaceArg } from '../core/release.ts';
import { addMarketplaces, applyPlugins } from './plugins.ts';

const NO_SCRIPTS = process.platform === 'win32' && 'the fake claude is a shell script';

beforeEach(() => {
  done.length = 0;
  failures.length = 0;
});

// Runs action with a claude on PATH that is the shell script `body`; returns the script's path.
async function withClaude(body: string, action: () => Promise<unknown>) {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-plugins-'));
  const claude = join(dir, 'claude');
  writeFileSync(claude, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  const before = process.env.PATH;
  process.env.PATH = dir;
  try {
    await action();
  } finally {
    process.env.PATH = before;
  }
  return claude;
}

// The commands addMarketplaces gives a claude that answers `marketplace update` with the shell command `update`.
async function commands(update: string) {
  const claude = await withClaude(`echo "$*" >> "$0.log"\n[ "$3" != update ] || { ${update}; }`, () =>
    addMarketplaces([{ name: OFFICIAL }]),
  );
  return readFileSync(`${claude}.log`, 'utf8').trim().split('\n');
}

const EXPECTED = [`plugin marketplace add ${marketplaceArg()}`, 'plugin marketplace update dead-claude-skills'];

// `marketplace add` leaves a copy that is already on the machine as old as it is.
test('our marketplace is refreshed after it was added', { skip: NO_SCRIPTS }, async () => {
  assert.deepEqual(await commands('exit 0'), EXPECTED);
  assert.deepEqual(failures, []);
});

test('a refresh that fails is a problem in the summary, and the run goes on', { skip: NO_SCRIPTS }, async () => {
  assert.deepEqual(await commands('echo offline >&2; exit 1'), EXPECTED);
  assert.deepEqual(failures, ['updated marketplace dead-claude-skills: offline']);
});

const ANSWERS = JSON.parse(readFileSync(new URL('../core/fixtures/plugin-update.json', import.meta.url), 'utf8'));
// Answers only the exact update call, so a dropped `--json` shows.
const echoAnswer = (name: 'up_to_date' | 'updated') =>
  `[ "$*" = 'plugin update a@tmk --json' ] && echo '${JSON.stringify(ANSWERS[name])}'`;

// One update of a@tmk from 1.0.0 to the version `to` of this release, by a claude that is the shell script `body`.
const runUpdate = (to: string, body: string) =>
  withClaude(body, () =>
    applyPlugins({
      install: [],
      remove: [],
      retired: [],
      updates: [{ id: 'a@tmk', from: '1.0.0', to }],
      removedBefore: false,
    }),
  );

test('an update that reached its version is done', { skip: NO_SCRIPTS }, async () => {
  await runUpdate('2.0.0', echoAnswer('updated'));
  assert.deepEqual(done, ['updated a@tmk 1.0.0 → 2.0.0']);
  assert.deepEqual(failures, []);
});

test('an update that stayed behind is a problem, though claude exits 0', { skip: NO_SCRIPTS }, async (t) => {
  const write = t.mock.method(process.stdout, 'write');
  await runUpdate('2.0.0', echoAnswer('up_to_date'));
  // The test runner reports through stdout too, in buffers: the progress line is the strings.
  const printed = write.mock.calls
    .map((c) => c.arguments[0])
    .filter((text) => typeof text === 'string')
    .join('');
  write.mock.restore();
  assert.deepEqual(done, []);
  assert.deepEqual(failures, ['a@tmk is still at 1.0.0; this release has 2.0.0']);
  assert.match(printed, /failed/);
  assert.doesNotMatch(printed, /done/);
});

test('an update that got only part of the way names where it is', { skip: NO_SCRIPTS }, async () => {
  await runUpdate('3.0.0', echoAnswer('updated'));
  assert.deepEqual(done, []);
  assert.deepEqual(failures, ['a@tmk is still at 2.0.0; this release has 3.0.0']);
});

test('an update to a newer version than this release has names that one', { skip: NO_SCRIPTS }, async () => {
  await runUpdate('1.5.0', echoAnswer('updated'));
  assert.deepEqual(done, ['updated a@tmk 1.0.0 → 2.0.0']);
  assert.deepEqual(failures, []);
});

// An assumed shape, never seen from claude.
test('an update whose answer names no version is a problem', { skip: NO_SCRIPTS }, async () => {
  await runUpdate('2.0.0', 'exit 0');
  assert.deepEqual(done, []);
  assert.deepEqual(failures, ['a@tmk: claude named no version after the update; this release has 2.0.0']);
});

test("an update that fails keeps claude's error", { skip: NO_SCRIPTS }, async () => {
  await runUpdate('2.0.0', 'echo offline >&2; exit 1');
  assert.deepEqual(done, []);
  assert.deepEqual(failures, ['updated a@tmk 1.0.0 → 2.0.0: offline']);
});
