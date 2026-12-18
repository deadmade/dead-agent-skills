// Picks the prompts a person typed out of one Claude Code transcript's records, with what followed each one.
// Node built-ins only; every text that leaves this file is masked first.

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
const GENERATED_PREFIXES = [
  '<system-reminder>',
  '<local-command-stdout>',
  '<task-notification>',
  '[Request interrupted by user',
];
const INTERRUPTED = '[Request interrupted by user';
const KEY = 'password|passwd|passwort|kennwort|pwd|pat|secret|client_secret|credential|token|api[-_]?key';

const MASKS = [
  [/-----BEGIN [A-Z ]*KEY-----[\s\S]*?-----END [A-Z ]*KEY-----/g, '[masked]'],
  [/\bghp_[A-Za-z0-9]{20,}/g, '[masked]'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/g, '[masked]'],
  [/\bsk-[A-Za-z0-9_-]{20,}/g, '[masked]'],
  [/\bxox[abpr]-[A-Za-z0-9-]{10,}/g, '[masked]'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '[masked]'],
  [/\bBearer \S+/g, '[masked]'],
  [/\bBasic [A-Za-z0-9+/=]{8,}/g, '[masked]'],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[masked]'],
  [/(\/\/)[^/\s:@]+:[^/\s@]+@/g, '$1[masked]@'],
  [
    new RegExp(`(["']?)\\b([\\w-]*(?:${KEY}))\\1(\\s*[:=]\\s*)("[^"]*"|'[^']*'|[^\\s"',;&]+)`, 'gi'),
    '$1$2$1$3[masked]',
  ],
];

const contentText = (record) => {
  const content = record.message?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block.type === 'text')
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

export function isTypedPrompt(record) {
  if (record.type !== 'user' || record.isMeta || record.isSidechain || record.isCompactSummary) return false;
  const content = record.message?.content;
  if (Array.isArray(content) && content.some((block) => block.type === 'tool_result')) return false;
  const raw = contentText(record).trim();
  if (!raw || GENERATED_PREFIXES.some((prefix) => raw.startsWith(prefix))) return false;
  const command = commandOf(raw);
  if (command && BUILT_IN_COMMANDS.has(command.name.replace(/^\//, ''))) return false;
  const origin = record.turnOrigin ?? record.origin?.kind;
  const fromSdkApp = (record.entrypoint ?? '').startsWith('sdk-');
  if (origin === 'human') return true;
  if (origin === 'sdk') return !fromSdkApp;
  if (origin !== undefined) return false;
  return !fromSdkApp;
}

export function maskSecrets(text) {
  return MASKS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

const cut = (text, max) => maskSecrets(text).slice(0, max);

export function sessionPrompts(records) {
  const prompts = [];
  let current = null;
  for (const record of records) {
    if (isTypedPrompt(record)) {
      const text = recordText(record);
      if (current) current.nextPrompt = cut(text, 200);
      current = {
        uuid: record.uuid,
        at: record.timestamp,
        text: cut(text, 2000),
        cut: maskSecrets(text).length > 2000,
        interrupted: false,
        nextPrompt: null,
        reply: '',
        toolCalls: 0,
      };
      prompts.push(current);
    } else if (!current || record.isSidechain) {
      continue;
    } else if (record.type === 'user' && contentText(record).trim().startsWith(INTERRUPTED)) {
      current.interrupted = true;
    } else if (record.type === 'assistant' && Array.isArray(record.message?.content)) {
      for (const block of record.message.content) {
        if (block.type === 'tool_use') current.toolCalls++;
        else if (block.type === 'text' && !current.reply && block.text.trim()) current.reply = cut(block.text, 300);
      }
    }
  }
  return prompts;
}
