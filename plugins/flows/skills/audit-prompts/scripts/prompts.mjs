// Picks the prompts a person typed out of one Claude Code transcript's records, with what followed each one.
// Node built-ins only; every text that leaves this file is masked first.
// Run as `node prompts.mjs extract <out.json> [days]` or `node prompts.mjs cite <extract.json> <findings.json> <out.md>`.

import { execFileSync } from 'node:child_process';
import { createReadStream, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const BUILT_IN_COMMANDS = new Set([
  'clear',
  'compact',
  'model',
  'config',
  'reload-plugins',
  'login',
  'logout',
  'plugin',
  'mcp',
  'theme',
  'resume',
  'add-dir',
  'help',
  'cost',
  'status',
  'exit',
]);
const INTERRUPTED = '[Request interrupted by user';
const GENERATED_PREFIXES = [
  '<system-reminder>',
  '<local-command-stdout>',
  '<local-command-stderr>',
  '<local-command-caveat>',
  '<bash-input>',
  '<bash-stdout>',
  '<bash-stderr>',
  '<task-notification>',
  INTERRUPTED,
  'Delegated task node:',
];
// Another T3 Code agent's message has the fields of a typed prompt; only this first line marks it (measured).
const AGENT_MARK = '[T3 Code: the agent in T3 thread';
const PULL_REQUEST_NOTICE = /^Update on pull request #\d+ \(\S+\), which T3 Code is watching for you:/;
// client_secret is listed although secret is: SECRET_NAME's 40-character prefix cap would let a long name ending in it through.
const KEY =
  'password|passwd|passwort|kennwort|client[-_]?secret|secret|credential|token|api[-_]?key|access[-_]?key|account[-_]?key';
// These two are common inside words ("compat", "dbPwd"), so they count only alone or after _ or -.
const STANDALONE_KEY = 'pat|pwd';
const SECRET_NAME = `[\\w-]{0,40}(?:${KEY})|(?:[\\w-]{0,40}[-_])?(?:${STANDALONE_KEY})`;
// One ordinary word, and hyphenated ones with quotes or brackets around: these stay readable. The two halves of WORD
// share no text on purpose: overlapping ones make the match take exponential time.
const WORD = String.raw`(?:[\p{Lu}\p{Lt}]?\p{M}*[\p{Ll}\p{Lo}\p{Lm}][\p{Ll}\p{Lo}\p{Lm}\p{M}]*|\p{Lu}[\p{Lu}\p{M}]*)`;
const PLAIN_WORD = new RegExp(
  String.raw`^[\p{Ps}\p{Pi}\p{Pf}"'\x60<]*${WORD}(?:-${WORD})*[\p{Pe}\p{Pi}\p{Pf}"'\x60>.,;:!?…。、，；：！？]*$`,
  'u',
);
const PASSWORD_LIKE = /\p{N}|[\p{L}\p{M}][^\p{L}\p{M}\p{N}]+\p{L}/u;

// A quoted value. A quote right after a secret name's separator, with a value behind it, opens that value: it doesn't
// close this one, which began at a stray quote.
const QUOTED = ['"', "'"]
  .map((q) => `${q}[^${q}]*${q}(?!(?<=\\b(?:${SECRET_NAME})["']?\\s*[:=]\\s*${q})[^\\s"',;&)}\\]])`)
  .join('|');

const MASKS = [
  // A public key is no secret; a private key cut off before its END line hides the rest of the text.
  [
    /-----BEGIN (?![A-Z ]*PUBLIC KEY)[A-Z ]*KEY-----[\s\S]*?(?:-----END (?![A-Z ]*PUBLIC KEY)[A-Z ]*KEY-----|$)/g,
    '[masked]',
  ],
  [/\bghp_[A-Za-z0-9]{20,}/g, '[masked]'],
  [/\bglpat-[\w-]{20,}/g, '[masked]'],
  [/\bgho_[A-Za-z0-9]{20,}/g, '[masked]'],
  [/\bnpm_[A-Za-z0-9]{20,}/g, '[masked]'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/g, '[masked]'],
  [/\bsk-[A-Za-z0-9_-]{20,}/g, '[masked]'],
  [/\bxox[abpr]-[A-Za-z0-9-]{10,}/g, '[masked]'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '[masked]'],
  // Behind a secret name's separator the word after "Bearer" is hidden even when it is plain (the user's decision).
  // It goes to the next space, not to a closing quote: in code, the quote after "Bearer " may be the closing one.
  // The limits of 40 keep it fast.
  [
    new RegExp(
      `\\bbearer (?<=\\b(?:${SECRET_NAME})[^\\w\\s]*\\s*[:=]\\W{0,40}[^\\n,;]{0,40}bearer )` +
        `(?!["']?(?:${SECRET_NAME})["']?\\s*[:=])\\S+`,
      'gi',
    ),
    '[masked]',
  ],
  [/\bbearer (\S+)/gi, (match, word) => (PLAIN_WORD.test(word) ? match : '[masked]')],
  // shortcut: a credential that reads as one plain word stays readable, so prose like "Basic authentication" does too.
  [/\b(?:[Bb]asic|BASIC) (?![A-Z]?[a-z]+(?![A-Za-z0-9+/=]))[A-Za-z0-9+/=]{8,}/g, '[masked]'],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[masked]'],
  [/(\/\/)[^/\s:@]+:[^/\s@]+@/g, '$1[masked]@'],
  // Looks back at the name instead of matching it, so a name masked as an empty name's value still hides its own value.
  // Without (?=\S) it would look back from every line break of a long run, which takes seconds.
  // \1 stands before its group because a look-back is read from right to left.
  [new RegExp(`(?=\\S)(?<=\\1\\b(?:${SECRET_NAME})(["']?)\\s*[:=]\\s*)(?:${QUOTED}|[^\\s"',;&]+)`, 'gi'), '[masked]'],
  [
    new RegExp(`\\b((?:${SECRET_NAME})\\s+(?:is|ist|lautet)\\s+)(\\S+)`, 'gi'),
    (match, head, word) => (PASSWORD_LIKE.test(word) && !PLAIN_WORD.test(word) ? `${head}[masked]` : match),
  ],
];

const contentText = (record) => {
  const content = record.message?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block?.type === 'text')
    .map((block) => block.text)
    .join('\n');
};

const commandOf = (text) => {
  const name = /<command-name>\s*([^<]*?)\s*<\/command-name>/.exec(text)?.[1];
  if (!name) return null;
  const args = /<command-args>([\s\S]*?)<\/command-args>/.exec(text)?.[1] ?? '';
  return { name, args: args.trim() };
};

export function recordText(record) {
  const text = contentText(record);
  const command = commandOf(text);
  return command ? `${command.name} ${command.args}`.trim() : text.trim();
}

const startsWith = (text, prefix) => text.toLowerCase().startsWith(prefix.toLowerCase());

// Who wrote a record: the user, another agent or a script ('other'), the host ('host'), or nobody to count (null).
function senderOf(record) {
  if (record.type !== 'user' || record.isSidechain || record.isCompactSummary) return null;
  const content = record.message?.content;
  if (Array.isArray(content) && content.some((block) => block?.type === 'tool_result')) return null;
  const raw = contentText(record).trim();
  const origin = record.turnOrigin ?? record.origin?.kind;
  if (raw.startsWith(AGENT_MARK) || origin === 'peer') return 'other';
  if (record.isMeta || GENERATED_PREFIXES.some((prefix) => startsWith(raw, prefix)) || PULL_REQUEST_NOTICE.test(raw))
    return 'host';
  if (!raw) return null;
  const command = commandOf(raw);
  if (command && BUILT_IN_COMMANDS.has(command.name.replace(/^\//, ''))) return null;
  if (origin === 'human') return 'user';
  if (origin === 'sdk' || origin === undefined)
    return String(record.entrypoint ?? '').startsWith('sdk-') ? 'other' : 'user';
  return 'host';
}

export const isTypedPrompt = (record) => senderOf(record) === 'user';

export function maskSecrets(text) {
  return MASKS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

const maskedExcerpt = (text, max) => maskSecrets(text).slice(0, max);

export function sessionPrompts(records) {
  const prompts = [];
  let current = null;
  // Another agent's or a script's message started the work after it, up to the next typed prompt.
  let startedByOther = false;
  for (const record of records) {
    const sender = senderOf(record);
    if (sender === 'user') {
      startedByOther = false;
      const masked = maskSecrets(recordText(record));
      if (current) current.nextPrompt = masked.slice(0, 200);
      current = {
        uuid: record.uuid,
        at: record.timestamp,
        text: masked.slice(0, 2000),
        cut: masked.length > 2000,
        interrupted: false,
        nextPrompt: null,
        reply: '',
        toolCalls: 0,
      };
      prompts.push(current);
    } else if (sender === 'other') {
      startedByOther = true;
    } else if (!current || startedByOther || record.isSidechain) {
      continue;
    } else if (record.type === 'user' && startsWith(contentText(record).trim(), INTERRUPTED)) {
      current.interrupted = true;
    } else if (record.type === 'assistant' && Array.isArray(record.message?.content)) {
      for (const block of record.message.content) {
        if (block.type === 'tool_use') current.toolCalls++;
        else if (block.type === 'text' && !current.reply && String(block.text ?? '').trim())
          current.reply = maskedExcerpt(String(block.text), 300);
      }
    }
  }
  return prompts;
}

const comparablePath = (path) => {
  const slashed = path.replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? slashed.toLowerCase() : slashed;
};
const isAtOrBelow = (path, base) => path === base || path.startsWith(`${base}/`);

export function inProject(cwd, project) {
  const path = comparablePath(cwd);
  const root = comparablePath(project.root);
  if ([root, ...project.worktrees.map(comparablePath)].some((base) => isAtOrBelow(path, base))) return true;
  return path.includes(`/worktrees/${basename(root)}/`);
}

const folderName = (path) => path.replace(/[^A-Za-z0-9]/g, '-').toLowerCase();

const KEPT = [
  'type',
  'uuid',
  'timestamp',
  'isMeta',
  'isSidechain',
  'isCompactSummary',
  'turnOrigin',
  'origin',
  'entrypoint',
];

// Keeps only the fields sessionPrompts reads: tool results, images and tool inputs are reduced to their block type.
function slim(record) {
  const content = record.message?.content;
  if (
    (record.type !== 'user' && record.type !== 'assistant') ||
    (record.type === 'assistant' && !Array.isArray(content))
  )
    return null;
  const blocks = Array.isArray(content)
    ? content
        .filter((block) => block && typeof block === 'object')
        .map((block) => (block.type === 'text' ? { type: 'text', text: block.text } : { type: block.type }))
    : content;
  return { ...Object.fromEntries(KEPT.map((key) => [key, record[key]])), message: { content: blocks } };
}

async function readSession(file, from, project) {
  const input = createReadStream(file);
  const records = [];
  let cwd;
  let firstAt;
  try {
    for await (const line of createInterface({ input, crlfDelay: Infinity })) {
      let record;
      try {
        record = JSON.parse(line);
      } catch {
        continue; // a session still running ends mid-line
      }
      if (!record || typeof record !== 'object') continue;
      firstAt ??= record.timestamp;
      if (cwd === undefined && record.cwd) {
        if (typeof record.cwd !== 'string') throw new Error('its working folder is not text');
        cwd = record.cwd;
        if (!inProject(cwd, project)) return null;
      }
      if (record.timestamp && Date.parse(record.timestamp) < from) continue;
      const kept = slim(record);
      if (kept) records.push(kept);
    }
  } finally {
    input.destroy();
  }
  if (cwd === undefined) return null;
  return { session: basename(file, '.jsonl'), cwd, firstAt: String(firstAt ?? ''), prompts: sessionPrompts(records) };
}

async function extract([outFile, days = '30'], io) {
  const window = Number(days);
  if (!outFile || !(window > 0 && window <= 36_500)) {
    io.out('Usage: prompts.mjs extract <out.json> [days]');
    return 2;
  }
  const projectsDir = join(io.env.CLAUDE_CONFIG_DIR || join(io.home, '.claude'), 'projects');
  let folders;
  try {
    folders = readdirSync(projectsDir);
  } catch {
    io.out(`No transcripts folder at ${projectsDir}.`);
    return 3;
  }
  let project;
  try {
    const root = dirname(io.git(['rev-parse', '--path-format=absolute', '--git-common-dir']).trim());
    const worktrees = io
      .git(['worktree', 'list', '--porcelain'])
      .split('\n')
      .filter((line) => line.startsWith('worktree '))
      .map((line) => line.slice('worktree '.length).trim());
    project = { root, worktrees };
  } catch {
    io.out('Not inside a git repository.');
    return 3;
  }
  const names = [basename(project.root), ...project.worktrees].map(folderName);
  const from = io.now.getTime() - window * 86_400_000;
  const sessions = [];
  const skipped = [];
  for (const folder of folders.filter((name) => names.some((form) => name.toLowerCase().includes(form)))) {
    let files;
    try {
      files = readdirSync(join(projectsDir, folder)).filter((name) => name.endsWith('.jsonl'));
    } catch (error) {
      skipped.push({ file: folder, reason: error.code ?? error.message });
      continue;
    }
    for (const name of files) {
      const file = join(projectsDir, folder, name);
      try {
        if (statSync(file).mtimeMs < from) continue;
        const session = await readSession(file, from, project);
        if (session) sessions.push(session);
      } catch (error) {
        skipped.push({ file: `${folder}/${name}`, reason: error.code ?? error.message });
      }
    }
  }
  sessions.sort((a, b) => a.firstAt.localeCompare(b.firstAt) || a.session.localeCompare(b.session));
  const seen = new Set();
  const prompts = [];
  const workingFolders = new Set();
  let sessionCount = 0;
  for (const { session, cwd, prompts: found } of sessions) {
    const fresh = found.filter((prompt) => !prompt.uuid || (!seen.has(prompt.uuid) && seen.add(prompt.uuid)));
    if (!fresh.length) continue;
    workingFolders.add(cwd);
    sessionCount++;
    fresh.forEach((prompt, i) => prompts.push({ id: `s${sessionCount}p${i + 1}`, session, ...prompt }));
  }
  if (!sessionCount) {
    io.out(`No session of this project in the last ${window} days.`);
    return 3;
  }
  if (prompts.length < 3) {
    io.out(`Only ${prompts.length} typed prompts in the last ${window} days: too few to audit.`);
    return 3;
  }
  const result = {
    project: project.root,
    windowFrom: new Date(from).toISOString(),
    firstPromptAt: prompts.map((prompt) => prompt.at).sort()[0],
    windowTo: io.now.toISOString(),
    sessionCount,
    folders: [...workingFolders],
    prompts,
    skipped,
  };
  try {
    writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    io.out(`Can't write ${outFile}: ${error.message}`);
    return 2;
  }
  io.out(`${sessionCount} sessions, ${prompts.length} prompts, ${skipped.length} files skipped: wrote ${outFile}`);
  return 0;
}

const FIELDS = ['text', 'nextPrompt', 'reply'];
const isFindings = (findings) =>
  Array.isArray(findings?.habits) &&
  Array.isArray(findings.rewrites) &&
  Array.isArray(findings.repeats) &&
  [...findings.habits, ...findings.repeats].every((item) => Array.isArray(item?.cites)) &&
  findings.rewrites.every((item) => typeof item?.cite === 'string');

async function cite([extractFile, findingsFile, outFile], io) {
  let prompts;
  let findings;
  try {
    prompts = JSON.parse(readFileSync(extractFile, 'utf8')).prompts;
    findings = JSON.parse(readFileSync(findingsFile, 'utf8'));
  } catch (error) {
    io.out(`Can't read the extract or the findings: ${error.message}`);
    return 2;
  }
  if (!outFile || !Array.isArray(prompts) || !isFindings(findings)) {
    io.out('Usage: prompts.mjs cite <extract.json> <findings.json> <out.md>, with findings shaped as the skill says.');
    return 2;
  }
  const byId = new Map(prompts.map((prompt) => [prompt.id, prompt]));
  const notChecked = [];
  const oneLineMasked = (text) =>
    maskSecrets(String(text ?? ''))
      .replace(/\s+/g, ' ')
      .trim();
  const resolveCites = (cites, where) =>
    [...new Set(cites.map(String))].flatMap((ref) => {
      const [id, field, ...extra] = ref.split('.');
      const prompt = byId.get(id);
      const text = !extra.length && FIELDS.includes(field) ? prompt?.[field] : undefined;
      if (!text) {
        notChecked.push(`- \`${oneLineMasked(ref)}\` (${where}): no such prompt or text in the extract.`);
        return [];
      }
      return [
        { id, session: prompt.session, line: `- \`${id}.${field}\`: ${maskedExcerpt(text.replace(/\s+/g, ' '), 200)}` },
      ];
    });
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const habits = findings.habits.flatMap(({ habit, cites, instead }) => {
    const found = resolveCites(cites, `habit "${oneLineMasked(habit)}"`);
    const promptCount = new Set(found.map((quote) => quote.id)).size;
    if (!promptCount) {
      notChecked.push(`- Habit "${oneLineMasked(habit)}": no citation gives a prompt text.`);
      return [];
    }
    return [
      `### ${oneLineMasked(habit)} (${count(promptCount, 'prompt')})`,
      '',
      ...found.map((q) => q.line),
      '',
      `Instead: ${oneLineMasked(instead)}`,
      '',
    ];
  });
  const rewrites = findings.rewrites.flatMap(({ cite: ref, rewrite }) => {
    const [found] = resolveCites([ref], 'rewrite');
    if (!found) return [];
    // Each line of the rewrite is quoted, so it keeps its structure and no line can start a heading.
    const lines = maskSecrets(String(rewrite ?? '').trim())
      .split(/\r\n|\r|\n/)
      .map((line) => `> ${line}`.trimEnd());
    return [`### ${found.id}`, '', found.line, '', 'Rewrite:', '', ...lines, ''];
  });
  const repeats = findings.repeats.flatMap(({ instruction, cites, home, inInstructions }) => {
    const found = resolveCites(cites, `repeat "${oneLineMasked(instruction)}"`);
    const sessionCount = new Set(found.map((quote) => quote.session)).size;
    if (sessionCount < 2) {
      notChecked.push(
        `- Repeat "${oneLineMasked(instruction)}": cited from ${count(sessionCount, 'session')}, fewer than two.`,
      );
      return [];
    }
    if (typeof inInstructions !== 'boolean') {
      notChecked.push(
        `- Repeat "${oneLineMasked(instruction)}": the judge didn't say whether the project's instructions already hold it.`,
      );
      return [];
    }
    const already = inInstructions
      ? `Already in the project's instructions, typed anyway in ${count(sessionCount, 'session')}: the rule isn't being followed.`
      : "Not in the project's instructions yet.";
    return [
      `### ${oneLineMasked(instruction)} (${count(sessionCount, 'session')})`,
      '',
      ...found.map((q) => q.line),
      '',
      `Home: ${oneLineMasked(home)}. ${already}`,
      '',
    ];
  });
  const part = (title, lines) => [`## ${title}`, '', ...(lines.length ? lines : ['None.', ''])];
  const markdown = [
    ...part('Habits', habits),
    ...part('Rewrites', rewrites),
    ...part('Repeated instructions', repeats),
    ...part('Not checked', notChecked.length ? [...notChecked, ''] : []),
  ].join('\n');
  try {
    writeFileSync(outFile, markdown);
  } catch (error) {
    io.out(`Can't write ${outFile}: ${error.message}`);
    return 2;
  }
  io.out(`${notChecked.length} citations not checked: wrote ${outFile}`);
  return 0;
}

export async function main(argv, io) {
  const [command, ...args] = argv;
  if (command === 'extract') return extract(args, io);
  if (command === 'cite') return cite(args, io);
  io.out('Usage: prompts.mjs extract <out.json> [days] | cite <extract.json> <findings.json> <out.md>');
  return 2;
}

// Stryker disable next-line all: a mutant here would run the script's main() inside a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cwd = process.cwd();
  process.exitCode = await main(process.argv.slice(2), {
    home: homedir(),
    env: process.env,
    git: (args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
    now: new Date(),
    out: (line) => console.log(line),
  });
}
