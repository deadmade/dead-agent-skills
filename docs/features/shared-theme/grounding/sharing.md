# Grounding: how one theme could reach four consumers

Question: one theme (colours, fonts, a few spacing values, light and dark) for (a) the flows page scripts, (b) the bpmn
scripts, (c) http-runner's login page, (d) maybe the installer's terminal UI. Where does the source live and how does
each consumer get it?

Tags: **[V]** read in code or docs, **[I]** inferred (not run), **[R]** I ran a read-only command (`ls`, `rg`, `git
ls-files`) on the checkout or on the installed npm packages in `~/.cache/dead-agent-skills/`. I built nothing and ran
no test. Context7 was over quota, so the bpmn-js and khroma facts come from the installed packages, not from docs.
Paths are repo-relative.

## 1. Answer first

|     | Consumer                                           | What it has today                                                                   | Can it import another folder at run time?                                          | Realistic route to one theme                                             |
| --- | -------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| a   | flows page scripts (`render.mjs`, `gate-page.mjs`) | two different palettes in one folder                                                | only files inside flows; `gate-page.mjs` must stay free of npm and `child_process` | a file inside `plugins/flows/skills/diagrams/scripts/`                   |
| b   | bpmn scripts                                       | five pastel fills baked into each `.bpmn`; white picture page; library default font | only files inside its own plugin; `convert.mjs` and `arrows.mjs` import nothing    | a file inside the bpmn skill, or a theme passed in as an argument        |
| c   | http-runner login page                             | a third palette (oklch) in a Rust raw string                                        | at compile time any file in the checkout, but no crate does it today               | a generated CSS file next to the crate, joined in the existing `format!` |
| d   | installer terminal UI                              | no hex at all: Node `styleText` colour names                                        | cannot import `plugins/` (not packed); can read `.claude-plugin/` or `assets/`     | a role to ANSI-name map, or leave it out                                 |

Four findings carry the rest:

1. **Plugins do not share files at run time.** Every script finds its own plugin by `import.meta`, the rules tell agents
   never to guess a sibling's cache path, and the one earlier attempt at sharing (an installer copy, ADR 0015) was
   dropped. The repo's answer so far is containment (packs inside flows) or copy-paste. A shared theme therefore has to
   be **written into each consumer's own folder**, by hand, by a generator, or by the build. (Section 3.)
2. **The build cannot copy across plugins today**, and the built tree is no use to Rust, the installer or source-tree
   tests (it is gitignored on `main`). A build-time copy would serve only (a) and (b) in the shipped package. (Section 4.)
3. **There is a precedent for "one source, generated files, a check that fails on drift"**: `scripts/flows-uses.mjs` and
   `check-repo.mjs`. There is no precedent for identical checked-in copies kept equal by a test, and the one place two
   plugins copy code (`findNpm`, `cacheDir`) has no check at all. (Section 6.)
4. **The open diagrams run plans a `theme.mjs` inside a new diagrams plugin, for pictures only.** It overlaps with a
   repo-wide theme but cannot reach flows' page scripts, and its R6 ("gates look as before") forbids restyling the pages.
   (Section 7.)

## 2. The five looks that exist today

| Consumer                    | Where                                                                                                                                                                          | Form                                                                                                                                             | Dark                                                                                               | Spacing and shape tokens                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| a1 flows document page      | `plugins/flows/skills/diagrams/scripts/render.mjs:17-47` `THEME` [V]                                                                                                           | JS object, hex: `bg #fbfaf7`, `text #1c1b19`, link, add, mod, del, move (`:22-33`); fonts `:18-21`                                               | `THEME.dark` `:34-45`, applied by `@media (prefers-color-scheme: dark)` (`:282-284`) [V]           | none; `mermaid.fontSize` `:46`                                                                 |
| a1 Mermaid inside that page | `render.mjs:365-378` `mermaidConfig`, `:387-392` `mermaid.initialize({ theme: 'base', themeVariables })` [V]                                                                   | derived from `THEME`                                                                                                                             | picked once at load by `matchMedia` (`:386`, comment `:381`) [V]                                   | none                                                                                           |
| a2 gate page                | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:521-539` `CSS`, inlined at `:1222` [V]                                                                                    | CSS custom properties, hex: `--bg #f6f6f4`, `--node`, `--line`, `--strong`, `--text`, `--body`, `--dim`, `--faint`, `--accent`, `--ok`, `--risk` | `@media (prefers-color-scheme: dark)` `:535-541` [V]                                               | `--pad`, `--cg`, `--sec`, `--gut` `:530-533` [V]                                               |
| b bpmn                      | `plugins/default/skills/bpmn/scripts/convert.mjs:24-31` `COLOURS` (blue, orange, green, purple, red: `fill` and `stroke`) [V]; page `background:#fff` at `picture.mjs:133` [V] | hex pairs, semantic (departments take them in turn, `convert.mjs:31`)                                                                            | none. The fills are written into the `.bpmn` as `bioc:fill` and `color:*` (`draw.mjs:187-193`) [V] | none; font is bpmn-js's `Arial, sans-serif` [R: `bpmn-js@18.33.1 lib/draw/TextRenderer.js:40`] |
| c login page                | `tools/http-runner/src/login_page.rs:515-551` `const STYLE` [V]                                                                                                                | CSS in a Rust raw string, **oklch**: `--color-paper oklch(98.6% 0.005 250)` and so on (`:520-522`)                                               | `@media (prefers-color-scheme: dark)` `:524-527` [V]                                               | `--radius: 6px; --dur: 120ms; --font-body; --font-mono` `:523` [V]                             |
| d installer                 | `tools/installer/ui/view.ts:41` `paint = styleText`; `COLORS` role map `:175-182`; `frame()` default `'magenta'` `:49` [V]                                                     | Node named colours (`'cyan'`, `'red'`), never hex                                                                                                | none: the terminal's own palette decides                                                           | none                                                                                           |

What this means for a shared source:

- The **token names differ** per consumer: `--bg/--panel/--text/--muted/--line/--link/--add/--mod/--del/--move`
  (`render.mjs:23-32`), `--bg/--node/--line/--strong/--text/--body/--dim/--faint/--accent/--ok/--risk`
  (`gate-page.mjs:524-526`), `--color-paper/-panel/-ink/-muted/-rule/-error/-accent/-accent-deep/-accent-ink`
  (`login_page.rs:520-522`). The sharing mechanism is the easy half; a **role vocabulary** that all of them map to is the
  design work. [V, from the three listings]
- **Hex is the safe canonical format.** Mermaid's base theme derives colours with khroma, and khroma 2.1.0 parses only
  hex, hsl, rgb and keywords [R: `khroma/dist/color/` holds `hex.js hsl.js rgb.js keyword.js`; `mermaid@12.4.1` lists
  `khroma` at `package.json:71`]. oklch from the login page would need converting for Mermaid. [I that Mermaid's
  derived-colour math is what would choke]
- **BPMN dark is not a theme swap.** Colours live inside the saved `.bpmn` (`draw.mjs:187-193`), and tests pin the hex
  values (`convert.test.mjs:180,329-339`, `draw.test.mjs:131`) [V]. bpmn-js does have `bpmnRenderer.defaultFillColor /
defaultStrokeColor / defaultLabelColor` and `textRenderer.defaultStyle.fontFamily` [R: `BpmnRenderer.js:88-90,124-126,
2329`, `TextRenderer.js:40,163`], and `picture.mjs:135` builds the viewer with only `{ container }` [V]. An explicit
  `bioc:fill` on a shape very likely wins over a default [I: `getFillColor(element, defaultFillColor, attrs.fill)`,
  `BpmnRenderer.js:481-486`], so a dark BPMN picture needs its own pair per department colour.

## 3. Can a plugin read another plugin's files at run time?

Short answer: no, not in any way the repo relies on. [V + I]

| Claim                                                                                                                                                                                                                                                    | Evidence                                                                                                                                                                                                                             | Tag                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| Scripts find their own plugin from `import.meta`, never from an env variable                                                                                                                                                                             | `bpmn/scripts/draw.mjs:27` (`SKILL = join(import.meta.dirname, '..')`), `default/hooks/rules.mjs:3` (`new URL('../rules.md', import.meta.url)`), `diagrams/scripts/check.mjs:13` (`../../../scripts/glance.mjs`, still inside flows) | V                             |
| Lint forbids the harness's own path variables and config folders in `plugins/`                                                                                                                                                                           | `tools/harness-compiler/src/lint.ts:20` (`CLAUDE_PLUGIN_ROOT`), `:25` (`~/.claude`), `:27` (`CLAUDE_CONFIG_DIR`)                                                                                                                     | V                             |
| Agents are told never to guess a sibling's cache path                                                                                                                                                                                                    | `plugins/flows/steps/run-rules.toml:63-65`; `plugins/flows/references/resource-index.md:3-5`                                                                                                                                         | V                             |
| The one permitted lookup is the agent's, "using Claude's plugin metadata ... do not assume cache depth or select an arbitrary version"                                                                                                                   | `tools/harness-compiler/src/templates/hosts/claude-code.md:8-10`. The installer does the same from outside: `tools/installer/install.ts:193` with `core/plugins.ts:68-73` reading `installed_plugins.json`                           | V                             |
| `<flow-root>` is "the flows plugin folder: two levels above this SKILL.md", resolved by the agent, not by the compiler                                                                                                                                   | `run-rules.toml:23`; bpmn uses `<skill-folder>` the same way (`bpmn/SKILL.md:60-63`)                                                                                                                                                 | V                             |
| Shared content was solved by containment: packs are not plugins, conductors read them by path inside flows                                                                                                                                               | `docs/adr/0015-packs-live-inside-flows.md:3-4`; `run-rules.toml:52-58`                                                                                                                                                               | V                             |
| An installer copy into the plugin data folder was approved, then dropped: `${CLAUDE_PLUGIN_DATA}` is not substituted in files read by path, the copy's source would be the clone at the tag, "nothing would notice a stale copy", it needed staging code | `docs/adr/0015-packs-live-inside-flows.md:8-13`                                                                                                                                                                                      | V                             |
| Claude Code loads only a plugin's root `skills/`, `agents/`, `hooks/hooks.json` (docs read 2026-10-23)                                                                                                                                                   | `docs/adr/0015-packs-live-inside-flows.md:15-16`                                                                                                                                                                                     | V (ADR's reading of the docs) |
| Each plugin installs as its own versioned folder in Claude Code's cache, copied whole, old ones kept 14 days                                                                                                                                             | `docs/adr/0018-plugins-carry-their-binaries.md:50-51`; `tools/installer/core/fixtures/installed_plugins.json:7` (`.../cache/dead-claude-skills/flows/0.6.0`)                                                                         | V                             |
| So a script cannot count on `../<other-plugin>/...` existing at a stable path                                                                                                                                                                            | derived from the two rows above                                                                                                                                                                                                      | I                             |
| Even the diagrams run's own grounding says "plugins can't import from each other, so only its pattern can be copied" (quoting the bpmn run)                                                                                                              | `docs/features/diagrams-in-one-place/grounding/wiring.md:25-28,237-243`                                                                                                                                                              | V                             |

```
source tree (git)            build (build.ts:30)            Claude Code cache on the user's machine
plugins/flows/...     --->   .claude-plugin/flows/...  --->  .../cache/<market>/flows/<ver>/
plugins/default/...   --->   .claude-plugin/dead-skills/ -->  .../cache/<market>/dead-skills/<ver>/
                              each plugin copied alone: no sibling folder beside it
```

**Who depends on whom** (`plugins/catalog.json`) [V]:

| Plugin                                          | Line               | Dependencies          | Folder class (`AGENTS.md:38-39`)       |
| ----------------------------------------------- | ------------------ | --------------------- | -------------------------------------- |
| dead-skills (the bundle)                        | `:3-7`             | web-mcp               | `default/`, on every machine           |
| flows                                           | `:9-13`            | dead-skills, web-mcp  | `flows/`, opt-in (`GLOSSARY.md:55-56`) |
| web-mcp                                         | `:33-37`           | none, `resources: []` | `shared/`, "pulled in by others"       |
| shop                                            | `:39-43`           | web-mcp               | opt-in                                 |
| http-runner                                     | `:51-55`           | none                  | opt-in                                 |
| rust-skills, csharp-skills, postgres, mcp-azure | `:15-31`, `:45-49` | none                  | opt-in                                 |

flows' edges are generated from the conductors' `uses:` (`scripts/flows-uses.mjs:228-232` `expectedDeps`; drift fails
check-repo, `scripts/check-repo.mjs:103-107`) [V]. The compiler rejects a dependency cycle (`load.ts:48-61`) [V].

**What the installer guarantees** [V unless marked]:

- Bundle ids are `dead-skills` plus whatever its built manifest lists as dependencies (`core/plugins.ts:44-47`); every
  other marketplace plugin is an opt-in the user picks (`:49-52`). A pinned test says the bundle is exactly
  `[dead-skills, web-mcp]` (`core/plugins.test.ts:40-42`) and pins the opt-in list (`:28-38`), so a new plugin changes one
  of them.
- It installs each selected id with `claude plugin install <id> --scope user` and prunes unused dependencies
  (`steps/plugins.ts:81-82,98-99`). Dependencies come in through Claude Code's own resolution; the fixture marks web-mcp
  `"auto": true` (`core/fixtures/installed_plugins.json:22`). [I that Claude Code does the resolving]
- The guarantee is **presence of the plugin, not a path and not a version.** Built manifests list dependencies as bare
  names (`claude-code.ts:38-41`) with no version range, and plugins update one by one through marketplace auto-update
  (`docs/adr/0018-plugins-carry-their-binaries.md:10-12`). [V for names only; I for skew between a consumer and a
  separately installed theme plugin]

## 4. What the build does with plugin resources

`tools/harness-compiler/src/emit/build.ts`, per plugin, per target [V]:

| Line            | Step                                                                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `:30`           | `copy(join(dir, resource), join(dest, resource), dir)` for each catalog `resources` entry                                                                            |
| `:31-32`        | also `LICENSE`, `NOTICE`, `UPSTREAM`, `COPYING`, `THIRD_PARTY*` files at the plugin root                                                                             |
| `:34-35`        | a hook script's whole folder, so it ships with its sibling modules                                                                                                   |
| `:36`           | removes the neutral hooks file from the output                                                                                                                       |
| `:37`           | `target.emit` writes `hooks/hooks.json`, `.mcp.json` and `.claude-plugin/plugin.json` (`targets/claude-code.ts:91-103`)                                              |
| `:38-43`        | **flows only**: `composeFlows` writes conductor SKILL.md files, with every `[step: x]` replaced by that step's text; skill hooks rendered (`targets/hooks.ts:45-74`) |
| `:44-48`        | every shipped `.md` goes through `transformMarkdown` (`${PLUGIN_ROOT}` becomes `${CLAUDE_PLUGIN_ROOT}`, `transforms/text.ts:5-10`, plus vendored-text rules)         |
| `:56`, `:58-65` | marketplace file; CRLF normalised to LF in text files                                                                                                                |

- **Nothing copies a file from one plugin into another.** The copy source is always `join(dir, resource)` inside the
  plugin. The catalog schema enforces it: `relativePath` rejects `..`, `\`, `:`, empty and `.` segments
  (`schema/check.ts:25-36`), `source` and `resources` use it (`schema/catalog.ts:19-20`), unknown fields are refused
  (`:11`), and a test pins that (`test/schema.test.ts:7-18`). [V]
- **Closest existing "one source, many copies at build time" is the flows compose pass**: a step is written once in
  `plugins/flows/steps/<name>.toml` and copied word for word into every conductor that names it (ADR 0011,
  `docs/adr/0011-conductors-composed-from-flow-steps.md:1-11`; `compose.ts:173`), and `checkBuilt` fails the build
  on a path that does not resolve in the built tree (`compose.ts:348-381`). It is flows-only (`build.ts:38`) and covers
  prose, not assets. [V]
- **Where a new step would go**: after `build.ts:30`, with a new catalog field (or a convention) and schema, `model.ts`
  `CatalogEntry` and `test/schema.test.ts` changes. The build already tolerates generated files in `dest`
  (`:36-48`). [I]
- **Limits of any build-time route** [V]: the built tree is gitignored on `main` and only the `release` branch commits it
  (`docs/adr/0010-release-only-distributions.md:14-16`; `AGENTS.md:58`), source-tree tests run on `plugins/**` as
  written (`scripts/test.mjs:11`), Rust crates build from the checkout (`.github/workflows/crates-build.yml:44-46,62`),
  and the installer is compiled from `tools/installer/**/*.ts` (`tsconfig.json:12`). So **a build-time copy reaches (a)
  and (b) only in the shipped package, and (a)/(b)'s own source-tree tests would not see it.**
- Generated-in-build precedent for non-Markdown: manifests, `.mcp.json`, hooks (`claude-code.ts:96-102`). Release-time
  placement precedent: `scripts/place-binaries.mjs:15-34` writes binaries into `.claude-plugin/<plugin>/libexec/`, after
  the build, so "a local build has no binaries" (`docs/adr/0018-plugins-carry-their-binaries.md:26-27,56-57`). A theme
  must exist in a local build, so that route is not a model. [V]

## 5. Rust: how crates embed assets

- Workspace: `Cargo.toml:1-7` members `tools/web/web-mcp`, `tools/ado-mcp`, `tools/http-runner`, `tools/web/browser-core`;
  `publish = false` (`:15`). [V]
- **No `build.rs` exists** [R: `find tools -name build.rs` found none]. **No non-test `include_str!`/`include_bytes!`
  exists** [R: every hit is under `tests/fixtures`, e.g. `tools/ado-mcp/src/pr.rs:1230`,
  `tools/web/web-mcp/src/rows.rs:394-396`]. No source or manifest reaches outside its crate with `../../../` [R: `rg`
  found none]. So every asset is crate-local and test-only. [V]
- The login page's CSS is an inline `const STYLE: &str = r"..."` (`login_page.rs:515-551`), joined by
  `format!("...<style>{STYLE}</style>...")` (`:478`), served with `Content-Security-Policy: default-src 'none';
style-src 'unsafe-inline'; ...` (`:25`, header at `:378`). Inline style is allowed; nothing external may load, so the
  theme must be **inlined**, never linked. No test inspects `STYLE` [R: `rg STYLE tools/http-runner`]. A raw string cannot
  hold a `"`, which a font list such as `"Segoe UI"` would add. [V]
- Could a crate include a file from `plugins/` or a shared folder? **Yes at compile time** [I, standard `include_str!`
  semantics; not run]: `include_str!("../../../plugins/<x>/theme.css")` from `tools/http-runner/src/login_page.rs` lands
  in the checkout root. Release binaries build from a full checkout of the tag (`crates-build.yml:44-46`, then
  `cargo build --release --locked -p http-runner` at `:62`), and Nix does not build the crates (`flake.nix:101` only
  provides the toolchain). [V for the workflow, I for the include]
- What must be added for a shared path [V]: both Rust workflows start only on `tools/web/**`, `tools/ado-mcp/**`,
  `tools/http-runner/**`, root Cargo files, `scripts/test.mjs` and themselves (`crates.yml:7-15,18-26`;
  `crates-build.yml:7-15`). A theme file elsewhere would change the binary without starting either; `docs/components/ci.md:14-15`
  says a crate in a new folder needs its path in all three lists. Neither workflow is a required check.
- Three ways for (c) to get theme text:
  1. `include_str!` of a generated file **inside the crate** (`tools/http-runner/src/theme.css`): no path-filter change, the
     generated file is a normal tracked file. (Preferred.)
  2. `include_str!` straight from the shared source: shorter, needs the path filters.
  3. A new `build.rs` that reads the source and writes to `OUT_DIR`: new pattern for the repo, runs on every build, needs
     the source path in the crate's `rerun-if-changed`.

## 6. What the repository checks say about shared, duplicated and generated files

| Pattern                                 | Where                                                                                                                                                                                                                  | What it enforces                                                                                                                          | Tag   |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| Generated tracked files + drift failure | `check-repo.mjs:103-111` (flows dependencies in `catalog.json` and `plugin.json`, and the README uses tree); regenerate with `node scripts/flows-uses.mjs` (`:103`, writer `flows-uses.mjs:210-225`, entry `:252-261`) | fails `test (ubuntu-latest)`, which is a required check (`docs/components/ci.md:8-9,24`)                                                  | V     |
| The formatter trap on generated files   | `docs/solutions/flows-uses-rewrites-catalog-json-with-every-array-split.md:1-12`; `toJson` imitates prettier at `flows-uses.mjs:203-208`; `scripts/flows-uses.test.mjs:135-141` proves a rerun is byte-identical       | `treefmt.toml:33-45` runs prettier on `*.js *.mjs *.ts *.json *.md *.yaml *.yml` only: no `*.css`. `.claude-plugin/**` is excluded (`:5`) | V     |
| Two values that must be equal, one test | `plugins/flows/skills/diagrams/tests/render.test.mjs:513-518` (page's Mermaid pin equals `package.json`'s)                                                                                                             | the closest thing to "copies match"; the run above plans to delete it (`plan.md:27`)                                                      | V     |
| A script prints a file byte for byte    | `plugins/default/hooks/rules.test.mjs:16`; a second case runs it from a copy in a temp folder (`:17-26`), proving it needs nothing outside its folder                                                                  | self-containment test                                                                                                                     | V     |
| Docs match folders                      | `scripts/repo-facts.test.mjs:9-19` (run-rules names exactly the packs that exist)                                                                                                                                      |                                                                                                                                           | V     |
| One manifest, several readers           | `tools/installer/assets/tools.json`, read by the installer, `scripts/place-binaries.mjs:7-8` and the sync (`GLOSSARY.md:83-86`)                                                                                        | readers live in the same repo and import it by relative path; none ships to a plugin                                                      | V     |
| Layout guard                            | `scripts/test.mjs:37-43`, run from `check-repo.mjs:66-81`                                                                                                                                                              | a tracked test file that no suite runs fails; suites glob `{scripts,tools}/**/*.test.{ts,mjs}` and `plugins/**/*.test.mjs` (`:11`)        | V     |
| Neutrality lint                         | `harness-compiler lint` (`lint.ts:52-82`) over all text under `plugins/` (`:36`, includes `css json mjs`)                                                                                                              | no harness names; says nothing about duplicates                                                                                           | V     |
| Skill self-containment                  | `diagrams/tests/check.test.mjs:188-200` copies `scripts/` to a temp folder and hand-copies the one outside module (`glance.mjs`)                                                                                       | a theme file under `scripts/` is copied automatically; one elsewhere needs the same hand-copy                                             | V     |
| gate page stays dependency-free         | `diagrams/tests/gate-page.test.mjs:429-455` walks `gate-page.mjs`'s relative imports; fails on a bare package, `node:child_process`, or a loaded file named `check                                                     | render                                                                                                                                    | parse | outline.mjs` | a pure, import-free `theme.mjs` in the same folder passes; a path that leaves flows would be followed and fail at runtime in the built tree | V   |

**Unsynchronised copy that exists today**: `findNpm` and the cache-folder helper are pasted into
`bpmn/scripts/draw.mjs:38-55` and `diagrams/scripts/check.mjs:113-155`. [R: `rg findNpm` finds the definitions and only a
fake in `check.test.mjs:210`.] No test keeps them equal. The diagrams run exists partly to remove this
(`docs/features/diagrams-in-one-place/grounding/wiring.md:25-28`). So **there is no pattern here of "one source, byte
copies, a test that they match"**; the nearest are the flows-uses drift check and the Mermaid pin test.

Other repo-side facts a new shared file runs into [V]:

- The commit hook runs check-repo only for changes under `plugins/`, `tools/`, `scripts/`, `.github/workflows/`,
  `package*.json`, `Cargo.*`, `treefmt.toml` (`flake.nix:85`). A source under a new top-level folder would not trigger it.
- The installer package test greps the packed file list (`.github/workflows/test.yml:46-54`); a file the installer must
  read at run time would get a line there.
- `package.json:19-24` ships `tools/installer/**/*.js`, `tools/installer/assets/` and `.claude-plugin/`, not `plugins/`.
  `install.ts:86` reads `PKG/.claude-plugin/marketplace.json` at run time, so built plugin files are reachable by the
  installer, and so is anything in `assets/` (`core/tools.ts` reads `assets/tools.json` the same way, `docs/components/installer.md:22-23`).
- Installer tests pin ANSI: `tools/installer/ui/view.test.ts:118` expects `\x1b[32m+ mcp-azure`. Hex or truecolour would
  break it; role-to-name mapping would not.
- `AGENTS.md:44-45`: Rust dependency versions only in the root `Cargo.toml`, "no check enforces it". Same style of
  convention would be needed for "do not hand-edit generated theme files" (compare `AGENTS.md:58`).

## 7. The open run `docs/features/diagrams-in-one-place/`

State [V]: untracked in git (session-start status), `phase: grill` (`flow.md:3-4`), both gate lines empty
(`flow.md:24-25`), plan's Decisions section empty (`plan.md:113-114`). Nothing is approved. The shared-theme run is at
`phase: ground` with an empty body (`docs/features/shared-theme/flow.md:2-3,9-11`).

**Everything it says about a theme** [V]:

| Where                   | Text                                                                                                                                                   | Meaning                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `spec.md:19` G3         | "one shared look, checked and looked at before it is handed over"                                                                                      | goal                                                                                         |
| `spec.md:45` R3         | BPMN redraw has the same boxes, labels, arrows; "the look may change, R7"                                                                              | BPMN may be restyled                                                                         |
| `spec.md:64-66` R7 (P1) | BPMN and Mermaid pictures side by side "use the same fonts, colours and line weights"                                                                  | **the only theme requirement**; no light or dark wording, no spacing                         |
| `spec.md:56-58` R6      | gates "look and behave as before", same content and diagrams                                                                                           | constrains page chrome                                                                       |
| `spec.md:27` non-goal   | changing what the gate page shows or the forms it reads                                                                                                | content, not colours, but R6 says "look"                                                     |
| `plan.md:5-8`           | one `lib/` for "the package install, the browser and the look"                                                                                         |                                                                                              |
| `plan.md:44`            | flow-graph box "diagrams lib / install, browser, look"                                                                                                 |                                                                                              |
| `plan.md:69`            | `+ plugins/shared/diagrams/lib/theme.mjs  the one look`                                                                                                | the file                                                                                     |
| `plan.md:103`           | `lib/browser.mjs uses lib/theme.mjs`                                                                                                                   | **the only importer** is the browser module                                                  |
| `plan.md:110`           | seam: "The look: resolved in `diagrams/lib/theme.mjs`; never seen by the drawing scripts' callers, flows' pages included (they get finished pictures)" | flows never imports it                                                                       |
| `plan.md:111`, `:85-87` | flows' `render.mjs` "reads a folder of pictures", Mermaid and marked no longer from a CDN                                                              | the in-browser Mermaid draw goes (`:19`), and with it `mermaidConfig` (`render.mjs:365-378`) |
| `flow.md:4`             | grill topics "shared look, dark pictures"                                                                                                              | **open**                                                                                     |
| `flow.md:67-68`         | option B (new `diagrams` plugin, "one shared install, browser and theme module") picked, "lgtm"                                                        |                                                                                              |

**Overlap**

- R7 is a subset of a repo-wide theme: it needs the diagram roles (node fill and stroke, edge, text, font, line weight)
  and the BPMN department palette. `lib/theme.mjs` is where that subset would first exist, so it is a natural seed, with one
  importer (`plan.md:103`) that is cheap to rewire.
- Both runs edit the same files: `render.mjs` (`plan.md:86`; theme tokens `:17-47`), `picture.mjs` (becomes
  `lib/browser.mjs`, `plan.md:80`; `#fff` at `:133`), `convert.mjs` (moves, `plan.md:77`; colours `:24-31`),
  `plugins/catalog.json`, `AGENTS.md`, `docs/components/`.

**Conflicts and traps**

1. **Plugin boundary.** The theme lives inside `plugins/shared/diagrams/` (`plan.md:69`) but (a) is the page scripts the
   plan leaves in flows (`plan.md:7-8,85-87`). Flows cannot import from it (Section 3). So for (a) a repo-wide theme
   needs its own copy in flows, and after the diagrams run the page would still hold a second palette (`render.mjs:17-47`,
   `gate-page.mjs:524-539`) beside pictures drawn from `theme.mjs`. [I from the two V facts]
2. **R6 versus restyling.** Applying a new theme to the gate and document pages changes how they look; R6 (`spec.md:56`)
   says they look as before. One of them has to give: amend R6, or land the page restyle after the diagrams run. [V text,
   I conclusion]
3. **Dark pictures.** Today the page picks the Mermaid scheme once at load (`render.mjs:386` region) and the page itself
   follows `prefers-color-scheme` (`render.mjs:284`, `gate-page.mjs:535`). Pre-drawn SVG and PNG (`plan.md:18-19`) are fixed
   pictures, so a dark page would show light pictures unless they are drawn twice or an SVG carries its own media query.
   `flow.md:4` lists this as undecided. [I]
4. **Colour format.** The plan's Mermaid drawing goes through the same khroma-limited theme variables (Section 2), so
   `theme.mjs` must hold hex or rgb, not the login page's oklch. [R + I]
5. **Stale paths.** The gate page checks that every wiring, files and task path exists (`docs/components/flows.md:143-146`).
   If the diagrams run lands first, a shared-theme plan that names `plugins/default/skills/bpmn/scripts/convert.mjs` or
   `.../picture.mjs` names files that no longer exist (`plan.md:74-80`); if the theme lands first, the diagrams plan's
   own `render.mjs:17-47` and `picture.mjs:133` lines need a refresh. [V rule, I consequence]
6. **No tests on look today** for the flows pages and the login page [R: no hex or `THEME` assertions in
   `diagrams/tests/*`; none on `STYLE`], but bpmn tests pin hex (Section 2). A BPMN restyle edits tests.

**Order, three options** [I, judgement]

| Option                                                                                                                                 | Effect                      | Cost                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| Theme design first, diagrams plan edited so `theme.mjs` is derived from the shared source (`plan.md:69,103,110` change by a line each) | one look, once              | delays diagrams' Gate 1; R6 must be amended if pages are included                   |
| Diagrams first, with `theme.mjs` hand-written for R7 only; shared-theme later swaps its body for generated output                      | no coupling, no R6 conflict | BPMN and Mermaid look changes twice; the shared run's plan must use post-move paths |
| Both in one run                                                                                                                        |                             | the diagrams spec is already large (R1-R10) and is waiting at grill; not advised    |

## 8. Candidate homes

Legend for the cells: **ready** = works without new machinery, **adds** = new code or config, **no** = cannot.

### Candidate 1: one data file, generated per-consumer files, drift check (follows `flows-uses`)

- **Source:** a neutral file, for example `tools/theme/theme.json` (roles, light and dark hex, fonts, a few spacing
  values, optional per-consumer sections such as the terminal's ANSI names). Under `tools/` so the commit hook sees it
  (`flake.nix:85`) and it is not a plugin, so it needs no catalog entry and ships to nobody.
- **Generator:** `scripts/theme.mjs` (same shape as `flows-uses.mjs`: pure functions, a CLI that rewrites, tests), called
  from `check-repo.mjs` the way `:103-111` calls flows-uses.

| Consumer      | How it gets it                                                                                                                                                                                                                                                                                  | Must be added                                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| a flows       | generated module `plugins/flows/skills/diagrams/scripts/theme.generated.mjs` exporting tokens and CSS text; `render.mjs` `THEME` (`:17-47`) and `gate-page.mjs` `CSS` head (`:522-540`) import it                                                                                               | the import must stay pure (`gate-page.test.mjs:429-455`); both files' token names get mapped to roles                                |
| b bpmn        | generated module in the bpmn skill (or in the diagrams plugin's `lib/` once that exists): palette for `convert.mjs:24-31`, page style for `picture.mjs:133`, optional `bpmnRenderer`/`textRenderer` config at `:135`; `convert.mjs` keeps no imports if the palette is passed in as an argument | bpmn tests that pin hex (`convert.test.mjs:329-339`) are regenerated; dark BPMN is a separate decision                               |
| c http-runner | generated `tools/http-runner/src/theme.css` joined in `shell()` (`login_page.rs:478`) next to `STYLE`                                                                                                                                                                                           | login page moves from oklch to hex or the generator converts; no crates-workflow change because the generated file sits in the crate |
| d installer   | generated `tools/installer/ui/theme.ts` with role to `styleText` name; `view.ts:175-182,49` read it                                                                                                                                                                                             | `view.test.ts:118` stays valid only if the mapping keeps `green`; hex does not apply                                                 |

- **Breaks or adds:** a generator and tests; a drift check in `check-repo.mjs`; an `AGENTS.md` line "do not edit generated
  theme files"; the formatter trap (emit prettier-stable `.mjs`/`.ts`, or `.css` which treefmt does not touch, or add the
  files to `treefmt.toml` `excludes`); a layout entry in `AGENTS.md:14-34` and a `docs/components/` page.
- **Fit:** reaches all four consumers, keeps every plugin self-contained and every source-tree test working, uses an
  existing pattern. Weak spot: generated files are committed in four places; the role vocabulary still has to be designed.

### Candidate 2: the diagrams plan's `plugins/shared/diagrams/lib/theme.mjs` becomes the source

| Consumer      | How                                                                                                                 | Must be added                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a flows       | **no** direct import (plan.md:110 says so); gets pictures only, or a copy                                           | a generated copy into flows with a drift check, i.e. Candidate 1 again with the source inside diagrams                                                   |
| b bpmn        | **ready**: bpmn moves into the same plugin (`plan.md:74-80`), `lib/browser.mjs` imports `theme.mjs` (`plan.md:103`) | the BPMN palette lives in `convert.mjs`, which has no imports (`convert.mjs`, `arrows.mjs` [R]); pass colours in as an argument                          |
| c http-runner | **no** import across languages                                                                                      | a generated CSS file under `tools/http-runner/src/` plus a check, or `include_str!` of a generated file in the diagrams plugin plus a `crates*.yml` path |
| d installer   | **no** (`plugins/` is not packed, `package.json:19-24`)                                                             | skip, or a generated map                                                                                                                                 |

- **Breaks or adds:** nothing new for pictures; the repo-wide goal needs the generator anyway. Couples the theme to an
  unapproved plan and to the dependency chain `dead-skills -> diagrams` (`plan.md:25,34`).
- **Fit:** good as the first step, poor as the repo-wide home, because three of four consumers sit outside the plugin.

### Candidate 3: build-time injection by the harness compiler

- **Source:** `plugins/shared/theme/` or a repo folder; a new catalog field (for example `shared`) says which plugins get
  which file; `build.ts` copies it after `:30`.

| Consumer        | How                                                                 | Must be added                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| a flows, b bpmn | the file appears in the built package; scripts import `./theme.mjs` | the source tree has no such file, so `plugins/**/*.test.mjs` (`test.mjs:11`), the copy-the-skill test (`check.test.mjs:188-200`) and `npm run` from a checkout break unless the file is also committed |
| c               | **no**: Rust builds from the checkout, not from `.claude-plugin/`   | a second route (Candidate 1's)                                                                                                                                                                         |
| d               | **no**                                                              | a second route                                                                                                                                                                                         |

- **Breaks or adds:** `CatalogEntry` (`model.ts`), schema and `test/schema.test.ts:7-18`, a new build step, and a
  rule that `relativePath` (`check.ts:26-36`) rejects today. ADR 0015 already dropped a copy whose staleness "nothing would
  notice" (`:8-13`); here the build regenerates it every time, so it cannot go stale in the package, but the source-tree
  gap remains.
- **Fit:** weakest. Serves two of four consumers, in the shipped package only, and still needs a committed copy for tests.

### Candidate 4: no shared file, per-consumer palettes plus one contract test

- **Source:** none; a reference table in a test (`scripts/theme.test.mjs`) lists the role values, and the test parses the
  four places that hold them: `render.mjs` `THEME`, `gate-page.mjs` `CSS`, `login_page.rs` `STYLE`, `convert.mjs`
  `COLOURS`, and asserts they match.
- **Consumers:** (a) (b) (c) keep editing their own file; (d) is outside. The pattern is `render.test.mjs:513-518`.
- **Breaks or adds:** a parser for JS objects, a CSS block inside a JS template literal, and a Rust raw string; the colour
  formats must first be made comparable (hex versus oklch). Detects drift, does not remove the copies.
- **Fit:** cheapest and keeps plugins fully independent; the user's request ("one theme which everything uses") is only
  half met, since changing the theme still means editing four files.

**Reading of the evidence** [I]: Candidate 1 is the only one that reaches all four consumers without breaking plugin
self-containment or source-tree tests, and it rests on a pattern the repo already enforces. Candidate 2's file is the
right seed for the diagram roles and can become one of Candidate 1's generated outputs with a one-line change to
`plan.md:69`. Candidate 3 should not be chosen on its own. Candidate 4 is the fallback if the user wants no generator.
For (d), nothing in the code supports a hex theme: the terminal owns light and dark, `styleText` already honours
`NO_COLOR` and pipes (`view.ts:40`), and a role-to-name map is the most it can take.

## 9. Not verified

- Claude Code's behaviour: whether a plugin's cache folder can see siblings, whether a files-only plugin (no skills, hooks
  or MCP) validates, and whether skill Markdown gets `${CLAUDE_PLUGIN_ROOT}` expanded (the diagrams grounding calls it
  untested, `wiring.md:405-409`). I read the repo's text about them, not the product.
- That `include_str!` of a path outside the crate rebuilds correctly in this workspace on Windows and Linux; standard
  behaviour, not run.
- Whether an explicit `bioc:fill` beats a `defaultFillColor` in the bpmn-js version we pin; I read the renderer source
  but ran no drawing.
- Whether Mermaid's base theme feeds `themeVariables` through khroma for every derived colour (khroma's formats are read,
  the derivation is inferred).
- I did not build, run `npm test`, run Rust tests, or open any page. `docs/features/diagrams-in-one-place/grounding/` was
  read for context only and not relied on where I could read the code myself.
