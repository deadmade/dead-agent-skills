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

test('only imports are rewritten, not other lines that hold a string', (t) => {
  const { root, lib } = fixture(t, false);
  const install = (name: string, code: string) => {
    const folder = join(root, 'node_modules', name);
    mkdirSync(folder, { recursive: true });
    const json = {
      name,
      version: '1.0.0',
      license: 'MIT',
      repository: 'https://example.com',
      exports: { '.': './a.js' },
    };
    writeFileSync(join(folder, 'package.json'), JSON.stringify(json));
    writeFileSync(join(folder, 'a.js'), code);
  };
  writeFileSync(join(root, PLUGIN, 'package.json'), '{ "dependencies": { "bpmn-moddle": "1.0.0" } }');
  const other = `export const NAME = 'bpmn';\nexport default "bpmn";\nimportant('bpmn');\n`;
  install('bpmn-moddle', `import 'min-dash';\nimport {\n  a\n} from "saxen";\nexport * from 'moddle';\n${other}`);
  for (const name of ['min-dash', 'saxen', 'moddle']) install(name, 'export const a = 1;\n');
  copyLibraries(root);
  assert.equal(
    readFileSync(join(lib, 'bpmn-moddle.mjs'), 'utf8'),
    `import './min-dash.mjs';\nimport {\n  a\n} from "./saxen.mjs";\nexport * from './moddle.mjs';\n${other}`,
  );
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
