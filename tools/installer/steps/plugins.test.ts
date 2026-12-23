import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { done, failures } from '../context.ts';
import { OFFICIAL } from '../core/plugins.ts';
import { marketplaceArg } from '../core/release.ts';
import { addMarketplaces } from './plugins.ts';

const NO_SCRIPTS = process.platform === 'win32' && 'the fake claude is a shell script';

beforeEach(() => {
  done.length = 0;
  failures.length = 0;
});

// The commands addMarketplaces gives a claude that answers `marketplace update` with the shell command `update`.
async function commands(update: string) {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-plugins-'));
  const log = join(dir, 'log');
  const script = `#!/bin/sh\necho "$*" >> '${log}'\n[ "$3" != update ] || { ${update}; }\n`;
  writeFileSync(join(dir, 'claude'), script, { mode: 0o755 });
  const before = process.env.PATH;
  process.env.PATH = dir;
  try {
    await addMarketplaces([{ name: OFFICIAL }]);
  } finally {
    process.env.PATH = before;
  }
  return readFileSync(log, 'utf8').trim().split('\n');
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
