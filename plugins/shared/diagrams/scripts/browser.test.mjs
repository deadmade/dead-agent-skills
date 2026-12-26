import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { withBrowser } from './browser.mjs';

const temp = () => mkdtempSync(join(tmpdir(), 'browser-'));
const NO_SCRIPTS = process.platform === 'win32' && 'the fake browsers are shell scripts';
const ALWAYS_SEARCHED = process.platform === 'darwin' && '/Applications is always searched';

// Runs `withBrowser(<use>)` for a user who has only `fakes`: the shell script of each chrome-<number>, builtins only.
// Returns { result } or { error }, the message.
async function run(use, { fakes = {}, env } = {}) {
  const home = temp();
  for (const [number, script] of Object.entries(fakes)) {
    const folder = join(home, '.agent-browser', 'browsers', `chrome-${number}`);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'chrome'), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  }
  const code = `import { withBrowser } from ${JSON.stringify(new URL('browser.mjs', import.meta.url))};
const said = await withBrowser(${use}).then((result) => ({ result }), (e) => ({ error: e.message }));
console.log(JSON.stringify(said));`;
  const { stdout } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', code], {
    env: { HOME: home, USERPROFILE: home, PATH: temp(), ...env },
  });
  return JSON.parse(stdout);
}

test('a WEB_MCP_CHROME that is no file', async () => {
  const { error } = await run(`(load) => load('')`, { env: { WEB_MCP_CHROME: join(temp(), 'missing') } });
  assert.match(error, /WEB_MCP_CHROME names .* which is not a file/);
});

test('no browser', { skip: ALWAYS_SEARCHED }, async () => {
  const { error } = await run(`(load) => load('')`);
  assert.match(error, /^No browser was found\. Install Chrome, Chromium or Edge/);
});

test('a broken browser is followed by the next, which is kept', { skip: NO_SCRIPTS }, async () => {
  const log = join(temp(), 'log');
  const fakes = { 10: `echo broken >> '${log}'; exit 1`, 9: `echo works >> '${log}'; printf '<p>ok</p>'` };
  const { result } = await run(`async (load) => [await load(''), await load('')]`, { fakes });
  assert.deepEqual(result, ['<p>ok</p>', '<p>ok</p>']);
  assert.equal(readFileSync(log, 'utf8'), 'broken\nworks\nworks\n');
});

test('only broken browsers: the first one is named', { skip: NO_SCRIPTS || ALWAYS_SEARCHED }, async () => {
  const { error } = await run(`(load) => load('')`, { fakes: { 2: 'exit 3', 1: 'exit 4' } });
  assert.match(
    error,
    /chrome-2\S* did not start \(exit code 3, no page\)\. Either it is broken: .* outside the sandbox\.$/,
  );
});

test('a broken browser is named with what it says', { skip: NO_SCRIPTS || ALWAYS_SEARCHED }, async () => {
  // Chromium's own lines: the first is in every run on a machine without a desktop.
  const fake = `echo "
[7:12:1223/183159.596726:ERROR:dbus/bus.cc:405] Failed to connect to the bus: No such file or directory
[7:7:1223/183128.549212:ERROR:content/browser/zygote_host/zygote_host_impl_linux.cc:118] Running as root without --no-sandbox is not supported. See https://crbug.com/638180.
[1223/183128.641962:ERROR:third_party/crashpad/crashpad/util/process/process_memory_range.cc:75] read out of range" >&2
exit 1`;
  const { error } = await run(`(load) => load('')`, { fakes: { 1: fake } });
  assert.match(
    error,
    /did not start \(exit code 1, no page: Running as root without --no-sandbox is not supported\. See https:\/\/crbug\.com\/638180\)\. Either it is broken: .* outside the sandbox\.$/,
  );
});

test('the reason is a fatal line, then an error, then any other', { skip: NO_SCRIPTS || ALWAYS_SEARCHED }, async () => {
  const dbus = '[7:12:1223/183159.596726:ERROR:dbus/bus.cc:405] dbus words';
  const warning = '[7:7:1223/183128.549212:WARNING:a.cc(1)] warning words';
  const error = '[7:7:1223/183128.549212:ERROR:a.cc(1)] error words';
  const fatal = '[7:7:1223/183128.549212:FATAL:a.cc(1)] fatal words';
  const says = async (...lines) => {
    const fake = `echo '${lines.join('\n')}' >&2; exit 1`;
    return (await run(`(load) => load('')`, { fakes: { 1: fake } })).error;
  };
  assert.match(await says(dbus, warning, error, fatal), /no page: fatal words\)/);
  assert.match(await says(dbus, warning, error), /no page: error words\)/);
  assert.match(await says(dbus, warning, 'unmarked words'), /no page: warning words\)/);
  assert.match(await says(dbus), /no page\)/);
});

test('a browser that prints too much is named, and no other is tried', { skip: NO_SCRIPTS }, async () => {
  const started = join(temp(), 'started');
  const flood = `s=0123456789abcdef; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21; do s=$s$s; done; while :; do echo "$s"; done`;
  const fakes = { 2: flood, 1: `echo one > '${started}'; echo one` };
  const { error } = await run(`(load) => load('')`, { fakes });
  assert.match(error, /chrome-2\S* printed more than 256 MB\. /);
  assert.doesNotMatch(error, /got stuck/);
  assert.ok(!existsSync(started));
});

test('a browser that failed is the reason when no time is left for the next', { skip: NO_SCRIPTS }, async () => {
  const started = join(temp(), 'started');
  const use = `(load) => {
    let calls = 0;
    performance.now = () => (calls++ < 2 ? 0 : 60000);
    return load('', { until: 30000 });
  }`;
  const fakes = { 3: 'exit 3', 2: 'exit 4', 1: `echo one > '${started}'; echo one` };
  const { error } = await run(use, { fakes });
  assert.match(error, /chrome-3\S* did not start \(exit code 3, no page\)/);
  assert.ok(!existsSync(started));
});

test('a very long line of a broken browser is cut', { skip: NO_SCRIPTS || ALWAYS_SEARCHED }, async () => {
  const { error } = await run(`(load) => load('')`, { fakes: { 1: `echo ${'x'.repeat(5000)} >&2` } });
  assert.match(error, /no page: x{250}…\)\. Either/);
});

test('a browser that gives no page is followed by the next', { skip: NO_SCRIPTS }, async () => {
  const { result } = await run(`(load) => load('')`, { fakes: { 2: 'exit 0', 1: 'echo one' } });
  assert.equal(result, 'one\n');
});

test('a browser that takes no picture is followed by the next', { skip: NO_SCRIPTS }, async () => {
  const picture = join(temp(), 'a.png');
  writeFileSync(picture, 'an older picture');
  const shoots = 'for a; do case $a in --screenshot=*) printf new > "${a#*=}";; esac; done; echo one';
  const use = `(load) => load('', { picture: ${JSON.stringify(picture)} })`;
  const { result } = await run(use, { fakes: { 2: 'echo two', 1: shoots } });
  assert.equal(result, 'one\n');
  assert.equal(readFileSync(picture, 'utf8'), 'new');
});

test('a stuck browser is named with its time, and no other is tried', { skip: NO_SCRIPTS }, async () => {
  const started = join(temp(), 'started');
  const fakes = { 2: `trap '' TERM; while :; do :; done`, 1: `echo one > '${started}'; echo one` };
  const { error } = await run(`(load) => load('', { until: performance.now() + 500 })`, { fakes });
  assert.match(error, /chrome-2\S* got stuck \(it took over \d.* outside the sandbox\.$/);
  assert.ok(!existsSync(started));
});

test('no browser is started when the time is up', { skip: NO_SCRIPTS }, async () => {
  const started = join(temp(), 'started');
  const { error } = await run(`(load) => load('', { until: performance.now() })`, {
    fakes: { 1: `echo one > '${started}'; echo one` },
  });
  assert.equal(error, 'no time was left to start a browser');
  assert.ok(!existsSync(started));
});

test('the temporary folder is gone', { skip: NO_SCRIPTS }, async () => {
  // Prints its profile's folder, if that lies beside the page.
  const fake =
    'for a; do case $a in --user-data-dir=*) p=${a#*=};; esac; done; [ -f "${p%/*}/page.html" ] && printf %s "$p"';
  const { result, error } = await run(`(load) => load('')`, { fakes: { 1: fake } });
  assert.ok(result, error);
  assert.ok(!existsSync(dirname(result)));
});

// Returns the DOM of `page` in this machine's own browser. Skips the test and returns nothing if there is none.
async function loadReal(t, page) {
  try {
    return await withBrowser((load) => load(page));
  } catch (e) {
    if (process.env.CI || !e.message.startsWith('No browser was found')) throw e;
    t.skip('no browser on this machine');
  }
}

test('a real browser returns the page after its scripts', async (t) => {
  const page = `<!doctype html><title>no</title><script>setTimeout(() => (document.title = 'done'), 200)</script>`;
  const dom = await loadReal(t, page);
  if (dom) assert.match(dom, /<title>done<\/title>/);
});

test('a real browser reaches no host', async (t) => {
  let requests = 0;
  const server = createServer((_, response) => {
    requests++;
    response.end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  await loadReal(t, `<!doctype html><script src="http://127.0.0.1:${server.address().port}/"></script>`);
  assert.equal(requests, 0);
});
