# i-have-adhd output style Implementation Plan

<!-- glance -->

```
Plan: i-have-adhd output style · 2 tasks · ~580 lines · 22 files
 1  [1 Vendor i-have-adhd and …]
 2  [2 Write the style and swi… ←1]

#  does                                                          files  adds                            size
1  Adds a sync source that copies upstream's skill and licence…  14     (about 330 of the lines are v…  ~450
2  Adds the installer step that keeps the built style in Claud…  8      `tools/installer/steps/output…  ~130
```

<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The installer makes ayghri/i-have-adhd, vendored and turned into an output style by upstream-sync, Claude Code's default output style in place of Concise.

**Architecture:** A new upstream-sync adapter copies upstream's `SKILL.md` and `LICENSE` unchanged into
`tools/installer/assets/i-have-adhd/` and builds `i-have-adhd.md` (the style) from `SKILL.md`. A new installer step
copies that file to `<CONFIG>/output-styles/i-have-adhd.md` before the settings step (and again after a clean slate's delete), and `mergeSettings` points
`outputStyle` at it only when the copy succeeded.

**Tech Stack:** Node 26 TypeScript (type stripping, erasable syntax only, imports name the `.ts` file), `node:test`.

**Spec:** [spec.md](spec.md)

## Global Constraints

- Default output style: resolved in `tools/installer/core/settings.ts` (`mergeSettings`, the value) and the Claude Code step of `tools/installer/install.ts` (the file); never seen by plugins, the harness compiler or the Codex step.
- Style frontmatter (skill → output style): resolved in the upstream-sync adapter that vendors i-have-adhd; never seen by the installer, which copies the built file as it is.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Branch from `origin/main` (local `main` lags it); test counts below are relative to what `origin/main` asserts.
- The built style's frontmatter is exactly, in this order: `name: i-have-adhd`, `description: Replies shaped for a reader with ADHD - next action first, numbered steps, one closing Next step (vendored from ayghri/i-have-adhd, MIT).`, `keep-coding-instructions: true`; its body is upstream's body unchanged.
- `outputStyle` unset, `Concise` or `concise` becomes `i-have-adhd` only when the style file is in place; otherwise `concise` still becomes `Concise` and anything else stays. Any other value stays either way.
- The installer keeps `<CONFIG>/output-styles/i-have-adhd.md` equal to the asset on every Claude Code run, before the settings step, and again after a clean slate's delete, which stays last. It never writes through a symlinked `output-styles` folder or file.
- Installer: pure logic in `core/`, OS work in `system/`, one file per applied thing in `steps/`, each with a test beside it; no runtime npm dependencies.
- Vendored files are never edited by hand; Codex is untouched.
- Stack skill: none (TypeScript has no entry in stack-packs.md).

## Test seams

- `outputStyleFrom(skill: string): string` (`tools/upstream-sync/src/adapters/i-have-adhd.ts`): catches a wrong frontmatter swap, a lost or cut body, CRLF input; misses upstream changing its folder layout.
- `sources(ROOT)` registration test (`tools/upstream-sync/src/application.test.mjs`): catches a source whose paths or check don't match the vendored tree.
- `writeOutputStyle(config: string): boolean` (`tools/installer/steps/output-style.ts`): catches the copy, the overwrite of a hand edit, no rewrite when unchanged, a refused symlink and a failed write (with its failure line); misses whether Claude Code loads the file (the spike measured that) and the call order in `install.ts` (not testable: importing it runs the installer).
- `mergeSettings` / `resetSettings` (`tools/installer/core/settings.ts`): catch the switch from unset, `Concise` and `concise`, a kept other style, and no switch when the write failed.
- `npm pack` listing in `test.yml`: catches the style missing from the published installer.

## Review Focus

- A `---` line inside upstream's body: the body comes back whole (Task 1 test).
- CRLF upstream text: the frontmatter is still found and the body's line endings kept (Task 1 test).
- `output-styles` that can't be written (a file in its place) or is a symlink: no crash, a failure line, and `outputStyle` stays `Concise` (Task 2 tests).
- A clean slate: the style is written again after the delete (Task 2 Step 4; the real run is not checked here, see Step 7).
- A user style other than Concise (`Explanatory`) stays (Task 2 test).

---

### Task 1: Vendor i-have-adhd and build the style at sync time

**Does:** Adds a sync source that copies upstream's skill and licence unchanged into the installer's assets and builds the output-style file from the skill, and registers that folder wherever vendored paths are listed.
**Depends on:** none
**Adds:** (about 330 of the lines are vendored text) `tools/upstream-sync/src/adapters/i-have-adhd.ts` exporting `run` and `outputStyleFrom(skill: string): string`; sync source `i-have-adhd`; vendored `tools/installer/assets/i-have-adhd/{SKILL.md,LICENSE,UPSTREAM,i-have-adhd.md}`
**Size:** ~450

**Files:**

- Create: `tools/upstream-sync/src/adapters/i-have-adhd.ts`
- Create: `tools/upstream-sync/src/adapters/i-have-adhd.test.mjs`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/upstream-sync/src/application.test.mjs`
- Create: `tools/installer/assets/i-have-adhd/SKILL.md`
- Create: `tools/installer/assets/i-have-adhd/LICENSE`
- Create: `tools/installer/assets/i-have-adhd/UPSTREAM`
- Create: `tools/installer/assets/i-have-adhd/i-have-adhd.md`
- Modify: `treefmt.toml`
- Modify: `THIRD_PARTY.md`
- Modify: `package.json`
- Modify: `docs/components/installer.md`
- Modify: `AGENTS.md`
- Modify: `.github/workflows/test.yml`

```files
+ tools/upstream-sync/src/adapters/i-have-adhd.ts  copies upstream, builds the style
    + run  sparse clone, copy, build, finish
    + outputStyleFrom  swaps the frontmatter
~ tools/upstream-sync/src/sources.ts  registers the source
    ~ sources  i-have-adhd entry
tools/upstream-sync/src/sources.ts uses tools/upstream-sync/src/adapters/i-have-adhd.ts
```

- [ ] **Step 1: Write the failing tests.**
      `i-have-adhd.test.mjs` (shaped like `adapters/tob.test.mjs`): - `builds the style from the skill`: input `---\nname: i-have-adhd\ndescription: 'x: "y"'\nlicense: MIT\n---\n\n# Body\ntext\n` gives exactly the three Global Constraints frontmatter lines between `---` lines, followed by `\n# Body\ntext\n`. - `keeps a --- line in the body`: a body holding `a\n---\nb\n` comes back whole. - `keeps CRLF`: a `\r\n` input gives a result ending in the input's body with `\r\n` kept. - `fails without frontmatter`: `'# no frontmatter'` throws.
      In `application.test.mjs`, the registration test expects one more source name and one more adapter than
      `origin/main` asserts.
- [ ] **Step 2: Run them:** `node --test tools/upstream-sync/src/adapters/i-have-adhd.test.mjs tools/upstream-sync/src/application.test.mjs`.
      Expected: FAIL (no module; counts off by one).
- [ ] **Step 3: Write `adapters/i-have-adhd.ts`.** `outputStyleFrom` matches only the leading frontmatter block (first
      line `---`, up to the first following `---` line, either line ending) and throws via `fail` from `../text.ts`
      when there is none. `run(ctx)` follows `simple.ts`'s `security-audit` branch: sparse-clone
      `https://github.com/ayghri/i-have-adhd.git` with `['skills/i-have-adhd']`, fail when `SKILL.md` is missing,
      replace `tools/installer/assets/i-have-adhd/` with upstream's `SKILL.md` and root `LICENSE`, write
      `i-have-adhd.md` = `outputStyleFrom(SKILL.md)`, then `finish('i-have-adhd', <HEAD sha>, <dir>/UPSTREAM, <dir>)`.
- [ ] **Step 4: Register it in `sources.ts`**: `name: 'i-have-adhd'`, `adapter` the new `run`,
      `paths: ['tools/installer/assets/i-have-adhd']`; `check` runs `json()`, `exists` (nonEmpty) on `SKILL.md`,
      `LICENSE` and `i-have-adhd.md`, asserts `i-have-adhd.md` starts with `---\nname: i-have-adhd\n`, returns
      `{ sha: upstream(<dir>/UPSTREAM) }`; `...commitPr('i-have-adhd', 'the i-have-adhd skill', 'ayghri/i-have-adhd')`.
- [ ] **Step 5: Vendor it:** `npm run sync -- apply i-have-adhd`. Expected: only the four asset files appear;
      `SKILL.md` is byte-identical to upstream's, and `i-have-adhd.md` differs from it only in the frontmatter.
- [ ] **Step 6: Run the tests again.** Expected: PASS.
- [ ] **Step 7: Register the folder.** `treefmt.toml` `excludes`: add `tools/installer/assets/i-have-adhd/**` to the
      vendored block. THIRD_PARTY.md: a `## i-have-adhd` section (MIT, Copyright (c) 2026 Ayoub Ghriss, full text in
      the asset's `LICENSE`; `SKILL.md` vendored unchanged and `i-have-adhd.md` built from it by
      `adapters/i-have-adhd.ts`, which swaps the frontmatter; the installer writes it as the default output style;
      commit in `UPSTREAM`). `package.json` `scan-skills`: append
      `&& pipx run --spec cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all tools/installer/assets --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`.
      `docs/components/installer.md:5-13`: `assets/` also holds `i-have-adhd/`, refreshed with
      `npm run sync -- apply i-have-adhd`. The scan's scope in words: AGENTS.md's `npm run scan-skills` bullet and the
      comment at `.github/workflows/test.yml:81-82` also name `tools/installer/assets/`. `test.yml`: after the
      `tools.json` line (`:69`), add `grep -qx package/tools/installer/assets/i-have-adhd/i-have-adhd.md packed.txt`.
      Then re-enter `nix develop` from the repo root before committing, so the generated pre-commit config picks up
      the new exclude and end-of-file-fixer leaves the vendored files byte-identical.
- [ ] **Step 8: Scan it** through uvx (no pipx here):
      `uvx --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all tools/installer/assets --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`.
      Expected: exit 0 (a plan reviewer measured 0 findings on upstream's `SKILL.md` with this pin and policy); a high
      or critical finding is a deviation. `uvx` is in the nix store if not on PATH; if it can't run, record it as not
      checked.

### Task 2: Write the style and switch the default

**Does:** Adds the installer step that keeps the built style in Claude Code's config, run before the settings step and again after a clean slate's delete, and switches `outputStyle` to it only when the style is in place.
**Depends on:** Task 1
**Adds:** `tools/installer/steps/output-style.ts` exporting `writeOutputStyle(config: string): boolean`; `Toggles.outputStyleWritten?: boolean`; installed file `<CONFIG>/output-styles/i-have-adhd.md`; summary line `wrote <path>`; failure line `output style: <reason>; outputStyle not switched`
**Size:** ~130

**Files:**

- Create: `tools/installer/steps/output-style.ts`
- Create: `tools/installer/steps/output-style.test.ts`
- Modify: `tools/installer/core/settings.ts`
- Modify: `tools/installer/core/settings.test.ts`
- Modify: `tools/installer/steps/settings.ts`
- Modify: `tools/installer/install.ts`
- Modify: `README.md`
- Modify: `docs/components/installer.md`

```files
+ tools/installer/steps/output-style.ts  keeps the built style in the config
    + writeOutputStyle  copy when changed, refuse symlinks, or a failure line
~ tools/installer/core/settings.ts  new default
    ~ mergeSettings  switches only when the style is in place
~ tools/installer/steps/settings.ts  outputStyleWritten is required here
    ~ applySettings  takes outputStyleWritten
~ tools/installer/install.ts  writes the style before settings and after the clean delete
tools/installer/install.ts uses tools/installer/steps/output-style.ts
```

**Interfaces:** Consumes `tools/installer/assets/i-have-adhd/i-have-adhd.md` (Task 1).

- [ ] **Step 1: Write the failing tests.**
      `steps/output-style.test.ts` (reset `done` and `failures` in `beforeEach`, as `steps/leftovers.test.ts` does),
      each on a `mkdtempSync` config folder: - `writes the style`: returns `true`; `<dir>/output-styles/i-have-adhd.md` equals the asset's bytes; one `done`
      line `wrote <that path>`. - `overwrites a hand edit`: a file there with other text is replaced by the asset; returns `true`. - `leaves an unchanged file alone`: a second call returns `true` and pushes no `done` line. - `refuses a symlinked folder` (skip on win32, as other symlink tests do): `output-styles` linked to another temp
      folder returns `false`, writes nothing into the target, and pushes one `failures` line matching
      `/^output style: .*symlink.*outputStyle not switched$/`. - `reports a write it can't make`: a plain file at `<dir>/output-styles` returns `false` with one `failures` line
      matching `/^output style: .*outputStyle not switched$/`.
      `settings.test.ts`, replacing the output-style test with `output style switches to i-have-adhd only once written`:
      with `{ outputStyleWritten: true }`, `{}`, `{ outputStyle: 'Concise' }` and `{ outputStyle: 'concise' }` give
      `'i-have-adhd'`, `'Explanatory'` stays, and `resetSettings({ outputStyle: 'Explanatory' }, { outputStyleWritten: true })`
      gives `'i-have-adhd'`; with `{}` toggles, `{ outputStyle: 'Concise' }` stays `'Concise'`,
      `{ outputStyle: 'concise' }` gives `'Concise'`, and `{}` gets no `outputStyle`.
- [ ] **Step 2: Run them:** `node --test tools/installer/steps/output-style.test.ts tools/installer/core/settings.test.ts`.
      Expected: FAIL.
- [ ] **Step 3: Implement.** `writeOutputStyle` reads the asset with
      `new URL('../assets/i-have-adhd/i-have-adhd.md', import.meta.url)`; refuses when `<config>/output-styles` or the
      file is a symlink (`lstatSync`, as `steps/settings.ts:25` does for `settings.json`); writes with `writeAtomic`
      from `system/files.ts` only when the bytes differ, pushing `wrote <path>`; any error becomes the failure line and
      `false`. In `mergeSettings` (`settings.ts:118-120`), add `outputStyleWritten` to `Toggles`: when `true`, unset,
      `Concise` or `concise` become `i-have-adhd`; otherwise keep today's `concise` → `Concise` and nothing else. One
      comment line on why (a style that isn't there falls back to Default silently). `applySettings`'s `toggles`
      parameter type (`steps/settings.ts:19`) requires `outputStyleWritten: boolean`, so `tsc` catches a missing pass.
- [ ] **Step 4: Wire `install.ts`.** Just above `const toggles` (`install.ts:305`), call
      `const outputStyleWritten = writeOutputStyle(CONFIG)` and pass it in `toggles`. The clean slate's delete stays
      last; right after `if (clean) done.push(...clearTargets(CONFIG))` (`install.ts:322`), call
      `writeOutputStyle(CONFIG)` again when `clean && outputStyleWritten` (a first failure is already reported; a second failure after a first success leaves `outputStyle` naming a missing style until the next run, reported by its failure line). Update the comment at `install.ts:107` (Concise is no longer what
      the installer sets).
- [ ] **Step 5: Docs.** `README.md:72` and `docs/components/installer.md:60-63`: the installer writes the vendored
      i-have-adhd style to `~/.claude/output-styles/i-have-adhd.md` on every run (overwriting it; customise under
      another name; a symlinked folder is left alone and reported) and sets `outputStyle` to it when unset or
      `Concise`, on every run; another style you chose stays; if the style can't be written, `outputStyle` is not
      switched. installer.md keeps its sentence on deleting the old `concise.md`, and also names `steps/output-style.ts` and that the frontmatter is built at sync time.
- [ ] **Step 6: Checks.** `npm run build:harnesses`, then `npm test` and `npm run typecheck`. Expected: all pass.
- [ ] **Step 7: Real installer run: not checked here.** `install.ts` exits without a TTY (`install.ts:66-69`) and a
      checkout hands over to the newest released installer (`newerInstaller`, `install.ts:75-85`). Record it under
      **Skipped**: the user runs the released installer once after the release (a plain run and a clean slate) and
      checks that the file exists and `outputStyle` is `i-have-adhd`.
