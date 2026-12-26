import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import { copyLibraries } from '../src/libraries.ts';

const REPO = join(import.meta.dirname, '../../..');
const PLUGIN = 'plugins/shared/diagrams';
const MODULES = ['bpmn-auto-layout', 'bpmn-moddle', 'min-dash', 'moddle', 'moddle-xml', 'saxen'].map((m) => `${m}.mjs`);
const { dependencies }: { dependencies: Record<string, string> } = JSON.parse(
  readFileSync(join(REPO, PLUGIN, 'package.json'), 'utf8'),
);

// A temporary root with the plugin's package.json and, unless told otherwise, the repository's node_modules.
function fixture(t: TestContext, installed = true) {
  const root = mkdtempSync(join(tmpdir(), 'libraries-'));
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(join(root, PLUGIN), { recursive: true });
  copyFileSync(join(REPO, PLUGIN, 'package.json'), join(root, PLUGIN, 'package.json'));
  copyFileSync(join(REPO, PLUGIN, 'licences.txt'), join(root, PLUGIN, 'licences.txt'));
  if (installed) symlinkSync(join(REPO, 'node_modules'), join(root, 'node_modules'), 'junction');
  return { root, lib: join(root, PLUGIN, 'lib') };
}

test('lib holds exactly the files the scripts open', (t) => {
  const { root, lib } = fixture(t);
  copyLibraries(root);
  assert.deepEqual(
    readdirSync(lib).sort(),
    [
      ...MODULES,
      'bpmn-navigated-viewer.production.min.js',
      'libavoid.mjs',
      'libavoid.wasm',
      'marked.umd.js',
      'mermaid.min.js',
      'package-licences.txt',
      'tree-sitter-c_sharp.wasm',
      'tree-sitter-javascript.wasm',
      'tree-sitter-python.wasm',
      'tree-sitter-rust.wasm',
      'tree-sitter-tsx.wasm',
      'tree-sitter-typescript.wasm',
      'web-tree-sitter.mjs',
      'web-tree-sitter.wasm',
    ].sort(),
  );
});

test('every listed library is copied with its licence and version', (t) => {
  const { root, lib } = fixture(t);
  copyLibraries(root);
  const lines = readFileSync(join(lib, 'package-licences.txt'), 'utf8').split(/\r?\n/);
  for (const [name, version] of Object.entries(dependencies)) assert.ok(lines.includes(`${name} ${version}`), name);
  // The LGPL asks for the source of exactly the version that ships.
  assert.ok(lines.includes(`https://github.com/Aksem/libavoid-js/tree/v${dependencies['libavoid-js']}`));
  const licences = lines.join('\n');
  for (const name of ['bpmn-js', 'libavoid-js', 'mermaid', 'min-dash']) {
    const text = readFileSync(join(REPO, 'node_modules', name, 'LICENSE'), 'utf8').replaceAll('\r\n', '\n');
    assert.ok(licences.includes(text), `the licence text of ${name}`);
  }
});

test('the copied modules import only each other', async (t) => {
  const { root, lib } = fixture(t);
  copyLibraries(root);
  for (const file of MODULES)
    assert.doesNotMatch(readFileSync(join(lib, file), 'utf8'), /^(import\b.*|\}) from ['"][^.]/m, file);
  // Without node_modules a bare import fails here as it would on a user's machine.
  unlinkSync(join(root, 'node_modules'));
  const { layoutProcess } = await import(pathToFileURL(join(lib, 'bpmn-auto-layout.mjs')).href);
  assert.equal(typeof layoutProcess, 'function');
});

// A root that lists only bpmn-moddle, and a function that installs an ES module, in the root or in another package.
function fakePackages(t: TestContext) {
  const { root, lib } = fixture(t, false);
  writeFileSync(join(root, PLUGIN, 'package.json'), '{ "dependencies": { "bpmn-moddle": "1.0.0" } }');
  const install = (
    name: string,
    code: string,
    { version = '1.0.0', into = '', files = { LICENSE: 'text' }, json = {} }: any = {},
  ) => {
    const folder = join(root, into, 'node_modules', name);
    mkdirSync(folder, { recursive: true });
    const base = { name, version, license: 'MIT', repository: 'https://example.com', exports: { '.': './a.js' } };
    writeFileSync(join(folder, 'package.json'), JSON.stringify({ ...base, ...json }));
    for (const [file, text] of Object.entries(files)) writeFileSync(join(folder, file), text as string);
    writeFileSync(join(folder, 'a.js'), code);
  };
  return { root, lib, install };
}

test('only imports are rewritten, not other lines that hold a string', (t) => {
  const { root, lib, install } = fakePackages(t);
  const other = `export const NAME = 'bpmn';\nexport default "bpmn";\nimportant('bpmn');\n`;
  install('bpmn-moddle', `import 'min-dash';\nimport {\n  a\n} from "saxen";\nexport * from 'moddle';\n${other}`);
  for (const name of ['min-dash', 'saxen', 'moddle']) install(name, 'export const a = 1;\n');
  copyLibraries(root);
  assert.equal(
    readFileSync(join(lib, 'bpmn-moddle.mjs'), 'utf8'),
    `import './min-dash.mjs';\nimport {\n  a\n} from "./saxen.mjs";\nexport * from './moddle.mjs';\n${other}`,
  );
});

test('a module in several files, or needed in two versions, stops the copy', (t) => {
  const { root, install } = fakePackages(t);
  for (const other of ['./b.js', 'node:fs']) {
    install('bpmn-moddle', `import '${other}';\n`);
    assert.throws(() => copyLibraries(root), new Error(`bpmn-moddle is no longer one file: it imports ${other}`));
  }
  install('bpmn-moddle', `import 'moddle';\nimport 'saxen';\n`);
  install('moddle', '');
  install('saxen', `import 'moddle';\n`);
  install('moddle', '', { version: '2.0.0', into: 'node_modules/saxen' });
  assert.throws(() => copyLibraries(root), new Error('two versions of moddle are needed: 1.0.0 and 2.0.0'));
});

test('a package without a licence needs its entry in licences.txt, by name', (t) => {
  const { root, lib, install } = fakePackages(t);
  install('bpmn-moddle', '', { files: {} });
  const rule = '='.repeat(80);
  const licences = join(root, PLUGIN, 'licences.txt');
  writeFileSync(licences, `${rule}\nbpmn-moddle 9.9.9\nMIT\nhttps://example.com\n${rule}\n\ntext\n`);
  copyLibraries(root);
  assert.match(readFileSync(join(lib, 'package-licences.txt'), 'utf8'), /\nsee \.\.\/licences\.txt\n/);
  for (const text of ['Here bpmn-moddle is only mentioned in a sentence.\n', `${rule}\nbpmn-moddle-xml 1.0.0\n`]) {
    writeFileSync(licences, text);
    assert.throws(
      () => copyLibraries(root),
      new Error('bpmn-moddle has no licence file, and licences.txt has no entry for it'),
    );
  }
});

test('a package of another shape is named', (t) => {
  const { root, install } = fakePackages(t);
  for (const repository of [undefined, { type: 'git' }]) {
    install('bpmn-moddle', '', { json: { repository } });
    assert.throws(() => copyLibraries(root), new Error('bpmn-moddle: its package.json has no repository address'));
  }
  for (const exports of [undefined, { '.': { default: './a.js' } }, { '.': { import: { default: './a.js' } } }]) {
    install('bpmn-moddle', '', { json: { exports } });
    assert.throws(
      () => copyLibraries(root),
      new Error('bpmn-moddle: its package.json names no ES module in "exports"'),
    );
  }
});

test('every usual name of a licence file is found', (t) => {
  const { root, lib, install } = fakePackages(t);
  for (const file of ['ThirdPartyNotices.txt', 'third-party-notices.md', 'THIRD_PARTY_NOTICES']) {
    install('bpmn-moddle', '', { files: { [file]: `text of ${file}` } });
    copyLibraries(root);
    assert.match(readFileSync(join(lib, 'package-licences.txt'), 'utf8'), new RegExp(`text of ${file}`));
  }
});

test('a changed library is copied again', (t) => {
  const { root, lib } = fixture(t);
  copyLibraries(root);
  const marked = readFileSync(join(lib, 'marked.umd.js'), 'utf8');
  writeFileSync(join(lib, 'marked.umd.js'), 'an older version');
  writeFileSync(join(lib, 'old.js'), '');
  const before = new Date('2020-01-01');
  utimesSync(join(lib, 'mermaid.min.js'), before, before);
  copyLibraries(root);
  assert.equal(readFileSync(join(lib, 'marked.umd.js'), 'utf8'), marked);
  assert.ok(!readdirSync(lib).includes('old.js'));
  assert.equal(statSync(join(lib, 'mermaid.min.js')).mtimeMs, before.getTime());
});

test('a missing library is named', (t) => {
  const { root } = fixture(t, false);
  assert.throws(() => copyLibraries(root), /is not installed: run npm ci/);
});

// With a package.json and a lockfile in the package, Claude Code would install all of it (ADR 0028).
test('the package list never ships', () => {
  const catalog: { name: string; resources: string[] }[] = JSON.parse(
    readFileSync(join(REPO, 'plugins/catalog.json'), 'utf8'),
  );
  const { resources } = catalog.find((p) => p.name === 'diagrams')!;
  assert.deepEqual(
    resources.filter((r) => ['package.json', 'package-lock.json'].includes(r)),
    [],
  );
});
