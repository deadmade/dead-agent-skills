// The checks of plan.md's tasks on /review-code's text: `node docs/features/review-code-follow-ups/check.mjs <task>`.
// `has` must stand in the file and `gone` must not, line breaks aside. Two `has` texts stand there already and must stay:
// the findings-tool sentence of docs.md and finish.toml's `interrogate` offer. Exits 1 with one line for each that is wrong.
import { existsSync, readFileSync } from 'node:fs';

const RC = 'plugins/flows/skills/review-code';
const HOST = 'tools/harness-compiler/src/templates/hosts/claude-code.ts';
const TASKS = {
  1: {
    [`${RC}/references/lenses.md`]: {
      has: [
        'skills/security-audit/diff-review/instructions.host.md`, up to their **Output** heading',
        'Never use a security review the host has built in',
        '`docs/security/threat-model.md` or `.security/threat-model.md`',
        'under `branch` from the merge-base',
        'a file that only the change adds drops no finding',
        'or `high` with every step read',
        "the instructions' limit to what the change introduced, reopened or exposed doesn't hold for it",
        'The diff command and read-only git are the only commands it runs',
        'It has no budget of tool calls',
        'the glossary and the conventions are read as pr.md says',
        "Risk doesn't run under `all`",
        'its agent goes through the scope',
        'report it only when you met it on the way',
      ],
      gone: ['in place of a branch diff a skill builds itself', "Without the host's security skill"],
    },
    [`${RC}/references/pr.md`]: {
      has: [
        'with read-only git (`git show <head sha>:<path>`, `git ls-tree`, `git grep`, `git cat-file`)',
        '`git cat-file -e <base sha>^{commit}`',
        'neither is read, never from the local tree',
      ],
      gone: ['reads code only with `git show'],
    },
    [HOST]: { has: ["'claude-code': ['code-review'],"], gone: ['security-review'] },
    'scripts/flows-uses.mjs': { gone: ['security-review'] },
    'plugins/flows/README.md': { gone: ['security-review'] },
    [`${RC}/SKILL.md`]: { has: ["the security lens also the tree's path and the threat model"] },
    'tools/upstream-sync/src/sources.ts': {
      has: ["diff-review/instructions.host.md's headings moved"],
      gone: ['security-audit/report-schema.json'],
    },
  },
  2: {
    [`${RC}/references/harden-all.md`]: {
      has: [
        'The yes to this pass is the approval the pack asks for',
        'Every agent of this pass runs on {{model:strongest}}',
        "Phase 4's verifier reads each one once",
        'No page is written or opened, and nobody is asked',
        'the threat model with its rules (lenses.md, **The threat model**)',
        "return the candidate all the same and name the step you couldn't establish",
        'None picked: no hunters',
      ],
      gone: ['Candidate-verifier prompt', 'to a fresh verifier', '**Needs validation**', 'report part only'],
    },
    [`${RC}/SKILL.md`]: {
      has: ['pick its domain files first', 'mattpocock-picks:codebase-design'],
    },
  },
  3: {
    [`${RC}/SKILL.md`]: {
      has: [
        'One fresh agent on {{model:strongest}} that ran no lens',
        "It also sets each finding's severity",
        "`confirmed` when it read them all, `plausible` when one can't be read",
        'is **older than the change**',
        'the threat model when a security candidate is',
        'the paths of the rule files for the kinds of findings among them',
        'for an architecture finding, the change that gets harder',
        "What the change made wrong isn't older",
        'for a property candidate, the kind of input no test tries',
      ],
      gone: ['Security findings, those of the security domains included, keep their own severity'],
    },
    [`${RC}/references/report.md`]: {
      has: [
        '`Older than the change:`',
        'whatever its severity',
        'a security finding keeps the words of its scale',
        "the Verdict doesn't count it",
      ],
    },
    [`${RC}/references/pr.md`]: { has: ["the pull request can't change what its own names are judged by"] },
    [`${RC}/references/fix.md`]: { has: ['one fresh agent on {{model:strongest}} that wrote no fix'] },
    'plugins/flows/steps/finish.toml': {
      has: ["it couldn't start agents. Start one fresh agent on {{model:strongest}}"],
    },
  },
  4: {
    [`${RC}/references/docs.md`]: {
      has: [
        'One fresh agent on {{model:strongest}} checks all the claims in one go',
        'writes no file',
        '**Does a test check it?**',
        'One agent holds about 60 claims',
        'lists what no doc names',
        '<packs>/tob-picks/skills/spec-to-code-compliance/SKILL.md',
        'a long doc by its sections',
        'returns each finding as confirmed, plausible, dropped or settled',
        'It writes no file',
        'agents/spec-compliance-checker.md',
        "a separate findings tool doesn't reach the reader",
      ],
      gone: ['refuter', 'one checker per requirement', 'spec-compliance.md)', "the workflow's reverse sweep"],
    },
    [`${RC}/references/tests-all.md`]: {
      has: ['**Every claim** answers it with its second question', 'the same run', 'It starts once the map is there'],
      gone: ['spec-compliance'],
    },
    [`${RC}/references/pr.md`]: { gone: ['refuter'] },
    [`${RC}/references/lenses.md`]: { has: ['one agent for about 60 claims'] },
    'tools/upstream-sync/src/adapters/tob.ts': { gone: ["a pack's agents don't load"] },
    'README.md': { gone: ["gives the spec checker's instructions to a general agent"] },
    'plugins/flows/README.md': { gone: ["since a pack's agents don't load"] },
    [`${RC}/SKILL.md`]: { gone: ['flows:spec-compliance-checker'] },
    'plugins/flows/steps/finish.toml': {
      has: [
        'On a yes, run it as that section says, its verifier included',
        'A finding its verifier calls settled',
        'Add the other confirmed and plausible ones',
      ],
    },
    'tools/upstream-sync/src/sources.ts': { has: ["and /review-code's references/docs.md follow it by them"] },
    'plugins/flows/references/spec-compliance.md': 'deleted',
  },
  5: {
    [`${RC}/references/fix.md`]: {
      has: [
        'git no longer has the base (`git cat-file -e <base>^{commit}` fails',
        'commits nothing',
        'node "<flow-root>/scripts/snapshot.mjs"',
        'git reset --hard <its id>',
        'git cherry-pick --no-commit <its id>',
        'fails a second time',
        'git diff-tree -p --binary -M <base> <id> | git apply',
        'resolved by the current state',
        'the files check runs again on the new pair',
      ],
      gone: ['commits its fix as one commit', 'An apply that fails sends the fix back to its fixer.'],
    },
  },
  6: {
    [`${RC}/references/lenses.md`]: {
      has: [
        'config key or env var was added',
        'never by starting it',
        '<packs>/pstack-picks/skills/blast-radius/SKILL.md',
      ],
      gone: ["where a brief names an agent, it follows that agent's file"],
    },
    [HOST]: { has: ['<merge-base>..<id> --max-findings all'] },
    [`${RC}/references/docs.md`]: { has: ['env var, or a path people use'] },
    [`${RC}/references/tests-all.md`]: {
      has: [
        'git worktree add --detach <folder> <id>',
        'git worktree remove --force <folder>',
        'made the same way after the test is written',
      ],
      gone: ['git stash create'],
    },
    [`${RC}/references/checks.md`]: { gone: ['interrogate'] },
    'plugins/flows/steps/finish.toml': {
      has: ['(no per-task reviews, a one-task build included), offer `interrogate`'],
    },
  },
  7: {
    'docs/components/flows.md': {
      has: [
        '--max-findings all',
        'diff-review/instructions.host.md',
        'one per claim cost about eight times',
        'findings older than the change',
        'The choice stays until you pass --max-findings default.',
        '`git commit-tree` runs no hook',
        'nothing starts it',
      ],
    },
    'THIRD_PARTY.md': {
      has: ['diff-review/instructions.host.md'],
      gone: ['candidate-verifier prompt', "because a pack's agents don't load"],
    },
    'docs/components/packs.md': {
      has: ['diff-review/instructions.host.md'],
      gone: ["A pack's agents don't load, so the `tob` adapter"],
    },
    'tools/upstream-sync/src/adapters/simple.ts': {
      has: ['diff-review/instructions.host.md'],
      gone: ['candidate-verifier prompt'],
    },
    'docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md': {
      has: ['diff-review/instructions.host.md'],
    },
    'docs/history.md': {
      gone: [
        'Replace the check that starts one agent for each claim',
        'Use the new parts of the security pack',
        'Say how parallel fixes continue',
        'let the agent that checks the findings read the glossary',
      ],
    },
  },
};

const task = TASKS[process.argv[2]];
if (!task) throw new Error(`usage: node check.mjs <${Object.keys(TASKS).join('|')}>`);
// Line breaks and TypeScript's quoted, wrapped lines read as one line of text.
const flat = (text) =>
  text
    .replace(/['"],?\r?\n\s*['"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const wrong = [];
for (const [file, want] of Object.entries(task)) {
  if (want === 'deleted') {
    if (existsSync(file)) wrong.push(`${file}: still there`);
    continue;
  }
  const text = flat(readFileSync(file, 'utf8'));
  for (const part of want.has ?? []) if (!text.includes(part)) wrong.push(`${file}: lacks "${part}"`);
  for (const part of want.gone ?? []) if (text.includes(part)) wrong.push(`${file}: still has "${part}"`);
}
for (const line of wrong) console.log(line);
console.log(wrong.length ? `task ${process.argv[2]}: ${wrong.length} wrong` : `task ${process.argv[2]}: ok`);
process.exitCode = wrong.length ? 1 : 0;
