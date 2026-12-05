// Vendor ayghri/i-have-adhd's skill, unchanged, into tools/installer/assets/i-have-adhd/, and build from it the
// output style the installer writes to <config>/output-styles/i-have-adhd.md (upstream ships a skill, not a style).
// Idempotent: re-running against the same upstream commit produces no diff.
import { cpSync, existsSync, lstatSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fail } from '../text.ts';
import type { AdapterResult, SyncContext } from '../types.ts';

const UPSTREAM_URL = 'https://github.com/ayghri/i-have-adhd.git';
// Our own description: upstream's names a /i-have-adhd command the installer doesn't install.
const FRONTMATTER = [
  '---',
  'name: i-have-adhd',
  'description: Replies shaped for a reader with ADHD - next action first, numbered steps, one closing Next step (vendored from ayghri/i-have-adhd, MIT).',
  'keep-coding-instructions: true',
  '---',
  '',
].join('\n');

// The skill's body under the style's frontmatter; only the leading block is replaced, so a `---` in the body stays.
export function outputStyleFrom(skill: string): string {
  const block = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(skill);
  if (!block) fail('i-have-adhd: upstream SKILL.md has no leading frontmatter block');
  return FRONTMATTER + skill.slice(block[0].length);
}

export function run(ctx: SyncContext): AdapterResult {
  const { ROOT, finish, git, sparseClone } = ctx;
  const DEST = join(ROOT, 'tools', 'installer', 'assets', 'i-have-adhd');

  const up = sparseClone(UPSTREAM_URL, ['skills/i-have-adhd']);
  const skillFile = join(up, 'skills', 'i-have-adhd', 'SKILL.md');
  const license = join(up, 'LICENSE');
  if (!existsSync(skillFile)) fail('upstream skills/i-have-adhd/SKILL.md not found (renamed or removed?)');
  // A copied symlink would vendor whatever it points at.
  for (const f of [skillFile, license]) {
    if (lstatSync(f).isSymbolicLink()) fail(`upstream ${relative(up, f)} is a symlink`);
  }

  rmSync(DEST, { recursive: true, force: true });
  mkdirSync(DEST, { recursive: true });
  cpSync(skillFile, join(DEST, 'SKILL.md'));
  cpSync(license, join(DEST, 'LICENSE'));
  writeFileSync(join(DEST, 'i-have-adhd.md'), outputStyleFrom(readFileSync(skillFile, 'utf8')));

  finish('i-have-adhd', git('-C', up, 'rev-parse', 'HEAD'), join(DEST, 'UPSTREAM'), DEST);
  return ctx.result;
}
