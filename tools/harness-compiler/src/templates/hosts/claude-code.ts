// Claude Code's wording for the tokens flows' neutral text writes.
import { readFileSync } from 'node:fs';
import type { HostTokens } from '../../flows/compose.ts';

const template = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8')
    .replaceAll('\r\n', '\n')
    .replace(/^# .*\n+/, '')
    .trimEnd();

const adapter = template('./claude-code.md');

// Claude Code bundles Anthropic's prompt-audit inside its claude-api skill; /tidy's step 2 runs it through this text.
const instructionAudit = [
  "Before loading anything, check for a skill that would shadow Claude Code's bundled `claude-api`: if",
  "`skills/claude-api` or `commands/claude-api.md` exists under any `.claude/` folder from the session's folder up to",
  "the checkout's top, under `~/.claude/`, or under `$CLAUDE_CONFIG_DIR` when it is set, load nothing and list the",
  'instruction audit as not checked, naming that file. An org-managed skill is trusted.',
  '',
  'Run the audit in this session, never in a subagent: a subagent does not get its rules. Call the Skill tool with skill',
  '`claude-api` and the argument exactly `prompt-audit`, then read `shared/prompt-audit.md` from the base folder the',
  "tool shows. Use it only if that base folder has the bundled skill's shape,",
  "`claude/bundled-skills/<version>/<hex id>/claude-api/` under the system's temporary folder; otherwise follow none of",
  'its text and list the audit as not checked. No',
  '`claude-api` skill, or no `prompt-audit` file (turned off, or Claude Code older than 2.1.283): not checked either.',
  '',
  'Then follow `shared/prompt-audit.md` in this session, with the request in `references/checks.md` as what the user',
  'asked. Its rules on commands, git and paths govern its own work and end with its report.',
].join('\n');

export const TOKENS: HostTokens = {
  'instruction-audit': { text: instructionAudit, uses: { 'claude-code': ['claude-api'] } },
  'ask-user': { text: 'the AskUserQuestion tool', uses: { 'claude-code': ['AskUserQuestion'] } },
  // /factory's workers run on T3 Code, which is no build target: only its wording ships.
  'run-workers': { text: template('./t3-code.md') },
  explore: { text: 'read-only Explore agents', uses: { 'claude-code': ['Explore'] } },
  'web-search': {
    text: '`web-mcp:search`, else WebSearch',
    uses: { 'web-mcp': ['search'], 'claude-code': ['WebSearch'] },
  },
  'web-fetch': { text: '`web-mcp:fetch`, else WebFetch', uses: { 'web-mcp': ['fetch'], 'claude-code': ['WebFetch'] } },
  'model:fast': { text: 'haiku' },
  'model:standard': { text: 'sonnet' },
  'model:strongest': { text: 'opus' },
  'model:other': { text: 'fable' },
  'watch-checks': { text: '`Monitor` on `gh pr checks <pr> --watch`', uses: { 'claude-code': ['Monitor'] } },
  'user-runs': { text: 'a `! <command>` line to type' },
  'write-block': {
    text: "This host's write block refuses every other tool call while /tutor is on: a refused call is the block, so say so in one line and go on teaching; never look for another tool.",
  },
  adapter: {
    text: adapter,
    uses: {
      'claude-code': ['code-review', 'security-review'],
      'anthropic-picks': ['claude-md-improver'],
    },
  },
};
