// Repo checks for the pre-commit hook: the neutral plugin definitions validate and compile into the generated
// distribution (built here, gitignored, so later tests read a fresh tree), everything carries package.json's version,
// and every tracked test file is run by a suite (scripts/test.mjs). Skips `claude plugin validate` when claude
// isn't on PATH (nix flake check sandbox), unless --strict makes that a failure.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseToml } from 'smol-toml';
import { build } from '../tools/harness-compiler/src/emit/commands.ts';
import { composeFlows } from '../tools/harness-compiler/src/flows/compose.ts';
import { copyLibraries } from '../tools/harness-compiler/src/libraries.ts';
import { loadPlugins } from '../tools/harness-compiler/src/load.ts';
import { TOKENS } from '../tools/harness-compiler/src/templates/hosts/claude-code.ts';
import { startSync, which } from '../tools/installer/system/proc.ts';
import {
  checkOverrides,
  checkPackPaths,
  checkShapes,
  checkSkillPaths,
  checkUseNames,
  currentDeps,
  expectedDeps,
  FLOWS,
  packs,
  renderTree,
  withTree,
} from './flows-uses.mjs';
import { layoutProblems } from './test.mjs';
import { contrastProblems, readTheme, staleCopies } from './theme-copies.mjs';

// Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers never run in this synchronous script and replace
// the default terminate, so a kill or a timeout would not stop the run.
for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);

process.chdir(join(import.meta.dirname, '..'));

const MARKETPLACE = '.claude-plugin/marketplace.json';
const problems = [];

// --- the diagrams plugin's libraries, which loading the plugins needs. Without them nothing below can run. ---
try {
  copyLibraries(process.cwd());
} catch (error) {
  console.error(`✗ ${error.message}`);
  process.exit(1);
}

// --- neutral definitions: catalog, plugin.json and hooks parse, and every dependency exists ---
let plugins = [];
try {
  plugins = loadPlugins('.');
} catch (error) {
  problems.push(`harness-compiler validate: ${error.message}`);
}
// --- build the generated distribution and its marketplace; what the built-text checks find fails the run ---
try {
  problems.push(...build('.').problems.map((p) => `flows: ${p}`));
} catch (error) {
  problems.push(`harness-compiler build: ${error.message}`);
}
// --- the sources name no harness (tools/harness-compiler/src/lint.ts) ---
const lint = spawnSync(process.execPath, ['tools/harness-compiler/src/cli.ts', 'lint'], { encoding: 'utf8' });
if (lint.status !== 0) problems.push(`harness-compiler lint failed:\n${lint.stdout}${lint.stderr}`);

// --- claude plugin validate, on what Claude Code actually loads: the generated tree ---
const market = JSON.parse(readFileSync(MARKETPLACE, 'utf8'));
const claude = which('claude');
if (!claude) {
  if (process.argv.includes('--strict')) problems.push('claude not on PATH: claude plugin validate did not run');
  else console.log('claude not on PATH: skipping claude plugin validate');
} else
  for (const target of ['.', ...market.plugins.map((p) => p.source)]) {
    const r = startSync(claude, ['plugin', 'validate', target]);
    if (r.status !== 0) problems.push(`claude plugin validate ${target} failed:\n${r.stdout}${r.stderr}`);
  }

// --- the layout guard: every tracked first-party test file is run by a suite (scripts/test.mjs) ---
const git = which('git');
if (!git) problems.push('git ls-files failed: git not on PATH; the layout guard did not run');
else {
  const r = startSync(git, ['ls-files', '-z']);
  if (r.status === 0) {
    try {
      problems.push(...layoutProblems('.', r.stdout.split('\0').filter(Boolean)));
    } catch (error) {
      problems.push(`layout guard: ${error.message}`);
    }
  } else {
    const why = r.stderr?.split(/\r?\n/)[0] || r.error?.message || `killed by ${r.signal}`;
    problems.push(`git ls-files failed: ${why}; the layout guard did not run`);
  }
}

// --- the marketplace lists the catalog's plugins, and cross-marketplace dependencies are allowed ---
const crossAllowed = market.allowCrossMarketplaceDependenciesOn ?? [];
for (const plugin of plugins) {
  for (const dep of plugin.manifest.dependencies)
    if (dep.marketplace && !crossAllowed.includes(dep.marketplace))
      problems.push(
        `${plugin.name}: dependency ${dep.name}@${dep.marketplace} needs ${dep.marketplace} in allowCrossMarketplaceDependenciesOn`,
      );
}
const listed = new Set(market.plugins.map((p) => p.name));
for (const plugin of plugins) if (!listed.has(plugin.name)) problems.push(`${MARKETPLACE}: ${plugin.name} is missing`);

// --- flows: each conductor's composed uses, and what is generated from them (scripts/flows-uses.mjs) ---
let uses;
try {
  ({ uses } = composeFlows(FLOWS, TOKENS));
} catch (error) {
  problems.push(`flows compose: ${error.message}`);
}
problems.push(
  ...checkUseNames('.', uses ?? {}),
  ...checkOverrides('.'),
  ...checkPackPaths('.'),
  ...checkSkillPaths('.'),
  ...checkShapes('.'),
);
const regen = 'run node scripts/flows-uses.mjs';
if (uses && JSON.stringify(currentDeps('.')) !== JSON.stringify(expectedDeps(uses, packs('.'))))
  problems.push(
    `${FLOWS}/plugin.json and plugins/catalog.json: flows dependencies differ from the conductors' uses: ${regen}`,
  );
// A Windows checkout has CRLF; the generated tree is LF.
const flowsReadme = readFileSync(`${FLOWS}/README.md`, 'utf8').replace(/\r\n/g, '\n');
if (uses && withTree(flowsReadme, renderTree(uses)) !== flowsReadme)
  problems.push(`${FLOWS}/README.md: uses tree is stale: ${regen}`);

// --- the diagrams plugin's copy of the plan parser: no plugin can import another's file ---
const GLANCE = `${FLOWS}/scripts/glance.mjs`;
const GLANCE_COPY = 'plugins/shared/diagrams/scripts/glance.mjs';
const [glance, glanceCopy] = [GLANCE, GLANCE_COPY].map((f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
if (glance !== glanceCopy) problems.push(`${GLANCE_COPY} differs from ${GLANCE}: cp the second over the first`);

// --- the Theme: its contrast floors and the copy each part reads (scripts/theme-copies.mjs) ---
try {
  const theme = readTheme('.');
  problems.push(...contrastProblems(theme).map((p) => `tools/theme/theme.json: ${p}`));
  problems.push(...staleCopies('.', theme).map((p) => `${p}: stale theme copy: run node scripts/theme-copies.mjs`));
} catch (error) {
  // readTheme gives one line per mistake; a SyntaxError can quote several lines of the file.
  const mistakes = error instanceof SyntaxError ? [error.message] : error.message.split('\n');
  problems.push(...mistakes.map((m) => `tools/theme/theme.json: ${m}`));
}

// --- one version: package.json and its lock and each Rust crate. release-please raises them, but skips a file it can't
// read without failing. The marketplace and the plugin manifests take the version when they are generated. ---
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
for (const [where, v] of [
  ['version', lock.version],
  ['packages[""].version', lock.packages?.['']?.version],
])
  if (v !== version) problems.push(`package-lock.json: ${where} is ${v}, package.json has ${version}`);
const cargo = /^version = "(.*)"/m.exec(readFileSync('Cargo.toml', 'utf8'))?.[1];
if (cargo !== version) problems.push(`Cargo.toml: workspace version is ${cargo}, package.json has ${version}`);
const cargoLock = readFileSync('Cargo.lock', 'utf8');
const toml = (path) => parseToml(readFileSync(path, 'utf8'));
// A member manifest that is missing or not TOML throws here.
try {
  for (const member of toml('Cargo.toml').workspace.members) {
    const { name } = toml(`${member}/Cargo.toml`).package;
    const locked = new RegExp(`^name = "${name}"\\r?\\nversion = "(.*)"`, 'm').exec(cargoLock)?.[1];
    if (locked !== version) problems.push(`Cargo.lock: ${name} is ${locked}, package.json has ${version}`);
  }
} catch (error) {
  problems.push(`Cargo.lock versions not checked: ${error.message.split('\n')[0]}`);
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log('✓ repo checks passed');
