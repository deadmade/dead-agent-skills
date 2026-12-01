import assert from 'node:assert/strict';
import { test } from 'node:test';
import { danglingNames, GUARD, rewrite, SKIPPED } from './pstack.ts';

// The seven lines the GUARD rejected at upstream eb55343 (the text after each `path:line:`).
const SURVIVORS = [
  [
    'skills/arena/SKILL.md:19',
    `3. Pick the runners from the \`arena runners\` line in \`~/.cursor/rules/pstack-models.mdc\`, by default \`claude-fable-5-2-high\`, \`claude-opus-5-5-high-fast\`, and \`gemini-4-neon-xhigh\`. An \`auto\` or \`inherit-parent\` entry is the parent model, so omit \`model\` and spawn \`generalPurpose\`. If the Agent tool rejects a slug, use the nearest valid slug of the same family or drop the seat, keep at least two runners, and say so. Families go by prefix, and the longest match wins: \`claude-fable-*\`, \`claude-*\`, and \`gemini-*\`, after dropping a leading \`cursor-\`. Any other slug's family is its text before the first hyphen. Spawn more for multiple design directions, and repeat one model when the work is generation-bound, not judgment-sensitive. Pick each subagent's reasoning level per the Subagents section of the **poteto-mode** skill.`,
  ],
  [
    'skills/arena/SKILL.md:30',
    `After all Phase B candidates complete, spawn one readonly judge from the \`arena cross-judge pool\` line in \`~/.cursor/rules/pstack-models.mdc\`, by default \`claude-opus-5-5-high-fast\`, \`gemini-4-neon-xhigh\`. The judge is never from the parent's vendor, and Fable counts as Claude for that check, so use the first entry from another vendor. An \`auto\` or \`inherit-parent\` entry is the parent model. If you do not know the parent's model, use the first real slug and say that the vendor check did not run. If the Agent tool rejects a slug, use the nearest valid slug of the same family, then the next such entry, or skip the judge, and say so. While you read in Phase D, the judge scores each candidate, by path label, on each rubric criterion and recommends a base.`,
  ],
  [
    'skills/how/SKILL.md:17',
    `Spawn one Agent subagent with \`subagent_type: generalPurpose\` and \`readonly: true\` that explores and explains in one pass. Give it the user's question and this brief:`,
  ],
  [
    'skills/no-comments/SKILL.md:21',
    `1. Spawn \`Agent\` with \`subagent_type: "comment-sicko"\`. Pass the scope. Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill. Do not restate its rules.`,
  ],
  [
    'skills/recall/SKILL.md:21',
    `3. Fan out across your chat history. Spawn parallel subagents on a fast, cheap model, each taking a slice of the corpus. Tell every subagent to order candidates by real modification time (\`ls -t\`) and never by UUID name, grep the topic first and then read only the matching chats and only their relevant regions, and skip the current chat plus obvious noise (subagent, eval, and test chats). Each returns the same schema, one block per chat: topic, the user's goal, decisions, open threads, struggles and corrections, and artifacts (PRs, tickets, branches), each citing the chat UUID. For one or two chats, skip the fan-out and search directly. The raw transcripts stay in the subagents. The main thread gets only their findings. Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill.`,
  ],
  [
    'skills/recall/SKILL.md:22',
    `4. Sweep the shared record whenever the topic names a feature, file, subsystem, area, or bug. This is the default, not a judgment call, and "my work on X" does not exempt it. Spawn one investigator subagent per source, in agent mode because readonly strips MCP access, and ask each "what's the current state, what's been tried and didn't hold, and what are users still reporting". Run them in parallel with the chat-history mining. Null results are findings. Skip an unavailable MCP and say so. Fold what comes back into the brief. Skip this step only for pure activity recall with no named target ("what did I do this week"), where your own history and live state are the entire answer.`,
  ],
  [
    'skills/show-me-your-work/SKILL.md:69',
    `Before handing back, spawn a subagent on another vendor's model than the one that did the work. Self-review is not a substitute. The subagent reads the audit trail and the run's transcript, then flags what the user should pay attention to. Not a redo of the work, a scan for what's suboptimal or risky. Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill.`,
  ],
];

test('rewrite clears every eb55343 GUARD survivor', () => {
  for (const [at, line] of SURVIVORS) {
    assert.equal(GUARD.test(rewrite('x/skills/a/SKILL.md', line)), false, at);
  }
  const arenaLine19 = SURVIVORS[0][1];
  assert.match(
    rewrite('x/skills/arena/SKILL.md', arenaLine19),
    /Default to one each on `fable`, `opus`, `sonnet`, `haiku`\./,
  );
});

const nameOf = (entry) => entry.replace(/^principle-/, '');

test('danglingNames flags each form', () => {
  for (const [text, entry] of [
    ['**prove-it-works** principle skill', 'principle-prove-it-works'],
    ['`session-pickup` playbook', 'session-pickup'],
    ['**principle-fix-root-causes**', 'principle-fix-root-causes'],
    ['per the Laziness Protocol', 'principle-laziness-protocol'],
    ['see the Exhaust the Design Space principle', 'principle-exhaust-the-design-space'],
    ['see prove-it-works.', 'principle-prove-it-works'],
    ['run `/reframe`', 'reframe'],
    ['**correct**', 'correct'],
  ]) {
    assert.deepEqual(danglingNames(text), [{ line: 1, entry }], text);
  }
});

test('rewrite leaves a flagged one-word name alone', () => {
  assert.equal(rewrite('x/skills/a/SKILL.md', '**correct**'), '**correct**');
});

test('danglingNames ignores plain words', () => {
  assert.deepEqual(danglingNames('Correct the tdd notes, then teach it.\nthe experience first'), []);
});

// recon-sync.md §b and dangling-eb55343.txt at upstream eb55343: each names a skipped skill or principle.
const NAMED = [
  'The **principle-fix-root-causes** and **principle-prove-it-works** skills guide intent.',
  'the `session-pickup` playbooks',
  '- Prefer evidence produced by committed scripts over hand-made one-offs (the **encode-lessons-in-structure** principle skill).',
  'Pick the base a future maintainer can extend most easily without breaking invariants. When two feel tied, prefer the cleaner boundary or smaller API, per the Laziness Protocol.',
  // A title whose connective words (on, the) stay lower case.
  'Ask once, then keep working, per the Never Block on the Human.',
  'For TypeScript syntax, see the **typescript-best-practices** skill.',
  "Verify the synthesized artifact like any other output, per the **prove-it-works** principle skill. If verification finds a problem the arena missed, either Phase A was wrong (re-frame and re-run) or a candidate caught it and you missed the graft (go back to Phase E). Don't paper over it.",
  '4. Implement the smallest root-cause fix in scope. Remove every named workaround. If the root cause is out of scope, land the smallest in-scope fix and report the rest open. The **principle-fix-root-causes** and **principle-redesign-from-first-principles** skills guide intent only. Neither authorizes widening the fence nor fixing instances outside it. Never bolt on symptom guards.',
  '1. Classify, then route. One specific prior chat to resume is the `session-pickup` playbook, not this. Turning habits into a durable skill is `automate-me`. A human-readable summary of your work is a different task. Recall loads working context across recent chats before you act. If the user already gave you a full state capsule (paths, branch, the change), use it and skip the mining.',
  ...SKIPPED.flatMap((entry) => [
    `**${nameOf(entry)}** skill`,
    `\`${nameOf(entry)}\` skill`,
    ...(entry.startsWith('principle-') ? [`**${entry}** principle skill`] : []),
  ]),
];
// The poteto-mode sentences (a REWRITES rule drops them) and interrogate:15 (already plain prose).
const PLAIN_AFTER_REWRITES = [
  "Pick each subagent's reasoning level per the Subagents section of the **poteto-mode** skill.",
  "Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill.",
  ...[0, 3, 4, 6].map((i) => SURVIVORS[i][1]),
  "The scope is what the user names. Otherwise it is the branch diff from its merge base with the base branch, through the working tree. State the intent in your own words, from the user's message, the commits, and the PR description. Ask the user when the intent is unclear.",
];

test('rewrite leaves no skipped name', () => {
  for (const line of [...NAMED, ...PLAIN_AFTER_REWRITES]) {
    const out = rewrite('x/skills/a/SKILL.md', line);
    assert.deepEqual(danglingNames(out), [], out);
    assert.equal(GUARD.test(out), false, out);
  }
});

test('rewrite adds an unglued not-vendored clause', () => {
  for (const line of NAMED) {
    const out = rewrite('x/skills/a/SKILL.md', line);
    assert.match(out, /not vendored/, line);
    // A following word such as "skills" must not be cut in half and glued onto the replacement.
    assert.doesNotMatch(out, /not vendored here[A-Za-z']/, out);
  }
});

test('rewrite closes the not-vendored clause', () => {
  // An unclosed clause would read as if the vendored sibling after "and" weren't vendored either.
  const out = rewrite(
    'x/skills/a/SKILL.md',
    'The **principle-fix-root-causes** and **principle-redesign-from-first-principles** skills guide intent only.',
  );
  assert.match(out, /\(from upstream pstack, not vendored here\) and \*\*principle-redesign-from-first-principles\*\*/);
});

test('rewrite keeps a longer name whole', () => {
  const ketchup = rewrite('x/skills/a/SKILL.md', '**ketchup-video** skill');
  assert.match(ketchup, /ketchup video/);
  assert.doesNotMatch(ketchup, /\*\*/);
  assert.match(rewrite('x/skills/a/SKILL.md', '**poteto-help** skill'), /poteto help/);
});
