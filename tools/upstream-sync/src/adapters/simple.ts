import { addPaths, dropKeywords, fail } from '../text.ts';
import type { SyncContext, AdapterResult } from '../types.ts';
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
export function run(ctx: SyncContext): AdapterResult {
  const { ROOT, finish, git, sparseClone } = ctx;
  if (ctx.argument === 'rust') {
    // Vendor apollographql/skills' rust-best-practices skill into its own plugin, adding `paths:` frontmatter (Claude Code currently ignores it for plugin skills; kept for when it does not).
    // Idempotent: re-running against the same upstream commit produces no diff.

    const UPSTREAM_URL = 'https://github.com/apollographql/skills.git';
    const GLOBS = ['**/*.rs', '**/Cargo.toml', '**/Cargo.lock'];

    const PLUGIN = join(ROOT, 'plugins', 'opt-in', 'implementation', 'rust-skills');
    const DEST = join(PLUGIN, 'skills', 'rust-best-practices');

    const up = sparseClone(UPSTREAM_URL, ['skills/rust-best-practices']);
    const SRC = join(up, 'skills', 'rust-best-practices');
    if (!existsSync(join(SRC, 'SKILL.md'))) fail('upstream skills/rust-best-practices/SKILL.md not found');

    rmSync(join(PLUGIN, 'skills'), { recursive: true, force: true });
    mkdirSync(DEST, { recursive: true });
    cpSync(SRC, DEST, { recursive: true });
    cpSync(join(up, 'LICENSE'), join(PLUGIN, 'LICENSE'));

    const out = addPaths(readFileSync(join(DEST, 'SKILL.md'), 'utf8'), GLOBS);
    if (out === null) fail('unexpected SKILL.md frontmatter upstream (no --- block, or paths: already present)');
    writeFileSync(join(DEST, 'SKILL.md'), out);

    finish('rust-skills', git('-C', up, 'rev-parse', 'HEAD'), join(PLUGIN, 'UPSTREAM'), PLUGIN);
  }

  if (ctx.argument === 'security-audit') {
    // Vendor cloudflare/security-audit-skill's security-audit skill into plugins/flows/packs/security-audit/: its Markdown and JSON
    // files unchanged, without its scripts (flows uses guidance mode and runs none of them).
    // /review-code's hardening pass reads its domain files ("When to use this file") by path; its security lens reads
    // ATTACK-CLASSES.md and diff-review/instructions.host.md.
    // Idempotent: re-running against the same upstream commit produces no diff.

    const UPSTREAM_URL = 'https://github.com/cloudflare/security-audit-skill.git';
    const PLUGIN = join(ROOT, 'plugins', 'flows', 'packs', 'security-audit');
    const DEST = join(PLUGIN, 'skills', 'security-audit');

    const up = sparseClone(UPSTREAM_URL, ['skills/security-audit']);
    const src = join(up, 'skills', 'security-audit');
    if (!existsSync(join(src, 'SKILL.md')))
      fail('upstream skills/security-audit/SKILL.md not found (renamed or removed?)');

    rmSync(DEST, { recursive: true, force: true });
    cpSync(src, DEST, {
      recursive: true,
      filter: (s) => {
        const st = lstatSync(s);
        if (st.isSymbolicLink()) fail(`upstream ${s.slice(src.length + 1)} is a symlink`);
        return st.isDirectory() || /\.(md|json)$/.test(s);
      },
    });
    cpSync(join(up, 'LICENSE'), join(PLUGIN, 'LICENSE'));

    finish('security-audit', git('-C', up, 'rev-parse', 'HEAD'), join(PLUGIN, 'UPSTREAM'), PLUGIN);
  }

  if (ctx.argument === 'anthropic-picks') {
    // Vendor claude-plugins-official's claude-md-improver skill, unchanged, into plugins/flows/packs/anthropic-picks/.
    // /review-code's docs lens reads it by path on Claude Code, so flows needs no dependency on Anthropic's marketplace.
    // Idempotent: re-running against the same upstream commit produces no diff.

    const UPSTREAM_URL = 'https://github.com/anthropics/claude-plugins-official.git';
    const PLUGIN = join(ROOT, 'plugins', 'flows', 'packs', 'anthropic-picks');
    const DEST = join(PLUGIN, 'skills', 'claude-md-improver');

    const up = sparseClone(UPSTREAM_URL, ['plugins/claude-md-management']);
    const plugin = join(up, 'plugins', 'claude-md-management');
    const src = join(plugin, 'skills', 'claude-md-improver');
    if (!existsSync(join(src, 'SKILL.md')))
      fail('upstream claude-md-management/skills/claude-md-improver/SKILL.md not found (renamed or removed?)');

    rmSync(join(PLUGIN, 'skills'), { recursive: true, force: true });
    mkdirSync(DEST, { recursive: true });
    cpSync(src, DEST, { recursive: true });
    cpSync(join(plugin, 'LICENSE'), join(PLUGIN, 'LICENSE'));

    finish('anthropic-picks', git('-C', up, 'rev-parse', 'HEAD'), join(PLUGIN, 'UPSTREAM'), PLUGIN);
  }

  if (ctx.argument === 'postgres') {
    // Vendor two upstream Postgres skills into the postgres database plugin: Neon's postgres-best-practices
    // and Timescale pg-aiguide's postgres-database-migration. Each skill folder carries its upstream's LICENSE (and NOTICE)
    // and its own UPSTREAM, since the two come from different repos. Each SKILL.md gets `paths:` frontmatter (Claude Code
    // currently ignores it for plugin skills; kept for when it does not).
    // Idempotent: re-running against the same upstream commits produces no diff.

    const GLOBS = ['**/*.sql', '**/migrations/**', '**/migrate/**', '**/*.prisma', '**/alembic/**'];

    const SKILLS = join(ROOT, 'plugins', 'opt-in', 'implementation', 'postgres', 'skills');

    const UPSTREAMS = [
      {
        url: 'https://github.com/neondatabase/postgres-skills.git',
        path: 'skills/postgres-best-practices',
        name: 'postgres-best-practices',
        extra: [],
      },
      {
        url: 'https://github.com/timescale/pg-aiguide.git',
        path: 'skills/postgres-database-migration',
        name: 'postgres-database-migration',
        extra: ['NOTICE'],
      },
    ];

    for (const { url, path, name, extra } of UPSTREAMS) {
      const up = sparseClone(url, [path]);
      const src = join(up, path);
      if (!existsSync(join(src, 'SKILL.md'))) fail(`${url}: ${path}/SKILL.md not found`);
      // A copied symlink would point outside the plugin once installed.
      for (const f of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
        if (lstatSync(join(src, f)).isSymbolicLink()) fail(`${url}: ${path}/${f} is a symlink`);
      }

      const dest = join(SKILLS, name);
      rmSync(dest, { recursive: true, force: true });
      cpSync(src, dest, { recursive: true });
      for (const f of ['LICENSE', ...extra]) {
        if (!existsSync(join(up, f))) fail(`${url}: ${f} not found at the repo root`);
        cpSync(join(up, f), join(dest, f));
      }

      // The marketplace rejects descriptions over 1024 characters; the keyword list is the part that goes first.
      const trimmed = dropKeywords(readFileSync(join(dest, 'SKILL.md'), 'utf8'));
      const out = addPaths(trimmed, GLOBS);
      if (out === null) fail(`${url}: unexpected SKILL.md frontmatter (no --- block, or paths: already present)`);
      writeFileSync(join(dest, 'SKILL.md'), out);

      finish(name, git('-C', up, 'rev-parse', 'HEAD'), join(dest, 'UPSTREAM'), dest);
    }
  }

  return ctx.result;
}
