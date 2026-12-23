// Claude Code's wording for the tokens flows' neutral text writes.
import { readFileSync } from 'node:fs';
import type { HostTokens } from '../../flows/compose.ts';

const template = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8')
    .replaceAll('\r\n', '\n')
    .replace(/^# .*\n+/, '')
    .trimEnd();

const adapter = template('./claude-code.md');

// What only a review needs of Claude Code; review-code's lenses.md holds it.
const reviewHost = [
  'For security review use `security-review` when available; otherwise ask the reviewer to check the scoped diff for',
  'exploitable vulnerabilities, grounding each finding in a concrete input and code path.',
  'For instruction-file review read `<packs>/anthropic-picks/skills/claude-md-improver/SKILL.md` and run its first three',
  'phases (discovery, assessment, report) on the CLAUDE.md and AGENTS.md files the scoped changes touch or make untrue,',
  'leading with what the changes made untrue. Its updates are proposals only: apply nothing until the findings gate.',
  '',
  "For `/review-code`'s correctness lens under `branch`, use the built-in `code-review` skill when it is available and",
  'you can start agents. First run `node "<flow-root>/scripts/snapshot.mjs"` in the tree under review: it saves that',
  'tree, uncommitted and new files included, and prints an id. Then call the skill yourself through Skill, beside the lens',
  'agents you start, as `high <merge-base>..<id>` (never `--comment` or `--fix`; never `max` or `ultra` unless the user',
  'asked). It runs forked, takes its diff from that id and returns findings with a file, a line and a failure scenario',
  "each; those are the lens's candidates, except that one on a file Phase 1 skips names its upstream or sync transform,",
  "or is dropped. When the call returns only an agent's name, wait for its findings before Phase 4. The lens brief's",
  'extra checks go to one `general-purpose` agent on the same diff; for a small diff they stay in the combined agent. In',
  'every other case (`all`, `pr`, no built-in, no agents, the snapshot or the call fails, or neither findings nor a plain',
  '"no findings" come back), the lens takes its neutral default brief.',
].join('\n');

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
  adapter: { text: adapter },
  'review-host': {
    text: reviewHost,
    uses: {
      'claude-code': ['code-review', 'security-review'],
      'anthropic-picks': ['claude-md-improver'],
    },
  },
};
