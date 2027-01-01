// Source adapters, destination checks and PR/issue policy for the weekly workflow.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Source } from './types.ts';
import { run as csharp } from './adapters/csharp.ts';
import { run as i_have_adhd } from './adapters/i-have-adhd.ts';
import { run as mattpocock } from './adapters/mattpocock.ts';
import { run as paper_lookup } from './adapters/paper-lookup.ts';
import { run as pins } from './adapters/pins.ts';
import { run as pstack } from './adapters/pstack.ts';
import { run as release } from './adapters/release.ts';
import { run as self_review } from './adapters/self-review.ts';
import { run as simple } from './adapters/simple.ts';
import { run as tob } from './adapters/tob.ts';
import { run as write_spec } from './adapters/write-spec.ts';
export function sources(ROOT: string): Source[] {
  const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

  function assert(ok: unknown, msg: string): asserts ok {
    if (!ok) throw new Error(msg);
  }

  // Each of `paths` parses as JSON; the marketplace always, since every sync can break it.
  function json(...paths: string[]) {
    for (const p of ['.claude-plugin/marketplace.json', ...paths]) JSON.parse(read(p));
  }

  function exists(path: string, { nonEmpty = false } = {}) {
    assert(existsSync(join(ROOT, path)), `${path} is missing`);
    if (nonEmpty) assert(read(path).length > 0, `${path} is empty`);
  }

  // SKILL.md files exactly one folder below `dir`.
  function skillCount(dir: string) {
    return readdirSync(join(ROOT, dir), { withFileTypes: true }).filter(
      (d) => d.isDirectory() && existsSync(join(ROOT, dir, d.name, 'SKILL.md')),
    ).length;
  }

  function count(what: string, n: number, want: number) {
    assert(n === want, `expected ${want} ${what}, found ${n}`);
  }

  const upstream = (path: string) => read(path).trim();

  const sha7 = (sha: string) => sha.slice(0, 7);
  const CC = '\ncc @deadmade\n';

  // A plain commit-pinned upstream: `fix(deps): sync <label> to <sha>` and a one-line body naming what came from where.
  const commitPr = (label: string, what: string, repo: string): Pick<Source, 'title' | 'body'> => ({
    title: ({ sha }) => `fix(deps): sync ${label} to ${sha}`,
    body: ({ sha }) =>
      `Automated sync of ${what} from https://github.com/${repo} at\nhttps://github.com/${repo}/commit/${sha}.\n${CC}`,
  });

  const RELEASE = (name: string): Source => ({
    name,
    adapter: release,
    argument: name,
    paths: [`plugins/flows/packs/${name}`],
    bodyFrom: 'adapter',
    check: (out) => {
      json();
      assert(out.tag, 'release adapter reported no tag');
      return { tag: out.tag };
    },
    title: ({ tag }) => `fix(deps): sync ${name} to ${tag}`,
  });

  return [
    {
      name: 'agent-browser',
      adapter: pins,
      argument: 'agent-browser',
      paths: ['tools/installer/assets/tools.json'],
      scan: false,
      check: () => {
        const { version: tag, files } = JSON.parse(read('tools/installer/assets/tools.json')).tools['agent-browser'];
        assert(Object.keys(files).length > 0, 'tools.json pins no agent-browser files');
        for (const key of Object.keys(files))
          assert(/^[0-9a-f]{64}$/.test(files[key].sha256 ?? ''), `tools.json has no agent-browser sha256 for ${key}`);
        return { tag };
      },
      title: ({ tag }) => `fix(deps): pin agent-browser to ${tag}`,
      body: ({ tag }) =>
        `Bumps tools/installer/assets/tools.json to https://github.com/vercel-labs/agent-browser/releases/tag/v${tag}\n` +
        `and pins its Windows and Linux binaries' sha256. The web-mcp plugin carries this version. Check\n` +
        `that plugins/shared/web-mcp/LICENSE-agent-browser still matches upstream's LICENSE.\n${CC}`,
    },
    {
      name: 'csharp-skills',
      adapter: csharp,
      paths: ['plugins/opt-in/implementation/csharp-skills'],
      bodyFrom: 'report',
      check: () => {
        const d = 'plugins/opt-in/implementation/csharp-skills';
        json(`${d}/plugin.json`);
        count('router skills', skillCount(`${d}/skills`), 6);
        const library = skillCount(`${d}/library`);
        assert(library >= 80, `expected at least 80 library skills, found ${library}`);
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      title: ({ sha }) => `fix(deps): sync csharp-skills to ${sha}`,
      body: ({ sha }, report) =>
        `Automated sync of https://github.com/dotnet/skills at https://github.com/dotnet/skills/commit/${sha}.\n\n` +
        'Sync report (added/removed/moved/dropped skills, plugin parts not vendored, unmapped plugins, mentions of skipped agents):\n\n' +
        '```text\n' +
        report +
        '```\n' +
        CC,
    },
    {
      name: 'mattpocock-picks',
      adapter: mattpocock,
      paths: ['plugins/flows/packs/mattpocock-picks'],
      check: () => {
        const d = 'plugins/flows/packs/mattpocock-picks';
        json();
        count('mattpocock-picks skills', skillCount(`${d}/skills`), 6);
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('mattpocock-picks', 'the curated skills', 'mattpocock/skills'),
      newSkills: {
        title: (name: string) => `New upstream skill in mattpocock/skills: ${name}`,
        lead: (skill) => `mattpocock/skills now publishes \`${skill}\`, which is neither vendored nor skipped.`,
        source: (skill) => `https://github.com/mattpocock/skills/tree/main/skills/${skill}`,
        script: 'tools/upstream-sync/src/adapters/mattpocock.ts',
        include: (skill) => `add \`${skill}\` to \`SKILLS\``,
        overlap: 'superpowers',
      },
    },
    {
      name: 'paper-lookup',
      adapter: paper_lookup,
      paths: ['plugins/flows/packs/paper-lookup/skills/paper-lookup'],
      check: () => {
        const d = 'plugins/flows/packs/paper-lookup';
        json();
        exists(`${d}/skills/paper-lookup/SKILL.md`, { nonEmpty: true });
        assert(
          !read(`${d}/skills/paper-lookup/SKILL.md`).includes('Citing Scientific Agent Skills'),
          'paper-lookup SKILL.md still carries the citation section',
        );
        return { sha: upstream(`${d}/skills/paper-lookup/UPSTREAM`) };
      },
      ...commitPr('paper-lookup', '`skills/paper-lookup`', 'K-Dense-AI/scientific-agent-skills'),
    },
    {
      name: 'postgres',
      adapter: simple,
      argument: 'postgres',
      paths: ['plugins/opt-in/implementation/postgres'],
      check: () => {
        const d = 'plugins/opt-in/implementation/postgres';
        json(`${d}/plugin.json`);
        exists(`${d}/skills/postgres-best-practices/SKILL.md`, { nonEmpty: true });
        exists(`${d}/skills/postgres-database-migration/SKILL.md`, { nonEmpty: true });
        return {
          neon: upstream(`${d}/skills/postgres-best-practices/UPSTREAM`),
          pgai: upstream(`${d}/skills/postgres-database-migration/UPSTREAM`),
        };
      },
      title: ({ neon, pgai }) => `fix(deps): sync postgres to neon ${sha7(neon)}, pg-aiguide ${sha7(pgai)}`,
      body: ({ neon, pgai }) =>
        "Automated sync of the postgres plugin's vendored skills:\n\n" +
        '- `skills/postgres-best-practices` from https://github.com/neondatabase/postgres-skills at\n' +
        `  https://github.com/neondatabase/postgres-skills/commit/${neon}\n` +
        '- `skills/postgres-database-migration` from https://github.com/timescale/pg-aiguide at\n' +
        `  https://github.com/timescale/pg-aiguide/commit/${pgai}\n` +
        CC,
    },
    {
      name: 'pstack-picks',
      adapter: pstack,
      paths: ['plugins/flows/packs/pstack-picks'],
      check: () => {
        const d = 'plugins/flows/packs/pstack-picks';
        json();
        count('pstack-picks skills', skillCount(`${d}/skills`), 12);
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      title: ({ sha }) => `fix(deps): sync pstack-picks to ${sha}`,
      body: ({ sha }) =>
        'Automated sync of the curated pstack skills from https://github.com/cursor/plugins at\n' +
        `https://github.com/cursor/plugins/commit/${sha}, with the Claude Code\n` +
        'rewrites from `tools/upstream-sync/src/adapters/pstack.ts` applied and the Cursor-ism guard passing.\n' +
        CC,
      newSkills: {
        title: (name: string) => `New upstream skill in cursor/plugins pstack: ${name}`,
        lead: (skill) => `pstack now has \`${skill}\`, which is neither vendored nor skipped.`,
        source: (skill) => `https://github.com/cursor/plugins/tree/main/pstack/skills/${skill}`,
        script: 'tools/upstream-sync/src/adapters/pstack.ts',
        include: (skill) => `add \`${skill}\` to \`SKILLS\``,
        after: 'If the guard reports Cursor-specific text, add a rule to `REWRITES` in the same script.',
        overlap: 'superpowers and mattpocock-picks',
        agent: {
          title: (name: string) => `New upstream agent in cursor/plugins pstack: ${name}`,
          lead: (agent) => `pstack now has the agent \`${agent}\`, which is neither vendored nor skipped.`,
          source: (agent) => `https://github.com/cursor/plugins/tree/main/pstack/agents/${agent}.md`,
          decide:
            '- **Skip:** add it to `SKIPPED_AGENTS`.\n- **Include:** the adapter first has to learn to copy agents.',
        },
      },
    },
    RELEASE('ponytail'),
    RELEASE('superpowers'),
    {
      name: 'rust-skills',
      adapter: simple,
      argument: 'rust',
      paths: ['plugins/opt-in/implementation/rust-skills'],
      check: () => {
        const d = 'plugins/opt-in/implementation/rust-skills';
        json(`${d}/plugin.json`);
        assert(
          /^paths:/m.test(read(`${d}/skills/rust-best-practices/SKILL.md`)),
          'rust-best-practices SKILL.md has no paths:',
        );
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('rust-skills', '`skills/rust-best-practices`', 'apollographql/skills'),
    },
    {
      name: 'security-audit',
      adapter: simple,
      argument: 'security-audit',
      paths: ['plugins/flows/packs/security-audit'],
      check: () => {
        const d = 'plugins/flows/packs/security-audit';
        json();
        assert(
          read(`${d}/skills/security-audit/SKILL.md`).includes('Calibrate overall severity with these anchors'),
          'security-audit\'s SKILL.md no longer says "Calibrate overall severity with these anchors": /review-code\'s SKILL.md points at it, so fit its Phase 4',
        );
        exists(`${d}/skills/security-audit/ATTACK-CLASSES.md`, { nonEmpty: true });
        const diffReview = read(`${d}/skills/security-audit/diff-review/instructions.host.md`).split(/\r?\n/);
        const at = ['## Rules', '## Method', '## Severity and confidence', '## Output'].map((h) =>
          diffReview.indexOf(h),
        );
        assert(
          at[0] >= 0 && at[0] < at[1] && at[1] < at[2] && at[2] < at[3],
          "diff-review/instructions.host.md's headings moved: /review-code's references/lenses.md follows it by them, so fit lenses.md",
        );
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('security-audit', 'the security-audit skill', 'cloudflare/security-audit-skill'),
    },
    {
      name: 'anthropic-picks',
      adapter: simple,
      argument: 'anthropic-picks',
      paths: ['plugins/flows/packs/anthropic-picks'],
      check: () => {
        const d = 'plugins/flows/packs/anthropic-picks';
        json();
        count('anthropic-picks skills', skillCount(`${d}/skills`), 1);
        exists(`${d}/LICENSE`, { nonEmpty: true });
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('anthropic-picks', 'the claude-md-improver skill', 'anthropics/claude-plugins-official'),
    },
    {
      name: 'i-have-adhd',
      adapter: i_have_adhd,
      paths: ['tools/installer/assets/i-have-adhd'],
      check: () => {
        const d = 'tools/installer/assets/i-have-adhd';
        json();
        for (const f of ['SKILL.md', 'LICENSE', 'i-have-adhd.md']) exists(`${d}/${f}`, { nonEmpty: true });
        assert(
          /^---\r?\nname: i-have-adhd\r?\n/.test(read(`${d}/i-have-adhd.md`)),
          'i-have-adhd.md does not start with the i-have-adhd output-style frontmatter',
        );
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('i-have-adhd', 'the i-have-adhd skill', 'ayghri/i-have-adhd'),
    },
    {
      name: 'self-review',
      adapter: self_review,
      paths: ['plugins/flows/skills/review-code', 'plugins/flows/agents'],
      check: () => {
        const s = 'plugins/flows/skills/review-code';
        json('plugins/flows/plugin.json');
        const ours = readdirSync(join(ROOT, 'plugins/flows/agents')).filter(
          (f) => f.endsWith('.md') && read(`plugins/flows/agents/${f}`).includes('by scripts/sync-self-review.mjs.'),
        );
        count('review-code agents', ours.length, 1);
        exists(`${s}/LICENSE`);
        const official = upstream(`${s}/UPSTREAM`);
        assert(official, `${s}/UPSTREAM lacks a commit`);
        return { official };
      },
      title: ({ official }) => `fix(deps): sync review-code's agent to claude-plugins-official ${official}`,
      body: ({ official }) =>
        'Automated sync of the pr-review-toolkit agent /review-code runs, vendored in plugins/flows/agents:\n' +
        `- https://github.com/anthropics/claude-plugins-official/commit/${official} (pr-test-analyzer)\n` +
        CC,
    },
    {
      name: 'tob-picks',
      adapter: tob,
      paths: ['plugins/flows/packs/tob-picks', 'plugins/flows/agents/spec-compliance-checker.md'],
      check: () => {
        const d = 'plugins/flows/packs/tob-picks';
        json();
        count('tob-picks skills', skillCount(`${d}/skills`), 4);
        const checker = read('plugins/flows/agents/spec-compliance-checker.md').split(/\r?\n/);
        const at = ['## The verdict is the whole job', '## Grounding', '## What you produce'].map((h) =>
          checker.indexOf(h),
        );
        assert(
          at[0] >= 0 && at[0] < at[1] && at[1] < at[2],
          "spec-compliance-checker.md's headings moved: /evaluate's references/claim.md and /review-code's references/docs.md follow it by them, so fit both",
        );
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('tob-picks', 'the curated skills', 'trailofbits/skills'),
      newSkills: {
        title: (name: string) => `New upstream skill in trailofbits/skills: ${name}`,
        lead: (skill) => `trailofbits/skills now publishes \`${skill}\`, which is neither vendored nor skipped.`,
        source: (skill) => `https://github.com/trailofbits/skills/tree/main/plugins/${skill}`,
        script: 'tools/upstream-sync/src/adapters/tob.ts',
        include: (skill) => `add \`${skill}\` to \`SKILLS\``,
        overlap: 'review-code, superpowers and the other picks',
      },
    },
    {
      name: 'write-spec',
      adapter: write_spec,
      paths: ['plugins/flows/packs/write-spec'],
      check: () => {
        const d = 'plugins/flows/packs/write-spec';
        json();
        exists(`${d}/skills/write-spec/SKILL.md`, { nonEmpty: true });
        exists(`${d}/LICENSE`, { nonEmpty: true });
        assert(
          !read(`${d}/skills/write-spec/SKILL.md`).includes('CONNECTORS.md'),
          'write-spec SKILL.md still links CONNECTORS.md',
        );
        return { sha: upstream(`${d}/UPSTREAM`) };
      },
      ...commitPr('write-spec', '`product-management/skills/write-spec`', 'anthropics/knowledge-work-plugins'),
    },
  ];
}
