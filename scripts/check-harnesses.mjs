// Tries the built package (.agents/) in Codex, opencode and Antigravity: each installs it in a throwaway home and runs
// one prompt against a fake model in this script, which records what the harness sends and calls web-mcp's fetch.
// It shows what a harness does with the package, not how a real model follows a flow.
import { spawn, spawnSync } from 'node:child_process';
import {
  cpSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { isConductor } from '../tools/harness-compiler/src/flows/compose.ts';
import { loadPlugins } from '../tools/harness-compiler/src/load.ts';
import { sha256Matches } from '../tools/installer/core/binaries.ts';
import { resolveTool } from '../tools/installer/core/tools.ts';
import { downloaded } from './place-binaries.mjs';

const ROOT = join(import.meta.dirname, '..');
const LIMIT = 120_000; // ms for one command of a harness
const CLONE = '.local/share/dead-agent-skills';
const WEB_TOOLS = ['browser', 'fetch', 'rows', 'search'];
const AZURE = { ADO_ORG_URL: 'https://localhost/x', ADO_PAT: 'x' };
const PAGE = 'The page the fake model asked for.';
// The longest conductor as built, to see whether it arrives whole.
const [FLOW] = globSync('.agents/plugins/flows/skills/*/SKILL.md', { cwd: ROOT })
  .map((file) => [basename(dirname(file)), readFileSync(join(ROOT, file), 'utf8')])
  .filter(([, text]) => isConductor(text))
  .reduce((longest, flow) => (flow[1].length > longest[1].length ? flow : longest), ['', '']);
// web-mcp's browser is tried when WEB_MCP_CHROME names one and there is an agent-browser for this machine.
const agentBrowser = process.env.WEB_MCP_CHROME
  ? resolveTool('agent-browser', process.platform, process.arch)
  : undefined;

const plugins = loadPlugins(ROOT);
const shipped = plugins.filter(({ source }) => !source.startsWith('plugins/opt-in/'));
const rule = readFileSync(join(ROOT, 'plugins/default/rules.md'), 'utf8').trim().split(/\r?\n/).at(-1);

const write = (file, text) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

// Per harness: prepare writes its settings and gives [what, problems] for the install; args and env start the one
// prompt; calls are the fake model's tool calls, in order, and reply puts one (or the closing text) in the events of the
// harness's API. tools names the tools of a request, web the ones web-mcp must add, listed how its list shows a skill.
const HARNESSES = {
  codex: {
    command: 'codex',
    plugins,
    env: () => AZURE,
    async prepare(run) {
      write(
        join(home, '.codex/config.toml'),
        // A real model's name would make Codex hold back the servers' tools.
        `model = "fake"\nmodel_provider = "fake"\n[model_providers.fake]\nname = "fake"\nbase_url = "${url}/v1"\nwire_api = "responses"\n`,
      );
      const problems = [(await run('plugin', 'marketplace', 'add', join(home, CLONE))).problem];
      for (const { name } of plugins) problems.push((await run('plugin', 'add', `${name}@dead-agent-skills`)).problem);
      return ['every plugin installs', problems];
    },
    args: () => ['exec', '--skip-git-repo-check', '--dangerously-bypass-hook-trust', `$flows:${FLOW} it`],
    calls: (page) => [{ namespace: 'mcp__web', name: 'fetch', arguments: JSON.stringify({ url: page }) }],
    reply: (call) => [
      { type: 'response.created', response: { id: 'r' } },
      {
        type: 'response.output_item.done',
        output_index: 0,
        item: call
          ? { type: 'function_call', id: 'f', call_id: 'c', ...call }
          : { type: 'message', role: 'assistant', id: 'm', content: [{ type: 'output_text', text: 'done' }] },
      },
      {
        type: 'response.completed',
        response: { id: 'r', usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } },
      },
    ],
    tools: (request) =>
      request.tools.flatMap((t) => (t.tools ? t.tools.map(({ name }) => `${t.name}.${name}`) : [t.name])),
    web: 'mcp__web.',
    azure: 'mcp__ado.',
    listed: (plugin, skill) => `\n- ${plugin}:${skill}: `,
  },
  opencode: {
    command: 'opencode',
    plugins: shipped,
    env: () => ({
      ...AZURE,
      OPENCODE_CONFIG: join(home, CLONE, '.agents/opencode/opencode.json'),
      // The throwaway home is inside the real one, and opencode reads the settings and skills of every parent folder.
      OPENCODE_DISABLE_PROJECT_CONFIG: '1',
    }),
    async prepare(run) {
      const provider = {
        npm: '@opencode/ai/providers/openai-compatible',
        options: { baseURL: `${url}/v1`, apiKey: 'fake' },
        models: { fake: {} },
      };
      const ado = {
        type: 'local',
        command: [`{env:HOME}/${CLONE}/.agents/plugins/mcp-azure/libexec/ado-mcp`],
        codemode: false,
        environment: { ADO_ORG_URL: '{env:ADO_ORG_URL}', ADO_PAT: '{env:ADO_PAT}' },
      };
      write(
        join(home, '.config/opencode/opencode.json'),
        JSON.stringify({ model: 'fake/fake', provider: { fake: provider }, mcp: { servers: { ado } } }),
      );
      const { problem, stdout } = await run('debug', 'config', '--standalone');
      if (problem) return ['the shipped settings load', [problem]];
      const file = harness.env().OPENCODE_CONFIG;
      const loaded = JSON.parse(stdout).find(({ path }) => path === file)?.info ?? {};
      // opencode drops what it doesn't know without a word.
      const lost = Object.entries(JSON.parse(readFileSync(file, 'utf8')))
        .filter(([key, value]) => Object.keys(loaded[key] ?? {}).length !== Object.keys(value).length)
        .map(([key]) => `${key} is not taken over whole`);
      return ['the shipped settings load', lost];
    },
    args: () => ['run', '--standalone', '--auto', 'hello'],
    calls: (page) => [
      { name: 'skill', arguments: JSON.stringify({ id: FLOW }) },
      { name: 'web_fetch', arguments: JSON.stringify({ url: page }) },
    ],
    reply: (call) => {
      const delta = call
        ? { role: 'assistant', tool_calls: [{ index: 0, id: call.name, type: 'function', function: call }] }
        : { role: 'assistant', content: 'done' };
      const finish_reason = call ? 'tool_calls' : 'stop';
      return [
        {
          id: 'r',
          object: 'chat.completion.chunk',
          created: 1,
          model: 'fake',
          choices: [{ index: 0, delta, finish_reason }],
        },
      ];
    },
    tools: (request) => request.tools.map((t) => t.function.name),
    web: 'web_',
    azure: 'ado_',
    listed: (_, skill) => `<name>${skill}</name>`,
  },
  antigravity: {
    command: 'agy',
    plugins,
    env: () => ({ GEMINI_API_KEY: 'fake', GOOGLE_GEMINI_BASE_URL: url }),
    async prepare(run) {
      write(join(home, '.gemini/antigravity-cli/settings.json'), '{"modelProvider":"gemini"}');
      const problems = [];
      for (const { name } of plugins) {
        const folder = join(home, CLONE, '.agents/plugins', name);
        // install leaves out an agent it can't read and still says ok; validate names it, and each skill it cuts.
        const { problem, stdout = '' } = await run('plugin', 'validate', folder);
        problems.push(problem || (await run('plugin', 'install', folder)).problem);
        for (const [cut] of stdout.matchAll(/skills\/.*only the first.*/g)) console.log(`  note  ${name}/${cut}`);
      }
      return ['every plugin installs', problems];
    },
    args: (project) => ['-p', `/flows:${FLOW} it`, '--add-dir', project, '--dangerously-skip-permissions'],
    calls: (page) => [
      { name: 'call_mcp_tool', args: { ServerName: 'web-mcp_web', ToolName: 'fetch', Arguments: { url: page } } },
    ],
    reply: (call) => [
      {
        candidates: [
          {
            index: 0,
            content: { role: 'model', parts: [call ? { functionCall: call } : { text: 'done' }] },
            finishReason: 'STOP',
          },
        ],
        usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 },
      },
    ],
    // A server's tools are only named in the text: `# <server>`, then `Lazy:` or `Eager:` and one tool a line.
    tools: (request) => [
      ...request.tools.flatMap((t) => t.functionDeclarations.map(({ name }) => name)),
      ...(/^# web-mcp_web\n((?:(?!#|<).*\n)*)/m
        .exec(texts(request))?.[1]
        .split('\n')
        .map((name) => `web-mcp_web.${name}`) ?? []),
    ],
    web: 'web-mcp_web.',
    agents: true,
    // Antigravity doesn't tell the servers which project it is in. Once this fails, the README is outdated.
    homeSaves: '.local/share/web-mcp/.web',
    listed: (plugin, skill) => `/plugins/${plugin}/skills/${skill}/SKILL.md)`,
  },
};

const { values: options, positionals } = parseArgs({
  options: { 'web-mcp': { type: 'string', default: join(ROOT, 'target/debug/web-mcp') }, strict: { type: 'boolean' } },
  allowPositionals: true,
});
const unknown = positionals.find((name) => !Object.hasOwn(HARNESSES, name));
if (unknown) {
  console.error(`unknown harness: ${unknown}
usage: node scripts/check-harnesses.mjs [codex|opencode|antigravity ...] [--web-mcp <file>] [--strict]`);
  process.exit(2);
}

const cache = join(homedir(), '.cache/check-harnesses');
let home; // the throwaway home of the harness being tried
let temp; // its TMPDIR, outside the home: Chromium's socket in it needs a path under 107 characters
let stop = () => {}; // ends its running command
// Ends every process that belongs to the throwaway home, whether or not a browser was tried: agent-browser and the
// browser run in process groups of their own, so stop() misses them.
const endLeftovers = () => {
  spawnSync('pkill', ['-KILL', '-f', home]);
  // The Xvfb that agent-browser starts without a screen has the home only in its environment. Without /proc (not Linux)
  // there is nothing to look through.
  for (const pid of globSync('[0-9]*', { cwd: '/proc' }))
    try {
      if (readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').includes(`HOME=${home}`))
        process.kill(Number(pid), 'SIGKILL');
    } catch {} // gone, or another user's
};
const cleanUp = () => {
  stop();
  if (home) endLeftovers();
  for (const folder of [home, temp]) if (folder) rmSync(folder, { recursive: true, force: true, maxRetries: 10 });
};
process.on('exit', cleanUp);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(1));

// Every string in a request, one after the other.
const texts = (value) =>
  typeof value === 'string'
    ? value
    : value && typeof value === 'object'
      ? Object.values(value).map(texts).join('\n')
      : '';

let harness;
let calls;
let requests;
const server = createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  if (req.url === '/page') {
    const half = PAGE.length / 2;
    // In two strings, so that only a browser that runs the script shows the text.
    const script = `<script>p.textContent = '${PAGE.slice(0, half)}' + '${PAGE.slice(half)}'</script>`;
    const text = agentBrowser ? `<p id=p></p>${script}` : `<p>${PAGE}</p>`;
    return res.setHeader('content-type', 'text/html').end(`<h1>Page</h1>${text}`);
  }
  if (req.method !== 'POST') return res.writeHead(404).end();
  const request = JSON.parse(body);
  // A request without tools only asks for the session's title.
  if (request.tools?.length) requests.push(request);
  const events = harness.reply(request.tools?.length ? calls.shift() : undefined);
  res.setHeader('content-type', 'text/event-stream').end(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''));
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const url = `http://127.0.0.1:${server.address().port}`;

const browserEnv = Object.fromEntries(
  ['WEB_MCP_CHROME', 'DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'XDG_RUNTIME_DIR']
    .filter((name) => process.env[name])
    .map((name) => [name, process.env[name]]),
);

// Runs the harness's command in its throwaway home and ends its process group.
function runIn(project, args) {
  const env = {
    HOME: home,
    TMPDIR: temp,
    PATH: process.env.PATH,
    // Any other address ends at the fake model, for programs that get these variables and honour them. With a browser,
    // GitHub is open to all of them: web-mcp downloads its cookie extension there on first use.
    HTTP_PROXY: url,
    HTTPS_PROXY: url,
    NO_PROXY: `127.0.0.1,localhost${agentBrowser ? ',github.com,githubusercontent.com' : ''}`,
    ...(agentBrowser && browserEnv),
    ...harness.env(),
  };
  return new Promise((done, hung) => {
    const child = spawn(harness.command, args, {
      cwd: project,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let output = '';
    const kill = () => {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {} // already gone
    };
    stop = kill;
    const timer = setTimeout(() => {
      kill();
      hung(new Error(`${harness.command} ${args.join(' ')}: no end after ${LIMIT / 1000} s`));
    }, LIMIT);
    child.stdout.on('data', (d) => {
      stdout += d;
      output += d;
    });
    child.stderr.on('data', (d) => (output += d));
    child.on('exit', kill); // what it left running keeps the pipes open
    child.on('error', (error) => {
      clearTimeout(timer);
      done({ missing: error.code === 'ENOENT', problem: error.message });
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      const tail = output.trim().split('\n').slice(-15).join('\n');
      done({ stdout, problem: code !== 0 && `${harness.command} ${args.join(' ')}: exit ${code ?? signal}\n${tail}` });
    });
  });
}

// The skills of a plugin, from its sources: a conductor is started by the user, the rest is offered to the model.
const skillsOf = ({ dir, resources }) =>
  (resources.includes('skills') ? readdirSync(join(dir, 'skills')) : []).map((name) => ({
    name,
    conductor: isConductor(readFileSync(join(dir, 'skills', name, 'SKILL.md'), 'utf8')),
  }));

let failed = false;
function report(what, problems) {
  const found = problems.filter(Boolean);
  if (found.length) failed = true;
  console.log(found.length ? `  FAIL  ${what}: ${found.join('; ')}` : `  ok    ${what}`);
}

// The pinned agent-browser's bytes, from the cache folder or downloaded into it.
async function loadAgentBrowser() {
  const name = `agent-browser-${agentBrowser.digest.slice(0, 8)}`;
  const file = join(cache, name);
  try {
    const stored = readFileSync(file);
    if (sha256Matches(stored, agentBrowser.digest)) return stored;
  } catch {} // not there, or just deleted by a check with another pin
  const bytes = await downloaded('agent-browser', agentBrowser);
  // Another check may read or store it now: the rename shows it whole or not at all.
  const partial = join(cache, `.${name}-${process.pid}`);
  try {
    write(partial, bytes);
    renameSync(partial, file);
  } finally {
    rmSync(partial, { force: true }); // there only when one of the two failed
  }
  for (const other of readdirSync(cache))
    if (other !== name && /^agent-browser-[0-9a-f]{8}$/.test(other)) rmSync(join(cache, other), { force: true });
  return bytes;
}

let agentBrowserBytes; // kept for the whole run: a check with another pin may delete the file
async function check(name) {
  harness = HARNESSES[name];
  mkdirSync(cache, { recursive: true });
  home = mkdtempSync(join(cache, `${name}-`));
  temp = mkdtempSync(join(tmpdir(), 'ch-'));
  const project = join(home, 'project');
  mkdirSync(project);
  const run = (...args) => runIn(project, args);

  const version = await run('--version');
  if (version.missing) {
    if (options.strict) failed = true;
    return console.log(`${name}: ${options.strict ? 'FAIL  ' : 'skipped, '}${harness.command} is not on PATH`);
  }
  console.log(`${name}: ${version.stdout.trim()}`);
  if (version.problem) throw new Error(version.problem);

  const built = join(home, CLONE, '.agents');
  const webMcp = resolve(options['web-mcp']);
  cpSync(join(ROOT, '.agents'), built, { recursive: true });
  cpSync(webMcp, join(built, 'plugins/web-mcp/libexec/web-mcp'));
  if (agentBrowser)
    writeFileSync(join(built, 'plugins/web-mcp/libexec', agentBrowser.exe), agentBrowserBytes, { mode: 0o755 });
  cpSync(join(dirname(webMcp), 'ado-mcp'), join(built, 'plugins/mcp-azure/libexec/ado-mcp'));

  report(...(await harness.prepare(run)));
  requests = [];
  calls = harness.calls(`${url}/page`);
  const { problem } = await run(...harness.args(project));
  report('a prompt runs', [problem, !requests.length && 'nothing reached the model']);
  if (!requests.length) return;

  const [first] = requests;
  const opening = texts(first);
  const offered = harness.tools(first);
  const skills = harness.plugins.flatMap((plugin) =>
    skillsOf(plugin).map((skill) => ({ ...skill, listed: opening.includes(harness.listed(plugin.name, skill.name)) })),
  );
  report(
    'the skills are found',
    skills.filter((s) => !s.conductor && !s.listed).map((s) => `${s.name} is missing`),
  );
  report(
    'no conductor is offered to the model',
    skills.filter((s) => s.conductor && s.listed).map((s) => `${s.name} is`),
  );
  report('the rules reach the model', [!opening.includes(rule) && 'they are not in its first request']);
  report(
    'the web tools are offered',
    WEB_TOOLS.filter((tool) => !offered.includes(harness.web + tool)).map((tool) => `${tool} is missing`),
  );
  const saves = harness.homeSaves ?? 'project/.web';
  endLeftovers(); // a folder that the browser deletes meanwhile would stop the listing
  const files = readdirSync(home, { recursive: true });
  const stray = files.filter((file) => basename(file) === '.web' && file !== saves);
  const page = files.find((file) => file.startsWith(`${saves}/`) && basename(file) === 'page.md');
  const saved = page ? readFileSync(join(home, page), 'utf8') : '';
  report(`a fetched page is saved in the ${harness.homeSaves ? 'home folder' : 'project'}`, [
    !/^#+ Page$/m.test(saved) && `it is not in ${saves}/`,
    stray.length && `there is a ${stray.join(' and a ')}`,
  ]);
  if (agentBrowser) {
    const [, reason] = /browser fallback failed: (.*?)\)?$/m.exec(requests.map(texts).join('\n')) ?? [];
    report("the page opens in web-mcp's browser", [
      !saved.includes(PAGE) && (reason ?? "the script's text is missing"),
    ]);
  } else {
    if (options.strict) failed = true;
    const reason = process.env.WEB_MCP_CHROME
      ? `no pinned agent-browser for ${process.platform}-${process.arch}`
      : 'set WEB_MCP_CHROME';
    console.log(`  ${options.strict ? 'FAIL' : 'note'}  the browser is not tried: ${reason}`);
  }
  if (harness.azure)
    report('the Azure tools are offered', [!offered.includes(`${harness.azure}wi_view`) && 'wi_view is missing']);
  if (harness.agents) {
    const problems = [];
    for (const agent of globSync('plugins/*/agents/*.md', { cwd: built })) {
      const header = readFileSync(join(built, agent), 'utf8').split('\n---\n')[0];
      for (const [, tool] of header.matchAll(/^ +- (\S+)$/gm))
        if (!offered.includes(tool)) problems.push(`${basename(agent)} names ${tool}`);
    }
    report("the agents' tools exist", problems);
  }

  const flow = readFileSync(join(built, 'plugins/flows/skills', FLOW, 'SKILL.md'), 'utf8')
    .split('\n---\n')
    .slice(1)
    .join('\n---\n')
    .trim();
  const sent = requests.map(texts).join('\n');
  const at = sent.indexOf(flow.slice(0, 40));
  let length = 0;
  while (at >= 0 && length < flow.length && sent[at + length] === flow[length]) length++;
  report(`the ${FLOW} flow starts by name`, [!length && 'its text does not reach the model']);
  if (length && length < flow.length)
    console.log(`  note  the ${FLOW} flow arrives cut: ${length} of ${flow.length} characters`);
}

if (agentBrowser)
  try {
    agentBrowserBytes = await loadAgentBrowser();
  } catch (error) {
    report('agent-browser is there', [error.message]);
    process.exit(1);
  }
for (const name of positionals.length ? positionals : Object.keys(HARNESSES)) {
  await check(name).catch((error) => report('the checks finish', [error.message]));
  cleanUp();
}
process.exit(failed ? 1 : 0);
