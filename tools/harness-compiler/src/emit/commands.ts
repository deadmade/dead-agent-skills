// build: replace the owned generated tree (gitignored; release.yml commits it only on the release branch).
import { mkdtempSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { TARGETS } from '../targets/index.ts';
import { type Build, buildTree } from './build.ts';

export function build(repo: string): Build {
  const root = resolve(repo);
  const staging = mkdtempSync(join(root, '.native-build-'));
  try {
    const built = buildTree(root, staging);
    for (const { pluginsDir } of TARGETS) {
      rmSync(join(root, pluginsDir), { recursive: true, force: true });
      renameSync(join(staging, pluginsDir), join(root, pluginsDir));
    }
    return built;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}
