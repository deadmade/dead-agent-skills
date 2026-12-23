#!/usr/bin/env node
// harness-compiler build | validate | lint
import { join } from 'node:path';
import { build } from './emit/commands.ts';
import { copyLibraries } from './libraries.ts';
import { lintPlugins, loadAllowlist } from './lint.ts';
import { loadPlugins } from './load.ts';

const root = join(import.meta.dirname, '../../..');
const [command = 'build'] = process.argv.slice(2);
try {
  if (command === 'build') {
    copyLibraries(root);
    const built = build(root);
    for (const [conductor, length] of Object.entries(built.lengths)) console.log(`${conductor}: ${length} characters`);
    for (const p of built.problems) console.error(`problem: ${p}`);
    console.log('Updated the native distribution and its marketplace.');
    // The tree is written either way; a built-text problem still fails the run (prepack, release.yml).
    if (built.problems.length) process.exitCode = 1;
  } else if (command === 'validate') {
    const plugins = loadPlugins(root);
    console.log(`${plugins.length} plugins valid.`);
  } else if (command === 'lint') {
    const sources = loadPlugins(root).map((p) => p.source);
    const problems = lintPlugins(root, loadAllowlist(join(import.meta.dirname, 'lint-allowlist.json')), sources);
    if (problems.length) {
      console.error(problems.map((p) => `${p.file}${p.line ? ':' + p.line : ''}: ${p.message}`).join('\n'));
      process.exitCode = 1;
    } else console.log('plugins/ is agent-neutral.');
  } else throw new Error(`Unknown command "${command}". Use build, validate or lint.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
