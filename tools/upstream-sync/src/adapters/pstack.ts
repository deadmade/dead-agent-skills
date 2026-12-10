// Vendor a curated subset of Cursor's pstack (cursor/plugins/pstack) into plugins/flows/packs/pstack-picks/,
// rewrite its Cursor-specific instructions for Claude Code (REWRITES below), and refuse
// to publish if any Cursor-ism survives. Idempotent: same upstream commit, same output.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { description, fail } from '../text.ts';
import type { SyncContext, AdapterResult } from '../types.ts';

const UPSTREAM_URL = 'https://github.com/cursor/plugins.git';
const SKILLS = [
  'how',
  'why',
  'teach',
  'recall',
  'bro',
  'interrogate',
  'blast-radius',
  'no-comments',
  'architect',
  'arena',
  'show-me-your-work',
  'unslop',
  'technical-writing',
  'principle-separate-before-serializing-shared-state',
  'principle-redesign-from-first-principles',
  'principle-type-system-discipline',
  'principle-boundary-discipline',
  'principle-model-the-domain',
  'principle-make-operations-idempotent',
];
const AGENTS = ['comment-sicko'];
// Upstream skills deliberately not vendored. Anything in neither list is reported as new.
export const SKIPPED = [
  'automate-me',
  'create-verification-skill',
  'figure-it-out',
  'maintain-verification-skill',
  'make-bot-ui',
  'poteto-mode',
  'reflect',
  'setup-pstack',
  'swarm',
  'tdd', // ideas in /fix's runnable-check fallback
  'typescript-best-practices',
  'principle-fix-root-causes',
  'principle-prove-it-works',
  'principle-attack-the-premise',
  'principle-build-the-lever',
  'principle-encode-lessons-in-structure',
  'principle-exhaust-the-design-space',
  'principle-experience-first',
  'principle-foundational-thinking',
  'principle-guard-the-context-window',
  'principle-laziness-protocol',
  'principle-migrate-callers-then-delete-legacy-apis',
  'principle-minimize-reader-load',
  'principle-never-block-on-the-human',
  'principle-outcome-oriented-execution',
  'principle-sequence-verifiable-units',
  'principle-subtract-before-you-add',
  'principle-test-behavior-not-implementation',
  'benchmark-checklist',
  'correct',
  'create-formal-verification-skill',
  'in-your-own-words',
  'ketchup',
  'ketchup-video',
  'maintain-formal-verification-skill',
  'poteto-help',
  'principle-explain-the-number',
  'sharpen',
  'statechart',
  'reframe',
  'session-pickup', // a poteto-mode playbook upstream, named by recall
];
// How a SKIPPED name can appear. A principle is named `x` or `principle-x`, or by its title ("Laziness Protocol").
// shortcut: titles are derived from the name, so "Legacy APIs" and sentence-case titles are missed; the bare
// hyphenated name still flags them, add a title by hand if one turns up.
const NAME_CHARS = 'A-Za-z0-9-'; // characters that can be part of a name
const FORMS = SKIPPED.map((entry) => {
  const name = entry.replace(/^principle-/, '');
  const alts = name === entry ? [entry] : [entry, name];
  const titlePattern =
    name === entry
      ? ''
      : name
          .split('-')
          .map(
            (w, i) =>
              (i && ['the', 'in', 'on'].includes(w) ? `[${w[0]}${w[0].toUpperCase()}]` : w[0].toUpperCase()) +
              w.slice(1),
          )
          .join(',?[ -]');
  return { entry, alts, hyphenated: alts.filter((a) => a.includes('-')), titlePattern };
});
const TITLE_PATTERNS = FORMS.flatMap((f) => (f.titlePattern ? [f.titlePattern] : []));
const longestFirstAlternation = (names: string[]) => names.sort((a, b) => b.length - a.length).join('|');
// `the` + a skipped name in bold or backticks with its following word, a hyphenated one alone, or a principle's title.
const REWRITABLE_MENTION = new RegExp(
  `(\\b[Tt]he )?(?:(\\*\\*|\`)(?:(${longestFirstAlternation(FORMS.flatMap((f) => f.alts))})\\2( principle skill| skill| playbook)(?![A-Za-z'])|(${longestFirstAlternation(FORMS.flatMap((f) => f.hyphenated))})\\2)|(?<![${NAME_CHARS}])(${TITLE_PATTERNS.join('|')})(?![${NAME_CHARS}]))`,
  'g',
);
// Wider than REWRITABLE_MENTION: any name in bold or backticks, a hyphenated one anywhere, `/name`, or a title.
const DANGLING_CHECKS = FORMS.map(({ entry, alts, hyphenated, titlePattern }) => {
  const any = alts.join('|');
  const alternatives = [`(\\*\\*|\`)(?:${any})\\1`, `(?<![A-Za-z0-9])/(?:${any})(?![${NAME_CHARS}])`];
  if (hyphenated.length) alternatives.push(`(?<![${NAME_CHARS}])(?:${hyphenated.join('|')})(?![${NAME_CHARS}])`);
  if (titlePattern) alternatives.push(`(?<![${NAME_CHARS}])${titlePattern}(?![${NAME_CHARS}])`);
  return { entry, pattern: new RegExp(alternatives.join('|')) };
});

export function danglingNames(text: string) {
  return text
    .split('\n')
    .flatMap((line, i) =>
      DANGLING_CHECKS.filter((d) => d.pattern.test(line)).map((d) => ({ line: i + 1, entry: d.entry })),
    );
}

// Cursor-isms that must not survive the rewrite, checked per line (case-sensitive; "cursor location" in prose is fine).
export const GUARD =
  /\.cursor|Cursor|\bTask\b|AskQuestion|generalPurpose|[Rr]eadonly|environment: "|cloud_base_branch|agent-transcripts|mcps\/|todolist|grok-|gpt-5|sol-max|-thinking-|pstack-models|interrogate reviewers|poteto-mode|subagent_type: "Comment Sicko"|^name: Comment Sicko/;

// --- Cursor -> Claude Code rewrites -------------------------------------------------------------
// Applied in order to each whole .md file. Rules match content, never line numbers. Anything they miss is caught by GUARD.
const CLAUDE_MODELS = '`fable`, `opus`, `sonnet`, `haiku`';
const REWRITES: [RegExp, string][] = [
  // --- subagent spawns (upstream names `readonly` and `generalPurpose` and reads model slugs from `pstack-models.mdc`) ---
  [
    /Pick the runners from the `arena runners` line in `~\/\.cursor\/rules\/pstack-models\.mdc`[^\n]*?Any other slug's family is its text before the first hyphen\. /g,
    `Pick the runners. Default to one each on ${CLAUDE_MODELS}. `,
  ],
  [
    /spawn one readonly judge from the `arena cross-judge pool` line[^\n]*?or skip the judge, and say so\./g,
    `choose one model from ${CLAUDE_MODELS}. Prefer a different model from the parent's. Spawn one read-only judge subagent (\`subagent_type\`: \`Explore\`) on that model.`,
  ],
  // read-only subagents -> Explore (Claude Code's read-only agent type)
  [/`subagent_type: generalPurpose` and `readonly: true`/g, '`subagent_type: Explore`'],
  // "not readonly" subagents keep MCP access as general-purpose
  [/in agent mode because readonly strips MCP access/g, 'as `subagent_type: general-purpose` so it keeps MCP access'],
  [
    /Read the `interrogate reviewers` line in place of `arena runners`\./g,
    `Run one reviewer on each of ${CLAUDE_MODELS}.`,
  ],
  [/Spawn each adversary as `generalPurpose`\./g, 'Spawn each adversary as `general-purpose`.'],
  // in-your-own-words isn't vendored (SKIPPED)
  [/State the intent with the \*\*in-your-own-words\*\* skill, from/g, 'State the intent in your own words, from'],

  // poteto-mode (not vendored) sets each subagent's reasoning level; the Agent tool's models carry none
  [/ ?Pick each subagent's reasoning level[^\n]*?\*\*poteto-mode\*\* skill\./g, ''],

  // --- tool names ---
  [/Open a todolist/g, 'Open a todo list (`TodoWrite`)'],
  [/`Task`/g, '`Agent`'],
  [/\bTask (subagent|tool)\b/g, 'Agent $1'],

  // --- transcripts (recall, show-me-your-work) ---
  [
    /Transcripts live at `~\/\.cursor\/projects\/<slug>\/agent-transcripts\/<uuid>\/<uuid>\.jsonl`, where `<slug>` is the workspace path with the leading slash dropped and each "\/" turned into "-" \(so `\/Users\/you\/proj` becomes `Users-you-proj`\)\./g,
    'Transcripts live at `~/.claude/projects/<slug>/<uuid>.jsonl`, where `<slug>` is the workspace path with every "/" (and other non-alphanumeric character) turned into "-" (so `/Users/you/proj` becomes `-Users-you-proj`).',
  ],
  [
    /Read this run's transcript under the active workspace's `agent-transcripts\/` directory \(the system prompt names the path\)\. Don't glob across `~\/\.cursor\/projects\/\*\/`\./g,
    "Read this run's transcript in this workspace's transcript directory, `~/.claude/projects/<slug>/` (the newest `.jsonl`). Don't glob across `~/.claude/projects/*/`.",
  ],
];
// Sibling-skill note, inserted right after the frontmatter of each SKILL.md and each agent.
const SKILL_NOTE = `\n> **Claude Code port:** skills this file names (for example **how**, **why**, **recall**, **arena**, or a **...** principle skill) are sibling skills in this plugin. They are user-invoked, so the Skill tool can't load them. To use one, read \`\${CLAUDE_SKILL_DIR}/../<name>/SKILL.md\` (principle skills: \`\${CLAUDE_SKILL_DIR}/../principle-<name>/SKILL.md\`) and follow it. Subagents use the Agent tool; valid \`model\` values are ${CLAUDE_MODELS}.\n`;
const AGENT_NOTE =
  "\n> **Claude Code port:** to run the **how** or **why** skill, read its `SKILL.md` from the pstack-picks plugin (glob `~/.claude/plugins/**/pstack-picks/**/skills/<name>/SKILL.md`) and follow it. They are user-invoked, so the Skill tool can't load them.\n";

export function rewrite(file: string, text: string) {
  for (const [pattern, replacement] of REWRITES) text = text.replace(pattern, replacement);
  text = text.replace(REWRITABLE_MENTION, (_, the, _q, named, after, alone, title) => {
    const raw: string = named ?? alone ?? title;
    const kind =
      SKIPPED.includes(raw) && !raw.startsWith('principle-')
        ? after === ' playbook'
          ? 'playbook'
          : 'skill'
        : 'principle';
    const spaced = raw
      .replace(/^principle-/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ');
    return `${the ?? 'the '}${spaced} ${kind} (from upstream pstack, not vendored here)`;
  });
  const note = /\/skills\/[^/]+\/SKILL\.md$/.test(file)
    ? SKILL_NOTE
    : /\/agents\/[^/]+\.md$/.test(file)
      ? AGENT_NOTE
      : '';
  // Function replacement: the note contains `${`, which must not be read as a replacement pattern.
  if (note) text = text.replace(/^(---\n.*?\n---\n)/s, (fm) => fm + note);
  return text;
}

const files = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((f) => join(dir, f).replaceAll('\\', '/'))
    .filter((f) => statSync(f).isFile());

export function run(ctx: SyncContext): AdapterResult {
  const { ROOT, finish, git, reportNew, sparseClone, tempDir } = ctx;
  const PLUGIN = join(ROOT, 'plugins', 'flows', 'packs', 'pstack-picks');

  // `--ref <commit|tag|branch>` syncs that revision instead of upstream's default branch (the weekly workflow passes none).
  const ref = ctx.ref;

  const up = sparseClone(
    UPSTREAM_URL,
    ['/pstack/LICENSE', ...SKILLS.map((s) => `/pstack/skills/${s}/`), ...AGENTS.map((a) => `/pstack/agents/${a}.md`)],
    { noCone: true, ref },
  );
  const UP = join(up, 'pstack');

  for (const s of SKILLS) {
    if (!existsSync(join(UP, 'skills', s, 'SKILL.md')))
      fail(`upstream pstack/skills/${s}/SKILL.md not found (renamed or removed?)`);
  }
  for (const a of AGENTS) {
    if (!existsSync(join(UP, 'agents', `${a}.md`))) fail(`upstream pstack/agents/${a}.md not found`);
  }

  // New upstream skills: every directory under pstack/skills that is neither vendored nor skipped.
  const known = new Set([...SKILLS, ...SKIPPED]);
  const NEW = git('-C', up, 'ls-tree', '-d', '--name-only', 'HEAD', 'pstack/skills/')
    .split('\n')
    .filter(Boolean)
    .map((d) => d.split('/').pop()!)
    .filter((s) => !known.has(s));
  if (NEW.length) {
    for (const s of NEW) git('-C', up, 'sparse-checkout', 'add', `/pstack/skills/${s}/`);
    reportNew(NEW.map((s) => [s, description(join(UP, 'skills', s, 'SKILL.md'))]));
  }

  // Build into a staging dir, rewrite, guard, then swap in.
  const STAGE = join(tempDir(), 'stage');
  mkdirSync(join(STAGE, 'agents'), { recursive: true });
  for (const s of SKILLS) cpSync(join(UP, 'skills', s), join(STAGE, 'skills', s), { recursive: true });
  for (const a of AGENTS) cpSync(join(UP, 'agents', `${a}.md`), join(STAGE, 'agents', `${a}.md`));
  cpSync(join(UP, 'LICENSE'), join(STAGE, 'LICENSE'));

  const staged = [...files(join(STAGE, 'skills')), ...files(join(STAGE, 'agents'))];
  for (const f of staged.filter((f) => f.endsWith('.md'))) writeFileSync(f, rewrite(f, readFileSync(f, 'utf8')));

  const leftovers = staged.flatMap((f) =>
    readFileSync(f, 'utf8')
      .split('\n')
      .flatMap((line, i) => (GUARD.test(line) ? [`${f.slice(STAGE.length + 1)}:${i + 1}:${line}`] : [])),
  );
  if (leftovers.length)
    fail(
      `Cursor-specific text survived the rewrite; add a rule to REWRITES in tools/upstream-sync/src/adapters/pstack.ts:\n${leftovers.join('\n')}`,
    );
  const dangling = staged
    .filter((f) => f.endsWith('.md'))
    .flatMap((f) =>
      danglingNames(readFileSync(f, 'utf8')).map(({ line, entry }) => `${f.slice(STAGE.length + 1)}:${line}: ${entry}`),
    );
  if (dangling.length)
    fail(
      `a skipped pstack name survived the rewrite; extend rewrite() in tools/upstream-sync/src/adapters/pstack.ts:\n${dangling.join('\n')}`,
    );

  for (const p of ['skills', 'agents', 'LICENSE', 'UPSTREAM'])
    rmSync(join(PLUGIN, p), { recursive: true, force: true });
  for (const p of ['skills', 'agents', 'LICENSE']) cpSync(join(STAGE, p), join(PLUGIN, p), { recursive: true });

  finish('pstack-picks', git('-C', up, 'rev-parse', 'HEAD'), join(PLUGIN, 'UPSTREAM'), PLUGIN);

  return ctx.result;
}
