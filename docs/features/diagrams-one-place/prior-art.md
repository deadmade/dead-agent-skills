# Prior art: one shared home for diagram drawing

Source check 2026-12-23: 27 sourced claims, 24 confirmed, 3 not supported (fixed below), 0 couldn't open.

Gaps: (1) The VS Code Mermaid extension's build config could not be read (guessed paths 404; only its repo listing opened), so it is not used as a comparable. (2) No Claude Code plugin that commits a bundle was found (search timed out twice). (3) Mermaid docs fetched are v13; this repo is on 12.4.1, so v13 statements are marked. (4) Dependabot's handling of npm workspaces was not verified. (5) Codex docs fetched say nothing about installing a plugin's npm dependencies. (6) No jsdom maintainer note was found; pitfalls come from user issues.

## Constraints from official docs

- Claude Code installs a plugin's npm dependencies itself when it copies the plugin into its cache, but only if the plugin root has `package.json` plus `package-lock.json` (v2/3), `npm-shrinkwrap.json` or `bun.lock`. Registry packages only; no workspace, git or folder deps; no lifecycle scripts; no `overrides`; 60 s timeout; cannot be turned off. [loading.md, "Node.js package dependencies"](https://code.claude.com/docs/en/plugins/loading.md#node-js-package-dependencies)
- A git-marketplace plugin is copied to `cache/<marketplace>/<plugin>/<version>/`. Files outside the plugin dir are not copied, so `../shared` fails. [loading.md, "In-place and copied plugins"](https://code.claude.com/docs/en/plugins/loading.md#in-place-and-copied-plugins)
- Symlinks to other plugins in the same marketplace are copied as content; links leaving the marketplace are skipped. [host-marketplace.md, "Share files within a marketplace with symlinks"](https://code.claude.com/docs/en/plugins/host-marketplace.md#share-files-within-a-marketplace-with-symlinks)
- `${CLAUDE_PLUGIN_DATA}` survives updates and suits `node_modules`; the docs show a SessionStart hook that diffs `package.json` and runs `npm install` there. [components.md, "Install dependencies into the data directory"](https://code.claude.com/docs/en/plugins/components.md#install-dependencies-into-the-data-directory)
- Codex: plugins install to `~/.codex/plugins/cache/<marketplace>/<plugin>/<version>/`; hooks get `PLUGIN_ROOT`/`PLUGIN_DATA` and also `CLAUDE_PLUGIN_ROOT`/`CLAUDE_PLUGIN_DATA`; an `npm` source is downloaded without lifecycle scripts. [Codex package docs, "How local marketplaces work", "Bundled MCP servers and lifecycle hooks"](https://developers.openai.com/plugins/build/plugins)
- Dependabot: `directories` takes a list and supports globs and `*`; `directory` does not. [options reference, "directories or directory"](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)
- esbuild: bundling for node breaks on `__dirname`, `import.meta.url`, `fs.readFileSync` and `*.node` modules; `--packages=external` leaves deps on disk. Legal comments default to `eof` when bundling. [getting-started, "Bundling for node"](https://esbuild.github.io/getting-started/#bundling-for-node), [API, "Legal comments"](https://esbuild.github.io/api/#legal-comments)
- Mermaid (v13 docs): self-hosting means copying the whole `dist/` so chunks stay beside the entry. That holds for the ESM entry; the same page offers `dist/mermaid.min.js`, one file with no lazy loading. [usage, "CDN (No Build Step)"](https://mermaid.js.org/config/usage.html#cdn-no-build-step). v13 renders in plain Node without a DOM ([mermaid #6634 comment](https://github.com/mermaid-js/mermaid/issues/6634))
- npm workspaces symlink packages into the root `node_modules`. [npm workspaces, "Defining workspaces"](https://docs.npmjs.com/cli/v11/using-npm/workspaces#defining-workspaces)

## Approaches

**A. Declared deps, host installs from a lockfile in the plugin dir.** Source of truth is `package.json` + lockfile next to the plugin; scripts import from `node_modules`.

- Used by: Claude Code's own plugin loader (above); mermaid-cli lists mermaid as a dependency and resolves its ESM file with `import-meta-resolve` ([package.json](https://raw.githubusercontent.com/mermaid-js/mermaid-cli/master/package.json), [src/index.js, top of file](https://raw.githubusercontent.com/mermaid-js/mermaid-cli/master/src/index.js)).
- Good: no bundler, no stale artifact, Dependabot reads real manifests. Costs: needs a lockfile per plugin dir, so a root workspace lockfile does not satisfy it [inferred]; 60 s limit and no workspace deps [source: loading.md]; does nothing for Codex, Antigravity, opencode [inferred from gap 5]. Bad fit if the deps are huge or a harness skips the install.

**B. Bundle with esbuild; ship the output on the release branch.** Deps stay in `package.json`; a build writes self-contained files; no install at run time.

- Used by: GitHub's TypeScript action template commits `dist/` and fails CI if a rebuild differs ([check-dist.yml](https://raw.githubusercontent.com/actions/typescript-action/main/.github/workflows/check-dist.yml)). Closest match, though it only parses and never commits the bundle: a user's planning issue to bundle mermaid + jsdom for Node with esbuild, output byte-identical on 24 diagrams, `xhr-sync-worker.js` kept beside the bundle, elkjs stubbed by alias, `--legal-comments=linked`, a CycloneDX SBOM ([katra #2533](https://github.com/mstarks01/katra/issues/2533); an issue, not shipped code I read).
- Good: one artifact for all four harnesses [inferred]. Costs: jsdom's `require.resolve("./xhr-sync-worker.js")` gives a bundler warning ([crawlee #2208](https://github.com/apify/crawlee/issues/2208)), and the worker file must sit beside the bundle (katra; the crash itself is measured in [measure.md](grounding/measure.md)) and optional `canvas` must be handled ([netlify-metafy #1](https://github.com/xiaoluoboding/netlify-metafy/issues/1)); web-tree-sitter wants `tree-sitter.wasm` beside the script unless `locateFile` says otherwise ([README](https://github.com/tree-sitter/tree-sitter/blob/master/lib/binding_web/README.md)); stale bundle risk needs a rebuild check; licence notices and an EPL-2.0 dep (elkjs, per katra) need handling.

**C. Install at first use into `${CLAUDE_PLUGIN_DATA}` (a hook or script).** Today's shape, centralised.

- Used by: the Claude docs example above; Codex sets the same variable names [source: Codex docs].
- Good: works where A's limits bite (scripts, native builds) [source: loading.md says to use a hook then]. Cost: a download on the user's machine, which the brief wants to avoid. Bad fit for offline or locked-down networks [inferred].

**D. Browser-side assets from a self-hosted copy.** For pages, copy mermaid's `dist/` and marked beside the HTML (or inline them) instead of a CDN URL.

- Used by: Mermaid's own self-host guidance (above); mermaid-cli loads local `mermaid.esm.mjs` into a headless page instead of a CDN.
- Good: removes the jsDelivr dependency. Costs: size of an HTML with inlined mermaid [inferred]; chunk layout must be kept [source: usage]. Combine with A or B for the files' origin; it is not a full answer.

## Lever worth checking

Mermaid v13 says it renders in Node with no DOM, which would drop jsdom from Approach B [source: [mermaid #6634 comment](https://github.com/mermaid-js/mermaid/issues/6634)]. This repo is on 12.4.1, and bpmn-js still needs its own DOM story [inferred].
