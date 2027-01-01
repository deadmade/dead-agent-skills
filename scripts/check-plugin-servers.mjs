// Installs the plugins of a marketplace folder that start a server of ours in an empty Claude Code setup, and fails when
// one of the servers doesn't start. The folder must hold the binaries: a checkout of the `release` branch.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { errCode, startSync, which } from '../tools/installer/system/proc.ts';

// What a plugin asks for when it is installed.
const INSTALL_ARGS = { 'mcp-azure': ['--config', 'ado_org_url=https://localhost/x', '--config', 'ado_pat=x'] };

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

// Our servers as { plugin, server }, server being the name Claude Code shows.
function findServers(folder, marketplace) {
  return marketplace.plugins.flatMap(({ name, source }) => {
    const file = join(folder, source, '.mcp.json');
    if (!existsSync(file)) return [];
    return Object.entries(readJson(file).mcpServers)
      .filter(([, { command }]) => command)
      .map(([server]) => ({ plugin: name, server: `plugin:${name}:${server}` }));
  });
}

// Why a server didn't start, from its line in `mcp list` without the name; undefined when it did.
function problem(line) {
  if (!line) return 'it is not in the list';
  if (line.includes('Not checked')) return "Claude Code did not trust the check's folder";
  // The mark differs between terminals, and "! Connected · tools fetch failed" is no start.
  return / - \S+ Connected$/.test(line) ? undefined : line;
}

function check(folder, tempDir) {
  const marketplace = readJson(join(folder, '.claude-plugin/marketplace.json'));
  const servers = findServers(folder, marketplace);
  if (!servers.length) throw new Error(`no plugin in ${folder} starts a server`);
  const file = which('claude');
  if (!file) throw new Error('claude is not on PATH');

  const config = join(tempDir, 'config');
  const project = join(tempDir, 'project');
  mkdirSync(config);
  mkdirSync(project);
  const claude = (seconds, ...args) => {
    const r = startSync(file, args, {
      cwd: project,
      env: { ...process.env, CLAUDE_CONFIG_DIR: config },
      timeout: seconds * 1000,
      killSignal: 'SIGKILL',
    });
    const command = `claude ${args.join(' ')}`;
    if (errCode(r.error) === 'ETIMEDOUT')
      throw new Error(`${command}: no end after ${seconds} s\n${r.stdout}${r.stderr}`);
    if (r.error) throw r.error;
    if (r.status !== 0) throw new Error(`${command}: exit ${r.status ?? r.signal}\n${r.stdout}${r.stderr}`);
    return r.stdout;
  };

  console.log(claude(60, '--version').trim());
  claude(60, 'plugin', 'marketplace', 'add', folder);
  const notInstalled = new Set();
  for (const plugin of new Set(servers.map((s) => s.plugin)))
    try {
      claude(60, 'plugin', 'install', `${plugin}@${marketplace.name}`, ...(INSTALL_ARGS[plugin] ?? []));
    } catch (error) {
      console.error(error.message);
      notInstalled.add(plugin); // the other plugins' servers are still tried
    }

  // Claude Code starts no server in a folder that nobody trusted.
  const stateFile = join(config, '.claude.json');
  const state = existsSync(stateFile) ? readJson(stateFile) : {};
  for (const path of [project, project.replaceAll('\\', '/')])
    state.projects = { ...state.projects, [path]: { hasTrustDialogAccepted: true } };
  writeFileSync(stateFile, JSON.stringify(state));

  // Its exit code is 0 also when a server failed. Each server gets 30 s.
  const list = claude(120, 'mcp', 'list');
  console.log(list);
  const lines = list.split(/\r?\n/);
  return servers.flatMap(({ plugin, server }) => {
    const start = `${server}: `;
    const reason = notInstalled.has(plugin)
      ? `the plugin ${plugin} was not installed`
      : problem(lines.find((line) => line.startsWith(start))?.slice(start.length));
    return reason ? [`${server} did not start: ${reason}`] : [];
  });
}

const [folder] = process.argv.slice(2);
if (!folder) {
  console.error('usage: node scripts/check-plugin-servers.mjs <folder>');
  process.exit(2);
}
// proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers wait until the blocking calls end. They stay, unlike in
// test.mjs, so that the `finally` runs after these two signals. After Ctrl-C it doesn't, and process.exit would skip it.
// The real path: on Windows the temporary folder may have a short name, and Claude Code knows a folder by its long one.
const tempDir = realpathSync.native(mkdtempSync(join(tmpdir(), 'check-plugin-servers-')));
try {
  const problems = check(resolve(folder), tempDir);
  for (const line of problems) console.error(line);
  if (problems.length) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  try {
    rmSync(tempDir, { recursive: true, force: true, maxRetries: 10 });
  } catch (error) {
    console.log(`note: the temporary folder stays: ${error.message}`); // a killed claude may still hold it on Windows
  }
}
