import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { ComposeError, checkBuilt, composeFlows, type HostTokens } from '../src/flows/compose.ts';
import { TOKENS as CLAUDE_CODE } from '../src/templates/hosts/claude-code.ts';

const put = (root: string, path: string, value: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), value);
};
const plugin = (files: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), 'compose-'));
  for (const [path, value] of Object.entries(files)) put(root, path, value);
  return root;
};
const TOKENS: HostTokens = { 'ask-user': { text: 'ask the user' }, adapter: { text: 'Host adapter.' } };
const compose = (files: Record<string, string>, tokens = TOKENS) => composeFlows(plugin(files), tokens);
const refuses = (files: Record<string, string>, file: string, line: number, what: RegExp) =>
  assert.throws(
    () => compose(files),
    (e) => e instanceof ComposeError && e.file === file && e.line === line && what.test(e.message),
  );
// A step file: its `keys` lines, then `text` in a ''' literal string, so text line n is file line keys.length + 1 + n.
const step = (text: string, ...keys: string[]) => [...keys, "text = '''", `${text}'''`, ''].join('\n');

const FLOW = {
  'skills/f/SKILL.md': [
    '---',
    'name: f',
    'uses: superpowers:writing-plans',
    '---',
    '# f',
    '',
    '[step: phases]',
    '',
    '## Rules for the whole run',
    '',
    '[step: host]',
    '',
    '## Phase 1: Read',
    '<!-- runs: a · output: b -->',
    '',
    'Read it, then {{ask-user}}.',
    '',
    '## Phase 2: Grill',
    '',
    '<!-- runs: c · output: d -->',
    '',
    '[step: gate]',
    '',
    '## Phase 3: Plan',
    '',
    '<!-- runs: e · output: f -->',
    '',
    '[step: gate]',
    '',
  ].join('\n'),
  'steps/gate.toml': step('Ask at the gate.\n', 'repeat = true'),
};

test('composes a step in place', () => {
  const { files } = compose({
    'skills/f/SKILL.md': 'Before\n[step: a]\nAfter\n',
    'steps/a.toml': step('Step one.\n\n### a\n\nStep two.\n', 'uses = ["p:x"]'),
  });
  assert.equal(files.get('skills/f/SKILL.md'), 'Before\nStep one.\n\n### a\n\nStep two.\nAfter\n');
});

test('leaves a file with no step line, no token and no override marker byte-identical', () => {
  const sources = {
    'skills/w/SKILL.md': "---\nname: w\ndescription: 'Write: well.'\n---\n# w\n\nText with { and [a link](x.md).\n",
    'skills/w/references/r.md': '| a | b |\n| - | - |\n\nNo newline at the end',
    'references/shared.md': '## Findings\n\n<!-- uses:start -->\n',
  };
  const { files } = compose(sources);
  assert.deepEqual(Object.fromEntries(files), sources);
});

test('leaves out .md files in folders that never ship (tests/, evals/)', () => {
  const { files } = compose({
    'skills/f/SKILL.md': 'A\n',
    'skills/f/tests/fixtures/plan.md': '[step: missing]\n{{nope}}\n',
    'references/evals/case.md': '{{nope}}\n',
  });
  assert.deepEqual([...files.keys()], ['skills/f/SKILL.md']);
});

test('strips override-marker lines', () => {
  const marker = '<!-- overrides superpowers/skills/x/SKILL.md: "Say it." -->';
  const { files } = compose({
    'skills/f/SKILL.md': `A\n${marker}\nB\n[step: a]\n`,
    'steps/a.toml': step(`C\n  ${marker}\nD\n`),
  });
  assert.equal(files.get('skills/f/SKILL.md'), 'A\nB\nC\nD\n');
});

test('resolves tokens in a skill and its steps', () => {
  const source = {
    'skills/f/SKILL.md': 'Use {{ask-user}}.\n[step: a]\n',
    'steps/a.toml': step('Then {{ask-user}} again.\n'),
  };
  const claude = compose(source, { 'ask-user': { text: 'the AskUserQuestion tool' } });
  assert.equal(
    claude.files.get('skills/f/SKILL.md'),
    'Use the AskUserQuestion tool.\nThen the AskUserQuestion tool again.\n',
  );
  refuses({ 'skills/f/SKILL.md': 'A\nUse {{nope}}.\n' }, 'skills/f/SKILL.md', 2, /\{\{nope\}\}/);
  for (const near of ['{{ ask-user }}', '{{ask-user }}', '{{model: fast}}'])
    refuses({ 'skills/f/SKILL.md': `A\nUse ${near}.\n` }, 'skills/f/SKILL.md', 2, /unknown token/);
  refuses(
    { 'skills/f/SKILL.md': '[step: a]\n', 'steps/a.toml': step('A\nUse {{nope}}.\n') },
    'steps/a.toml',
    3,
    /\{\{nope\}\}/,
  );
});

test('draws the phase table', () => {
  const { files } = compose(FLOW);
  assert.equal(
    files.get('skills/f/SKILL.md'),
    [
      '---',
      'name: f',
      '---',
      '# f',
      '',
      '| Phase | Runs | Output |',
      '| --- | --- | --- |',
      '| 1 Read | a | b |',
      '| 2 Grill | c | d. **Gate 1** |',
      '| 3 Plan | e | f. **Gate 2** |',
      '',
      'phases: read | grill | plan | done',
      '',
      '## Rules for the whole run',
      '',
      'Host adapter.',
      '',
      '## Phase 1: Read',
      '',
      'Read it, then ask the user.',
      '',
      '## Phase 2: Grill',
      '',
      'Ask at the gate.',
      '',
      '## Phase 3: Plan',
      '',
      'The gate rules above hold here too.',
      '',
    ].join('\n'),
  );
  refuses({ 'skills/f/SKILL.md': '[step: phases]\n\n## Phase 1: Read more\n' }, 'skills/f/SKILL.md', 3, /Read more/);
  const unconverted = { 'skills/g/SKILL.md': '## Phase 1: Read more\n\nText.\n' };
  assert.equal(compose(unconverted).files.get('skills/g/SKILL.md'), unconverted['skills/g/SKILL.md']);
});

test("resolves a token in a phase's runs/output comment, records its uses, and refuses an unknown one", () => {
  const conductor = (comment: string) => ({
    'skills/f/SKILL.md': `---\nname: f\ndisable-model-invocation: true\n---\n[step: phases]\n\n## Phase 1: Read\n\n${comment}\n`,
  });
  const tokens = { ...TOKENS, explore: { text: 'Explore agents', uses: { 'claude-code': ['Explore'] } } };
  const { files, uses } = compose(conductor('<!-- runs: {{explore}} · output: {{ask-user}} -->'), tokens);
  assert.match(files.get('skills/f/SKILL.md') ?? '', /^\| 1 Read \| Explore agents \| ask the user \|$/m);
  assert.deepEqual(uses.f, { 'claude-code': ['Explore'] });
  refuses(
    conductor('<!-- runs: {{ask user}} · output: b -->'),
    'skills/f/SKILL.md',
    9,
    /unknown token \{\{ask user\}\}/,
  );
});

test('inlines the adapter', () => {
  const { files } = compose({ 'skills/f/SKILL.md': 'A\n[step: host]\nB\n' });
  assert.equal(files.get('skills/f/SKILL.md'), 'A\nHost adapter.\nB\n');
});

test('refuses an unknown step', () => {
  refuses({ 'skills/f/SKILL.md': 'A\n[step: missing]\n' }, 'skills/f/SKILL.md', 2, /missing/);
});

test('refuses a step without repeat: true used twice in one file', () => {
  refuses(
    { 'skills/f/SKILL.md': '[step: a]\n\n[step: a]\n', 'steps/a.toml': step('A.\n') },
    'skills/f/SKILL.md',
    3,
    /\ba\b/,
  );
});

test('a repeated step is pasted once and named after that', () => {
  const built = compose(FLOW).files.get('skills/f/SKILL.md') ?? '';
  assert.equal(built.split('Ask at the gate.').length, 2);
  assert.match(built, /Ask at the gate\.[^]*\nThe gate rules above hold here too\.\n/);
  assert.match(built, /\*\*Gate 1\*\*[^]*\*\*Gate 2\*\*/);
});

test('refuses a [step: line inside a step', () => {
  refuses(
    {
      'skills/f/SKILL.md': '[step: a]\n',
      'steps/a.toml': step('A.\n[step: b]\n', 'uses = ["p:x"]'),
      'steps/b.toml': step('B.\n'),
    },
    'steps/a.toml',
    4,
    /\ba\b/,
  );
});

test('refuses a # or ## heading inside a step', () => {
  refuses({ 'skills/f/SKILL.md': '[step: a]\n', 'steps/a.toml': step('A.\n## Heading\n') }, 'steps/a.toml', 3, /\ba\b/);
  refuses({ 'skills/f/SKILL.md': '[step: a]\n', 'steps/a.toml': step('# Title\n') }, 'steps/a.toml', 2, /\ba\b/);
});

test('refuses <skill-dir> inside a step', () => {
  refuses(
    { 'skills/f/SKILL.md': '[step: a]\n', 'steps/a.toml': step('Run node "<skill-dir>/x.mjs".\n') },
    'steps/a.toml',
    2,
    /\ba\b/,
  );
});

test('checks only the steps a file uses', () => {
  const { files } = compose({
    'skills/f/SKILL.md': 'A\n',
    'steps/unused.toml': step('## Heading\n\nRun node "<skill-dir>/x.mjs".\n', 'needs = "subagents"'),
  });
  assert.equal(files.get('skills/f/SKILL.md'), 'A\n');
});

// A step no file uses, refused at `line` of steps/a.toml: keys, types and the text opener are checked on every step.
const refusesStep = (content: string, line: number, what: RegExp) =>
  refuses({ 'skills/f/SKILL.md': 'A\n', 'steps/a.toml': content }, 'steps/a.toml', line, what);

test('refuses a step that is not TOML, at its line with the caret', () => {
  refusesStep(step('A.\n', 'needs = subagents'), 1, /needs = subagents\n.*\^/s);
});

test("refuses a ''' inside a step's text, with the hint that it ends the text", () => {
  refusesStep(step("Quote ''' here.\n"), 2, /''' inside the text ends it/);
  refusesStep(step("Quote '''\nmore\n"), 3, /''' inside the text ends it/);
});

test('refuses an unknown step key, listing the valid keys', () => {
  refusesStep(step('A.\n', 'require = ["b"]'), 1, /unknown key require\b.*\buses, requires, writes\b.*\btext\b/);
});

test('refuses a step key of the wrong type, and a uses entry that is not plugin:name', () => {
  refusesStep(step('A.\n', 'repeat = "true"'), 1, /\brepeat\b/);
  refusesStep(step('A.\n', 'uses = "a:b"'), 1, /\buses\b/);
  refusesStep(step('A.\n', 'requires = ["b"]', 'uses = ["p:x", "how"]'), 2, /"how" is not plugin:name/);
});

test('refuses a needs or in value outside its one allowed value', () => {
  refusesStep(step('A.\n', 'needs = "subagent"'), 1, /\bneeds\b.*"subagents"/);
  refusesStep(step('A.\n', 'in = "every-flow"'), 1, /\bin\b.*"every-conductor"/);
});

test("refuses a step without text, or whose text opener isn't alone on its line", () => {
  refusesStep('uses = ["p:x"]\n', 1, /\btext\b/);
  refusesStep("uses = [\"p:x\"]\ntext = '''A.\n'''\n", 2, /text = '''/);
  refusesStep('text = """\nA.\n"""\n', 1, /text = '''/);
});

test('does not load a dotfile in steps/', () => {
  assert.doesNotThrow(() => compose({ 'skills/f/SKILL.md': 'A\n', 'steps/.draft.toml': 'not = toml =\n' }));
  refuses(
    { 'skills/f/SKILL.md': '[step: .draft]\n', 'steps/.draft.toml': step('A.\n') },
    'skills/f/SKILL.md',
    1,
    /draft/,
  );
});

test('refuses a converted conductor missing a step that says in = "every-conductor"', () => {
  const steps = { 'steps/rules.toml': step('R.\n', 'in = "every-conductor"'), 'steps/a.toml': step('A.\n') };
  refuses({ ...steps, 'skills/f/SKILL.md': '[step: phases]\n\n[step: a]\n' }, 'skills/f/SKILL.md', 1, /\brules\b/);
  assert.doesNotThrow(() => compose({ ...steps, 'skills/f/SKILL.md': '[step: phases]\n\n[step: rules]\n' }));
  assert.doesNotThrow(() => compose({ ...steps, 'skills/g/SKILL.md': '[step: a]\n' }));
});

test('refuses a near-miss step line in a reference file and beside a valid one, and leaves it alone elsewhere', () => {
  for (const line of ['[step:a]', '[Step: a]', '[step: a] ', '- [step: a]', '1. [step: a]']) {
    const files = { 'steps/a.toml': step('A.\n') };
    refuses({ ...files, 'skills/f/SKILL.md': `[step: phases]\n\n${line}\n` }, 'skills/f/SKILL.md', 3, /step line/);
    refuses({ ...files, 'skills/f/SKILL.md': `[step: a]\n\n${line}\n` }, 'skills/f/SKILL.md', 3, /step line/);
    refuses(
      { ...files, 'skills/f/SKILL.md': conductor(OPENS_S), 'references/s.md': `S.\n${line}\n` },
      'references/s.md',
      2,
      /step line/,
    );
    const unconverted = { ...files, 'skills/g/SKILL.md': `${line}\n` };
    assert.equal(compose(unconverted).files.get('skills/g/SKILL.md'), `${line}\n`);
  }
});

test('refuses an unmet requires:', () => {
  refuses(
    {
      'skills/f/SKILL.md': 'A\n[step: a]\n',
      'steps/a.toml': step('A.\n', 'requires = ["b"]'),
      'steps/b.toml': step('B.\n'),
    },
    'skills/f/SKILL.md',
    2,
    /\ba\b.*\bb\b/,
  );
});

test("refuses a writes: section missing from any of the flow's templates", () => {
  const flow = {
    'skills/f/SKILL.md': '---\nname: f\ntemplate: references/t1.md, references/t2.md\n---\n[step: a]\n',
    'steps/a.toml': step('A.\n', 'writes = ["Rulings", "Parking lot"]'),
    'references/t1.md': '# T1\n\n## Rulings\n\n## Parking lot\n',
  };
  refuses(
    { ...flow, 'references/t2.md': '# T2\n\n## Rulings\n' },
    'skills/f/SKILL.md',
    5,
    /\ba\b.*Parking lot.*references\/t2\.md/,
  );
  assert.doesNotThrow(() => compose({ ...flow, 'references/t2.md': '## Parking lot\n## Rulings\n' }));
});

test('refuses a flow with no template: using a step that writes:', () => {
  refuses(
    { 'skills/f/SKILL.md': '---\nname: f\n---\n[step: a]\n', 'steps/a.toml': step('A.\n', 'writes = ["Rulings"]') },
    'skills/f/SKILL.md',
    4,
    /\ba\b.*template/,
  );
});

test('refuses a needs: subagents step without a Without subagents: line', () => {
  const flow = { 'skills/f/SKILL.md': '[step: a]\n' };
  refuses({ ...flow, 'steps/a.toml': step('Dispatch agents.\n', 'needs = "subagents"') }, 'steps/a.toml', 1, /\ba\b/);
  assert.doesNotThrow(() =>
    compose({
      ...flow,
      'steps/a.toml': step('Dispatch agents.\nWithout subagents: do it yourself.\n', 'needs = "subagents"'),
    }),
  );
});

test('strips uses and template from frontmatter', () => {
  const { files } = compose({
    'skills/f/SKILL.md':
      '---\nname: f\nuses: p:x\ndescription: d\ntemplate: references/t.md\ndisable-model-invocation: true\n---\nBody\n',
  });
  assert.equal(
    files.get('skills/f/SKILL.md'),
    '---\nname: f\ndescription: d\ndisable-model-invocation: true\n---\nBody\n',
  );
});

test('lists a handoff phase on the phases line and strips its key', () => {
  const conductor = FLOW['skills/f/SKILL.md'].replace(
    'uses: superpowers:writing-plans\n',
    'uses: superpowers:writing-plans\nhandoff: execute, finish\n',
  );
  const built = compose({ ...FLOW, 'skills/f/SKILL.md': conductor }).files.get('skills/f/SKILL.md') ?? '';
  assert.match(built, /^phases: read \| grill \| plan \| execute \| finish \| done$/m);
  assert.doesNotMatch(built, /handoff/);
  assert.doesNotMatch(built, /^\| \d+ (Execute|Finish) /m);
});

test('computes uses', () => {
  const { uses } = compose(
    {
      'skills/f/SKILL.md':
        '---\nname: f\ndisable-model-invocation: true\nuses: superpowers:writing-plans, pstack-picks:how\n---\n[step: a]\n{{watch}}\n',
      'steps/a.toml': step(
        'A.\n',
        'uses = ["pstack-picks:why", "pstack-picks:how", "claude-md-management@claude-plugins-official:claude-md-improver"]',
      ),
      'skills/writing/SKILL.md': '---\nname: writing\nuses: p:x\n---\nWrite.\n',
    },
    { watch: { text: 'Watch.', uses: { 'claude-code': ['Monitor'] } } },
  );
  assert.deepEqual(Object.keys(uses), ['f']);
  assert.deepEqual(Object.keys(uses.f), [
    'claude-code',
    'claude-md-management@claude-plugins-official',
    'pstack-picks',
    'superpowers',
  ]);
  assert.deepEqual(uses.f, {
    'claude-code': ['Monitor'],
    'claude-md-management@claude-plugins-official': ['claude-md-improver'],
    'pstack-picks': ['how', 'why'],
    superpowers: ['writing-plans'],
  });
});

// A conductor's SKILL.md with `body`, and `keys` lines in its frontmatter.
const conductor = (body: string, ...keys: string[]) =>
  ['---', 'disable-model-invocation: true', ...keys, '---', body, ''].join('\n');
const OPENS_S = 'Read `<flow-root>/references/s.md` now.';

test("a stage file's uses count for each flow that opens it, and for no other", () => {
  const { opens, uses } = compose({
    'skills/f/SKILL.md': conductor(OPENS_S),
    'skills/g/SKILL.md': conductor(OPENS_S),
    'skills/h/SKILL.md': conductor('See <flow-root>/references/s.md, `node "<flow-root>/references/s.md"` or `s.md`.'),
    'references/s.md': '[step: a]\n',
    'references/plain.md': 'No step, so no stage file.\n',
    'skills/i/SKILL.md': conductor('Read `<flow-root>/references/plain.md`.'),
    'steps/a.toml': step('A.\n', 'uses = ["pstack-picks:interrogate"]'),
  });
  const interrogate = { 'pstack-picks': ['interrogate'] };
  assert.deepEqual(uses, { f: interrogate, g: interrogate, h: {}, i: {} });
  assert.deepEqual(opens, { f: ['references/s.md'], g: ['references/s.md'], h: [], i: [] });
});

test("a stage file named only by another stage file, a flow's own reference or a pasted step counts too", () => {
  const { opens, uses } = compose({
    'skills/f/SKILL.md': conductor('[step: opener]'),
    'skills/f/references/fix.md': 'Read `<flow-root>/references/own.md` now.\n',
    'references/s.md': '[step: a]\n\nRead `<flow-root>/references/deep.md` now.\n',
    'references/deep.md': `[step: b]\n\n${OPENS_S}\n`,
    'references/own.md': '[step: c]\n',
    'steps/opener.toml': step(`${OPENS_S}\n`),
    'steps/a.toml': step('A.\n', 'uses = ["p:a"]'),
    'steps/b.toml': step('B.\n', 'uses = ["p:b"]'),
    'steps/c.toml': step('C.\n', 'uses = ["p:c"]'),
  });
  assert.deepEqual(opens.f, ['references/deep.md', 'references/own.md', 'references/s.md']);
  assert.deepEqual(uses.f, { p: ['a', 'b', 'c'] });
});

test('requires is met by the main file, a reference of the flow or any stage file it opens', () => {
  const files = {
    'skills/f/SKILL.md': conductor(OPENS_S),
    'references/s.md': 'S.\n\n[step: a]\n',
    'steps/a.toml': step('A.\n', 'requires = ["b"]'),
    'steps/b.toml': step('B.\n'),
  };
  refuses(files, 'references/s.md', 3, /\ba\b.*\bb\b.*\bf\b/);
  for (const met of [
    { 'skills/f/SKILL.md': conductor(`${OPENS_S}\n\n[step: b]`) },
    { 'skills/f/references/r.md': '[step: b]\n' },
    {
      'skills/f/SKILL.md': conductor(`${OPENS_S}\nRead \`<flow-root>/references/t.md\` now.`),
      'references/t.md': '[step: b]\n',
    },
  ])
    assert.doesNotThrow(() => compose({ ...files, ...met }));
  // Another flow's copy of b doesn't help f.
  refuses(
    { ...files, 'skills/g/SKILL.md': conductor(`${OPENS_S}\n\n[step: b]`) },
    'references/s.md',
    3,
    /\bb\b.*\bf\b/,
  );
});

test('writes is checked against the template of every flow that opens the file', () => {
  const files = {
    'skills/f/SKILL.md': conductor(OPENS_S, 'template: references/tf.md'),
    'skills/g/SKILL.md': conductor(OPENS_S, 'template: references/tg.md'),
    'references/s.md': '[step: a]\n',
    'references/tf.md': '## Tasks\n',
    'steps/a.toml': step('A.\n', 'writes = ["Tasks"]'),
  };
  refuses({ ...files, 'references/tg.md': '## Rulings\n' }, 'references/s.md', 1, /Tasks.*references\/tg\.md/);
  assert.doesNotThrow(() => compose({ ...files, 'references/tg.md': '## Tasks\n' }));
});

test('a stage file no flow opens is refused', () => {
  const files = {
    'skills/f/SKILL.md': conductor('F.'),
    'references/s.md': 'S.\n\n[step: a]\n\n[step: a]\n',
    'steps/a.toml': step('A.\n', 'repeat = true'),
  };
  refuses(files, 'references/s.md', 3, /no flow opens it/);
  // Two that only open each other are still out of reach.
  refuses(
    {
      ...files,
      'references/s.md': '[step: a]\n\nRead `<flow-root>/references/t.md` now.\n',
      'references/t.md': `[step: a]\n\n${OPENS_S}\n`,
    },
    'references/s.md',
    1,
    /no flow opens it/,
  );
  // A skill that is no conductor doesn't count.
  refuses({ ...files, 'skills/w/SKILL.md': `${OPENS_S}\n` }, 'references/s.md', 3, /no flow opens it/);
});

test('reads CRLF as LF', () => {
  const crlf = Object.fromEntries(Object.entries(FLOW).map(([path, text]) => [path, text.replaceAll('\n', '\r\n')]));
  assert.deepEqual(compose(crlf), compose(FLOW));
});

// checkBuilt on the composed files written over their sources, as the build writes them into the target tree.
const checked = (files: Record<string, string>, tokens = TOKENS) => {
  const dir = plugin(files);
  const composed = composeFlows(dir, tokens);
  for (const [path, text] of composed.files) put(dir, path, text);
  return checkBuilt(dir, 'claude-code', composed);
};
const CONDUCTOR = '---\nname: c\ndisable-model-invocation: true\n---\n';

test('checkBuilt: a composed file over 19,000 characters is a problem', () => {
  const big = (n: number) => 'x'.repeat(n - 1) + '\n';
  for (const file of ['skills/c/SKILL.md', 'skills/w/SKILL.md', 'skills/c/references/r.md', 'references/r.md']) {
    const text = file === 'skills/c/SKILL.md' ? CONDUCTOR + big(19001 - CONDUCTOR.length) : big(19001);
    const { problems } = checked({ [file]: text });
    assert.equal(problems.length, 1, file);
    assert.match(problems[0], new RegExp(`${file.replace('.', '\\.')}: 19001 characters, over the limit of 19000`));
  }
});

test('checkBuilt: 19,000 characters are fine, and an umlaut counts as one', () => {
  const skill = `${CONDUCTOR}${'ü'.repeat(19000 - CONDUCTOR.length)}`;
  assert.deepEqual(checked({ 'skills/c/SKILL.md': skill }), { problems: [], lengths: { c: 19000 } });
});

test("checkBuilt: design-feature's SKILL.md has its own ceiling of 19,545 characters", () => {
  const skill = (n: number) => `${'x'.repeat(n - 1)}\n`;
  assert.deepEqual(checked({ 'skills/design-feature/SKILL.md': skill(19545) }).problems, []);
  const over = checked({ 'skills/design-feature/SKILL.md': skill(19546) }).problems;
  assert.equal(over.length, 1);
  assert.match(over[0], /skills\/design-feature\/SKILL\.md: 19546 characters, over the limit of 19545/);
  assert.equal(checked({ 'skills/other/SKILL.md': skill(19546) }).problems.length, 1);
});

test("checkBuilt: a skill that is no conductor isn't in the lengths", () => {
  assert.deepEqual(checked({ 'skills/w/SKILL.md': '---\nname: w\n---\nW.\n' }), { problems: [], lengths: {} });
});

test("checkBuilt: a node command or references link that doesn't resolve is a problem", () => {
  const files = { 'skills/c/x.mjs': '', 'skills/c/references/r.md': 'Run node "<skill-dir>/x.mjs".\n' };
  for (const line of [
    'node "./x.mjs"',
    'node "<flow-root>/missing.mjs"',
    'node "<skill-dir>/missing.mjs"',
    'See [r](references/missing.md).',
  ]) {
    const { problems } = checked({ ...files, 'skills/c/SKILL.md': `A\n${line}\n` });
    assert.equal(problems.length, 1, line);
    assert.match(problems[0], /skills\/c\/SKILL\.md:2: /, line);
  }
  assert.deepEqual(checked({ ...files, 'skills/c/SKILL.md': 'See [r](references/r.md).\n' }).problems, []);
});

test("checkBuilt: a backticked <flow-root> path that doesn't resolve is a problem; placeholders and prose are not", () => {
  const files = { 'references/r.md': 'R.\n', 'skills/c/run.mjs': '' };
  const fine =
    'Read `<flow-root>/references/r.md`, the folder `<flow-root>/references`, and run\n' +
    '`node "<flow-root>/skills/c/run.mjs" "<doc>"`.\n' +
    '`<flow-root>/skills/<name>/SKILL.md`, `<flow-root>/…`, `<flow-root>/*.md` and `<flow-root>` are not paths; <flow-root>/gone.md is prose.\n';
  assert.deepEqual(checked({ ...files, 'skills/c/SKILL.md': fine }).problems, []);
  const gone = checked({ ...files, 'skills/c/SKILL.md': 'A\nwith the prompt in `<flow-root>/references/gone.md`.\n' });
  assert.deepEqual(gone.problems, [
    '[claude-code] skills/c/SKILL.md:2: <flow-root>/references/gone.md does not resolve in the built tree',
  ]);
  const script = checked({ ...files, 'skills/c/SKILL.md': 'A\nRun `node "<flow-root>/gone.mjs" "<doc>"`.\n' });
  assert.equal(script.problems.length, 1, 'a node command is reported once, by the node check');
});

test("checkBuilt: a stage file named in a form that doesn't open it is a problem", () => {
  const files = { 'references/s.md': '[step: a]\n', 'references/plain.md': 'P.\n', 'steps/a.toml': step('A.\n') };
  const problemsWith = (line: string) =>
    checked({ ...files, 'skills/c/SKILL.md': `${CONDUCTOR}${OPENS_S}\n${line}\n` }).problems;
  for (const line of [
    'See <flow-root>/references/s.md.',
    'Run `cat "<flow-root>/references/s.md"`.',
    'See [s](../../references/s.md).',
  ]) {
    const problems = problemsWith(line);
    assert.equal(problems.length, 1, line);
    assert.match(problems[0], /skills\/c\/SKILL\.md:6: names the stage file references\/s\.md in a form/, line);
  }
  const wrong = 'See <flow-root>/references/s.md.\n';
  for (const file of ['references/r.md', 'skills/d/SKILL.md']) {
    const text = file === 'skills/d/SKILL.md' ? `${CONDUCTOR}${wrong}` : wrong;
    const { problems } = checked({ ...files, 'skills/c/SKILL.md': `${CONDUCTOR}${OPENS_S}\n`, [file]: text });
    assert.equal(problems.length, 1, file);
    assert.ok(problems[0].startsWith(`[claude-code] ${file}:`), problems[0]);
    assert.match(problems[0], /names the stage file references\/s\.md in a form/, file);
  }
  assert.deepEqual(
    problemsWith('`s.md` holds it; see <flow-root>/references/plain.md and [p](../../references/plain.md).'),
    [],
  );
});

test('checkBuilt: built text naming flow-rules is a problem', () => {
  for (const file of ['skills/c/SKILL.md', 'references/r.md']) {
    const { problems } = checked({ [file]: 'A\nAs the flow-rules say.\n' });
    assert.equal(problems.length, 1, file);
    assert.ok(problems[0].startsWith(`[claude-code] ${file}:2: `) && problems[0].includes('flow-rules'), problems[0]);
  }
});

// A conductor whose frontmatter uses `uses` and whose body reads `body`.
const usesFlow = (uses: string, body: string) =>
  `---\nname: c\ndisable-model-invocation: true\nuses: ${uses}\n---\n${body}\n`;

test("checkBuilt: a uses name absent from the conductor's SKILL.md and linked references is a problem", () => {
  const uses = 'superpowers:writing-plans, ponytail:ponytail-review';
  const ref = { 'skills/c/references/r.md': 'Then ponytail-review.\n' };
  const linked = checked({
    ...ref,
    'skills/c/SKILL.md': usesFlow(uses, 'Run writing-plans. See [r](references/r.md).'),
  });
  assert.deepEqual(linked.problems, []);
  const unlinked = checked({ ...ref, 'skills/c/SKILL.md': usesFlow(uses, 'Run writing-plans.') });
  assert.equal(unlinked.problems.length, 1);
  assert.match(unlinked.problems[0], /^\[claude-code\] skills\/c\/SKILL\.md:\d+: .*ponytail:ponytail-review/);
  // A host token's uses count too: this one uses Monitor without naming it.
  const files = { 'skills/c/SKILL.md': usesFlow('superpowers:writing-plans', 'Run writing-plans, then {{watch}}.') };
  const claude = checked(files, { watch: { text: 'watch it', uses: { 'claude-code': ['Monitor'] } } });
  assert.equal(claude.problems.length, 1);
  assert.match(claude.problems[0], /^\[claude-code\] .*claude-code:Monitor/);
});

test('checkBuilt: a short-name use counts only as plugin:name or a pack path, and bare words are never flagged', () => {
  const plain = checked({
    'skills/c/SKILL.md': usesFlow('superpowers:writing-plans', 'Run writing-plans: how and why.'),
  });
  assert.deepEqual(plain.problems, []);
  for (const mention of ['pstack-picks:how', '<packs>/pstack-picks/skills/how/SKILL.md'])
    assert.deepEqual(checked({ 'skills/c/SKILL.md': usesFlow('pstack-picks:how', `Read ${mention}.`) }).problems, []);
  const bare = checked({ 'skills/c/SKILL.md': usesFlow('pstack-picks:how', 'Ask how it works.') });
  assert.equal(bare.problems.length, 1);
  assert.match(bare.problems[0], /^\[claude-code\] skills\/c\/SKILL\.md:\d+: .*pstack-picks:how/);
});

test("checkBuilt: a pack path in a conductor's text that isn't in its uses is a problem", () => {
  const body = [
    'Read <packs>/superpowers/skills/writing-plans/SKILL.md and <packs>/<pack>/skills/<name>/SKILL.md.',
    'Then <packs>/ponytail/skills/ponytail/SKILL.md and `<flow-root>/packs/tob-picks/skills/sharp-edges/SKILL.md`.',
  ].join('\n');
  const { problems } = checked({
    'skills/c/SKILL.md': usesFlow('superpowers:writing-plans', body),
    'packs/tob-picks/skills/sharp-edges/SKILL.md': '',
  });
  assert.equal(problems.length, 2, problems.join('\n'));
  assert.match(problems[0], /skills\/c\/SKILL\.md:6: .*ponytail:ponytail/);
  assert.match(problems[1], /skills\/c\/SKILL\.md:6: .*tob-picks:sharp-edges/);
});

test('checkBuilt finds a use that only a stage file names', () => {
  const files = {
    'skills/c/SKILL.md': usesFlow('superpowers:writing-plans', OPENS_S),
    'steps/a.toml': step('Run writing-plans.\n'),
  };
  assert.deepEqual(checked({ ...files, 'references/s.md': '[step: a]\n' }).problems, []);
  const { problems } = checked({
    ...files,
    'references/s.md': '[step: a]\n\nRead <packs>/ponytail/skills/ponytail/SKILL.md.\n',
  });
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], /^\[claude-code\] references\/s\.md:3: .*ponytail:ponytail/);
});

test('instruction-audit names the bundled audit and the files it reads', () => {
  const claude = CLAUDE_CODE['instruction-audit'];
  assert.deepEqual(claude.uses, { 'claude-code': ['claude-api'] });
  for (const name of ['claude-api', 'prompt-audit', 'shared/prompt-audit.md', 'references/checks.md'])
    assert.ok(claude.text.includes(name), name);
});
