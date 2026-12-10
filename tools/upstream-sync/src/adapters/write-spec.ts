// Vendor anthropics/knowledge-work-plugins' product-management write-spec skill, with that plugin's LICENSE, into
// plugins/flows/packs/write-spec/. /design-feature's Phase 2 reads it by path, and its override markers do the trimming;
// the only change here removes the line that links the plugin's CONNECTORS.md, which isn't vendored.
// Idempotent: re-running against the same upstream commit produces no diff.
import { cpSync, existsSync, lstatSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fail } from '../text.ts';
import type { SyncContext, AdapterResult } from '../types.ts';

const UPSTREAM_URL = 'https://github.com/anthropics/knowledge-work-plugins.git';
const PLUGIN = 'product-management';
const SKILL = `${PLUGIN}/skills/write-spec`;

// SKILL.md without the quoted line that links ../../CONNECTORS.md (and the blank line after it). null when a
// mention of CONNECTORS.md is left, so the sync fails instead of shipping a link to a file that isn't vendored.
export function dropConnectorsLink(text: string) {
  const out = text.replace(/^>.*CONNECTORS\.md.*\n\n?/m, '');
  return out.includes('CONNECTORS.md') ? null : out;
}

export function run(ctx: SyncContext): AdapterResult {
  const { ROOT, finish, git, sparseClone } = ctx;
  const PACK = join(ROOT, 'plugins', 'flows', 'packs', 'write-spec');
  const DEST = join(PACK, 'skills', 'write-spec');

  // Cone mode also checks out the files in each parent folder, so product-management/LICENSE comes along.
  const up = sparseClone(UPSTREAM_URL, [SKILL]);
  const SRC = join(up, SKILL);
  if (!existsSync(join(SRC, 'SKILL.md'))) fail(`upstream ${SKILL}/SKILL.md not found`);
  if (!existsSync(join(up, PLUGIN, 'LICENSE'))) fail(`upstream ${PLUGIN}/LICENSE not found`);
  // A copied symlink would point outside the plugin once installed.
  for (const path of [SKILL, `${PLUGIN}/LICENSE`])
    if (lstatSync(join(up, path)).isSymbolicLink()) fail(`upstream ${path} is a symlink`);
  for (const f of readdirSync(SRC, { recursive: true, encoding: 'utf8' })) {
    if (lstatSync(join(SRC, f)).isSymbolicLink()) fail(`upstream ${SKILL}/${f} is a symlink`);
  }

  rmSync(DEST, { recursive: true, force: true });
  cpSync(SRC, DEST, { recursive: true });
  cpSync(join(up, PLUGIN, 'LICENSE'), join(PACK, 'LICENSE'));

  const out = dropConnectorsLink(readFileSync(join(DEST, 'SKILL.md'), 'utf8'));
  if (out === null)
    fail(
      'write-spec SKILL.md still mentions CONNECTORS.md; update dropConnectorsLink in tools/upstream-sync/src/adapters/write-spec.ts',
    );
  writeFileSync(join(DEST, 'SKILL.md'), out);

  finish('write-spec', git('-C', up, 'rev-parse', 'HEAD'), join(PACK, 'UPSTREAM'), PACK);
  return ctx.result;
}
