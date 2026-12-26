// Copies the library files that the diagrams plugin opens, and their licences, from node_modules into its lib/.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { basename, dirname, join } from 'node:path';

// Package -> the files it gives, each with its name in lib/ where that differs. 'module' is one ES module, copied
// together with the packages it imports.
const LIBRARIES: Record<string, [file: string, as?: string][] | 'module'> = {
  'bpmn-auto-layout': 'module',
  'bpmn-js': [['dist/bpmn-navigated-viewer.production.min.js']],
  'bpmn-moddle': 'module',
  'libavoid-js': [['dist/index-node.mjs', 'libavoid.mjs'], ['dist/libavoid.wasm']],
  marked: [['lib/marked.umd.js']],
  mermaid: [['dist/mermaid.min.js']],
  'tree-sitter-c-sharp': [['tree-sitter-c_sharp.wasm']],
  'tree-sitter-javascript': [['tree-sitter-javascript.wasm']],
  'tree-sitter-python': [['tree-sitter-python.wasm']],
  'tree-sitter-rust': [['tree-sitter-rust.wasm']],
  'tree-sitter-typescript': [['tree-sitter-tsx.wasm'], ['tree-sitter-typescript.wasm']],
  'web-tree-sitter': [['web-tree-sitter.js', 'web-tree-sitter.mjs'], ['web-tree-sitter.wasm']],
};
const LICENCE_FILE = /^(licen[cs]e|copying|notice|third[_-]?party[_-]?notices)/i;
const IMPORT = /^(import *|(?:(?:import|export)\b[^'"\n]*|\} *)from *)(['"])([^'"]+)\2/gm;

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8'));

// The package as `importer`, an absolute package.json, would get it: some are installed in two versions.
function findPackage(name: string, importer: string) {
  let file: string | undefined;
  try {
    file = findPackageJSON(name, importer);
  } catch {
    // Reported below.
  }
  if (!file) throw new Error(`${name} is not installed: run npm ci`);
  return { file, dir: dirname(file), json: readJson(file) };
}

// licences.txt has an entry for a package where a line of 80 '=' is followed by a line that starts with its name.
function hasEntry(name: string, plugin: string) {
  const file = join(plugin, 'licences.txt');
  const entry = new RegExp(`^={80}\\r?\\n${name.replace(/[^\w]/g, '\\$&')} `, 'm');
  return existsSync(file) && entry.test(readFileSync(file, 'utf8'));
}

function licenceEntry(name: string, dir: string, { version, license, repository }: any, plugin: string) {
  const url = repository?.url ?? repository;
  if (typeof url !== 'string') throw new Error(`${name}: its package.json has no repository address`);
  let address = url.replace(/^git\+/, '').replace(/\.git$/, '');
  // The LGPL asks for the source of the version that ships.
  if (name === 'libavoid-js') address += `/tree/v${version}`;
  const texts = readdirSync(dir)
    .filter((file) => LICENCE_FILE.test(file))
    .map((file) => readFileSync(join(dir, file), 'utf8'));
  const rule = '='.repeat(80);
  if (!texts.length && !hasEntry(name, plugin))
    throw new Error(`${name} has no licence file, and licences.txt has no entry for it`);
  const text = texts.join('\n\n') || 'see ../licences.txt';
  return `${rule}\n${name} ${version}\n${license}\n${address}\n${rule}\n\n${text}\n`;
}

export function copyLibraries(root: string): void {
  const plugin = join(root, 'plugins/shared/diagrams');
  const manifest = join(plugin, 'package.json');
  const files = new Map<string, Buffer>();
  const licences = new Map<string, string>();
  const modules = new Map<string, string>();

  const copyModule = (name: string, importer: string) => {
    const { file, dir, json } = findPackage(name, importer);
    const copied = modules.get(name);
    if (copied === json.version) return;
    if (copied) throw new Error(`two versions of ${name} are needed: ${copied} and ${json.version}`);
    modules.set(name, json.version);
    licences.set(name, licenceEntry(name, dir, json, plugin));
    const entry = json.exports?.['.'];
    const path = typeof entry === 'string' ? entry : entry?.import;
    if (typeof path !== 'string') throw new Error(`${name}: its package.json names no ES module in "exports"`);
    const code = readFileSync(join(dir, path), 'utf8').replace(IMPORT, (_, head, quote, imported) => {
      if (/^(\.|node:)/.test(imported)) throw new Error(`${name} is no longer one file: it imports ${imported}`);
      copyModule(imported, file);
      return `${head}${quote}./${imported}.mjs${quote}`;
    });
    files.set(`${name}.mjs`, Buffer.from(code));
  };

  for (const name of Object.keys(readJson(manifest).dependencies)) {
    const library = LIBRARIES[name];
    if (!library) throw new Error(`${name} is not in the table of tools/harness-compiler/src/libraries.ts`);
    if (library === 'module') {
      copyModule(name, manifest);
      continue;
    }
    const { dir, json } = findPackage(name, manifest);
    licences.set(name, licenceEntry(name, dir, json, plugin));
    for (const [file, as = basename(file)] of library) files.set(as, readFileSync(join(dir, file)));
  }
  files.set('package-licences.txt', Buffer.from([...licences.values()].join('\n')));

  const lib = join(plugin, 'lib');
  mkdirSync(lib, { recursive: true });
  for (const name of readdirSync(lib)) if (!files.has(name)) rmSync(join(lib, name), { recursive: true });
  for (const [name, bytes] of files) {
    const path = join(lib, name);
    if (!existsSync(path) || !readFileSync(path).equals(bytes)) writeFileSync(path, bytes);
  }
}
