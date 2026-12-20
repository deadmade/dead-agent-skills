import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKETPLACE, marketplaceArg, installerUrl, newerInstaller } from './release.ts';

const repository = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')).repository;

test('the installer names the marketplace as the build does', () => {
  const built = readFileSync(new URL('../../../.claude-plugin/marketplace.json', import.meta.url), 'utf8');
  assert.equal(MARKETPLACE, JSON.parse(built).name);
});

test('the marketplace follows its release branch; the installer comes from its own release', () => {
  assert.equal(marketplaceArg(), `${repository}@release`);
  assert.equal(installerUrl('1.2.3'), `https://github.com/${repository}/releases/download/v1.2.3/installer.tgz`);
  assert.equal(newerInstaller(installerUrl('1.10.0'), '1.9.9'), '1.10.0');
  for (const location of [installerUrl('1.2.3'), installerUrl('1.2.2'), null, 'https://example.com/v9.0.0/x.tgz'])
    assert.equal(newerInstaller(location, '1.2.3'), undefined);
});
