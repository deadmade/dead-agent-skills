# Spike: installing and building the diagrams plugin

Taken 2026-12-23 on Linux x64, 16 cores, Node 26.13.0 with npm 11.20.0 (what `flake.nix` gives), unless a line says
otherwise. Labels: **measured** = I ran it. **verified** = read at the place named. **inferred** = my conclusion.

`S` = `/tmp/claude-1000/-home-t3--t3-worktrees-dead-agent-skills-t3-cea9f980-53278a0afe1b6f73/2c6d8a41-7b0e-4711-a2f2-1b18c81cb6b7/scratchpad/spike-install`.
A reboot can clear it. All code there is throwaway. `S/repo` is the changed clone, `S/base` the clone without changes.
The copy script is `S/repo/scripts/diagrams-libraries.mjs`.

## Answer

- The workspace works. Plain `npm ci` at the root installs everything, with one lockfile and no version clash.
- **No bundler is needed.** The BPMN layout and model code is six files. Copying them with their import lines changed
  gives the same six `.bpmn` and six `.png` files, byte for byte (measured). So 19 library files ship, not 14.
- **Don't add a root `.npmrc` with `ignore-scripts=true`.** It makes `npm pack` skip `prepack`. The installer is then
  empty, and npm still exits 0 (measured). Deny the scripts by name in `package.json` instead.
- The installer stays free of the drawing libraries as dependencies. One line in `files` also keeps their files out.
- The skill scan passes and takes the same time.
- Three packages in the shipped files bring no licence text. We must add those texts by hand.

What I moved: the bpmn skill, all of it. The spec, plan and gate pages stayed in flows; their move is not proven here.

## 1. npm ci at the root

12 drawing packages as `dependencies` of `plugins/shared/diagrams/package.json`, which is a third entry in `workspaces`.
All measured, one or two runs each:

| `npm ci`              | Today |                        With the workspace |
| --------------------- | ----: | ----------------------------------------: |
| Packages              |    36 |                                       185 |
| Time, warm npm cache  | 2.1 s | 7.1 to 7.5 s (11 to 13 s in earlier runs) |
| Time, empty npm cache | 3.9 s |                                    10.7 s |
| `node_modules`        | 62 MB |                                    449 MB |

- Each clone and worktree pays about 390 MB. The two skill caches (about 410 MB per machine) go away in return.
- Windows is not measured. Today's diagrams install took 74 to 128 s there (verified, `docs/components/ci.md`).

**Install scripts**

- With scripts: the five tree-sitter packages run `node-gyp-build`. It found ready files and compiled nothing. The size
  is the same (measured). On a platform without a ready file it would try to compile (inferred).
- npm 11.20.0 runs the scripts and prints a warning. npm 12.2.3 blocks them by default (both measured).
- Best way: `npm install-scripts deny --all`. It writes an `allowScripts` block with `false` per package into the root
  `package.json`. Then npm 11.19, 11.20 and 12.2 install without running them and without this warning, and npm 12
  passes with `--strict-allow-scripts` (measured).
- The names in the block hold no versions, so a Dependabot update does not touch it. A new package with a script only
  brings a warning back (inferred).
- `.npmrc` with `ignore-scripts=true` is safe for every package here, but not for our own scripts. `npm pack` gave a
  tarball of 7 files (9.6 kB) in place of 698 (1.8 MB), exit 0 (measured). `release.yml` would publish that. `test.yml`
  would catch it before, because it looks inside the tarball (verified, `test.yml`, "Installer package").

**Where packages land**

- All go to the root `node_modules`. No workspace gets its own (measured).
- Two names exist twice (measured): `marked` 18.2.0 at the root and 16.4.2 under mermaid; `tree-sitter-javascript`
  0.25.0 at the root and 0.23.1 under `tree-sitter-typescript`. A fixed path is right today only by luck of hoisting.
- Find a package with `findPackageJSON(name, <the workspace's package.json>)` from `node:module`. It looks from the
  plugin's place, as an import would. It worked for all packages (measured).
- `require.resolve('<name>/package.json')` fails for bpmn-auto-layout, libavoid-js and web-tree-sitter
  (`ERR_PACKAGE_PATH_NOT_EXPORTED`, measured).
- The second argument must be an absolute path. With a relative one my script said "not installed" (measured).

**jsdom**: no clash. Only one jsdom stays, the root's 31.3.0 (measured, `npm ls`). Today there are two (31.2.0 in the
skill).

## 2. Who still needs jsdom

- Run time: nobody, if the check runs on `mermaid.min.js` without a DOM (see measure.md and refuted.md). Today only
  `parse.mjs:4` needs it.
- Tests: `gate-page.test.mjs:6` and `render.test.mjs:7` import it (verified). `check.test.mjs` only fakes it, and those
  cases go away.
- So jsdom stays a root `devDependency`. The bpmn tests ran fine from the new folder, and node finds packages upwards,
  so the page tests will find jsdom too (inferred).

## 3. No bundler

| Way                                        | Extra package  | Files |   Bytes | Same `.bpmn` and `.png`? |
| ------------------------------------------ | -------------- | ----: | ------: | ------------------------ |
| esbuild, one bundle (measure.md)           | esbuild, 12 MB |     1 | 155,000 | 6 of 6, both             |
| **Copy six files, make the imports paths** | none           |     6 | 434,000 | 6 of 6, both (measured)  |
| Use a bundled file they publish            | -              |     - |       - | there is none (measured) |

- The six: bpmn-auto-layout, bpmn-moddle, moddle, moddle-xml, min-dash, saxen. Each publishes one ES module
  (`dist/index.js`) and imports only other packages (measured).
- The script starts at the first two, reads their import lines, copies what they name and turns `from 'min-dash'` into
  `from './min-dash.mjs'`. A new indirect package comes along by itself.
- It stops with a clear error when a package is no longer one file, or when two versions of one package are needed.
- Smallest to maintain: no second tool that Dependabot updates, and no list of packages for the licences. A bundler
  update would also change shipped bytes under a `build:` title, which makes no release (inferred).
- Name them `.mjs`. A `.js` file depends on the nearest `package.json` above, and the plugin has none (inferred).
- I ran the drawings with `node_modules` renamed away and no npm of the repository on hand: same 12 files (measured).
- `outline.mjs` over the copied files gives the same output on all six fixtures (measured, sha256).

## 4. Where the copy step fits

**The folder:** `plugins/shared/diagrams/lib/`, gitignored, filled by the script, listed in the catalog as
`"resources": ["skills", "lib"]`. The name `lib` is not in the build's skip list (verified, `emit/fs.ts:9`). It has the same
place in the source and in the package, so scripts find it with one path: `../../../lib` from `skills/<name>/scripts/`.

**The step:** one function, called at two places, before the plugins are loaded:

1. `tools/harness-compiler/src/cli.ts`, command `build`. That covers `build:harnesses`, `prepack`, `check:harnesses`,
   the sync and `test.mjs node`.
2. `scripts/check-repo.mjs`, before its first `loadPlugins`, because it calls `build()` itself.

Don't put it inside `build()` or `buildTree()`: the compiler's tests call both on small made-up repositories without
this plugin (verified, `build.test.ts`). `loadPlugins` rejects a missing resource, so the step must come first.

Put it in the compiler as a `.ts` file. As `.mjs` under `scripts/`, `npm run typecheck` fails with TS7016 (measured).

It takes 0.2 s and writes only files that changed (measured). A build takes 1.3 to 1.4 s, before 1.0 to 1.1 s (measured).

**Proven in the copy** (measured):

- `node scripts/test.mjs repo` passes from an empty state, `claude plugin validate` included.
- `node scripts/test.mjs repo node` had one failure left: `plugins.test.ts` pins the bundle's list, which now has
  `diagrams`. With the new value that file passes. I took out the three bpmn tests about npm downloads.
- The Nix check built its own `node_modules` (444 MB) and passed "repo checks and Node tests" in its sandbox. It needed
  no change to `flake.nix`: that file reads the workspaces from `package.json`. The whole run took 5 minutes, once. The
  formatting hook failed, on my throwaway code and on `tools/harness-compiler/test/lint.test.ts`, which I did not touch.

**What each part needs**

| Part                                                  | Change                                                                                                                                                          |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-repo.mjs`                                      | the call above. Trap: when the step fails on a fresh clone, the script then crashes on the missing `marketplace.json` and hides the real message (measured)     |
| `scripts/test.mjs`                                    | drop the `install-skill-packages.mjs` command                                                                                                                   |
| `install-skill-packages.mjs` and its test             | delete                                                                                                                                                          |
| `theme-copies.mjs` and its test                       | new paths                                                                                                                                                       |
| `prepack`, `release.yml`, `sync.yml`, `harnesses.yml` | nothing; all run `npm ci` and then the build (verified). I did not run the workflows or `check:harnesses`                                                       |
| `test.yml`                                            | drop `~/.cache/dead-agent-skills` from the cache. Keep npm's own cache, move its restore **before** `npm ci` (today it is after), key it on `package-lock.json` |
| `crates.yml`                                          | nothing: it runs `test.mjs` without `npm ci`, and the step is not imported there (verified)                                                                     |
| commit hook                                           | nothing; its path rule already covers `plugins/` and `package.json` (verified, `flake.nix`)                                                                     |

**Traps for whoever works here**

- On a fresh clone, `validate`, `lint` and a single test file need one build first. Until then the message is
  `Missing package resource diagrams/lib`, or `Cannot find module …/lib/…` from the script itself (measured). AGENTS.md
  has a "build before a single test" rule that this fits into.
- After `npm ci` brings a new version, `lib/` is old until the next build (inferred).
- bpmn-auto-layout's file has 8,273 Windows line endings. The build turns them into LF, so source and package differ in
  that one file, only in line endings (measured). refuted.md's "none of the 14" was about the bundle.

**The installer** (measured)

|                              |  Today | Library files in | Library files out |
| ---------------------------- | -----: | ---------------: | ----------------: |
| `npm pack`                   | 1.8 MB |           4.9 MB |            1.8 MB |
| Installed in an empty folder |   8 MB |            27 MB |      not measured |
| Packages npm adds            |      1 |                1 |                 1 |

- A workspace's `dependencies` never reach the one who installs the tarball.
- The installer reads only `marketplace.json` and each `plugin.json` from the tarball (verified, `install.ts:86,128`). So
  add `"!.claude-plugin/diagrams/lib/"` to `files`. With it, `npx ./….tgz` still starts and stops at "Run this in a
  terminal", as CI expects.
- The release packs first and makes `native.tar` from the working folder afterwards (verified, `release.yml`). So the
  release branch still gets the files.

## 5. Dependabot

Read in GitHub's options reference and in dependabot-core's source on 2026-12-23. I did not run Dependabot.

- **Workspaces are covered** by one entry with `directory: /`. It reads the root's `workspaces` patterns and fetches each
  `package.json` (verified, dependabot-core `npm_and_yarn/file_fetcher.rb`, `workspace_package_jsons`). Our root entry
  already says so.
- **A group with both kinds is not split.** It is one pull request. Its prefix is `prefix` when any package in it is a
  production one, else `prefix-development` (verified, `pr_name_prefixer.rb:133-141`). So TypeScript in such a group would
  come under `fix`.
- **Split it with two groups**, by `dependency-type: production` and `development` (verified, options reference, `groups`).
- `ignore` works per entry, by name. It moves to the root entry as it is.

```yaml
- package-ecosystem: npm
  directory: /
  commit-message: { prefix: fix, prefix-development: build, include: scope }
  groups:
    diagrams: { dependency-type: production }
    tools: { dependency-type: development }
  ignore:
    - dependency-name: bpmn-auto-layout
```

- **smol-toml** is a `dependency` of the compiler's workspace (verified). It would count as production and make a
  release. Move it to that workspace's `devDependencies`.
- npm updates only direct packages (verified, options reference: `indirect` is not for npm). min-dash, saxen, moddle and
  moddle-xml move when a direct package needs it, or by a security update (inferred).
- **Mermaid 13 blocks the whole group**, as in pull request #262, which is open. Ignore `13.x` until that work is done.

## 6. The built plugin and the scan

- `.claude-plugin/diagrams/` holds `.claude-plugin/`, `lib/` and `skills/`. No `package.json`, at any depth (measured). It is
  not in `resources`, and the build only copies those and licence files (verified, `emit/build.ts:31-33`).
- Installed with the real Claude Code from a git marketplace: 0.4 s, no `node_modules`, 19 MB. The installed copy drew the
  same picture (measured).
- Even with a `package.json` there, Claude Code installs only when a lockfile is beside it (verified, Claude Code docs,
  "Node.js package dependencies"). With one root lockfile there is none. A small test should still guard this.
- `npm run scan-skills` passes, exit 0, with the files present in both trees: 67 s and 63 s; without the change 67 s
  (measured). It reads skill folders only, and `lib/` is in none.
- Keep it so: a library inside `skills/` made the scan run past 9 minutes (refuted.md).

## 7. Licence texts

| Package of a shipped file                              | Licence                    | Text in its npm package? (measured)                            |
| ------------------------------------------------------ | -------------------------- | -------------------------------------------------------------- |
| mermaid                                                | MIT                        | yes, and `THIRD_PARTY_NOTICES`                                 |
| marked, web-tree-sitter, the five tree-sitter grammars | MIT                        | yes                                                            |
| libavoid-js                                            | LGPL-2.1-or-later          | yes; tag `v0.5.0` exists in its repository for the source link |
| bpmn-js                                                | its own, MIT plus the mark | yes                                                            |
| bpmn-moddle, moddle, moddle-xml, min-dash, saxen       | MIT                        | yes                                                            |
| **bpmn-auto-layout**                                   | MIT                        | **no**; its repository has a `LICENSE`                         |

Inside `mermaid.min.js`:

- Its source map names 60 packages with their versions (measured). **45 of them are not the versions npm installs here**;
  for example elkjs is 0.12.0 inside and 0.12.2 in `node_modules`. A list made from the lockfile would name wrong versions.
- Two are not installed at all, because Mermaid builds them in: **js-yaml** 4.3.2 (text is in its npm package) and
  **fastdom** 1.0.12 (text only in its README).
- The other 58 have a licence text in `node_modules` (measured).

The script makes one file, `lib/LICENCES.txt`: 90 entries, 245 kB, each with name, version, licence and repository. Three
texts come from a small hand-kept folder: bpmn-auto-layout, js-yaml, fastdom. My copy holds placeholders there. A missing
text stops the build and names the file to add. bpmn-js's file has no map, so its whole list of dependencies goes in,
at the installed versions, which can be off too (inferred).

- The texts come from the installed version, which can have a newer year in the copyright line than the one inside
  (inferred).
- Mermaid 12.3.0 has the same two extra packages (measured). **Mermaid 13.0.0 has no source map** (measured), so this way
  ends there. Its own `THIRD_PARTY_NOTICES` grew from 2 to 12 kB; I did not check if it is complete.

## Not tested

- Windows and macOS.
- Dependabot and the workflows on GitHub.
- `check:harnesses` with the new plugin. The new folder in `.agents/` was built, not loaded.
- Moving the spec, plan and gate pages.
