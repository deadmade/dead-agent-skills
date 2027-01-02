import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { apply, artifactDirectory, assertClean, preview, source, sync } from './application.ts';
import { sources } from './sources.ts';
import { execute, createContext } from './system/context.ts';
import { formatOutputs, hasTitle, newSkillIssue, issues, failed, passed } from './github.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'sync-fixture-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(dir, 'repo');
  mkdirSync(repo);
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'core.hooksPath=/dev/null',
        '-c',
        'user.name=test',
        '-c',
        'user.email=test@example.com',
        '-C',
        repo,
        ...args,
      ],
      {
        encoding: 'utf8',
        env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))),
      },
    ).trim();
  git('init', '--quiet');
  git('config', 'uploadpack.allowFilter', 'true');
  const write = (path, text) => {
    mkdirSync(join(repo, path, '..'), { recursive: true });
    writeFileSync(join(repo, path), text);
  };
  const commit = () => {
    git('add', '-A');
    git('commit', '--quiet', '-m', 'fixture');
  };
  return { dir, repo, git, write, commit };
}

test('all registered sources validate the current tree and all adapters are represented', () => {
  const all = sources(ROOT);
  assert.equal(new Set(all.map((s) => s.name)).size, 15);
  assert.equal(new Set(all.map((s) => s.adapter)).size, 11);
  // The pattern of the required title check: a sync title without a type could not be merged.
  const typed = new RegExp(readFileSync(join(ROOT, '.github/workflows/title.yml'), 'utf8').match(/PATTERN: '(.+)'/)[1]);
  for (const s of all) {
    for (const p of s.paths) assert.ok(existsSync(join(ROOT, p)), p);
    assert.match(s.title(s.check({ tag: 'v1.2.3' })), typed);
    assert.ok(s.bodyFrom === 'adapter' || s.body);
  }
  assert.throws(() => source(ROOT, '../bad'), /unknown source/);
});

test('preview excludes dirty files, includes binary/add/delete changes and removes worktree', (t) => {
  const f = fixture(t);
  const dest = 'plugins/opt-in/implementation/rust-skills';
  f.write(`${dest}/old`, 'committed\n');
  f.write('unrelated', 'before\n');
  f.commit();
  f.write(`${dest}/old`, 'local dirty\n');
  f.write('unrelated', 'local\n');
  f.write('untracked', 'keep\n');
  const before = f.git('status', '--porcelain');
  const diff = preview(
    f.repo,
    'rust-skills',
    undefined,
    execute,
    () => {},
    (root, spec) => {
      assert.equal(readFileSync(join(root, dest, 'old'), 'utf8'), 'committed\n');
      rmSync(join(root, dest, 'old'));
      writeFileSync(join(root, dest, 'new'), 'new\n');
      writeFileSync(join(root, dest, 'binary'), Buffer.from([0, 1, 2]));
      return { title: 'Preview', result: { newSkills: [] } };
    },
  );
  assert.match(diff, /deleted file/);
  assert.match(diff, /new file/);
  assert.match(diff, /GIT binary patch/);
  assert.equal(f.git('status', '--porcelain'), before);
  assert.equal(f.git('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1);
  assert.throws(
    () =>
      preview(
        f.repo,
        'rust-skills',
        undefined,
        execute,
        () => {},
        () => {
          throw new Error('adapter failed');
        },
      ),
    /adapter failed/,
  );
  assert.equal(f.git('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1);
});

// #234: the checkout holds only tracked files, and the harness build sync runs there imports the repo's packages.
test("preview gives the checkout the repo's node_modules and leaves the repo's own intact", (t) => {
  const f = fixture(t);
  f.write('plugins/opt-in/implementation/rust-skills/a', 'a\n');
  f.commit();
  f.write('node_modules/smol-toml/package.json', '{}\n');
  // Whether the link was still in the checkout when the worktree was removed.
  let linkedAtRemove;
  const runner = (command, args, cwd) => {
    if (args[0] === 'worktree' && args[1] === 'remove') linkedAtRemove = existsSync(join(args[3], 'node_modules'));
    return execute(command, args, cwd);
  };
  preview(
    f.repo,
    'rust-skills',
    undefined,
    runner,
    () => {},
    (root) => {
      assert.ok(existsSync(join(root, 'node_modules/smol-toml/package.json')));
      return { title: 'Preview', result: { newSkills: [] } };
    },
  );
  assert.equal(linkedAtRemove, false);
  assert.equal(readFileSync(join(f.repo, 'node_modules/smol-toml/package.json'), 'utf8'), '{}\n');
});

test('apply cleanliness checks include staged and untracked destination files, preserve unrelated changes', (t) => {
  const f = fixture(t);
  f.write('dest/a', 'a');
  f.write('other', 'a');
  f.commit();
  f.write('other', 'dirty');
  assertClean(f.repo, ['dest']);
  f.write('dest/new', 'new');
  assert.throws(() => assertClean(f.repo, ['dest']), /local changes/);
  f.git('add', 'dest/new');
  assert.throws(() => assertClean(f.repo, ['dest']), /local changes/);
});

test('Rust adapter copies and rewrites from a local upstream and is idempotent', (t) => {
  const upstream = fixture(t);
  upstream.write('skills/rust-best-practices/SKILL.md', '---\nname: rust-best-practices\n---\nbody\n');
  upstream.write('LICENSE', 'MIT');
  upstream.commit();
  const target = fixture(t);
  const dest = 'plugins/opt-in/implementation/rust-skills';
  target.write('.claude-plugin/marketplace.json', '{}');
  target.write(`${dest}/plugin.json`, '{}');
  target.write(`${dest}/UPSTREAM`, 'old\n');
  target.commit();
  const runner = (program, args, cwd) =>
    execute(
      program,
      args.map((a) => (a === 'https://github.com/apollographql/skills.git' ? upstream.repo : a)),
      cwd,
    );
  const result = sync(
    target.repo,
    source(target.repo, 'rust-skills'),
    join(target.dir, 'temp'),
    undefined,
    runner,
    () => {},
  );
  assert.match(readFileSync(join(target.repo, dest, 'skills/rust-best-practices/SKILL.md'), 'utf8'), /^paths:/m);
  assert.equal(result.result.revisions[0].sha, upstream.git('rev-parse', 'HEAD'));
  target.commit();
  sync(target.repo, source(target.repo, 'rust-skills'), join(target.dir, 'temp2'), undefined, runner, () => {});
  assert.equal(target.git('status', '--porcelain'), '');
  upstream.write('unrelated', 'new upstream commit');
  upstream.commit();
  sync(target.repo, source(target.repo, 'rust-skills'), join(target.dir, 'temp3'), undefined, runner, () => {});
  assert.equal(target.git('status', '--porcelain'), '');
});

const MANIFEST = 'tools/installer/assets/tools.json';
const manifestFixture = () => ({
  targets: { 'win32-x64': 'x86_64-pc-windows-msvc', 'linux-x64': 'x86_64-unknown-linux-musl' },
  tools: {
    'agent-browser': {
      source: 'github',
      repo: 'vercel-labs/agent-browser',
      tagPrefix: 'v',
      version: '0.1.0',
      raw: true,
      files: {
        'win32-x64': { file: 'agent-browser-win32-x64.exe', sha256: '1'.repeat(64) },
        'linux-x64': { file: 'agent-browser-linux-musl-x64', sha256: '2'.repeat(64) },
      },
    },
  },
});
const stringify = (manifest) => JSON.stringify(manifest, null, 2) + '\n';

test('an agent-browser bump strips the tag prefix and writes its own hashes', (t) => {
  const f = fixture(t);
  f.write(MANIFEST, stringify(manifestFixture()));
  f.commit();
  const runner = () =>
    JSON.stringify({
      tag_name: 'v1.2.3',
      assets: [
        { name: 'agent-browser-win32-x64.exe', digest: `sha256:${'c'.repeat(64)}` },
        { name: 'agent-browser-linux-musl-x64', digest: `sha256:${'d'.repeat(64)}` },
      ],
    });
  const result = sync(f.repo, source(f.repo, 'agent-browser'), f.dir, undefined, runner, () => {});
  assert.equal(result.title, 'fix(deps): pin agent-browser to 1.2.3');
  assert.equal(result.result.values.tag, '1.2.3');
  const want = manifestFixture();
  want.tools['agent-browser'].version = '1.2.3';
  want.tools['agent-browser'].files['win32-x64'].sha256 = 'c'.repeat(64);
  want.tools['agent-browser'].files['linux-x64'].sha256 = 'd'.repeat(64);
  assert.equal(readFileSync(join(f.repo, MANIFEST), 'utf8'), stringify(want));
});

test('a missing digest still fails', (t) => {
  const f = fixture(t);
  f.write(MANIFEST, stringify(manifestFixture()));
  f.commit();
  assert.throws(
    () =>
      createContext(f.repo, f.dir, '', undefined, () => JSON.stringify({ tag_name: 'v1.2.3', assets: [] })).syncPin({
        manifest: MANIFEST,
        tool: 'agent-browser',
      }),
    /digest/,
  );
});

test('GitHub output handles multiline fields and new skill policy retains source links', () => {
  const out = formatOutputs({ title: 'Sync x', paths: 'a\nb' });
  assert.match(out, /^title=Sync x\npaths<<(EOF_[\w-]+)\na\nb\n\1\n$/);
  assert.equal(hasTitle('a: pr\na: pr-two', 'a: pr'), true);
  assert.equal(hasTitle('a: pr-two', 'a: pr'), false);
  const issue = newSkillIssue(source(ROOT, 'mattpocock-picks').newSkills, 'engineering/pr', '');
  assert.equal(issue.title, 'New upstream skill in mattpocock/skills: pr');
  assert.match(issue.body, /tree\/main\/skills\/engineering\/pr/);
  assert.match(issue.body, /no description/);
});

test('GitHub issue operations deduplicate and successful reports close failures', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sync-results-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const previous = process.env.RUNNER_TEMP;
  process.env.RUNNER_TEMP = dir;
  t.after(() => {
    if (previous === undefined) delete process.env.RUNNER_TEMP;
    else process.env.RUNNER_TEMP = previous;
  });
  const artifact = artifactDirectory('mattpocock-picks');
  mkdirSync(artifact, { recursive: true });
  writeFileSync(
    join(artifact, 'result.json'),
    JSON.stringify({
      source: 'mattpocock-picks',
      result: { newSkills: [{ name: 'engineering/pr', description: 'desc' }] },
    }),
  );
  const calls = [];
  const gh = (...args) => {
    calls.push(args);
    return 'New upstream skill in mattpocock/skills: pr';
  };
  issues(gh, 'mattpocock-picks', source(ROOT, 'mattpocock-picks').newSkills);
  assert.equal(calls.length, 1);
  const missing = (...args) => {
    calls.push(args);
    if (args[1] === 'create') assert.match(readFileSync(args.at(-1), 'utf8'), /desc/);
    return '';
  };
  issues(missing, 'mattpocock-picks', source(ROOT, 'mattpocock-picks').newSkills);
  assert.equal(calls.at(-1)[1], 'create');
  const reports = (...args) => {
    calls.push(args);
    return args[1] === 'list' ? '[{"number":42,"title":"Sync agent-browser failing"}]' : '';
  };
  failed(reports, 'agent-browser', 'https://example.com/run');
  assert.equal(calls.at(-1)[1], 'comment');
  passed(reports, 'agent-browser', 'https://example.com/run');
  assert.equal(calls.at(-1)[1], 'close');
  // A failed apply must invalidate earlier results before the destination check.
  const f = fixture(t);
  f.write(MANIFEST, '{}');
  f.commit();
  f.write(MANIFEST, 'dirty');
  const abdir = artifactDirectory('agent-browser');
  mkdirSync(abdir, { recursive: true });
  writeFileSync(join(abdir, 'result.json'), '{}');
  assert.throws(() => apply(f.repo, 'agent-browser'), /local changes/);
  assert.equal(existsSync(join(abdir, 'result.json')), false);
});

test('Postgres adapter records both local upstream revisions and preserves NOTICE', (t) => {
  const neon = fixture(t),
    pg = fixture(t),
    target = fixture(t);
  const a = 'postgres-best-practices',
    b = 'postgres-database-migration';
  for (const [f, name] of [
    [neon, a],
    [pg, b],
  ]) {
    f.write(`skills/${name}/SKILL.md`, `---\nname: ${name}\n---\nbody\n`);
    f.write('LICENSE', 'MIT');
    if (f === pg) f.write('NOTICE', 'notice');
    f.commit();
  }
  const dest = 'plugins/opt-in/implementation/postgres';
  target.write('.claude-plugin/marketplace.json', '{}');
  target.write(`${dest}/plugin.json`, '{}');
  for (const name of [a, b]) target.write(`${dest}/skills/${name}/UPSTREAM`, 'old\n');
  target.commit();
  const runner = (program, args, cwd) =>
    execute(
      program,
      args.map((a) =>
        a === 'https://github.com/neondatabase/postgres-skills.git'
          ? neon.repo
          : a === 'https://github.com/timescale/pg-aiguide.git'
            ? pg.repo
            : a,
      ),
      cwd,
    );
  const result = sync(
    target.repo,
    source(target.repo, 'postgres'),
    join(target.dir, 'temp'),
    undefined,
    runner,
    () => {},
  );
  assert.equal(result.result.revisions.length, 2);
  assert.match(result.title, /neon .*pg-aiguide/);
  assert.equal(readFileSync(join(target.repo, dest, `skills/${b}/NOTICE`), 'utf8'), 'notice');
});

test('release adapter vendors a local stable tag, carries no manifest and reports upstream notes', (t) => {
  const upstream = fixture(t),
    target = fixture(t);
  upstream.write('.claude-plugin/plugin.json', JSON.stringify({ name: 'superpowers', version: '1.2.3' }));
  upstream.write('hooks/session-start', 'hook\n');
  upstream.write('skills/using-superpowers/SKILL.md', 'skill\n');
  // Of the skipped skills, only this one is still upstream.
  upstream.write('skills/receiving-code-review/SKILL.md', 'skill\n');
  upstream.write('LICENSE', 'MIT');
  upstream.commit();
  upstream.git('tag', 'v1.2.3');
  const dest = 'plugins/flows/packs/superpowers';
  target.write('package.json', '{"version":"0.6.0"}');
  target.write('.claude-plugin/marketplace.json', '{}');
  target.write(`${dest}/UPSTREAM`, 'old\n');
  target.commit();
  const runner = (program, args, cwd) =>
    program === 'gh'
      ? 'Upstream notes'
      : execute(
          program,
          args.map((a) => (a === 'https://github.com/obra/superpowers.git' ? upstream.repo : a)),
          cwd,
        );
  const result = sync(
    target.repo,
    source(target.repo, 'superpowers'),
    join(target.dir, 'temp'),
    undefined,
    runner,
    () => {},
  );
  assert.equal(result.title, 'fix(deps): sync superpowers to v1.2.3');
  assert.match(result.body, /Upstream notes/);
  assert.equal(existsSync(join(target.repo, dest, '.claude-plugin')), false, 'a pack carries no manifest');
  assert.equal(existsSync(join(target.repo, dest, 'plugin.json')), false);
  assert.equal(existsSync(join(target.repo, dest, 'hooks')), false);
  assert.deepEqual(readdirSync(join(target.repo, dest, 'skills')), ['using-superpowers']);
});

const PSTACK = {
  name: 'pstack-picks',
  url: 'https://github.com/cursor/plugins.git',
  at: 'pstack/skills/',
  kept: [
    'arena',
    'blast-radius',
    'how',
    'interrogate',
    'principle-boundary-discipline',
    'principle-redesign-from-first-principles',
    'principle-separate-before-serializing-shared-state',
    'recall',
    'teach',
    'unslop',
    'why',
  ],
  skipped: [
    'architect',
    'bro',
    'no-comments',
    'principle-make-operations-idempotent',
    'principle-model-the-domain',
    'principle-type-system-discipline',
    'show-me-your-work',
    'technical-writing',
  ],
  more: ['pstack/LICENSE', 'pstack/agents/comment-sicko.md'],
};

// Syncs a picks source from a local upstream that holds these skills and the `more` files.
function syncPicks(t, { name, url, at, kept, skipped, more, agents = [] }) {
  const upstream = fixture(t),
    target = fixture(t);
  const all = [...kept, ...skipped];
  for (const s of all) upstream.write(`${at}${s}/SKILL.md`, '---\nname: x\ndescription: d\n---\nbody\n');
  for (const path of more) upstream.write(path, 'x\n');
  for (const a of agents) upstream.write(`pstack/agents/${a}.md`, agent);
  upstream.write('.claude-plugin/plugin.json', JSON.stringify({ skills: all.map((s) => `./skills/${s}`) }));
  upstream.commit();
  const dest = `plugins/flows/packs/${name}`;
  target.write('.claude-plugin/marketplace.json', '{}');
  target.write(`${dest}/UPSTREAM`, 'old\n');
  target.commit();
  const { result } = sync(
    target.repo,
    source(target.repo, name),
    join(target.dir, 'temp'),
    undefined,
    (program, args, cwd) =>
      execute(
        program,
        args.map((a) => (a === url ? upstream.repo : a)),
        cwd,
      ),
    () => {},
  );
  return { dest: join(target.repo, dest), result };
}

test('a picks sync leaves out the skipped skills and the agents, and reports none of them as new', (t) => {
  for (const { name, url, at, kept, skipped, more } of [
    {
      name: 'mattpocock-picks',
      url: 'https://github.com/mattpocock/skills.git',
      at: 'skills/',
      kept: [
        'engineering/codebase-design',
        'engineering/domain-modeling',
        'engineering/improve-codebase-architecture',
        'engineering/setup-matt-pocock-skills',
        'productivity/grilling',
        'productivity/teach',
      ],
      skipped: [
        'engineering/grill-with-docs',
        'engineering/to-spec',
        'engineering/to-tickets',
        'productivity/grill-me',
        'productivity/handoff',
        'productivity/to-questionnaire',
        'productivity/wait-what',
      ],
      more: ['LICENSE', 'skills/productivity/teach/agents/openai.yaml'],
    },
    PSTACK,
  ]) {
    const { dest, result } = syncPicks(t, { name, url, at, kept, skipped, more });
    const files = readdirSync(dest, { recursive: true, withFileTypes: true }).flatMap((e) =>
      e.isFile() ? [relative(dest, join(e.parentPath, e.name)).replaceAll('\\', '/')] : [],
    );
    assert.deepEqual(
      files.sort(),
      ['LICENSE', 'UPSTREAM', ...kept.map((s) => `skills/${basename(s)}/SKILL.md`)].sort(),
    );
    assert.deepEqual(result.newSkills, []);
  }
});

const vendored = (dest) => readdirSync(dest, { recursive: true }).map((f) => f.replaceAll('\\', '/'));
const agent = '---\ndescription: d\n---\n';

test('a new pstack agent is reported, a known one is not', (t) => {
  const { dest, result } = syncPicks(t, {
    ...PSTACK,
    more: ['pstack/LICENSE'],
    agents: ['poteto-agent', 'comment-sicko', 'new-agent', 'café-agent'],
  });
  assert.deepEqual(result.newSkills, [
    { name: 'agents/café-agent', description: 'd' },
    { name: 'agents/new-agent', description: 'd' },
  ]);
  assert.deepEqual(
    vendored(dest).filter((f) => f.includes('agent')),
    [],
  );
});

test('a pstack without an agents folder syncs', (t) => {
  const { result } = syncPicks(t, { ...PSTACK, more: ['pstack/LICENSE'] });
  assert.deepEqual(result.newSkills, []);
});

test('an issue about an agent says so', () => {
  const policy = source(ROOT, 'pstack-picks').newSkills;
  const issue = newSkillIssue(policy, 'agents/new-agent', 'd');
  assert.equal(issue.title, 'New upstream agent in cursor/plugins pstack: new-agent');
  assert.match(issue.body, /tree\/main\/pstack\/agents\/new-agent\.md/);
  assert.match(issue.body, /SKIPPED_AGENTS/);
  assert.doesNotMatch(issue.body, /skill count/);
  const skillIssue = newSkillIssue(policy, 'x', 'd');
  assert.equal(skillIssue.title, 'New upstream skill in cursor/plugins pstack: x');
  assert.match(skillIssue.body, /to `SKIPPED`\./);
});

test('the native distribution rebuilds before validation and stays out of sync paths', (t) => {
  const f = fixture(t);
  f.write('plugins/catalog.json', '[]');
  const spec = source(f.repo, 'rust-skills');
  assert.ok(!spec.paths.includes('.claude-plugin'));
  const order = [];
  const result = sync(
    f.repo,
    {
      ...spec,
      adapter: () => {
        order.push('adapter');
        return { revisions: [], newSkills: [], report: [], values: {} };
      },
      check: () => {
        order.push('check');
        return { sha: 'abc' };
      },
    },
    join(f.dir, 'temp'),
    undefined,
    (program, args, cwd) => {
      assert.equal(program, process.execPath);
      assert.deepEqual(args, [join(f.repo, 'tools/harness-compiler/src/cli.ts'), 'build']);
      assert.equal(cwd, f.repo);
      order.push('build');
      return 'optional capability omitted';
    },
    (message) => order.push(message),
  );
  assert.deepEqual(order, ['adapter', 'build', 'optional capability omitted', 'check']);
  assert.deepEqual(result.paths, spec.paths);
  assert.throws(
    () =>
      sync(
        f.repo,
        {
          ...spec,
          adapter: () => ({ revisions: [], newSkills: [], report: [], values: {} }),
          check: () => {
            throw new Error('validation must not run');
          },
        },
        join(f.dir, 'failed'),
        undefined,
        () => {
          throw new Error('build failed');
        },
      ),
    /build failed/,
  );
});
