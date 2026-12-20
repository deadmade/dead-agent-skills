import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { denyReason } from '../scripts/write-block.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const SCRIPT = join(here, '..', 'scripts', 'write-block.mjs');
const fixture = (name) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8'));
// resolved, so the same project folder holds on Windows CI
const P = resolve('/home/learner/practice');
// The record check compares real paths, so record rows need real folders.
const T = realpathSync.native(mkdtempSync(join(tmpdir(), 'tutor-')));
after(() => rmSync(T, { recursive: true }));
const folder = (...parts) => {
  mkdirSync(join(T, ...parts), { recursive: true });
  return join(T, ...parts);
};
const R = folder('proj');
// the captured record write, pointed at a real project folder
const record = (dir) => {
  const input = fixture('pretooluse-record.json');
  return { ...input, tool_input: { ...input.tool_input, file_path: join(dir, 'TUTOR.md') } };
};
const write = (file_path) => ({ tool_name: 'Write', tool_input: { file_path, content: '' } });
const REFUSED = /only file it may write is .*TUTOR\.md/;

test('lets reading, docs and web searches and the record through', () => {
  for (const tool_name of [
    'Read',
    'Grep',
    'Glob',
    'WebFetch',
    'WebSearch',
    'ToolSearch',
    'AskUserQuestion',
    'mcp__plugin_web-mcp_web__search',
    'mcp__plugin_web-mcp_web__fetch',
    'mcp__plugin_dead-skills_context7__resolve-library-id',
    'mcp__plugin_dead-skills_context7__query-docs',
  ])
    assert.equal(denyReason({ tool_name, tool_input: {} }, P), undefined);
  assert.equal(denyReason({ tool_name: 'Read', tool_input: { file_path: join(P, 'x.py') } }, P), undefined);
  assert.equal(denyReason(record(R), R), undefined);
  // not normalised by join, so an exact-string compare would fail it
  assert.equal(
    denyReason(
      { tool_name: 'Edit', tool_input: { file_path: `${R}${sep}.${sep}TUTOR.md`, new_string: 'Level: shaky' } },
      R,
    ),
    undefined,
  );
  // a non-ASCII project folder still gets its record
  const mueller = folder('m\u00fcller');
  assert.equal(denyReason(write(join(mueller, 'TUTOR.md')), mueller), undefined);
});

test('refuses network paths in the read tools', () => {
  // On Windows a path starting with two slashes opens SMB to that host and can leak the user's NTLM hash.
  for (const [tool_name, tool_input] of [
    ['Read', { file_path: '\\\\attacker\\share\\x' }],
    ['Read', { file_path: '//attacker/share/x' }],
    ['Grep', { pattern: 'x', path: '//attacker/share' }],
    ['Grep', { pattern: 'x', path: '\\\\attacker\\share' }],
    ['Glob', { pattern: '*', path: '\\\\attacker\\s' }],
    ['Glob', { pattern: '*', path: '\\/attacker/s' }],
  ])
    assert.match(
      denyReason({ tool_name, tool_input }, P),
      /^tutor write block: (Read|Grep|Glob) is blocked\. .*network path/,
      JSON.stringify(tool_input),
    );
});

const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });

test('lets one read-only search through the shell', () => {
  for (const command of [
    'ls',
    'ls -la src',
    'find . -name "*.py"',
    'find src -type f -maxdepth 2',
    'grep -rn "def search" .',
    "grep -rn 'x y' src",
    'rg -n binary_search',
    'rg -g "*.py" x',
    'rg --glob="*.py" x',
    'rg\t-n x',
  ])
    assert.equal(denyReason(bash(command), P), undefined, command);
});

test('refuses every other shell command', () => {
  for (const command of [
    fixture('pretooluse-bash.json').tool_input.command,
    'cat x.py',
    'python x.py',
    'ls; rm x',
    'ls && touch x',
    'grep x . | tee y',
    'find . -delete',
    'find . -exec rm {} +',
    'find . -execdir sh -c x \\;',
    'find . -ok rm {} \\;',
    'find . -fprint out',
    'find . -fls out',
    'grep --filter=py:python x .',
    'grep --save-config',
    'grep ---evil x',
    'find . "-delete"',
    'find . -de\\lete',
    'rg --pre sh x',
    'ls $(touch x)',
    'ls `touch x`',
    'ls\ntouch x',
    'ls > x',
    '',
    'rg -n x *',
    'find . -de*',
    'rg --hostname-bin=./evil.sh x a.txt',
    'ls=1 touch pwned',
    '"ls" -la',
    'rg --pretty x',
    'grep -f pats x',
    'rg -L x',
    'ls -lt .',
    'rg\u00a0x',
    'rg x a\u0000--hostname-bin=y',
    'rg\tx\u2028--pre=sh',
    'find . -name x -o -delete',
    'rg -g -pre x',
    "rg 'x",
    'grep -rn x src/*.py',
    'rg "--pre=sh" x',
    'rg x //attacker.example/share/a',
    'ls //host/s',
    'find //host/s -name x',
    'grep -r x //host/s',
    'rg -n x ^y',
    'rg x#',
    // one row per refused character the rows above also refuse by another rule
    'ls ;touch x',
    "rg $'--pre=sh' x",
    'rg \\-\\-pre=sh x',
    'rg x ?-pre=sh',
    'rg x\t--pre=sh a',
  ])
    assert.match(
      denyReason(bash(command), P),
      /^tutor write block: Bash is blocked\. .*Only one ls, find, grep or rg/,
      command,
    );
  // names the options that pass, so the next search can take a shape the block lets through
  assert.match(denyReason(bash('ls -A'), P), /find: -\(name\|iname\|path\|type\|maxdepth\)/);
  // and says the characters are refused inside quotes too, so the model doesn't retry with other quoting
  assert.match(denyReason(bash("grep -rn 'a|b' ."), P), /even inside quotes.*no word starting \/\//);
});

test('refuses writes, subagents, skills, other MCP tools and unknown tools', () => {
  for (const input of [
    fixture('pretooluse-write.json'),
    { tool_name: 'Agent', tool_input: {} },
    { tool_name: 'Task', tool_input: {} },
    { tool_name: 'Skill', tool_input: {} },
    { tool_name: 'TodoWrite', tool_input: {} },
    { tool_name: 'MultiEdit', tool_input: { file_path: join(P, 'x.py') } },
    { tool_name: 'NotebookEdit', tool_input: {} },
    { tool_name: 'mcp__plugin_web-mcp_web__browser', tool_input: {} },
    { tool_name: 'mcp__plugin_web-mcp_web__lookup', tool_input: {} },
    { tool_name: 'mcp__github__create_issue', tool_input: {} },
    // `search` behind a second `__`: not one server's search tool
    { tool_name: 'mcp__srv__run__search', tool_input: {} },
    // an allowed tool name with more after it
    { tool_name: 'mcp__srv__fetch_and_write', tool_input: {} },
    { tool_name: 'mcp__srv__search_replace', tool_input: {} },
    { tool_name: 'SomeFutureTool', tool_input: {} },
  ])
    assert.match(denyReason(input, P), /^tutor write block: \S+ is blocked/);
});

test('refuses a TUTOR.md anywhere but the project folder, or with code in it', () => {
  folder('proj', 'sub');
  for (const file_path of [
    join(R, 'sub', 'TUTOR.md'),
    join(R, '..', 'TUTOR.md'),
    join(R, 'TUTOR.md.bak'),
    `${R}/sub/../TUTOR.md`,
    // the name must be exactly TUTOR.md, even where the folder ignores case
    join(R, 'tutor.md'),
  ])
    assert.match(denyReason(write(file_path), R), REFUSED, file_path);
  // Refused before any file system call: on Windows the hook's own realpath would open SMB to that host. On posix `//`
  // plus the real project folder resolves into it, so only the network rule refuses that one.
  for (const tool_name of ['Write', 'Edit'])
    for (const file_path of [
      '//attacker/share/TUTOR.md',
      '\\\\attacker\\share\\TUTOR.md',
      ...(R.startsWith('/') ? [`/${R}/TUTOR.md`] : []),
    ])
      assert.match(
        denyReason({ tool_name, tool_input: { file_path, content: '', old_string: 'a', new_string: 'b' } }, R),
        REFUSED,
        `${tool_name} ${file_path}`,
      );
  for (const tool_input of [
    { file_path: join(R, 'TUTOR.md'), content: '## x\n```py\nx = 1\n```' },
    { file_path: join(R, 'TUTOR.md'), old_string: 'a', new_string: '~~~\nx\n~~~' },
  ])
    assert.match(
      denyReason({ tool_name: tool_input.content ? 'Write' : 'Edit', tool_input }, R),
      /without code blocks/,
    );
  assert.match(denyReason(record(R), undefined), /^tutor write block: Write is blocked/);
  // toLowerCase turns U+212A into k, so a case fold would match Des<Kelvin>top to Desktop
  const kate = folder('Desktop', 'proj');
  assert.match(denyReason(write(join(T, 'Des\u212Atop', 'proj', 'TUTOR.md')), kate), REFUSED);
  // In a case-sensitive folder (ext4, or one set so on Windows), PROJ is another folder than proj.
  if (!existsSync(join(T, 'PROJ'))) {
    assert.match(denyReason(write(join(T, 'PROJ', 'TUTOR.md')), R), REFUSED);
    const both = folder('both', 'proj');
    folder('both', 'PROJ');
    assert.match(denyReason(write(join(T, 'both', 'PROJ', 'TUTOR.md')), both), REFUSED);
  }
  // from inside the project folder, a relative path would resolve to the record if it weren't refused
  const cwd = process.cwd();
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'tutor-')));
  try {
    process.chdir(dir);
    for (const [tool_name, tool_input] of [
      ['Write', { file_path: 'TUTOR.md', content: 'x' }],
      ['Edit', { file_path: './TUTOR.md', old_string: 'a', new_string: 'x' }],
    ])
      assert.ok(
        denyReason({ tool_name, tool_input }, dir).includes(`only file it may write is ${join(dir, 'TUTOR.md')}`),
        tool_name,
      );
  } finally {
    process.chdir(cwd);
    rmSync(dir, { recursive: true });
  }
});

test('refuses a TUTOR.md that is a symlink', { skip: process.platform === 'win32' }, () => {
  // the write would follow the link out of the project folder
  const linked = folder('linked');
  writeFileSync(join(folder('outside'), 'target'), '');
  symlinkSync(join('..', 'outside', 'target'), join(linked, 'TUTOR.md'));
  assert.match(denyReason(record(linked), linked), REFUSED);
});

test(
  'lets the record through when the project folder is given as a symlink',
  { skip: process.platform === 'win32' },
  () => {
    // the write goes through the real folder, so the project side needs its realpath too
    const alias = join(T, 'alias');
    symlinkSync(R, alias);
    assert.equal(denyReason(record(R), alias), undefined);
  },
);

test('as a process through a symlink: still denies', { skip: process.platform === 'win32' }, () => {
  // with --preserve-symlinks-main import.meta.url keeps the link, so a one-sided realpath check never ran main
  const dir = mkdtempSync(join(tmpdir(), 'tutor-'));
  try {
    const link = join(dir, 'write-block.mjs');
    symlinkSync(SCRIPT, link);
    const run = spawnSync(process.execPath, ['--preserve-symlinks-main', link], {
      input: JSON.stringify(fixture('pretooluse-write.json')),
      env: { ...process.env, CLAUDE_PROJECT_DIR: P },
    });
    assert.equal(JSON.parse(run.stdout).hookSpecificOutput.permissionDecision, 'deny');
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('as a process: denies in the documented shape and fails closed', () => {
  const run = (stdin) =>
    spawnSync(process.execPath, [SCRIPT], { input: stdin, env: { ...process.env, CLAUDE_PROJECT_DIR: R } });
  const denied = run(JSON.stringify(fixture('pretooluse-write.json')));
  assert.equal(denied.status, 0);
  assert.equal(JSON.parse(denied.stdout).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(run(JSON.stringify(record(R))).stdout.length, 0);
  for (const bad of ['not json', '', 'null'])
    assert.match(
      JSON.parse(run(bad).stdout).hookSpecificOutput.permissionDecisionReason,
      /^tutor write block: unreadable/,
    );
});

test('the skill registers this script on every tool call and is manual only', () => {
  // without the hooks line the block vanishes silently: the skill still builds and teaches
  const lines = readFileSync(join(here, '..', 'SKILL.md'), 'utf8')
    .split(/^---\r?$/m)[1]
    .split(/\r?\n/);
  assert.ok(
    lines.includes(
      `hooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/tutor/scripts/write-block.mjs"}]'`,
    ),
  );
  assert.ok(lines.includes('disable-model-invocation: true'));
});
