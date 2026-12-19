import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { applyCodex, type CodexIO } from './codex.ts';
import { buildTree } from '../../harness-compiler/src/emit/build.ts';
import { BIN_DIR, VERSION, done, failures } from '../context.ts';

function fixture() {
  const temp = mkdtempSync(join(tmpdir(), 'codex-installer-'));
  const home = join(temp, 'home with spaces'),
    source = join(temp, 'source');
  mkdirSync(home);
  buildTree(resolve(import.meta.dirname, '../../..'), source);
  const calls: string[][] = [];
  let installed: string[] = [];
  let selected = ['postgres'];
  let mcps: string[] = [];
  const io: CodexIO = {
    home,
    source,
    which: (name) => `/tools/${name}`,
    command: (...args) => {
      calls.push(args);
      if (args[0] === 'plugin' && args[1] === 'list')
        return JSON.stringify({ installed: installed.map((name) => ({ pluginId: `${name}@dead-agent-skills` })) });
      // Codex writes the table; the fake does so for the servers whose table the installer then edits.
      if (args[0] === 'mcp' && args[1] === 'add' && args[2] === 'dead-agent-skills-mcp-azure')
        appendFileSync(join(home, 'config.toml'), `[mcp_servers.${args[2]}]\ncommand = "node"\n`);
      if (args[0] === 'mcp' && args[1] === 'list') return JSON.stringify(mcps.map((name) => ({ name })));
      if (args[0] === 'plugin' && args[1] === 'add') installed.push(args[2].split('@')[0]);
      if (args[0] === 'plugin' && args[1] === 'remove')
        installed = installed.filter((n) => n !== args[2].split('@')[0]);
      return '{}';
    },
    screen: async (state: any) =>
      ({ ...state, chosen: Object.fromEntries(selected.map((n) => [n, true])), result: 'apply' }) as any,
    ask: async () => true,
    browser: async () => ({ path: '/tools/agent-browser', works: false }),
    cleanup: async () => {},
  };
  return {
    temp,
    home,
    source,
    calls,
    io,
    select: (names: string[]) => {
      selected = names;
    },
    mcp: (names: string[]) => {
      mcps = names;
    },
    installed: (names: string[]) => {
      installed = names;
    },
    state: () => JSON.parse(readFileSync(join(home, 'dead-agent-skills/state.json'), 'utf8')),
    close: () => rmSync(temp, { recursive: true, force: true }),
  };
}

test('Codex installs, repeats, updates and removes only selected managed components', async () => {
  const f = fixture();
  try {
    writeFileSync(join(f.home, 'AGENTS.md'), '# Existing rules\n');
    await applyCodex(f.io);
    assert.deepEqual(f.state().selected, ['dead-skills', 'postgres', 'web-mcp']);
    assert.ok(readFileSync(join(f.home, 'AGENTS.md'), 'utf8').startsWith('# Existing rules\n'));
    f.calls.length = 0;
    await applyCodex(f.io);
    assert.ok(!f.calls.some((c) => c[0] === 'plugin' && c[1] === 'add'));
    f.select(['rust-skills']);
    await applyCodex(f.io);
    assert.ok(f.calls.some((c) => c[1] === 'remove' && c[2] === 'postgres@dead-agent-skills'));
    assert.equal(f.state().version, VERSION);
  } finally {
    f.close();
  }
});
test('a Codex rerun with flows and the bundle installed has nothing to change', async () => {
  const f = fixture();
  try {
    f.select(['flows']);
    await applyCodex(f.io);
    let review = '';
    f.io.screen = async (state: any, controls) => {
      review = controls.render({ ...state, screen: 'review' }, { columns: 160, rows: 80 }).join('\n');
      return { ...state, result: 'apply' };
    };
    await applyCodex(f.io);
    assert.match(review, /Nothing to change\./);
  } finally {
    f.close();
  }
});
test('Codex configures MCP using native CLI and emits environment-based authentication handoffs', async () => {
  const f = fixture();
  try {
    f.select(['flows', 'mcp-github', 'mcp-azure', 'http-runner', 'atlassian']);
    const browserDirs: string[] = [];
    f.io.browser = async (dir) => (browserDirs.push(dir), { path: '/tools/agent-browser', works: false });
    await applyCodex(f.io);
    assert.deepEqual(browserDirs, [join(f.home, 'dead-agent-skills', 'bin')]);
    assert.ok(f.calls.some((c) => c.includes('WEB_MCP_AGENT_BROWSER=/tools/agent-browser')));
    assert.ok(f.calls.some((c) => c.includes('--bearer-token-env-var')));
    assert.ok(f.calls.some((c) => c.includes('/tools/web-mcp')));
    assert.ok(f.calls.some((c) => c.includes('/tools/ado-mcp')));
    assert.ok(f.calls.some((c) => c.includes('/tools/http-runner')));
    assert.match(
      readFileSync(join(f.home, 'config.toml'), 'utf8'),
      /env_vars = \["ADO_ORG_URL","ADO_PAT","ADO_PROJECT_DIR"\]/,
    );
    f.select([]);
    await applyCodex(f.io);
    assert.ok(f.calls.some((c) => c[0] === 'mcp' && c[1] === 'remove' && c[2] === 'dead-agent-skills-mcp-azure'));
    assert.ok(!f.calls.some((c) => c[0] === 'mcp' && c[1] === 'remove' && c[2] === 'dead-agent-skills-web-mcp'));
  } finally {
    f.close();
  }
});
test('Codex MCP settings come from each plugin definition, and the installer reads the generated file', async () => {
  const f = fixture();
  try {
    const file = (name: string) => join(f.source, '.agents/plugins', name, 'codex-mcp.json');
    const read = (name: string) => JSON.parse(readFileSync(file(name), 'utf8'));
    assert.deepEqual(read('mcp-azure'), { envVars: ['ADO_ORG_URL', 'ADO_PAT', 'ADO_PROJECT_DIR'] });
    assert.deepEqual(read('mcp-github'), { url: 'https://api.githubcopilot.com/mcp', envVars: [] });
    assert.deepEqual(read('dead-skills'), { url: 'https://mcp.context7.com/mcp', envVars: [] });
    assert.equal(existsSync(file('web-mcp')), false);
    writeFileSync(file('mcp-github'), JSON.stringify({ url: 'https://github.invalid/mcp', envVars: [] }));
    writeFileSync(file('dead-skills'), JSON.stringify({ url: 'https://context7.invalid/mcp', envVars: [] }));
    writeFileSync(file('mcp-azure'), JSON.stringify({ envVars: ['ADO_ONLY'] }));
    f.select(['mcp-github', 'mcp-azure']);
    await applyCodex(f.io);
    const add = (name: string) => f.calls.find((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === name)!;
    assert.ok(add('dead-agent-skills-mcp-github').includes('https://github.invalid/mcp'));
    assert.ok(add('dead-agent-skills-dead-skills').includes('https://context7.invalid/mcp'));
    assert.match(readFileSync(join(f.home, 'config.toml'), 'utf8'), /env_vars = \["ADO_ONLY"\]/);
  } finally {
    f.close();
  }
});

test('a rerun on a machine with serena removes its plugin and its MCP entry, and adds none', async () => {
  const f = fixture();
  try {
    f.select(['flows']);
    await applyCodex(f.io);
    const path = join(f.home, 'dead-agent-skills/state.json');
    writeFileSync(path, JSON.stringify({ ...f.state(), mcp: [...f.state().mcp, 'serena'] }));
    f.installed([...f.state().selected, 'serena']);
    f.mcp(['dead-agent-skills-serena']);
    f.calls.length = 0;
    await applyCodex(f.io);
    assert.ok(f.calls.some((c) => c[0] === 'plugin' && c[1] === 'remove' && c[2] === 'serena@dead-agent-skills'));
    assert.ok(f.calls.some((c) => c[0] === 'mcp' && c[1] === 'remove' && c[2] === 'dead-agent-skills-serena'));
    assert.ok(!f.calls.some((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === 'dead-agent-skills-serena'));
    assert.ok(!f.state().mcp.includes('serena'));
  } finally {
    f.close();
  }
});
test('a rerun on a machine with graphify removes it and cleans up uv leftovers once', async () => {
  const f = fixture();
  try {
    let cleaned = 0;
    f.io.cleanup = async () => {
      cleaned++;
    };
    f.installed(['dead-skills', 'flows', 'graphify', 'web-mcp']);
    f.select(['flows']);
    await applyCodex(f.io);
    assert.ok(f.calls.some((c) => c[0] === 'plugin' && c[1] === 'remove' && c[2] === 'graphify@dead-agent-skills'));
    assert.equal(cleaned, 1);
  } finally {
    f.close();
  }
});
test('a graphify removal Codex refuses is one failure line, and the rest of the step still runs', async () => {
  const f = fixture();
  try {
    const command = f.io.command!;
    f.io.command = (...args) => {
      if (args[1] === 'remove' && args[2] === 'graphify@dead-agent-skills') throw new Error('not in marketplace');
      return command(...args);
    };
    f.installed(['dead-skills', 'graphify']);
    f.select(['flows']);
    await applyCodex(f.io);
    assert.ok(f.calls.some((c) => c[1] === 'add' && c[2] === 'flows@dead-agent-skills'));
    assert.ok(failures.some((line) => line.includes('codex plugin remove graphify@dead-agent-skills')));
    assert.equal(f.state().version, VERSION);
  } finally {
    f.close();
  }
});
test('a failed removal of a plugin still in the catalog stops the step', async () => {
  const f = fixture();
  try {
    const command = f.io.command!;
    f.io.command = (...args) => {
      if (args[1] === 'remove' && args[2] === 'postgres@dead-agent-skills') throw new Error('locked');
      return command(...args);
    };
    f.installed(['dead-skills', 'postgres']);
    f.select([]);
    await assert.rejects(applyCodex(f.io), /locked/);
  } finally {
    f.close();
  }
});
test('a machine without retired plugins still gets the uv leftovers cleanup', async () => {
  const f = fixture();
  try {
    let cleaned = 0;
    f.io.cleanup = async () => {
      cleaned++;
    };
    f.select(['flows']);
    await applyCodex(f.io);
    assert.equal(cleaned, 1);
  } finally {
    f.close();
  }
});
test('Codex downloads the ado-mcp release when it is absent from PATH', async () => {
  const f = fixture();
  try {
    f.select(['mcp-azure']);
    f.io.which = (name) => (name === 'ado-mcp' ? undefined : `/tools/${name}`);
    const downloads: string[] = [];
    f.io.download = async (name, _asset, destination) => {
      downloads.push(name);
      mkdirSync(join(destination, '..'), { recursive: true });
      writeFileSync(destination, 'binary fixture');
    };
    await applyCodex(f.io);
    assert.deepEqual(downloads, ['ado-mcp']);
    const add = f.calls.find((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === 'dead-agent-skills-mcp-azure')!;
    assert.equal(add[3], '--');
    assert.ok(add[4].startsWith(join(f.home, 'dead-agent-skills/bin', VERSION)));
    assert.match(add[4], /ado-mcp(?:\.exe)?$/);
    assert.ok(!add.some((arg) => arg.includes('npx')));
  } finally {
    f.close();
  }
});
test('Codex downloads its own servers when PATH finds them only in ~/.claude/bin, which the Claude step deletes', async () => {
  const f = fixture();
  try {
    f.select(['web-mcp', 'http-runner', 'mcp-azure']);
    f.io.which = (name) => (name === 'codex' ? '/tools/codex' : join(BIN_DIR, name));
    const downloads: string[] = [];
    f.io.download = async (name, _asset, destination) => {
      downloads.push(name);
      mkdirSync(join(destination, '..'), { recursive: true });
      writeFileSync(destination, 'binary fixture');
    };
    await applyCodex(f.io);
    assert.deepEqual(downloads.sort(), ['ado-mcp', 'http-runner', 'web-mcp']);
    for (const name of ['web-mcp', 'http-runner', 'mcp-azure']) {
      const add = f.calls.find((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === `dead-agent-skills-${name}`)!;
      assert.ok(add.at(-1)!.startsWith(join(f.home, 'dead-agent-skills/bin', VERSION)), add.at(-1));
    }
  } finally {
    f.close();
  }
});
test('Codex leaves out an agent-browser PATH finds only in ~/.claude/bin on a platform with no pinned build', async () => {
  const f = fixture();
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
  const arch = Object.getOwnPropertyDescriptor(process, 'arch')!;
  try {
    Object.defineProperty(process, 'platform', { ...platform, value: 'darwin' });
    Object.defineProperty(process, 'arch', { ...arch, value: 'arm64' });
    f.select(['flows']);
    f.io.which = (name) => (name === 'agent-browser' ? join(BIN_DIR, name) : `/path/${name}`);
    await applyCodex(f.io);
    const add = f.calls.find((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === 'dead-agent-skills-web-mcp')!;
    assert.ok(!add.some((arg) => arg.startsWith('WEB_MCP_AGENT_BROWSER=')));
  } finally {
    Object.defineProperty(process, 'platform', platform);
    Object.defineProperty(process, 'arch', arch);
    f.close();
  }
});
test('Codex keeps a PATH agent-browser on a platform with no pinned build', async () => {
  const f = fixture();
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
  const arch = Object.getOwnPropertyDescriptor(process, 'arch')!;
  try {
    Object.defineProperty(process, 'platform', { ...platform, value: 'darwin' });
    Object.defineProperty(process, 'arch', { ...arch, value: 'arm64' });
    f.select(['flows']);
    f.io.which = (name) => `/path/${name}`;
    f.io.browser = async () => {
      throw new Error('the installer must not fetch agent-browser here');
    };
    const before = failures.length;
    await applyCodex(f.io);
    const add = f.calls.find((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === 'dead-agent-skills-web-mcp')!;
    assert.ok(add.includes('WEB_MCP_AGENT_BROWSER=/path/agent-browser'));
    assert.equal(failures.length, before);
  } finally {
    Object.defineProperty(process, 'platform', platform);
    Object.defineProperty(process, 'arch', arch);
    f.close();
  }
});
test('Codex refuses to overwrite unowned MCP names', async () => {
  const f = fixture();
  try {
    f.mcp(['dead-agent-skills-dead-skills']);
    await assert.rejects(applyCodex(f.io), /outside this install/);
    assert.ok(!f.calls.some((c) => c[0] === 'mcp' && c[1] === 'add'));
  } finally {
    f.close();
  }
});
test('Codex recovers an existing default Context7 connection and can rerun', async () => {
  const f = fixture();
  try {
    const command = f.io.command!;
    f.io.command = (...args) =>
      args[0] === 'mcp' && args[1] === 'list'
        ? readFileSync(new URL('../core/fixtures/codex-mcp-list.json', import.meta.url), 'utf8')
        : command(...args);
    await applyCodex(f.io);
    assert.deepEqual(f.state().mcp, ['dead-skills', 'web-mcp']);
    assert.ok(!f.calls.some((c) => c[0] === 'mcp' && c[1] === 'add' && c[2] === 'dead-agent-skills-dead-skills'));
    await applyCodex(f.io);
    assert.deepEqual(f.state().mcp, ['dead-skills', 'web-mcp']);
    assert.equal(f.state().version, VERSION);
  } finally {
    f.close();
  }
});
test('missing Codex and cancellation do not install anything', async () => {
  const count = failures.length;
  await applyCodex({ which: () => undefined });
  assert.equal(failures.length, count + 1);
  failures.splice(count);
  const f = fixture();
  try {
    f.io.screen = async (state: any) => ({ ...state, result: 'quit' }) as any;
    await applyCodex(f.io);
    assert.ok(!existsSync(join(f.home, 'dead-agent-skills')));
  } finally {
    f.close();
  }
});
test('interrupted upgrade keeps the previous version so it can be retried', async () => {
  const f = fixture();
  try {
    await applyCodex(f.io);
    const path = join(f.home, 'dead-agent-skills/state.json');
    writeFileSync(path, JSON.stringify({ ...f.state(), version: '0.0.1' }));
    const command = f.io.command!;
    f.io.command = (...args) => {
      if (args[0] === 'plugin' && args[1] === 'add' && args[2].startsWith('postgres@'))
        throw new Error('simulated failure');
      return command(...args);
    };
    await assert.rejects(applyCodex(f.io), /simulated failure/);
    assert.equal(f.state().version, '0.0.1');
  } finally {
    f.close();
  }
});

test('Codex offers shared catalog choices and installs the flows dependency closure', async () => {
  const f = fixture();
  try {
    f.select(['flows']);
    const choose = f.io.screen!;
    f.io.screen = async (state, controls) => {
      const choices = (state as unknown as { chosen: Record<string, boolean> }).chosen;
      // These are the actual installer choices before the test user selects flows.
      assert.deepEqual(Object.keys(choices).sort(), [
        'atlassian',
        'csharp-skills',
        'flows',
        'http-runner',
        'mcp-azure',
        'mcp-github',
        'postgres',
        'rust-skills',
        'shop',
      ]);
      // The default components are automatic rather than opt-out choices.
      assert.equal(Object.hasOwn(choices, 'dead-skills'), false);
      assert.equal(Object.hasOwn(choices, 'web-mcp'), false);
      return choose(state, controls);
    };
    await applyCodex(f.io);
    const additions = f.calls.filter((call) => call[0] === 'plugin' && call[1] === 'add').map((call) => call[2]);
    assert.deepEqual(additions, [
      'dead-skills@dead-agent-skills',
      'flows@dead-agent-skills',
      'web-mcp@dead-agent-skills',
    ]);
    assert.deepEqual(f.state().selected, ['dead-skills', 'flows', 'web-mcp']);
  } finally {
    f.close();
  }
});

for (const change of [
  'none',
  'append',
  'edit',
  'symlink',
  'override',
  'package',
  'decline',
  'stale',
  'empty-override',
  'shadowed',
  'untrusted',
  'receipt-source',
])
  test(`migration revalidates ${change}`, async () => {
    const f = fixture();
    try {
      const hash = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
      const pkg = join(f.source, '.agents/plugins/dead-skills');
      const rules = readFileSync(join(pkg, 'rules.md'), 'utf8').trim();
      const file = join(f.home, 'AGENTS.md');
      const block = `<!-- dead-agent-skills:start -->\n${rules}\n<!-- dead-agent-skills:end -->`;
      writeFileSync(file, 'before\n' + block + '\nafter');
      const base = join(f.home, 'dead-agent-skills');
      mkdirSync(base);
      writeFileSync(
        join(base, 'rules-hook.json'),
        JSON.stringify({
          packageVersion: JSON.parse(readFileSync(join(pkg, 'hooks/runtime/package.json'), 'utf8')).version,
          rulesHash: hash(rules),
          adapterHash: change === 'stale' ? 'stale' : hash(readFileSync(join(pkg, 'hooks/runtime/codex.mjs'))),
          source: 'agents',
          managedBlockPresent: true,
          cleanupEligible: true,
        }),
      );
      if (change === 'untrusted') rmSync(join(base, 'rules-hook.json'));
      if (change === 'shadowed') writeFileSync(join(f.home, 'AGENTS.override.md'), 'foreign override');
      if (change === 'empty-override') writeFileSync(join(f.home, 'AGENTS.override.md'), '  ');
      let questions = 0;
      f.io.ask = async () => {
        questions++;
        if (change === 'receipt-source') {
          const path = join(base, 'rules-hook.json');
          writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), source: 'override' }));
        }
        if (change === 'append') writeFileSync(file, readFileSync(file, 'utf8') + '\nconcurrent');
        if (change === 'edit')
          writeFileSync(file, readFileSync(file, 'utf8').replace('Commit messages', 'Edited messages'));
        if (change === 'symlink') {
          rmSync(file);
          writeFileSync(join(f.home, 'foreign'), 'foreign');
          symlinkSync(join(f.home, 'foreign'), file);
        }
        if (change === 'override') writeFileSync(join(f.home, 'AGENTS.override.md'), 'new source');
        if (change === 'package')
          writeFileSync(join(base, `marketplace-${VERSION}/.agents/plugins/dead-skills/rules.md`), 'changed');
        return change !== 'decline';
      };
      await applyCodex(f.io);
      const result = readFileSync(file, 'utf8');
      if (['none', 'append', 'empty-override'].includes(change)) {
        assert.equal(result.includes(block), false);
        assert.ok(result.startsWith('before\n'));
        if (change === 'append') assert.ok(result.endsWith('concurrent'));
      } else if (change === 'symlink') assert.equal(result, 'foreign');
      else assert.ok(result.includes('<!-- dead-agent-skills:start -->'));
      if (['stale', 'untrusted', 'shadowed'].includes(change)) assert.equal(questions, 0);
    } finally {
      f.close();
    }
  });
test('fresh setup leaves global instructions absent and installs no theme', async () => {
  const f = fixture();
  try {
    await applyCodex(f.io);
    assert.equal(existsSync(join(f.home, 'AGENTS.md')), false);
    assert.equal(existsSync(join(f.home, 'themes/night-city.tmTheme')), false);
  } finally {
    f.close();
  }
});

test('a rerun removes the Night City theme an earlier version installed, and its line in config.toml', async () => {
  const f = fixture();
  done.length = 0;
  try {
    const theme = join(f.home, 'themes/night-city.tmTheme');
    mkdirSync(join(f.home, 'themes'));
    writeFileSync(theme, 'theme');
    writeFileSync(join(f.home, 'config.toml'), 'model="x"\n[tui]\ntheme = "night-city"\nalt=1\n');
    await applyCodex(f.io);
    assert.equal(existsSync(theme), false);
    assert.equal(readFileSync(join(f.home, 'config.toml'), 'utf8'), 'model="x"\n[tui]\nalt=1\n');
    assert.ok(done.some((line) => line.startsWith('removed theme = "night-city"')));
    assert.ok(done.includes(`deleted ${theme}`));
  } finally {
    done.length = 0;
    f.close();
  }
});

test('the Night City cleanup runs before an MCP server setup that fails', async () => {
  const f = fixture();
  try {
    const theme = join(f.home, 'themes/night-city.tmTheme');
    mkdirSync(join(f.home, 'themes'));
    writeFileSync(theme, 'theme');
    f.select(['web-mcp']);
    f.io.which = (name) => (name === 'web-mcp' ? undefined : `/tools/${name}`);
    f.io.download = async () => {
      throw new Error('offline');
    };
    await assert.rejects(applyCodex(f.io), /offline/);
    assert.equal(existsSync(theme), false);
  } finally {
    f.close();
  }
});

test('a failing Night City cleanup is one failure line, and the run still saves its version', async () => {
  const f = fixture();
  failures.length = 0;
  try {
    const config = join(f.home, 'config.toml');
    const text = 'model="x"\n[tui]\ntheme = "night-city"\n';
    writeFileSync(config, text);
    // writeAtomic's temp file for config.toml is a directory, so the rewrite throws on every OS, as root too.
    mkdirSync(`${config}.tmp-${process.pid}`);
    await applyCodex(f.io);
    assert.equal(failures.filter((line) => line.startsWith('Codex Night City cleanup:')).length, 1);
    assert.equal(readFileSync(config, 'utf8'), text);
    assert.equal(f.state().version, VERSION);
  } finally {
    failures.length = 0;
    f.close();
  }
});

test('existing instructions and foreign configuration survive reruns', async () => {
  const f = fixture();
  try {
    const config = '[mcp_servers.foreign]\nurl = "https://example.com"\n';
    writeFileSync(join(f.home, 'config.toml'), config);
    writeFileSync(join(f.home, 'AGENTS.md'), 'personal rules');
    f.mcp(['foreign']);
    await applyCodex(f.io);
    await applyCodex(f.io);
    assert.equal(readFileSync(join(f.home, 'config.toml'), 'utf8'), config);
    assert.equal(readFileSync(join(f.home, 'AGENTS.md'), 'utf8'), 'personal rules');
    assert.equal(
      f.calls.some((c) => c[0] === 'mcp' && c[1] === 'remove' && c[2] === 'foreign'),
      false,
    );
  } finally {
    f.close();
  }
});

// The keys the installer offers: what every category page of the real screens lists.
async function offered(
  f: ReturnType<typeof fixture>,
  platform: string,
  arch: string,
  webMcpOnPath: boolean,
  keys: string[] = [],
) {
  f.io.which = (name) => (name === 'web-mcp' && !webMcpOnPath ? undefined : `/tools/${name}`);
  f.io.screen = async (state, controls) => {
    for (let page = 0; ; page++) {
      let text: string;
      try {
        text = controls.render({ ...(state as any), screen: 'category', page }, { columns: 160, rows: 80 }).join('\n');
      } catch {
        break;
      }
      keys.push(...[...text.matchAll(/^│ [ ❯] ([a-z][a-z0-9-]*) /gm)].map((m) => m[1]));
    }
    return { ...(state as any), result: 'apply' };
  };
  const real = Object.getOwnPropertyDescriptors(process);
  Object.defineProperty(process, 'platform', { value: platform, configurable: true });
  Object.defineProperty(process, 'arch', { value: arch, configurable: true });
  try {
    await applyCodex(f.io);
  } finally {
    Object.defineProperty(process, 'platform', real.platform);
    Object.defineProperty(process, 'arch', real.arch);
  }
  return keys;
}

test('Codex MCP setup fails when web-mcp, part of the bundle, has no build for the platform', async () => {
  const f = fixture();
  try {
    const keys: string[] = [];
    await assert.rejects(offered(f, 'darwin', 'arm64', false, keys), /No web-mcp release for this platform/);
    assert.ok(keys.includes('rust-skills'));
    assert.ok(!keys.includes('web-mcp'), 'web-mcp, part of the bundle, was offered');
  } finally {
    f.close();
  }
});

test('Codex offers shop when web-mcp has a build for the platform', async () => {
  const f = fixture();
  try {
    const keys = await offered(f, 'linux', 'x64', false);
    for (const shown of ['flows', 'shop']) assert.ok(keys.includes(shown), `${shown} was not offered`);
    assert.ok(!keys.includes('web-mcp'), 'web-mcp, part of the bundle, was offered');
  } finally {
    f.close();
  }
});
