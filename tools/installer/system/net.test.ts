// Against local servers: real fetch, real TLS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer as createHttp, type Server } from 'node:http';
import { createServer as createHttps } from 'node:https';
import tls from 'node:tls';
import { stopLocalServer, trustSystemCerts } from './net.ts';

const fixture = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url));
const listen = (server: Server) =>
  new Promise<string>((resolve) =>
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      resolve(`127.0.0.1:${port}`);
    }),
  );

// The ESET fix rests on this: fetch has no CA option, so a root reaches it only through the default store.
test('fetch trusts a root once it is in the default CA store', async () => {
  const server = createHttps({ key: fixture('localhost.key'), cert: fixture('localhost.pem') }, (_, res) =>
    res.end('ok'),
  ).unref();
  const url = `https://${await listen(server)}/`;
  const before = tls.getCACertificates('default');
  try {
    await assert.rejects(fetch(url));
    tls.setDefaultCACertificates([...before, fixture('test-ca.pem').toString()]);
    assert.equal(await (await fetch(url)).text(), 'ok');
  } finally {
    tls.setDefaultCACertificates(before);
    server.close();
  }
});

test('trustSystemCerts adds the OS store to the roots fetch trusts', () => {
  const before = tls.getCACertificates('default');
  try {
    assert.equal(trustSystemCerts(), undefined);
    const now = new Set(tls.getCACertificates('default'));
    for (const cert of [...before, ...tls.getCACertificates('system')]) assert.ok(now.has(cert));
  } finally {
    tls.setDefaultCACertificates(before);
  }
});

const portOf = async (server: Server) => Number((await listen(server)).split(':')[1]);

test('stopLocalServer posts /shutdown and waits for the port to close', async () => {
  const server = createHttp((req, res) => {
    res.end('bye');
    if (req.url === '/shutdown' && req.method === 'POST')
      setTimeout(() => {
        server.close();
        server.closeAllConnections();
      }, 50);
  }).unref();
  const port = await portOf(server);
  assert.equal(await stopLocalServer(port), true);
  assert.equal(await stopLocalServer(port, 200), true, 'nothing listens any more');
});

test('stopLocalServer reports a server that stays up', async () => {
  const server = createHttp((_, res) => res.end('no')).unref();
  const port = await portOf(server);
  try {
    assert.equal(await stopLocalServer(port, 300), false);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
