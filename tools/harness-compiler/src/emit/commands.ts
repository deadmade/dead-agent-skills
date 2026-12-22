// build: replace the owned generated trees (gitignored; release.yml commits them only on the release branch).
import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { TARGETS } from '../targets/index.ts';
import { type Build, buildTree } from './build.ts';

export function build(repo: string): Build {
  const root = resolve(repo);
  const staging = mkdtempSync(join(root, '.native-build-'));
  try {
    const built = buildTree(root, staging);
    for (const pluginsDir of [...TARGETS.map((t) => t.pluginsDir), '.agents/opencode']) {
      rmSync(join(root, pluginsDir), { recursive: true, force: true });
      mkdirSync(dirname(join(root, pluginsDir)), { recursive: true });
      renameSync(join(staging, pluginsDir), join(root, pluginsDir));
    }
    return built;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}
