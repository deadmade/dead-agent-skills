// Builds each flows conductor from its `[step: name]` lines and host tokens, and refuses a broken one.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { TomlError, parse } from 'smol-toml';
import { shippable } from '../emit/fs.ts';
import type { TargetId } from '../model.ts';

export type Uses = Record<string, string[]>;
export type HostTokens = Record<string, { text: string; uses?: Uses }>;
export interface Composed {
  files: Map<string, string>;
  uses: Record<string, Uses>;
  // Each conductor's stage files, sorted: the files under references/ that hold steps and that it opens.
  opens: Record<string, string[]>;
}
export interface Checked {
  problems: string[];
  // Each conductor's built SKILL.md in characters.
  lengths: Record<string, number>;
}
export class ComposeError extends Error {
  file: string;
  line: number;
  constructor(file: string, line: number, what: string) {
    super(`${file}:${line}: ${what}`);
    this.file = file;
    this.line = line;
  }
}

export const CLAUDE_ONLY: RegExp[] = [
  /AskUserQuestion/,
  /WebSearch/,
  /WebFetch/,
  /subagent_type/,
  /Monitor/,
  /Explore agent/,
  /the Skill tool/,
  /\b(haiku|sonnet|opus|fable)\b/i,
  // Whole names only: `tidy-prompt-audit` (a feature folder) is not the audit.
  /(?<![\w-])claude-api(?![\w-])/,
  /(?<![\w-])prompt-audit(?![\w-])/,
];
// Skill names that are also plain words, so only `plugin:name` or a pack path counts as naming them.
export const SHORT_NAMES: string[] = ['how', 'why', 'fetch', 'teach'];

const STEP = /^\[step: ([^\]]+)\]$/;
// `[step:x]`, `[Step: x]`, `[step: x] ` (trailing space), `- [step: x]`: meant as a step line, read as prose.
const NEAR_STEP = /^\s*(?:(?:[-*+]|\d+\.)\s+)?\[\s*steps?\s*:/i;
export const OVERRIDE = /^\s*<!--\s*overrides\s.*-->\s*$/;
const PHASE = /^## Phase (\d+): (.+)$/;
const ROW = /^<!--\s*runs:\s*(.*?)\s*·\s*output:\s*(.*?)\s*-->$/;
// Any `{{…}}`, so a near miss such as `{{ ask-user }}` is refused as unknown rather than shipped literally.
const TOKEN = /\{\{([^}]*)\}\}/g;
// The one form that opens a stage file: its path alone in backticks.
const OPENS = /`<flow-root>\/(references\/[^\s`]+\.md)`/g;

const read = (file: string) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const list = (value = '') =>
  value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

type Keys = Map<string, { value: string; line: number }>;
// `key: value` lines between `---` fences at the top of the file; `end` is the index of the first body line.
function frontmatter(lines: string[]): { keys: Keys; end: number } {
  const keys: Keys = new Map();
  const close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (close < 0) return { keys, end: 0 };
  for (let i = 1; i < close; i++) {
    const m = /^([\w-]+):\s*(.*)$/.exec(lines[i]);
    if (m) keys.set(m[1], { value: m[2], line: i + 1 });
  }
  return { keys, end: close + 1 };
}

// Conductors opt out of implicit invocation in their frontmatter.
export function isConductor(text: string): boolean {
  return (
    frontmatter(text.replaceAll('\r\n', '\n').split('\n')).keys.get('disable-model-invocation')?.value.trim() === 'true'
  );
}

// A step is steps/<name>.toml; its keys, their types and values come from step.schema.json.
interface StepKeys {
  in?: string;
  uses?: string[];
  requires?: string[];
  writes?: string[];
  needs?: string;
  repeat?: boolean;
  text: string;
}
interface Step {
  file: string;
  keys: StepKeys;
  line: (key: string) => number;
  body: string[];
  start: number;
}
type Prop = { type?: string; enum?: string[]; items?: { type?: string; pattern?: string; description?: string } };
const schema: { required: string[]; properties: Record<string, Prop> } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../../../plugins/flows/steps/step.schema.json'), 'utf8'),
);
const PROPS = schema.properties;

// Parses a step and checks its keys, types and text opener; every step is loaded, used or not.
function loadStep(pluginDir: string, name: string): Step {
  const file = `steps/${name}.toml`;
  const raw = read(join(pluginDir, file));
  const rows = raw.split('\n');
  // smol-toml gives values without positions, so a key's line is the first line that assigns it (0: none).
  const at = (key: string) => rows.findIndex((r) => new RegExp(`^${key}\\s*=`).test(r)) + 1;
  const line = (key: string) => at(key) || 1;
  const fail = (key: string, what: string): never => {
    throw new ComposeError(file, line(key), `step ${name} ${what}`);
  };
  let data: Record<string, unknown>;
  try {
    data = parse(raw);
  } catch (e) {
    if (!(e instanceof TomlError)) throw e;
    const open = at('text');
    const ended = open && e.line > open && rows.slice(open, e.line).some((r) => r.includes("'''"));
    const what = e.message.split('\n')[0].replace('Invalid TOML document: ', '');
    throw new ComposeError(
      file,
      e.line,
      `step ${name} is not TOML: ${what}${ended ? " (a ''' inside the text ends it; reword it)" : ''}\n${e.codeblock}`,
    );
  }
  for (const [key, value] of Object.entries(data)) {
    const prop = PROPS[key] ?? fail(key, `has unknown key ${key} (keys: ${Object.keys(PROPS).join(', ')})`);
    const not = `, not ${JSON.stringify(value)}`;
    if (prop.enum && !prop.enum.includes(value as string))
      fail(key, `${key} must be ${prop.enum.map((v) => JSON.stringify(v)).join(' or ')}${not}`);
    if (prop.type === 'boolean' && typeof value !== 'boolean') fail(key, `${key} must be true or false${not}`);
    if (prop.type === 'string' && typeof value !== 'string') fail(key, `${key} must be a string${not}`);
    if (prop.type === 'array') {
      if (!Array.isArray(value) || value.some((v) => typeof v !== 'string'))
        fail(key, `${key} must be a list of strings${not}`);
      const pattern = prop.items?.pattern && new RegExp(prop.items.pattern);
      const bad = pattern && (value as string[]).find((v) => !pattern.test(v));
      if (bad) fail(key, `${key} entry "${bad}" is not ${prop.items!.description}`);
    }
  }
  for (const key of schema.required) if (!(key in data)) fail(key, `has no ${key}`);
  const start = line('text');
  if (rows[start - 1] !== "text = '''") fail('text', "text must open alone on its line: text = '''");
  const keys = data as unknown as StepKeys;
  return { file, keys, line, body: keys.text.replace(/\n$/, '').split('\n'), start };
}

// Checks 1 and 4 on a step's own text, run only when a file uses the step.
function checkText(name: string, step: Step) {
  step.body.forEach((line, i) => {
    const fail = (what: string) => {
      throw new ComposeError(step.file, step.start + i + 1, `step ${name} ${what}`);
    };
    if (line.startsWith('[step:')) fail('holds a [step:] line; steps do not nest');
    if (/^#{1,2} /.test(line)) fail("has a # or ## heading; it sits under the flow's own heading");
    if (line.includes('<skill-dir>')) fail('names <skill-dir>; steps write paths through <flow-root>');
  });
  if (step.keys.needs === 'subagents' && !step.body.some((line) => line.startsWith('Without subagents:')))
    throw new ComposeError(
      step.file,
      step.line('needs'),
      `step ${name} needs subagents but has no "Without subagents:" line`,
    );
}

const markdown = (pluginDir: string, top: string) =>
  existsSync(join(pluginDir, top))
    ? readdirSync(join(pluginDir, top), { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.md'))
        .map((e) => relative(pluginDir, join(e.parentPath, e.name)).split(sep).join('/'))
        .filter(shippable)
    : [];

export function composeFlows(pluginDir: string, tokens: HostTokens): Composed {
  // Only steps/<name>.toml with a step name loads, so dotfiles and step.schema.json are not steps.
  const stepDir = join(pluginDir, 'steps');
  const steps = new Map(
    (existsSync(stepDir) ? readdirSync(stepDir) : []).flatMap((f) => {
      const name = /^([a-z][a-z-]*)\.toml$/.exec(f)?.[1];
      return name ? [[name, loadStep(pluginDir, name)] as const] : [];
    }),
  );
  const files = new Map<string, string>();
  // What each file brings to the flows it belongs to: its steps with their first line, its uses, the files it opens.
  const parts = new Map<string, { used: Map<string, number>; uses: Uses[]; opens: string[] }>();
  const own = new Map<string, string[]>();
  for (const rel of [...markdown(pluginDir, 'skills'), ...markdown(pluginDir, 'references')].sort()) {
    const lines = read(join(pluginDir, rel)).split('\n');
    const { keys, end } = frontmatter(lines);
    const fileUses: Uses[] = [];
    const resolve = (line: string, file: string, at: number) =>
      line.replace(TOKEN, (_, key: string) => {
        const token = tokens[key];
        if (!token) throw new ComposeError(file, at, `unknown token {{${key}}}`);
        if (token.uses) fileUses.push(token.uses);
        return token.text.replaceAll('\r\n', '\n');
      });

    const dropped = new Set(
      [keys.get('uses')?.line, keys.get('template')?.line, keys.get('handoff')?.line].flatMap((n) =>
        n ? [n - 1] : [],
      ),
    );
    const usesPhases = lines.slice(end).includes('[step: phases]');
    const checksStepLines = rel.startsWith('references/') || lines.slice(end).some((line) => STEP.test(line));
    const phases: { n: string; name: string; runs: string; output: string; gate: boolean; at: number }[] = [];
    let current: (typeof phases)[number] | undefined;
    for (let i = end; i < lines.length; i++) {
      const heading = PHASE.exec(lines[i]);
      if (heading) {
        if (usesPhases && /\s/.test(heading[2]))
          throw new ComposeError(rel, i + 1, `phase name "${heading[2]}" is more than one word`);
        let j = i + 1;
        while (j < lines.length && !lines[j].trim()) j++;
        const row = ROW.exec(lines[j] ?? '');
        // The blank lines between the heading and its comment go with the comment.
        if (row) for (let k = i + 1; k <= j; k++) dropped.add(k);
        current = {
          n: heading[1],
          name: heading[2],
          runs: row?.[1] ?? '',
          output: row?.[2] ?? '',
          gate: false,
          at: j + 1,
        };
        phases.push(current);
      } else if (lines[i].startsWith('## ')) current = undefined;
      else if (lines[i] === '[step: gate]' && current) current.gate = true;
    }
    let gates = 0;
    // Only a file holding [step: phases] ships the table, so only its comments' tokens resolve and count as uses.
    const table = usesPhases
      ? [
          '| Phase | Runs | Output |',
          '| --- | --- | --- |',
          ...phases.map((p) => {
            const output = [p.output, p.gate && `**Gate ${++gates}**`].filter(Boolean).join('. ');
            return resolve(`| ${p.n} ${p.name} | ${p.runs} | ${output} |`, rel, p.at);
          }),
          '',
          // A handoff phase (`handoff:` in the frontmatter) is a key this conductor writes and another one runs.
          `phases: ${[...phases.map((p) => p.name.toLowerCase()), ...list(keys.get('handoff')?.value), 'done'].join(' | ')}`,
        ]
      : [];

    const used = new Map<string, number>();
    const out: string[] = [];
    lines.forEach((line, i) => {
      if (dropped.has(i) || OVERRIDE.test(line)) return;
      const name = i >= end ? STEP.exec(line)?.[1] : undefined;
      if (!name && checksStepLines && i >= end && NEAR_STEP.test(line))
        throw new ComposeError(rel, i + 1, `"${line}" looks like a step line; write it alone as [step: <name>]`);
      if (!name) return out.push(resolve(line, rel, i + 1));
      const builtIn = name === 'phases' || name === 'host';
      const step = builtIn ? undefined : steps.get(name);
      if (!builtIn && !step) throw new ComposeError(rel, i + 1, `unknown step ${name}`);
      if (step) checkText(name, step);
      if (used.has(name) && step?.keys.repeat !== true)
        throw new ComposeError(rel, i + 1, `step ${name} is used twice; only a step with repeat = true may be`);
      if (used.has(name)) return out.push(`The ${name} rules above hold here too.`);
      used.set(name, i + 1);
      if (name === 'phases') out.push(...table);
      // The host step is the adapter token's text.
      else if (name === 'host') out.push(resolve('{{adapter}}', rel, i + 1));
      else
        step!.body.forEach((text, k) => {
          if (!OVERRIDE.test(text)) out.push(resolve(text, step!.file, step!.start + k + 1));
        });
    });
    // A converted conductor (a SKILL.md holding [step: phases]) uses every step that says in = "every-conductor".
    if (usesPhases && /^skills\/[^/]+\/SKILL\.md$/.test(rel))
      for (const [name, step] of steps)
        if (step.keys.in && !used.has(name))
          throw new ComposeError(
            rel,
            lines.indexOf('[step: phases]', end) + 1,
            `${rel} lacks [step: ${name}]; ${step.file} says in = "${step.keys.in}"`,
          );

    for (const name of used.keys()) {
      const step = steps.get(name);
      if (step) fileUses.push(parseUses(step.keys.uses ?? [], step.file, step.line('uses')));
    }
    fileUses.push(parseUses(list(keys.get('uses')?.value), rel, keys.get('uses')?.line ?? 1));

    const text = out.join('\n');
    files.set(rel, text);
    parts.set(rel, { used, uses: fileUses, opens: [...text.matchAll(OPENS)].map(([, file]) => file) });
    const flow = rel.startsWith('skills/') ? rel.split('/')[1] : undefined;
    if (flow) own.set(flow, [...(own.get(flow) ?? []), rel]);
  }

  const found: Record<string, Record<string, Set<string>>> = {};
  const opens: Record<string, string[]> = {};
  const opened = new Set<string>();
  for (const [flow, ownFiles] of own) {
    // The Set grows while it is walked, so a stage file opened by a stage file is reached too.
    const reached = new Set(ownFiles);
    for (const rel of reached)
      for (const file of parts.get(rel)!.opens) if (parts.get(file)?.used.size) reached.add(file);

    const skill = join(pluginDir, 'skills', flow, 'SKILL.md');
    const source = existsSync(skill) ? read(skill) : '';
    const templates = list(frontmatter(source.split('\n')).keys.get('template')?.value);
    const flowSteps = new Set([...reached].flatMap((rel) => [...parts.get(rel)!.used.keys()]));
    for (const rel of reached)
      for (const [name, at] of parts.get(rel)!.used) {
        const step = steps.get(name);
        if (!step) continue;
        for (const needed of step.keys.requires ?? [])
          if (!flowSteps.has(needed))
            throw new ComposeError(
              rel,
              at,
              `step ${name} requires step ${needed}, which neither ${flow} nor a stage file it opens has`,
            );
        const writes = step.keys.writes ?? [];
        if (writes.length && !templates.length)
          throw new ComposeError(rel, at, `step ${name} writes ${writes.join(', ')}, but ${flow} names no template:`);
        for (const template of writes.length ? templates : []) {
          if (!existsSync(join(pluginDir, template)))
            throw new ComposeError(rel, at, `step ${name} writes into ${template}, which does not exist`);
          const sections = read(join(pluginDir, template))
            .split('\n')
            .filter((l) => l.startsWith('## '))
            .map((l) => l.slice(3).trim());
          for (const section of writes)
            if (!sections.includes(section))
              throw new ComposeError(rel, at, `step ${name} writes ## ${section}, which ${template} lacks`);
        }
      }

    if (!isConductor(source)) continue;
    opens[flow] = [...reached].filter((rel) => !ownFiles.includes(rel)).sort();
    for (const file of opens[flow]) opened.add(file);
    const merged: Record<string, Set<string>> = (found[flow] = {});
    for (const entry of [...reached].flatMap((rel) => parts.get(rel)!.uses))
      for (const [owner, names] of Object.entries(entry)) for (const n of names) (merged[owner] ??= new Set()).add(n);
  }
  for (const [rel, { used }] of parts)
    if (rel.startsWith('references/') && used.size && !opened.has(rel))
      throw new ComposeError(rel, [...used.values()][0], `${rel} has steps, but no flow opens it`);
  const uses = Object.fromEntries(
    Object.entries(found).map(([conductor, merged]) => [
      conductor,
      Object.fromEntries(
        Object.keys(merged)
          .sort()
          .map((owner) => [owner, [...merged[owner]].sort()]),
      ),
    ]),
  );
  return { files, uses, opens };
}

// `plugin:name` entries, split at the first colon (a plugin may carry `@marketplace`).
function parseUses(items: string[], file: string, line: number): Uses {
  const uses: Uses = {};
  for (const item of items) {
    const at = item.indexOf(':');
    if (at < 1) throw new ComposeError(file, line, `uses entry "${item}" is not plugin:name`);
    (uses[item.slice(0, at)] ??= []).push(item.slice(at + 1));
  }
  return uses;
}

// Characters per composed file, since Claude Code brings back about 20,000 after a compaction.
const LIMIT = 19000;
// design-feature's SKILL.md was longer than LIMIT when it began; it may not grow.
const LIMITS: Record<string, number> = { 'skills/design-feature/SKILL.md': 19545 };
const NODE = /\bnode\s+["`]?([^\s"`]+\.[cm]?js)\b/g;
const LINK = /\]\(([^)\s#]*references\/[^)\s#]+)/g;
// A backticked span, and a `<flow-root>/…` path inside one; the path ends at whitespace, a backtick, a quote or a bracket.
const CODE_SPAN = /`[^`\n]+`/g;
const FLOW_ROOT_PATH = /<flow-root>\/[^\s`'"()[\]]+/g;
const PACK = /(?:<packs>|<flow-root>\/packs)\/([^\s/`'"()[\]]+)\/skills\/([^\s/`'"()[\]]+)/g;

// Checks 5 to 8 and the length limit on the composed files as built; every finding is a problem.
export function checkBuilt(dest: string, target: TargetId, composed: Composed): Checked {
  const checked: Checked = { problems: [], lengths: {} };
  const stageFiles = new Set(Object.values(composed.opens).flat());
  for (const rel of composed.files.keys()) {
    const text = read(join(dest, rel));
    const lines = text.split('\n');
    const flow = rel.startsWith('skills/') ? rel.split('/')[1] : undefined;
    // <flow-root> is the built plugin folder and <skill-dir> the file's own skill folder; undefined for neither.
    const placed = (path: string) =>
      path.startsWith('<flow-root>/')
        ? join(dest, path.slice('<flow-root>/'.length))
        : path.startsWith('<skill-dir>/') && flow
          ? join(dest, 'skills', flow, path.slice('<skill-dir>/'.length))
          : undefined;
    const builtPath = (path: string) =>
      relative(dest, placed(path) ?? join(dest, rel, '..', path))
        .split(sep)
        .join('/');
    lines.forEach((line, i) => {
      const problem = (what: string) => checked.problems.push(`[${target}] ${rel}:${i + 1}: ${what}`);
      if (/\bflow-rules\b/.test(line)) problem('names flow-rules, which no longer exists');
      for (const [, script] of line.matchAll(NODE)) {
        const path = placed(script);
        if (!path) problem(`node ${script} is not a <flow-root> or <skill-dir> path`);
        else if (!existsSync(path)) problem(`node ${script} does not resolve in the built tree`);
      }
      for (const [, link] of line.matchAll(LINK))
        if (!/^\w+:/.test(link) && !existsSync(placed(link) ?? join(dest, rel, '..', link)))
          problem(`link ${link} does not resolve in the built tree`);
      // Every backticked <flow-root> path resolves in this target's tree, so a path in a folder flows doesn't ship
      // fails too. A path with a placeholder (`<name>`, `…`, `*`) is skipped, a folder counts, and a node command's
      // script was checked above.
      // shortcut: a path outside backticks or broken across a line isn't seen.
      const scripts = new Set([...line.matchAll(NODE)].map(([, script]) => script));
      for (const [span] of line.matchAll(CODE_SPAN))
        for (const [raw] of span.matchAll(FLOW_ROOT_PATH)) {
          const path = raw.replace(/[.,;:]+$/, '');
          if (/[<>…*]/.test(path.slice('<flow-root>/'.length)) || scripts.has(path)) continue;
          if (!existsSync(placed(path) ?? '')) problem(`${path} does not resolve in the built tree`);
        }
      // A stage file named any other way than OPENS reads is one no flow counts as opened.
      const rest = line.replace(OPENS, '');
      const named = [
        ...[...rest.matchAll(FLOW_ROOT_PATH)].map(([raw]) => raw.replace(/[.,;:]+$/, '')),
        ...[...rest.matchAll(LINK)].map(([, link]) => link),
      ];
      for (const file of new Set(named.map(builtPath)))
        if (stageFiles.has(file))
          problem(`names the stage file ${file} in a form that doesn't open it; write \`<flow-root>/${file}\``);
    });
    const limit = LIMITS[rel] ?? LIMIT;
    if (text.length > limit)
      checked.problems.push(`[${target}] ${rel}: ${text.length} characters, over the limit of ${limit}`);
    if (!/^skills\/[^/]+\/SKILL\.md$/.test(rel) || !isConductor(text)) continue;
    checked.lengths[flow!] = text.length;

    // Check 7: the conductor's uses against its SKILL.md, the references it links and the stage files it opens.
    const uses = composed.uses[flow!];
    const linked = [...text.matchAll(LINK)]
      .filter(([, link]) => !/^\w+:/.test(link))
      .map(([, link]) => builtPath(link));
    const texts = [rel, ...new Set([...linked, ...composed.opens[flow!]])]
      .filter((file) => existsSync(join(dest, file)))
      .map((file) => ({ file, lines: read(join(dest, file)).split('\n') }));
    const paths = new Set<string>();
    for (const { file, lines } of texts)
      lines.forEach((line, i) => {
        for (const [, pack, raw] of line.matchAll(PACK)) {
          const name = raw.replace(/[.,;:]+$/, '');
          if (/[<>…*]/.test(pack + name)) continue;
          paths.add(`${pack}:${name}`);
          if (!uses[pack]?.includes(name))
            checked.problems.push(
              `[${target}] ${file}:${i + 1}: names <packs>/${pack}/skills/${name}, but ${pack}:${name} is not in ${flow}'s uses`,
            );
        }
      });
    const all = texts.map(({ lines }) => lines.join('\n')).join('\n');
    for (const [owner, names] of Object.entries(uses))
      for (const name of names) {
        const id = `${owner}:${name}`;
        const short = SHORT_NAMES.includes(name);
        if (short ? all.includes(id) || paths.has(id) : all.includes(name)) continue;
        const word = short ? new RegExp(`\\b${name}\\b`) : undefined;
        const bare = word
          ? texts.flatMap(({ file, lines }) =>
              lines.flatMap((line, i) => (word.test(line) ? [`${file}:${i + 1}`] : [])),
            )
          : [];
        if (bare.length)
          checked.problems.push(
            `[${target}] ${bare[0]}: uses ${id} but names it only as the bare word "${name}"; write ${id} or its pack path`,
          );
        else
          checked.problems.push(
            `[${target}] ${rel}:1: uses ${id}, which neither it nor a reference it links or stage file it opens names`,
          );
      }
  }
  return checked;
}
