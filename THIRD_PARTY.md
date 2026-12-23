# Third-party content

The weekly `.github/workflows/sync.yml` copies the vendored content from upstream, with the adapter named in each
section. An `UPSTREAM` file in the pack, plugin or skill folder holds the synced commit.

## paper-lookup

`plugins/flows/packs/paper-lookup/skills/paper-lookup/` is vendored from the paper-lookup skill of
[K-Dense-AI/scientific-agent-skills](https://github.com/K-Dense-AI/scientific-agent-skills) (MIT License, Copyright (c)
2025 K-Dense Inc.; full text in `skills/paper-lookup/LICENSE.md`). It is synced by
`tools/upstream-sync/src/adapters/paper-lookup.ts`, which trims it for computer science: the reference files for PubMed,
PMC, Europe PMC, bioRxiv, medRxiv, PubTator3, BioStudies, ROR and Figshare are deleted along with SKILL.md table rows
naming them, a note under the title covers leftover mentions, the frontmatter `description` is replaced, and the "Citing
Scientific Agent Skills" section is removed.

## security-audit

`plugins/flows/packs/security-audit/skills/security-audit/` is vendored from
[cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) (MIT License, Copyright (c)
2025-2026 Cloudflare, Inc.; full text in `plugins/flows/packs/security-audit/LICENSE`) by
`tools/upstream-sync/src/adapters/simple.ts`. Only its Markdown and JSON files are vendored, unchanged; its scripts,
their tests and its CI examples are left out. `/review-code`'s hardening pass reads its domain files and
candidate-verifier prompt by path.

## write-spec

`plugins/flows/packs/write-spec/skills/write-spec/` is vendored from the write-spec skill of the product-management
plugin in [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) (Apache License
2.0, published by Anthropic, PBC; full text in `plugins/flows/packs/write-spec/LICENSE`, copied from upstream's
`product-management/LICENSE`). It is synced by `tools/upstream-sync/src/adapters/write-spec.ts`, which removes only the
line linking the plugin's `CONNECTORS.md` (not vendored). `/design-feature` reads
it by path to shape a run's spec; its override markers drop the interview, the connector step, the follow-up offers
and the sections the spec doesn't keep.

## MCP servers (dead-skills)

- **Context7**: hosted service by Upstash (https://context7.com), used over HTTP; nothing vendored.

## mattpocock-picks

`plugins/flows/packs/mattpocock-picks/skills/` vendors a picked set of skills from [mattpocock/skills](https://github.com/mattpocock/skills)
(MIT License, Copyright (c) 2026 Matt Pocock; full text in `plugins/flows/packs/mattpocock-picks/LICENSE`), unmodified
apart from flattening `engineering/` and `productivity/` into one folder and leaving out `agents/openai.yaml`. Synced by
`tools/upstream-sync/src/adapters/mattpocock.ts`.

## pstack-picks

`plugins/flows/packs/pstack-picks/` vendors a picked set of skills from
[pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT License, Copyright (c) 2026 Lauren Tan;
full text in `plugins/flows/packs/pstack-picks/LICENSE`). Modified mechanically for Claude Code by
`tools/upstream-sync/src/adapters/pstack.ts` (tool names, subagent types, model names, paths, mentions of skills not
vendored here, and an added port note under each file's frontmatter).

## tob-picks

`plugins/flows/packs/tob-picks/` vendors four skills (property-based-testing, spec-to-code-compliance, sharp-edges,
mutation-testing) from [trailofbits/skills](https://github.com/trailofbits/skills) (Creative Commons Attribution-ShareAlike 4.0,
Copyright Trail of Bits; full text in `plugins/flows/packs/tob-picks/LICENSE`). The vendored files stay under CC BY-SA 4.0.
Modified by `tools/upstream-sync/src/adapters/tob.ts`: each upstream plugin's skill is copied into one pack without
the plugin's agents and workflows, `agents/openai.yaml` and its icon are dropped, the
`spec-to-code-compliance:` namespace is renamed to `tob-picks:`, and `FsCheck|CsCheck` is added to
property-based-testing's library detection command. The `spec-compliance-checker` agent is vendored as
`plugins/flows/agents/spec-compliance-checker.md` (same CC BY-SA 4.0), because a pack's agents don't load.

## rust-skills

`plugins/opt-in/implementation/rust-skills/` vendors the rust-best-practices skill from
[apollographql/skills](https://github.com/apollographql/skills) (MIT License; `plugins/opt-in/implementation/rust-skills/LICENSE`).
Modified by `tools/upstream-sync/src/adapters/simple.ts`: a `paths:` block (`**/*.rs`, `**/Cargo.toml`, `**/Cargo.lock`) is added to
SKILL.md's frontmatter.

## csharp-skills

`plugins/opt-in/implementation/csharp-skills/` vendors the skills of [dotnet/skills](https://github.com/dotnet/skills) (MIT License,
Copyright (c) .NET Foundation and Contributors; `plugins/opt-in/implementation/csharp-skills/LICENSE`). Modified by
`tools/upstream-sync/src/adapters/csharp.ts`: upstream's skills are copied to `library/`, and six generated router skills in `skills/` (core,
testing, build, web, data, desktop) index them, without the skills upstream marks `disable-model-invocation: true`.
csharp-expert gets a note that its specialists are already installed in csharp-skills, its
install, restart and update blocks are rewritten, and it gets a fixed index summary. Upstream's agents, binlog MCP
server, bundled LSP and dotnet-experimental plugin are not vendored, so neither is the troubleshoot-binlog-mcp skill, and
the binlog skills' MCP workflows are cut down to their text-log replay ones. The sync PR lists added, removed, moved,
dropped, skipped and unmapped skills and agent mentions.

## postgres

`plugins/opt-in/implementation/postgres/skills/` vendors two skills. Each folder carries its upstream's license:

- `postgres-best-practices/` from [neondatabase/postgres-skills](https://github.com/neondatabase/postgres-skills)
  (Apache License 2.0; `LICENSE` in the folder).
- `postgres-database-migration/` from [timescale/pg-aiguide](https://github.com/timescale/pg-aiguide) (Apache License
  2.0; `LICENSE` and `NOTICE` in the folder).

Modified by `tools/upstream-sync/src/adapters/simple.ts`: a `paths:` block (`**/*.sql`, `**/migrations/**`, `**/migrate/**`,
`**/*.prisma`, `**/alembic/**`) is added to each SKILL.md's frontmatter, and the keyword list is cut from a description
over 1,024 characters.

## review-code

flows' `/review-code` (`plugins/flows/skills/review-code/`) vendors one agent from
[anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official)'s pr-review-toolkit,
`plugins/flows/agents/pr-test-analyzer.md` (Apache License 2.0, Copyright Anthropic, PBC; `LICENSE`), with its
`description:` rewritten and a source comment added. It is synced by `tools/upstream-sync/src/adapters/self-review.ts`;
the `NOTICE` file in the skill folder says the same.

## anthropic-picks

`plugins/flows/packs/anthropic-picks/skills/claude-md-improver/` is vendored unchanged from
[anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official)'s claude-md-management
plugin (Apache License 2.0, Copyright Anthropic, PBC; full text in `plugins/flows/packs/anthropic-picks/LICENSE`) by
`tools/upstream-sync/src/adapters/simple.ts`. `/review-code`'s docs lens reads it by path for the instruction-file
review.

## i-have-adhd

`tools/installer/assets/i-have-adhd/SKILL.md` is vendored unchanged from
[ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT License, Copyright (c) 2026 Ayoub Ghriss; full text in
`tools/installer/assets/i-have-adhd/LICENSE`) by `tools/upstream-sync/src/adapters/i-have-adhd.ts`, which also builds
`i-have-adhd.md` from it: the same body under output-style frontmatter. The installer
writes that file as Claude Code's default output style.

## ponytail

`plugins/flows/packs/ponytail/` is vendored from [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) (MIT
License, Copyright (c) 2026 DietrichGebert; full text in `LICENSE`): the skills in
`skills/` that a conductor reads, at upstream's newest stable release, unchanged (a pack carries no `plugin.json`: it is a plain
resource folder, never loaded as a plugin). It is synced by `tools/upstream-sync/src/adapters/release.ts`.

## superpowers

`plugins/flows/packs/superpowers/` is vendored from [obra/superpowers](https://github.com/obra/superpowers) (MIT License,
Copyright (c) 2025 Jesse Vincent; full text in `LICENSE`): the skills in `skills/` that a conductor
reads, at upstream's newest stable release, unchanged (a pack carries no `plugin.json`: it is a plain resource folder, never
loaded as a plugin). It is synced by `tools/upstream-sync/src/adapters/release.ts`.

## web-mcp

- **agent-browser**: Apache-2.0, https://github.com/vercel-labs/agent-browser. Redistributed unchanged on the `release`
  branch: the release writes its pinned binaries (`tools/installer/assets/tools.json`, sha256-checked) into the Claude
  Code package's `libexec/`, beside the full text in `LICENSE-agent-browser`.
- **I still don't care about cookies**: GPL-3.0, https://github.com/OhMyGuus/I-Still-Dont-Care-About-Cookies. web-mcp
  downloads the pinned v1.1.9 zip at runtime (sha256-checked) and loads it into its browser window; not vendored.

## diagrams

The diagrams plugin ships files of the npm packages that `plugins/shared/diagrams/package.json` lists: mermaid, marked,
web-tree-sitter, five tree-sitter grammars, libavoid-js, bpmn-js, bpmn-moddle and bpmn-auto-layout, with moddle,
moddle-xml, min-dash and saxen, which the last two import. The build copies them from `node_modules` into the plugin's
`lib/`; only the import lines of the six ES modules of the BPMN layout are changed. The license texts are in the plugin's
`lib/package-licences.txt` and, for the packages inside mermaid's and bpmn-js's files and for bpmn-auto-layout, in
`licences.txt`. Two licenses to know:

- **bpmn-js**: pictures drawn with it must keep its bpmn.io mark.
- **libavoid-js**: LGPL-2.1-or-later. It ships unchanged as two files of its own, `lib/libavoid.mjs` and
  `lib/libavoid.wasm`, which can be replaced by another build. Source: https://github.com/Aksem/libavoid-js
  (`lib/package-licences.txt` has the address of the exact version).

## agent-review

The self-audit lines in `plugins/default/rules.md` and the review steps in review-code and design-feature are adapted from
the method of [captivus/agent-review](https://github.com/captivus/agent-review) (MIT License, Copyright (c) 2026 Corey
Gallon).

## Plugins from other marketplaces

skill-creator, which the installer offers, isn't listed here: it installs from Anthropic's `claude-plugins-official`
marketplace under its own upstream license.
