import { test } from 'node:test';
import assert from 'node:assert/strict';
import tls from 'node:tls';
import { trustSystemCerts } from './net.ts';

test('trustSystemCerts adds the OS store to the roots fetch trusts', () => {
  tls.setDefaultCACertificates(tls.getCACertificates('default'));
  const before = tls.getCACertificates('default');
  try {
    assert.equal(trustSystemCerts(), undefined);
    const now = new Set(tls.getCACertificates('default'));
    for (const cert of [...before, ...tls.getCACertificates('system')]) assert.ok(now.has(cert));
  } finally {
    tls.setDefaultCACertificates(before);
  }
});
