#!/usr/bin/env node
// Claude Code runs this before every tool call while /tutor is on (a skill-scoped PreToolUse hook).
// It denies by default: a denylist of writing tools let a subagent create a file (measured),
// so only reading, docs and web search, and question tools, one read-only search and the learner record pass (docs/components/flows.md).
// Bad input (empty, not JSON, null) denies. A crash at load time, or `node` missing from PATH, still fails open.
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_TOOLS = new Set(['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'ToolSearch', 'AskUserQuestion']);
// Docs and web search tools by name, as web-mcp and context7 name theirs: one server (no `__` in its name), then the tool. Any
// server's tool called `search` passes too.
const ALLOWED_MCP_TOOL = /^mcp__(?:(?!__).)+__(search|fetch|resolve-library-id|query-docs)$/;
const UNREADABLE = 'tutor write block: unreadable hook input';

// The options each search tool may carry. Everything else starting with `-` is refused: a list of known-bad options
// missed `rg --hostname-bin`, which runs a program.
const OPTIONS = {
  ls: [/^-[alhR1]+$/],
  find: [/^-(name|iname|path|type|maxdepth)$/],
  grep: [/^-[rnilwcEFH]+$/, /^--(include|exclude-dir)=.+$/],
  rg: [/^-[nilwcFSH]+$/, /^-[gt]$/, /^--(glob|type)=.+$/, /^--(files|hidden)$/],
};
// The refusal names them, so the model's next search can take a shape that passes.
const OPTIONS_HINT = Object.entries(OPTIONS)
  .map(([tool, oks]) => `${tool}: ${oks.map((ok) => ok.source.slice(1, -1)).join(' ')}`)
  .join('; ');

// Whether the command is one ls, find, grep or rg search that writes nothing and runs no program.
function readOnlySearch(command) {
  // Printable ASCII, space and tab only, and none of the characters that chain, redirect, substitute or escape.
  if (typeof command !== 'string' || /[^\x20-\x7e\t]|[;&|<>$`(){}\\]/.test(command)) return false;
  const words = [];
  let word;
  for (let i = 0; i < command.length;) {
    const c = command[i];
    if (c === ' ' || c === '\t') {
      if (word) words.push(word);
      word = undefined;
      i++;
      continue;
    }
    word ??= { text: '', quoted: false };
    if (c === "'" || c === '"') {
      const end = command.indexOf(c, i + 1);
      if (end < 0) return false;
      word.text += command.slice(i + 1, end);
      word.quoted = true;
      i = end + 1;
    } else {
      // An unquoted glob can expand to a file named like an option. ^ and # are zsh's extendedglob (measured).
      if ('*?[]^#'.includes(c)) return false;
      word.text += c;
      i++;
    }
  }
  if (word) words.push(word);
  const [first, ...rest] = words;
  if (!first || first.quoted || !Object.hasOwn(OPTIONS, first.text)) return false;
  // A word starting // is a UNC path on Windows, so the search would open SMB to that host.
  return rest.every(
    ({ text }) => !text.startsWith('//') && (!text.startsWith('-') || OPTIONS[first.text].some((ok) => ok.test(text))),
  );
}

// A reason string refuses the call, undefined lets it through.
export function denyReason(input, projectDir) {
  if (typeof input?.tool_name !== 'string') return UNREADABLE;
  const { tool_name } = input;
  const toolInput = input.tool_input ?? {};
  const blocked = `tutor write block: ${tool_name} is blocked. Point the learner to where to look instead of doing it.`;
  // On Windows a path starting with two slashes opens SMB to that host, which can leak the user's NTLM hash.
  if (
    ['Read', 'Grep', 'Glob'].includes(tool_name) &&
    [toolInput.file_path, toolInput.path].some((p) => /^[\\/]{2}/.test(p))
  )
    return `${blocked} It reads no network path (one starting with two slashes or backslashes).`;
  if (ALLOWED_TOOLS.has(tool_name) || ALLOWED_MCP_TOOL.test(tool_name)) return undefined;
  if (tool_name === 'Bash') {
    if (readOnlySearch(toolInput.command)) return undefined;
    return `${blocked} Only one ls, find, grep or rg search runs, with plain options: no unquoted * ? [ ] ^ #, none of ; & | < > $ \` ( ) { } \\ even inside quotes, and no word starting //. Options that pass: ${OPTIONS_HINT}.`;
  }
  if ((tool_name !== 'Write' && tool_name !== 'Edit') || !projectDir) return blocked;
  const record = resolve(projectDir, 'TUTOR.md');
  const refused = `${blocked} The only file it may write is ${record}, without code blocks.`;
  // A relative path would be read against the hook's folder, not Claude Code's.
  if (typeof toolInput.file_path !== 'string' || !isAbsolute(toolInput.file_path)) return refused;
  // resolve() drops a `..` without following a symlink before it, so the write could land in another folder.
  if (toolInput.file_path.split(process.platform === 'win32' ? /[\\/]/ : '/').includes('..')) return refused;
  // before any file system call: realpath on a network path would open SMB from the hook itself
  if (/^[\\/]{2}/.test(toolInput.file_path)) return refused;
  const file = resolve(toolInput.file_path);
  // Real paths, not a case fold: only the file system knows whether a folder ignores case. A missing folder throws.
  try {
    if (basename(file) !== 'TUTOR.md' || realpathSync.native(dirname(file)) !== realpathSync.native(projectDir))
      return refused;
    // a TUTOR.md that is a symlink would take the write out of the project folder
    if (lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) return refused;
  } catch {
    return refused;
  }
  const text = [toolInput.content ?? '', toolInput.new_string ?? ''];
  return text.every((t) => typeof t === 'string' && !/```|~~~/.test(t)) ? undefined : refused;
}

function main() {
  let reason;
  try {
    reason = denyReason(JSON.parse(readFileSync(0, 'utf8')), process.env.CLAUDE_PROJECT_DIR);
  } catch {
    reason = UNREADABLE;
  }
  if (reason)
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: reason,
        },
      }),
    );
}

// realpath both sides: a symlinked launch leaves argv[1] or, with --preserve-symlinks-main, import.meta.url as the link.
// Stryker disable next-line all: a mutant here would run the script's main() inside a test.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main();
