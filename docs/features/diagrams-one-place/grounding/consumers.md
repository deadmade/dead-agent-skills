# Diagrams in one place: who depends on where the two skills live

Labels: **measured** (I ran it or listed it on this machine), **verified** (a file:line says so), **inferred** (my
reasoning from code I read, not run). I changed nothing else in the repository and ran no build and no test.

Paths: D = `plugins/flows/skills/diagrams`, B = `plugins/default/skills/bpmn`, H = `tools/harness-compiler/src`.

## 0. The short answer

- Two skills in two plugins cannot share one `package.json` or one folder by path. Each plugin is copied alone into its
  own cache folder (A, below). So "one place" needs both skills in one plugin: (i), (ii) or (iii). (iv) is only
  today's setup with a check that the two files agree.
- The dependency of flows on dead-skills guarantees that the plugin is installed. On Claude Code only. It does not
  guarantee a path or a version (A.3).
- The hard knot is `glance.mjs`. It stays in flows, because every conductor that takes a plan runs it by
  `<flow-root>/scripts/glance.mjs`. The diagrams scripts import it by a relative path. A move of diagrams out of flows
  must copy it or move it, and moving it breaks the conductors (section 2).
- "Nothing pulled in by the scripts" has two parts today: the `npm ci` calls of `check.mjs` and `draw.mjs`, and the
  CDN constants in `render.mjs`. Nobody in the plugin runs `npm ci` for a user, so moving the list into one
  `package.json` does not by itself put the packages anywhere. See section 6.

## 1. What each skill does today

| Fact                                                                                                                                                                   | Label    | Evidence                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| D has its own `package.json` (mermaid 12.4.1, jsdom 31.2.0, web-tree-sitter 0.27.2, 5 grammars) and lock                                                               | verified | `D/package.json:6-14`                                                                                   |
| B has its own `package.json` (bpmn-auto-layout 2.0.0-alpha.2, bpmn-js, bpmn-moddle, libavoid-js) and lock                                                              | verified | `B/package.json:5-10`                                                                                   |
| D installs with `npm ci --ignore-scripts` into `~/.cache/dead-agent-skills/diagrams-node`, after copying `package.json`, the lock, `parse.mjs` and `outline.mjs` there | verified | `D/scripts/check.mjs:151-193`                                                                           |
| B installs with `npm ci` into `~/.cache/dead-agent-skills/bpmn-node/<hash>`                                                                                            | verified | `B/scripts/draw.mjs:50-75`                                                                              |
| `findNpm` and `cacheDir` exist twice, word for word                                                                                                                    | verified | `D/scripts/check.mjs:113-121,151-156`; `B/scripts/draw.mjs:38-53`                                       |
| `render.mjs` loads Mermaid and marked from jsdelivr by two constants. `marked` is in no `package.json`                                                                 | verified | `D/scripts/render.mjs:13-14`; `D/package.json`                                                          |
| A test pins the CDN version to Dependabot's `package.json` version                                                                                                     | verified | `D/tests/render.test.mjs:517`; `docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md` |
| `gate-page.mjs` and `files-block.mjs` need no package; a test walks `gate-page.mjs`'s relative imports and fails on a bare package or `node:child_process`             | verified | `D/tests/gate-page.test.mjs:429-440`; `docs/components/flows.md:303-306`                                |
| Cache on this machine: `diagrams-node` 394 MB (mermaid 133 MB, tree-sitter-c-sharp 88 MB, tree-sitter-typescript 44 MB), `bpmn-node` 34 MB (two installs, 17 MB each)  | measured | `du` in `~/.cache/dead-agent-skills`                                                                    |
| Both lockfiles install fully offline-checkable: D lock has 154 packages, B lock has 23                                                                                 | measured | `node -e` over the two locks                                                                            |
| Root `package.json` has `jsdom` 31.3.0 as a devDependency for the tests; D pins 31.2.0. The two versions differ now                                                    | verified | `package.json:devDependencies`; `D/package.json:7`                                                      |
| `D` and `B` are not workspaces. The root workspaces are `tools/upstream-sync` and `tools/harness-compiler`                                                             | verified | `package.json` `workspaces`                                                                             |

## 2. Everything that depends on where they live

### 2.1 flows: steps, templates, conductors, references

| Consumer                                                                                                              | What it does with the location                                                                        | Evidence                                                                                    | Label    |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------- |
| `steps/gate.toml`                                                                                                     | `uses = ["flows:diagrams"]`; text says read `<flow-root>/skills/diagrams/SKILL.md`                    | `plugins/flows/steps/gate.toml:2,16`                                                        | verified |
| `skills/design-feature/SKILL.md`                                                                                      | names `<flow-root>/skills/diagrams/references/gate-page.md`; also says gates "show the diagrams page" | `plugins/flows/skills/design-feature/SKILL.md:49,64`                                        | verified |
| `D/SKILL.md` and `D/references/gate-page.md`                                                                          | run `node "<flow-root>/skills/diagrams/scripts/{check,render,gate-page}.mjs"`                         | `D/SKILL.md:19,87,93`; `D/references/gate-page.md:5,16,32,35,49`                            | verified |
| Seven conductors that include `gate`                                                                                  | the README's generated tree prints `├ flows: diagrams` seven times                                    | `plugins/flows/README.md:46,71,78,93,102,111,132`                                           | verified |
| `/flows:diagrams <file.md>` row                                                                                       | the skill is a documented command                                                                     | `plugins/flows/README.md:24`                                                                | verified |
| Other conductors and `steps/*.toml`, `references/*.md`                                                                | name neither `skills/diagrams` nor a script of it (full grep of `plugins/`)                           | `git grep` of `skills/diagrams`, `flows:diagrams`                                           | measured |
| Nothing in flows names `bpmn`                                                                                         | no conductor, step or reference mentions it                                                           | `git grep bpmn -- plugins/flows` (only `D/tests/fixtures`)                                  | measured |
| `flows` depends on `dead-skills` only because three conductors (explain, tutor, upgrade) `uses: dead-skills:context7` | not because of bpmn                                                                                   | `plugins/flows/skills/{explain,tutor,upgrade}/SKILL.md:6`; `scripts/flows-uses.mjs:228-232` | verified |

### 2.2 `plugins/flows/scripts/glance.mjs`

It imports only `node:fs` and `node:url` (`glance.mjs:6-7`). It exports `parse`, `layers`, `glance`, `run`
(`glance.mjs:134,184,259,278`). Users:

| User                                                                                    | How                                                               | Evidence                                    |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------- |
| `D/scripts/check.mjs`                                                                   | `import { parse } from '../../../scripts/glance.mjs'`             | `check.mjs:13`                              |
| `D/scripts/gate-page.mjs`                                                               | `import { layers, parse } from '../../../scripts/glance.mjs'`     | `gate-page.mjs:18`                          |
| `steps/plan-check.toml` (every conductor that has a plan)                               | `node "<flow-root>/scripts/glance.mjs" "<plan.md>"` and `--check` | `plugins/flows/steps/plan-check.toml:3,9`   |
| `tests/glance.test.mjs`                                                                 | imports it and spawns it                                          | `plugins/flows/tests/glance.test.mjs:7,173` |
| `D/tests/check.test.mjs`                                                                | copies it into a temp layout so the relative import resolves      | `check.test.mjs:198-199`                    |
| `D/tests/gate-page.test.mjs`                                                            | names it as a fixture repo path (a virtual file in a temp root)   | `gate-page.test.mjs:338-341`                |
| `scripts/flows-uses.mjs`, `design-feature`, `implement`, `refactor`, `upgrade` SKILL.md | mention "glance" in text and a comment only                       | `flows-uses.mjs:126`                        |

Consequence (inferred): the conductors need glance by `<flow-root>`, and the diagrams scripts need it by `../../../`.
Diagrams in another plugin cannot import it: that plugin has no flows folder beside it. If glance moved to the other
plugin, `plan-check.toml` would have to name a path in a sibling plugin, which A shows is not stable. If diagrams
imported from flows, the other plugin would depend on flows, and flows already depends on dead-skills, so the build
rejects a cycle (`load.ts:48-61`). So a move needs a **copy** of `parse` and `layers` in the diagrams home, plus a check
that the two copies match. `glance.mjs` is 300 lines. `snapshot.mjs` is unrelated.

### 2.3 Skills that name bpmn

Only `dead-skills`: `B/SKILL.md` (description, `node "<skill-folder>/scripts/draw.mjs"` at line 60; `<skill-folder>`
is told to the agent at line 63), `plugins/default/README.md:7-10`, `plugins/default/plugin.json:2` (description says
"a skill that draws BPMN diagrams"), `GLOSSARY.md:47`, `AGENTS.md:16`, `README.md:207`, ADR 0020. No other skill loads
it (verified by grep). Its name in a skill list is `dead-skills:bpmn`.

### 2.4 harness-compiler

| Part                                                    | What it does                                                                                                                                                                                                                                       | Evidence                                                                   | Label    |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------- |
| Resource copy                                           | copies only what the catalog lists in `resources`, per plugin, per target; `tests/`, `node_modules`, `*.test.*`, `tsconfig` are dropped; `package.json` and the lock are **not** dropped                                                           | `H/emit/build.ts:31`; `H/emit/fs.ts:7-17`                                  | verified |
| A plugin-level file (a `package.json` beside `skills/`) | ships only if the catalog lists it, as `rules.md` is listed                                                                                                                                                                                        | `plugins/catalog.json:5`; `H/schema/catalog.ts:20`                         | verified |
| Built flows contain the skill's package files today     | `skills/diagrams/package.json` and lock are in the installed cache                                                                                                                                                                                 | `~/.claude/plugins/cache/dead-claude-skills/flows/0.6.96/skills/diagrams/` | measured |
| Tests are not in the package                            | `tests/` absent in the installed `diagrams` and `bpmn`                                                                                                                                                                                             | same listing; `~/.claude/.../dead-skills/0.6.96/skills/bpmn/`              | measured |
| Compose check 5 to 8                                    | every backticked `<flow-root>/…` path and every `node <script>` must be `<flow-root>/` or `<skill-dir>/` and exist in the built flows folder. A diagrams skill outside flows fails it, so gate.toml and design-feature need another way to name it | `H/flows/compose.ts:394-420`                                               | verified |
| Check 7                                                 | a conductor's `uses` must each be named in its text; `flows:diagrams` and a renamed owner both pass only if the text says so                                                                                                                       | `H/flows/compose.ts:430-470`                                               | verified |
| Dependencies                                            | catalog `dependencies`, cycle check, built into Claude's manifest only                                                                                                                                                                             | `H/load.ts:48-70`; `H/targets/claude-code.ts:39-52`                        | verified |
| Codex and Antigravity manifest                          | has **no** `dependencies` field                                                                                                                                                                                                                    | `H/targets/codex-antigravity.ts:114-121`                                   | verified |
| opencode                                                | lists the `skills` folder of every plugin outside `plugins/opt-in/`, all at fixed clone paths                                                                                                                                                      | `H/emit/opencode.ts:19,45`                                                 | verified |
| Lint                                                    | nothing keyed on `diagrams` or `bpmn`. Allowlist holds only packs, csharp-skills, audit-prompts. A new `package.json` has no harness name                                                                                                          | `H/lint-allowlist.json`; `H/lint.ts:17-27`                                 | verified |
| Tests                                                   | build tests use fixture plugins, none names diagrams or bpmn                                                                                                                                                                                       | grep of `tools/harness-compiler/test`                                      | measured |
| `.md` rewrite                                           | `${PLUGIN_ROOT}` becomes `${CLAUDE_PLUGIN_ROOT}` (Claude) or a relative path inside the plugin (Codex, Antigravity)                                                                                                                                | `H/transforms/text.ts:9-15`; `H/targets/codex-antigravity.ts:79-81`        | verified |
| Skill listing                                           | `check-harnesses` demands every non-conductor skill be listed in each harness                                                                                                                                                                      | `scripts/check-harnesses.mjs:318-327`                                      | verified |

### 2.5 scripts/

| File                                      | Dependence                                                                                                                                                         | Evidence                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `scripts/install-skill-packages.mjs`      | imports `packagesFolder` from B's `draw.mjs` and `parserFolder` from D's `check.mjs` by path; installs both                                                        | `:3-4,14-17`                                     |
| `scripts/install-skill-packages.test.mjs` | expects the lines `install bpmn failed: ` (so the names are pinned)                                                                                                | `:37,54`                                         |
| `scripts/test.mjs`                        | runs the installer script first in the `node` suite; test globs are `plugins/**/*.test.mjs`, so a moved test is found                                              | `test.mjs:59,13`                                 |
| `scripts/theme-copies.mjs` and its test   | write and check two copies at fixed paths: D `scripts/theme.mjs` (THEME, ROOT_CSS) and B `scripts/theme.mjs` (COLOURS, LIGHT)                                      | `theme-copies.mjs:7-8,109-110`; `.test.mjs:9-10` |
| `scripts/flows-uses.mjs` and its test     | a `plugin === 'flows'` branch for flows' own non-conductor skill; a test that "every flows skill but diagrams is a conductor" is hard-coded to the name `diagrams` | `flows-uses.mjs:57`; `flows-uses.test.mjs:63-66` |
| `scripts/check-repo.mjs`                  | flows' dependencies in catalog must equal those derived from `uses`; regenerate with `node scripts/flows-uses.mjs`                                                 | `check-repo.mjs:103-107`                         |
| `scripts/check-harnesses.mjs`             | no path of D or B. It reads `plugins/default/rules.md` and the built flows                                                                                         | `:23,354`                                        |
| `scripts/flows-uses.mjs` `expectedDeps`   | owner `flows` is never a dependency; any other owner is. `dead-skills:diagrams` would add nothing new                                                              | `flows-uses.mjs:228-232`                         |

### 2.6 CI, Dependabot, scanner

| File                                     | Dependence                                                                                                                                                                        | Evidence                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `.github/dependabot.yml`                 | two entries, one per skill directory, both "installed at run time, never into the plugin"; B ignores `bpmn-auto-layout`; root entry covers the root workspaces                    | `:28-53`                   |
| `.github/workflows/test.yml`             | the cache key hashes both skills' package files and D's `parse.mjs`, `outline.mjs`; the cached path is `~/.cache/dead-agent-skills` (Windows `~\AppData\Local\dead-agent-skills`) | `test.yml:43-56`           |
| `.github/skill-scanner.yaml`             | four suppressions keyed on skill name `diagrams` and one on `bpmn`, with paths relative to the skill. They survive a move that keeps the names; they miss a rename                | `skill-scanner.yaml:30-60` |
| `npm run scan-skills`                    | scans `plugins`, `.claude-plugin/flows/skills` and `.claude-plugin/flows/references` by those paths                                                                               | `package.json` scripts     |
| `crates*.yml`, `release.yml`, `sync.yml` | no path of D or B. `release.yml` runs `git add -f .claude-plugin .agents` on the release branch                                                                                   | `release.yml:163`          |

### 2.7 treefmt, root package.json, installer

- `treefmt.toml`: no entry for D or B. The `excludes` list holds packs, csharp, postgres, review-code licence files
  (`treefmt.toml:4-25`). A moved folder needs no change there (verified). Only the root lock is excluded
  nobody only for the root one (`package-lock.json` is excluded, `treefmt.toml:24`); the two skill locks are not
  excluded (inferred: prettier would touch them; check before adding).
- Root `package.json`: `files` is the installer plus `.claude-plugin/` (`package.json` `files`); it does not name D
  or B. As workspaces, D or B could join the root lock, but `npm ci` at the root would then install all of it,
  including the 394 MB (inferred; not run). `.gitignore` has `node_modules/`; `git add -f .claude-plugin .agents`
  would commit a `node_modules` built into a package (inferred).
- Installer: `bundleIds` is `dead-skills` plus the built manifest's dependencies; a test pins it to
  `[dead-skills, web-mcp]` and pins the opt-in list (`tools/installer/core/plugins.test.ts:28-42`). A new
  plugin that dead-skills depends on changes both pins. The installer names no cache folder and no skill (grep).
- `release-please-config.json` lists only Cargo files as extra files; a new `package.json` carries no version to bump.

### 2.8 Docs

`AGENTS.md:15-17,85,128` (layout, Mermaid version, never-edit theme list), `docs/components/flows.md:288-315`
(the whole Diagrams section), `docs/components/ci.md:11-14` (cache and `install <name>` lines),
`README.md:207` (dead-skills row), `plugins/default/README.md:7-10`, `plugins/default/plugin.json:2`,
`plugins/flows/README.md:24`, `GLOSSARY.md:47,188`, `THIRD_PARTY.md:143-146` (bpmn only; mermaid, jsdom and the
grammars are not listed there at all, verified by grep), `docs/adr/0020-…` (names libraries), `docs/adr/0024-…`,
`docs/solutions/{dependabot-mermaid-bump…,headless-chromium-dark-mode…,windows-ci-test-fails-on-crlf-fixtures}.md`
(paths in prose). `docs/history.md` rows are history; leave them. A new ADR takes number 0028.

## 3. A. Can a skill in one plugin reach a file in another by path?

**Answer: not reliably, in none of the four harnesses by path. By skill name it works where the plugin is installed.**

### A.1 Layout in each harness

| Harness     | Where a plugin sits                                                                                 | Sibling plugin at                                                                 | Label                                |
| ----------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------ |
| Claude Code | `~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/`, one copy per plugin; old versions kept | `../../<other>/<version>`; the version is a folder, three kept (0.6.83, .87, .96) | measured                             |
| Codex       | `~/.codex/plugins/cache/dead-agent-skills/<plugin>/<version>/`                                      | `../../<other>/<version>`; one version each here                                  | measured                             |
| Antigravity | `~/.gemini/config/plugins/<plugin>/`, copied by `agy plugin install`, no version folder             | `../<other>` (only if the user installed it)                                      | measured                             |
| opencode    | the clone `~/.local/share/dead-agent-skills/.agents/plugins/<plugin>/`, fixed by `opencode.json`    | `../<other>`, fixed                                                               | verified (`H/emit/opencode.ts:7,45`) |

All plugins share one version number (AGENTS.md, "Everything ships as one version"), so on one machine the sibling's
version folder usually equals your own (inferred; both `flows` and `dead-skills` show the same three folders here).
Auto-update moves plugins one by one (ADR 0018:10-12), so a short skew is possible (inferred).

### A.2 What the repo already says about it

- The repo's own rule: "Never guess plugin-cache paths." Installed skills are loaded by the host's skill tool, or by
  reading their SKILL.md (`plugins/flows/steps/run-rules.toml:63-65`).
- Claude Code's template tells the agent to look up a sibling through "Claude's plugin metadata", never by cache depth
  or newest version (`H/templates/hosts/claude-code.md`; quoted in
  `docs/features/shared-theme/grounding/sharing.md:73-74`).
- `<flow-root>` is "the flows plugin folder: two levels above this SKILL.md", worked out by the agent, not the
  compiler. Codex and Antigravity get a relative path inside the plugin, never a path out of it
  (`H/targets/codex-antigravity.ts:11,79-81`; `H/transforms/text.ts:9-15`).
- Shared files were solved before by **containment**, not by reaching: the packs live inside flows (ADR 0015) and the
  theme is a generated copy per part (ADR 0024). The earlier diagrams run's own grounding said "plugins can't import
  from each other" (quoted at `docs/features/shared-theme/grounding/sharing.md:81`).
- `${CLAUDE_PLUGIN_DATA}` is not substituted in files read by path (`docs/adr/0015-packs-live-inside-flows.md:8-9`).
  That kills "install once into the data folder and both skills read it" for skill text. It could still work inside a
  script (inferred; not tested, I could not reach Context7 or the product docs here).

### A.3 What `dependencies` in the catalog guarantees

- Claude Code: the built manifest lists bare names with no version range (`H/targets/claude-code.ts:39-52`); the
  installer installs the bundle and Claude resolves the rest (`sharing.md:106-113`). So: the dependency is **present**.
  No path, no version (verified for the names, inferred for the resolving).
- Codex and Antigravity: the manifest has no `dependencies` at all (`codex-antigravity.ts:114-121`). The README
  makes the user run one `plugin add` or `agy plugin install` per plugin (`README.md:37-44,84-89`). So nothing is
  guaranteed there. A new shared plugin means a new command in two README blocks, and an existing Codex or
  Antigravity user is broken until they run it (inferred).
- opencode: every plugin outside `opt-in/` is listed automatically, so a new shared plugin arrives on re-clone
  (`opencode.ts:19,45`).
- flows' dependency on dead-skills is derived: `uses: dead-skills:context7` in three conductors
  (`flows-uses.mjs:228-232`; `check-repo.mjs:103-107`). It would also hold for `dead-skills:diagrams`.

### A.4 The one reliable way across plugins

Load the skill by name with the host's skill tool, then run its scripts from that skill's own folder (the host tells
the agent the folder; `bpmn` already does that with `<skill-folder>`, `B/SKILL.md:60-63`). A non-conductor skill is
listed and loadable in all four (`check-harnesses.mjs:318-327`, verified). Not usable for **imports between scripts**
(glance) and not for `<flow-root>/…` paths in `steps/*.toml`, which the compose check enforces (`compose.ts:394-420`).

## 4. B. The four candidate homes

Common to all: `plugins/catalog.json` is the only place a plugin's resources and dependencies are listed
(`catalog.json:2-13`); `check-repo` fails if flows' dependencies drift (`check-repo.mjs:103-107`).

### (i) Everything in flows' diagrams, bpmn moved in

Smallest change for the shared package: both skills sit in one plugin, so a single `package.json` and one cache
folder work, and a script may reach the other skill by `../` (reliable inside one plugin: `<flow-root>` and
`../../../scripts/glance.mjs` do it today).

Files that change:

- Move `B/` to `plugins/flows/skills/bpmn/` (or merge both under `skills/diagrams/`). Delete `plugins/default/skills/bpmn`.
- One `package.json` + lock where both can import it; delete the other pair. Merge the two Dependabot entries into one
  (`dependabot.yml:28-53`); keep `ignore: bpmn-auto-layout`.
- One `findNpm`/`cacheDir`/install module (`D/scripts/check.mjs`, `B/scripts/draw.mjs`).
- `scripts/install-skill-packages.mjs` (+ its test, which pins `install bpmn failed`), `test.yml:43-56` cache key.
- `scripts/theme-copies.mjs:7-8` + test (B's copy moves); `AGENTS.md:128`.
- `scripts/flows-uses.test.mjs:63-66` and `flows-uses.mjs:57`: bpmn is a second non-conductor flows skill; the test
  hard-codes only `diagrams`. A conductor flag would be wrong for it.
- `.github/skill-scanner.yaml:56-60` still matches by name `bpmn` (inferred: it matches by skill name, not folder).
- `plugins/default/plugin.json:2`, `plugins/default/README.md:7-10`, `catalog.json` (dead-skills `resources` unchanged:
  `skills` stays), `README.md:207`, `GLOSSARY.md:47`, `AGENTS.md:15-17`, flows README and `docs/components/flows.md`,
  `ci.md:11-14`, ADR 0020 note, a new ADR.
- Tests: none of the moved skill's tests change (they use `import.meta.dirname`).

What an existing user notices:

- `dead-skills:bpmn` is gone; `flows:bpmn` appears. A user who has only the bundle (no flows, which is opt-in) loses
  BPMN drawing. README says dead-skills brings bpmn "on every machine". This is the largest cost (verified:
  `plugins/default/README.md:7`, `README.md:207`).
- Old `~/.cache/dead-agent-skills/{diagrams-node,bpmn-node}` stay unused (428 MB here); nothing removes them (inferred).
- `/flows:diagrams` is unchanged.
- bpmn's description would also have to say it is for people who have flows (inferred).

### (ii) Everything in the default bundle `dead-skills`

Diagrams moves into `plugins/default/skills/`; bpmn stays; one package in dead-skills.

Files that change: everything in (i) in the other direction, plus:

- `steps/gate.toml:2,16` and `design-feature/SKILL.md:64`: `<flow-root>/skills/diagrams/…` no longer exists. The
  compose check (`compose.ts:394-420`) rejects `node <flow-root>/…` for a path in another plugin, so the conductors
  must say "load `dead-skills:diagrams` and run it from its folder" (A.4), and `uses = ["dead-skills:diagrams"]`
  (`flows-uses.mjs:57` branch goes unused for it; the `flows-uses.test.mjs:63-66` special case for `diagrams`
  goes away).
- glance: a copy of `parse` and `layers` inside the new home (section 2.2), with a check that it equals
  `plugins/flows/scripts/glance.mjs`. `tests/check.test.mjs:198-199` changes.
- The flows README tree, regenerated (seven lines, `README.md:46…132`), and the `/flows:diagrams` row (`README.md:24`).
- `D/SKILL.md` and `gate-page.md` stop using `<flow-root>` (6 places).
- `plugins/flows/package*`: none. Flows loses its `skills/diagrams` and the CDN test moves.

What an existing user notices:

- `/flows:diagrams` becomes `dead-skills:diagrams` (a skill name, not a command; Codex shows `$dead-skills:diagrams`).
- Every machine now lists the `diagrams` skill in every session, flows or not (it is model-invocable;
  `D/SKILL.md` frontmatter; inferred: a few lines of listing per session).
- Machines without flows get a skill that needs a plan to be useful (inferred).
- The two caches merge into one (stale 428 MB stays).
- On a machine where flows is installed but the bundle lagged, a gate cannot find its skill. The dependency makes the
  plugin present on Claude Code only (A.3).

### (iii) A new shared plugin, like `plugins/shared/web-mcp`

`plugins/shared/diagrams/` (name free; `diagrams` would collide with the skill name in `diagrams:diagrams`, inferred)
holding both skills and one package; `dead-skills` and `flows` both depend on it, like web-mcp.

Files that change:

- `plugins/catalog.json`: new entry (name, source, `resources: ["skills", "package.json", "package-lock.json"]` or the
  chosen layout), and `dependencies` on dead-skills and flows (`catalog.json:2-13`). New `plugin.json`, README.
- `README.md` plugin table (`:207-214`) and the install blocks for Codex (`:37-44`) and Antigravity (`:84-89`): new
  command each, or flows' gates and bpmn break there (A.3).
- `tools/installer/core/plugins.test.ts:41` (bundle ids), and the opt-in pin at `:28-38` if flows' `uses` changes.
- Same glance copy, same `gate.toml` / `design-feature` rewording as (ii).
- `AGENTS.md:15-17` layout line, a docs component page for it (the rule says every part has one in `docs/components/`),
  `H` marketplace category list (`claude-code.ts` `category`), `check-repo` market check.
- `dependabot.yml`, `test.yml`, `install-skill-packages.mjs`, `theme-copies.mjs`, scanner YAML: as in (i).

What an existing user notices:

- Skill names become `diagrams:bpmn` and `diagrams:diagrams` (or whatever the folder is called). Both old names go.
- Claude Code: the new plugin comes in at the next update as a dependency (inferred).
- Codex and Antigravity: they must install one more plugin by hand (verified: no dependency field).
- A third cache entry in `~/.claude/plugins/cache`.
- Best long-term shape for "one place", most files touched, and the only one where both bundle users and flows users
  get the same files without duplication, provided the glance copy is accepted.

### (iv) Skills stay; share ONE `package.json`/package folder

Not possible without containment. The plugins are copied apart (A.1), so there is no folder both skills can read by
path, and the skill text may not guess a sibling cache path (A.2). What is possible:

- Keep two `package.json` files and make a repository check that they declare the same versions of shared names
  (jsdom 31.2.0 vs the root's 31.3.0 shows drift already, `package.json` vs `D/package.json:7`). That is still two files.
- Move the shared `findNpm`/`cacheDir`/install code into a generator that writes a copy into each skill (the pattern
  ADR 0024 uses for the theme, `scripts/theme-copies.mjs`). One source, two copies; one cache folder name for both
  skills' installs; still two package lists.
- A root-level workspace for the dependencies (`package.json` `workspaces`) gives one lock for Dependabot but copies
  nothing into the packages (inferred).

What an existing user notices: nothing, apart from the cache folders if the install code is merged.

## 5. Other things a move would break or require

- **The packages must reach the skill.** A skill reads `node_modules` from its own folder or above. The code works
  around that by copying `parse.mjs` and `outline.mjs` into the cache, because Node resolves bare imports from the
  script's own location (`parse.mjs:3-4`; `check.mjs:166-189`, verified). If `node_modules` were in the package, the
  copy would not be needed. That is only true if the package ships it (see 6).
- **Test cache key** (`test.yml:56`) lists `parse.mjs` and `outline.mjs` only because they are copied; if they stay in
  the package the key shrinks.
- **The page's CDN scripts.** `render.mjs` wants the page to load Mermaid and marked. With one `package.json` and no
  CDN, the page would read `node_modules/mermaid/dist/mermaid.esm.min.mjs` and a `marked` that is in no `package.json`
  today (`D/package.json`); the page is one HTML file, so these would be inlined or sit beside it (inferred). That
  makes `render.mjs` need the install, which the gate page deliberately does not (`flows.md:303-306`).
- **Windows**: both `cacheDir`s handle `LOCALAPPDATA`; `findNpm` has the Windows `npm-cli.js` path
  (`check.mjs:111-121`). Any merge must keep both.
- **The two `theme.mjs` copies** are generated at fixed paths; a merged skill home could have one copy
  (`theme-copies.mjs:109-110`).

## 6. How "everything in package.json" can be installed (not asked, but it decides the home)

Facts: the packages are copied with whatever the catalog lists (`build.ts:31`); no hook or script of ours runs `npm ci`
for a user except the two skills' scripts at first use (verified). Options for putting packages where the skill is:

1. **Build ships `node_modules`.** The compiler would run `npm ci` and copy the result. 394 MB (mermaid 133 MB,
   grammars about 160 MB) times two packages, committed with `git add -f` on `release` (`release.yml:163`), against
   ADR 0027's 140 MB growth already. Not run; inferred.
2. **A session-start hook** runs `npm ci` into a folder the plugin owns. Existing hooks and a plugin data folder exist
   (`plugins/default/hooks/`, `plugins/flows/hooks/`), but Codex and Antigravity hooks are session-start only
   (`codex-antigravity.ts:100-110`) and `${CLAUDE_PLUGIN_DATA}` is not substituted in skill text (ADR 0015). Not tested.
3. **The script keeps its first-use install, but reads the list from the plugin's `package.json`** (what both do
   today). Then "pull in the scripts" is still true.

The user said "I dont want to pull anything in the scripts". Options 1 and 2 meet that; option 3 does not. The choice
is for the user, and it decides whether (i), (ii) or (iii) is worth the cost.

## 7. Not verified

- How Claude Code, Codex and Antigravity set the skill's folder in the text the agent sees. I read the repo's own
  claim (`<flow-root>` is worked out by the agent), not the products.
- That a sibling's version folder always equals one's own; this machine shows it, an update window could break it.
- Anything about `${CLAUDE_PLUGIN_DATA}` beyond ADR 0015. Context7 was out of its anonymous limit.
- Whether Codex and Antigravity honour a `dependencies` field if one were added (nothing in the repo says).
- Disk and time numbers outside the two cache folders I listed.
