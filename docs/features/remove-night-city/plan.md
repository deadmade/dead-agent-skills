# Remove Night City Implementation Plan

<!-- glance -->

```
Plan: Remove Night City · 5 tasks · ~2550 lines · 73 files
 1  [1 Codex Night City cleanu…]  [2 Installer settings clea…]
 2  [3 Remove the theme, the U… ←1]
 3  [4 Remove the notification… ←3]
 4  [5 Docs true to the code ←2,4]

#  does                                                          files  adds                            size
1  The Codex setup stops copying the Night City theme. Instead…  8      `withoutNightCityTheme` in `c…  ~220
2  The installer stops writing the Night City settings and the…  11     nothing new                     ~250
3  The plugin no longer ships a colour theme or the terminal-b…  28     nothing new                     ~890
4  The desktop notifications, their icon and the mascot artwor…  16     nothing new                     ~990
5  Every doc and description says only what remains: the rules…  10     nothing new                     ~200
```

<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove Night City (theme, UI mod, Onibi, notifications, ccstatusline, theme-only settings) and the compiler
support only it used, keep the installer's colours, and have the installer clean up what it wrote earlier.

**Architecture:** Five tasks.

- Tasks 1-2 change only the installer: the Codex cleanup together with the `writeAtomic` mode fix, then the settings
  cleanup and the end of the ccstatusline toggle.
- Tasks 3-4 each remove part of the plugin together with the compiler code that only that part used, so every commit
  builds.
- Task 5 brings the docs in line.

**Tech Stack:** Node 26 (type-stripped TypeScript, `node:test`), the harness compiler, no runtime npm dependencies.

**Spec:** [spec.md](spec.md)

## Global Constraints

- Branch from `origin/main` (6b36ede1 or later), never from local `main`, which is 44 commits behind.
- Ownership of leftover Night City settings: resolved in `tools/installer/core/settings.ts` (`mergeSettings`, which keys
  on exact values); never seen by `ui/`, `steps/` other than ccstatusline and Codex retirement, or
  `tools/harness-compiler`.
- Ownership of leftover Night City files: resolved in `system/harness-setup.ts` (`cleanCodexNightCity`: the Codex
  `[tui]` line and then the `.tmTheme`, keyed on the fixed name); never seen by `ui/` or `tools/harness-compiler`. The
  text edit of `config.toml` is a pure function in `core/codex.ts` (`withoutNightCityTheme`), tested there.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- `ui/view.ts`'s `NIGHT_CITY` map and `paint` stay byte-identical (spec goal 8).
- Installer: Node standard library only, erasable TypeScript, imports name the `.ts` file, new logic in `core/` or
  `system/` with a test beside it. The coverage floor (`--test-coverage-lines=85`, `scripts/test.mjs:53`) is never
  lowered.
- Never edit `.claude-plugin/` or `.agents/plugins/`; run `npm run build:harnesses` after source changes.
- Every task ends with `npm test` and `npm run typecheck` green (run `npm ci` once first).
- Commit messages are one sentence, with no co-author lines. Each commit stages only its own paths
  (`git add -- <paths>`; use `git rm` for deletions).
- Stack skill: none (TypeScript/Node has no entry in stack-packs.md).

## Test seams

- `mergeSettings(settings, toggles)` (`tools/installer/core/settings.ts`): catches which keys are written, kept or
  deleted. Misses file I/O and the order of steps in `install.ts`.
- `withoutNightCityTheme(raw)` (`tools/installer/core/codex.ts`): catches the exact-line text edit of `config.toml`,
  including its line breaks. Misses file handling.
- `cleanCodexNightCity(home)` (`tools/installer/system/harness-setup.ts`, real file system): catches the order (line
  first, file second), which files go and which survive, and the hint. Misses the Codex step's other notes.
- `writeAtomic(file, text)` (`tools/installer/system/files.ts`, real file system): catches that an existing file keeps
  its mode. Misses Windows ACLs.
- `applyCodex(io)` (`tools/installer/steps/codex.ts`, existing `codex.test.ts` harness): catches the step wiring end to
  end on a fake Codex home. Misses real Codex.
- The compiler's manifest schema (`tools/harness-compiler/test/schema.test.ts`): catches stray `themes` or
  `extensions` keys failing validation.
- `buildTree` over fixtures and the real repo (`test/build.test.ts`, `test/runtime.test.mjs`): catches packages with
  no theme or module output and a runtime that knows only `rules`. Misses the hosts loading the packages.
- The test door (`scripts/test.mjs` via `scripts/test.test.mjs`): catches the suite list without `mods`, and that
  the trees are built before `node`.

## Review Focus

1. A CRLF `config.toml` loses only the theme line and its own line break, including when that line is last and has no
   trailing newline. No stray `\r` is left behind (Task 1).
2. `theme = "night-city"` outside `[tui]` stays: in `[tui.notifications]`, in `[mcp_servers.x]`, or as a root
   `tui.theme = …` (Task 1).
3. A `config.toml` that still names `night-city` keeps the `.tmTheme`, and the summary says why. That covers a
   symlinked config, a single-quoted value and a trailing comment (Task 1).
4. A `0600` `config.toml` is still `0600` after the edit (Task 1).
5. A user's own values stay: a status line of `npx -y ccstatusline@latest` or `ccstatusline --x`,
   `CLAUDE_CODE_TMUX_TRUECOLOR: '24bit'`, `theme: 'custom:x:night-city'`, and `preferredNotifChannel: 'terminal_bell'`
   (Task 2).

---

### Task 1: Codex Night City cleanup and mode-keeping writes

**Does:** The Codex setup stops copying the Night City theme. Instead it removes the `theme = "night-city"` line from
Codex's `[tui]` settings and then the theme file, unless something still names it. Rewritten files keep their
permissions.
**Depends on:** none
**Adds:** `withoutNightCityTheme` in `core/codex.ts`; `cleanCodexNightCity` in `system/harness-setup.ts`, replacing
`installCodexTheme`
**Size:** ~220

**Files:**

- Modify: `tools/installer/core/codex.ts`
- Modify: `tools/installer/core/codex.test.ts`
- Modify: `tools/installer/system/harness-setup.ts`
- Modify: `tools/installer/system/harness-setup.test.ts`
- Modify: `tools/installer/system/files.ts`
- Modify: `tools/installer/system/files.test.ts`
- Modify: `tools/installer/steps/codex.ts`
- Modify: `tools/installer/steps/codex.test.ts`

```files
~ tools/installer/core/codex.ts  pure text edit of config.toml
    + withoutNightCityTheme  drops the exact theme line from [tui]
~ tools/installer/system/harness-setup.ts  clean instead of install
    - installCodexTheme  no theme ships any more
    + cleanCodexNightCity  the tui line first, then the tmTheme
~ tools/installer/system/files.ts  rewrites keep the file's mode
    ~ writeAtomic  copies the existing mode onto the temp file
~ tools/installer/steps/codex.ts  calls the cleanup
    ~ applyCodex  cleanup instead of install; Night City note goes
tools/installer/steps/codex.ts uses tools/installer/system/harness-setup.ts
tools/installer/system/harness-setup.ts uses tools/installer/core/codex.ts
tools/installer/system/harness-setup.ts uses tools/installer/system/files.ts
```

**Interfaces:**

- Produces:
  - `withoutNightCityTheme(raw: string): string`, which returns `raw` itself when nothing matched.
  - `cleanCodexNightCity(home: string): string[]`, which returns summary lines: one per change made, plus a hint when
    the `.tmTheme` was kept.

- [ ] **Step 1: Write the failing tests for `withoutNightCityTheme`** in `core/codex.test.ts`:
  - `model="x"\n[tui]\ntheme = "night-city"\nalt = 1\n` becomes `model="x"\n[tui]\nalt = 1\n`.
  - With no `[tui]` table, the result `===` the input.
  - These stay: the same line under `[tui.notifications]` or `[mcp_servers.x]`, a root `tui.theme = "night-city"`,
    `theme = "other"`, `theme = 'night-city'`, and `theme = "night-city" # x`. The spec says exact line only.
  - CRLF: `a = 1\r\n[tui]\r\ntheme = "night-city"\r\nb = 2\r\n` becomes `a = 1\r\n[tui]\r\nb = 2\r\n`.
  - CRLF with the theme line last and no newline: `a = 1\r\n[tui]\r\ntheme = "night-city"` becomes `a = 1\r\n[tui]`.
    The LF version behaves the same way.
  - An indented `  theme = "night-city"` inside `[tui]` goes, because the match is on `trim()`.
  - Running it twice gives the same text as running it once.
- [ ] **Step 2:** Run `node --test tools/installer/core/codex.test.ts` and expect FAIL (`withoutNightCityTheme` is
      not exported).
- [ ] **Step 3: Implement `withoutNightCityTheme(raw)`** next to `mcpEnvironment`.
  - The table opens on a line whose `trim()` is `[tui]`, and ends at the next line matching `/^\s*\[/`, the same rule
    `mcpTable` uses.
  - A matching line goes together with its own line break. When it is the last line and has no line break, the line
    break before it goes instead.
- [ ] **Step 4: Write the failing `writeAtomic` test** in `system/files.test.ts`. An existing file at mode `0600` is
      still `0600` after `writeAtomic` rewrites it. Skip the test on `win32`.
- [ ] **Step 5: Make `writeAtomic` keep an existing file's mode.** When the target exists, read its
      `statSync(...).mode & 0o777`. Create the temp file with that mode (`writeFileSync(tmp, text, { mode })`) and also
      `chmodSync` it, because the umask can narrow `mode`. Then rename.
- [ ] **Step 6: Write the failing tests for `cleanCodexNightCity`** in `system/harness-setup.test.ts`. They replace
      the `installCodexTheme` tests; the `readRulesReceipt` assertions become a test of their own. On a temp home:
  - Regular `config.toml` with the `[tui]` line plus a regular `.tmTheme`: the line goes first, then the file is
    deleted. The result names both.
  - A `config.toml` that still names `night-city` after the edit: the `.tmTheme` stays, and the result holds the hint
    to remove `theme = "night-city"` where `config.toml` is managed. Four cases:
    - a single-quoted value;
    - `theme = "night-city" # x` (a trailing comment);
    - a symlinked `config.toml` that holds the line (the target's bytes are unchanged);
    - a symlinked `config.toml` that doesn't hold it, where the `.tmTheme` is deleted.
  - A missing `config.toml`, or a dangling `config.toml` symlink, with a regular `.tmTheme`: the file is deleted and
    nothing throws.
  - A `config.toml` holding `[projects."/home/u/projects/remove-night-city"]` plus the `[tui]` line: the line goes,
    the `.tmTheme` is deleted, and the result has no hint.
  - These survive: a symlinked `.tmTheme`, a directory with that name, and a file under a symlinked `themes/`.
  - A symlinked home works like a real one: only `themes/` and the file are checked with `lstat`.
  - A missing home or a missing `themes/` does nothing and doesn't throw. A `config.toml` without the line keeps its
    bytes and mtime, because nothing is written.
- [ ] **Step 7: Implement `cleanCodexNightCity(home)`.**
  - First edit a regular `config.toml` with `withoutNightCityTheme`, calling `writeAtomic` only when the text changed.
  - Then read `config.toml`, following a symlink. Treat a dangling link as missing (`existsSync` is false).
  - Delete the regular `.tmTheme` with a plain `rmSync(file)` right after the `lstat` check. It is not recursive and
    has no `force`, so a swapped-in directory throws instead of going. Any error, a Windows busy file included,
    throws to the caller, never half-reported. Skip the delete when the text still holds the quoted whole value: `/(["'])night-city\1/`. A path such as
    `[projects."/x/remove-night-city"]` doesn't count. (Owner's pick at round 2, S1.)
  - Delete `installCodexTheme` and the imports only it used.
- [ ] **Step 8: Change `applyCodex`** (`steps/codex.ts:303-308`; keep `packaged` at :302, which the rules fingerprint
      at :316-318 uses). Replace the theme lines with a `done.push` for each line `cleanCodexNightCity(home)` returns.
      Wrap the call: a throw becomes one `failures` line, `Codex Night City cleanup: <message>`, and the step goes on
      to its rules note and `save(true)` (owner's pick at round 2, S2). Add a `codex.test.ts` case where the cleanup
      throws. Make the throw portable: put a directory at `writeAtomic`'s temp path for `config.toml`
      (`` `${file}.tmp-${process.pid}` ``, built from `process.pid` in the test), next to a `config.toml` that holds the line. It works as root and on every
      OS. Clear the global `failures` before and after the case. The run still saves its version and records exactly
      one failures line starting `Codex Night City cleanup:`.
      The "Codex Night City" note and the `/setup-night-city` text go. The Codex screen's `core` line (:130) drops
      "; Claude UI features stay on Claude Code".
- [ ] **Step 9: Update `steps/codex.test.ts`.**
  - The test at :476-487 is retitled ("…installs no theme…"), and asserts that `themes/night-city.tmTheme` doesn't
    exist after a run.
  - Add a rerun on a home that has a regular `.tmTheme` and a `config.toml` of
    `model="x"\n[tui]\ntheme = "night-city"\nalt=1\n`. Afterwards the file is gone and the config is
    `model="x"\n[tui]\nalt=1\n`.
- [ ] **Step 10:** Run `npm test` and `npm run typecheck`, and expect PASS.
- [ ] **Step 11: Commit:** "Clean up the Codex Night City theme and keep file modes on atomic writes."

### Task 2: Installer settings cleanup and the end of the ccstatusline toggle

**Does:** The installer stops writing the Night City settings and the ccstatusline status line, and deletes those
settings while they still hold the values it wrote. The ccstatusline toggle and its configs are gone.
**Depends on:** none
**Adds:** nothing new
**Size:** ~250

**Files:**

- Modify: `tools/installer/core/settings.ts`
- Modify: `tools/installer/core/settings.test.ts`
- Modify: `tools/installer/core/options.ts`
- Modify: `tools/installer/core/binaries.ts`
- Delete: `tools/installer/steps/ccstatusline.ts`
- Delete: `tools/installer/assets/ccstatusline.json`
- Delete: `tools/installer/assets/ccstatusline-night-city.json`
- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/context.ts`
- Modify: `tools/installer/ui/view.ts`
- Modify: `tools/installer/ui/view.test.ts`

```files
~ tools/installer/core/settings.ts  stops writing; deletes our values
    ~ mergeSettings  value-keyed deletes, no statusLine toggle
    - isOurStatusLine  inlined into mergeSettings
    - isShipped  only the ccstatusline step used it
    - STATUS_LINE  nothing writes a status line
    ~ Toggles  loses statusLine
~ tools/installer/core/options.ts  ccstatusline toggle goes
~ tools/installer/core/binaries.ts  ccstatusline binary row goes
- tools/installer/steps/ccstatusline.ts
~ tools/installer/install.ts  drops the toggle and its step
~ tools/installer/context.ts  asset and ASSETS lose their only caller
    - asset  only the ccstatusline step read assets
    - ASSETS  only asset used it
~ tools/installer/ui/view.ts  LABELS entry goes; paint untouched
```

**Interfaces:**

- Produces: `Toggles` becomes `{ webBuiltinsOff?: boolean }`.

- [ ] **Step 1: Write the failing test "Night City leftovers go only when they hold our value"** in
      `core/settings.test.ts`, calling `mergeSettings(input, {})`.
  - These are deleted: `theme` set to `custom:dead-skills:night-city` or `custom:night-city:night-city`,
    `syntaxHighlightingDisabled: true`, `env.CLAUDE_CODE_TMUX_TRUECOLOR: '1'`,
    `preferredNotifChannel: 'notifications_disabled'`, and
    `statusLine: { type: 'command', command: 'ccstatusline', padding: 0 }`.
  - These stay: `theme` set to `'dark'` or `'custom:x:night-city'`, `syntaxHighlightingDisabled: false`,
    `CLAUDE_CODE_TMUX_TRUECOLOR` set to `'0'` or `'24bit'`, `preferredNotifChannel: 'terminal_bell'`, `env.FOO`, and a
    `statusLine` command of `npx -y ccstatusline@latest`, `ccstatusline --x` or `my-line.sh`.
  - `mergeSettings({}, {})` writes none of the five keys.
  - Given `{ env: { CLAUDE_CODE_TMUX_TRUECOLOR: '1' } }`, `env` deep-equals the two defaults
    (`CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS: '8'`, `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE: '1'`).
- [ ] **Step 2: Adapt the existing tests.**
  - Drop `statusLine` from every toggles argument (:28, :51-54, :140, :153), and delete the assertion at :33, which
    reads the status line the toggle wrote. Add an idempotence case on a full Night City input.
  - The old "statusLine off removes ours" test (:56-63) is replaced by the cases in Step 1.
  - Delete these tests: `isShipped` (:172-181), the Night City ccstatusline widgets (:183-198), Night City settings
    always on (:200-210), the theme-id migration (:228-230), and the notification always off (:232-235). Also drop
    `isShipped` and `isOurStatusLine` from the test's imports (:6).
- [ ] **Step 3:** Run `node --test tools/installer/core/settings.test.ts` and expect FAIL on the new test.
- [ ] **Step 4: Change `mergeSettings` and its neighbours.**
  - Remove the forced `syntaxHighlightingDisabled`, the `TRUECOLOR` env entry, the theme migration and
    `preferredNotifChannel`.
  - Add the five value-keyed deletes, with the status-line one written inline as
    `out.statusLine?.command === 'ccstatusline'`.
  - Delete `isOurStatusLine`, `isShipped` and `STATUS_LINE`, and drop `statusLine` from `Toggles`. Grep for each name
    first. The known uses are `install.ts`, `steps/ccstatusline.ts` and `settings.test.ts`, which Steps 2 and 5
    handle. Stop and report a deviation only for a use anywhere else.
- [ ] **Step 5: Wire it up.**
  - Delete `steps/ccstatusline.ts` and both `assets/ccstatusline*.json`. Delete `asset` and `ASSETS` from
    `context.ts`, which have no caller left (grep first).
  - `install.ts`: drop the `isOurStatusLine` and `applyCcstatusline` imports, `current.ccstatusline` (:169),
    `statusLine` (:315) and the `applyCcstatusline` call (:321). `wanted` (:339) becomes `selected.map(nameOf)`.
  - `core/options.ts`: drop `ccstatusline` from `TOGGLES` (:32), from the System page keys (:76) and from `HINTS`
    (:104). The page blurb becomes `'Command guard.'`.
  - `core/binaries.ts`: drop the row at :19, and fix the comment at :22.
  - `ui/view.ts`: drop the `LABELS` entry (:237) and its uses (:250, :376-377). Reword only the comment at :49 to name
    view.ts as the palette's only copy.
- [ ] **Step 6: Update `ui/view.test.ts`.**
  - Replace `ccstatusline` with `web-builtins-off` in the toggle fixtures (:22-26, :44-48, :175-177). It is a quoted
    key, `'web-builtins-off'`, where `ccstatusline` was a bare one.
  - :140 becomes `/System\s+dcg on, web-builtins-off off/`, because `LABELS` no longer renders "status line".
  - The System blurb becomes `'Command guard.'`.
  - The `paint` test at :280-285 stays as it is.
- [ ] **Step 7:** Run `npm test` and `npm run typecheck`, and expect PASS with the coverage floor held.
- [ ] **Step 8: Commit:** "Stop writing Night City settings, clean up the ones the installer wrote, and drop the
      ccstatusline toggle."

### Task 3: Remove the theme, the UI mod and the compiler support for both

**Does:** The plugin no longer ships a colour theme or the terminal-background, spinner-word and status-flare mod. The
compiler no longer knows themes or UI mods, and the test suite that only ran mods goes.
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~890

**Files:**

- Delete: `plugins/default/themes/palette.json`
- Delete: `plugins/default/hooks/register.tsx`
- Delete: `plugins/default/hooks/background.ts`
- Delete: `plugins/default/hooks/words.ts`
- Delete: `plugins/default/hooks/register.test.ts`
- Delete: `plugins/default/hooks/background.test.ts`
- Delete: `plugins/default/tsconfig.json`
- Modify: `plugins/default/plugin.json`
- Delete: `tools/harness-compiler/src/transforms/themes.ts`
- Delete: `tools/harness-compiler/test/themes.test.ts`
- Modify: `tools/harness-compiler/src/model.ts`
- Modify: `tools/harness-compiler/src/schema/manifest.ts`
- Modify: `tools/harness-compiler/src/load.ts`
- Modify: `tools/harness-compiler/src/emit/build.ts`
- Modify: `tools/harness-compiler/src/targets/target.ts`
- Modify: `tools/harness-compiler/src/targets/claude-code.ts`
- Modify: `tools/harness-compiler/src/targets/codex.ts`
- Modify: `tools/harness-compiler/src/templates/skills.ts`
- Modify: `tools/harness-compiler/src/templates/codex.ts`
- Modify: `tools/harness-compiler/src/lint-allowlist.json`
- Modify: `tools/harness-compiler/test/schema.test.ts`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `scripts/repo-facts.test.mjs`
- Modify: `scripts/test.mjs`
- Modify: `scripts/test.test.mjs`
- Modify: `.github/workflows/test.yml`
- Modify: `.gitignore`
- Modify: `.gitattributes`

- [ ] **Step 1: Write the failing tests.**
  - In `test/schema.test.ts`, the two `ui-mod` bad cases at :29-30 become `{ description: 'd', themes: [] }` and
    `{ description: 'd', extensions: [] }`.
  - In `scripts/test.test.mjs`, rewrite "without repo, the door builds the native trees before mods" (:210-220) and
    retitle it "without repo, the door builds the native trees before node". The door first gets a trivial
    `scripts/x.test.mjs` (`d.put`), because a bare door fails on "no test files" before building. Then
    `d.run(['node'])` logs `build :: build` first, and `d.run(['repo', 'node'])` logs no build.
  - Run both suites. Expect the schema test to FAIL. The door test already passes, because `needsTrees` covers
    `node`; it is rewritten so it doesn't break once the mods suite is gone.
- [ ] **Step 2: Remove compiler support.**
  - `model.ts`: `Theme`, `UiMod`, `Extension`, `Manifest.themes`, `Manifest.extensions`.
  - `schema/manifest.ts`: both `FIELDS` entries, the `extensions` parser, the `themes` mapper, and the imports that
    become unused.
  - `load.ts`: the palette and extension-path checks.
  - `emit/build.ts`: the palette loop, `palettes`, and the ui-mod diagnostic loop.
  - `targets/target.ts`: `palettes` and `supportsUiMod`.
  - `targets/claude-code.ts`: the theme loop, `supportsUiMod`, the `mods` copy and `modules`, and the signature
    becomes `manifest(context)`. Drop the imports that become unused; `existsSync` stays.
  - `targets/codex.ts`: the theme loop and `supportsUiMod`.
  - `templates/skills.ts`: `claudeThemeSetup` and `codexThemeSetup`.
  - `templates/codex.ts:48`: drop "Night City" from the dead-skills README heading and the setup-night-city sentence.
  - Delete `transforms/themes.ts` and `test/themes.test.ts`.
- [ ] **Step 3: Fix `test/build.test.ts`.**
  - Drop the `modded` catalog entry (:18), `plugins/c` (:40-44) and `register.tsx` (:49).
  - Keep `put(root, 'plugins/b/plugin.json', { description: 'B' })`, which only-claude's manifest needs. Drop only its
    `extensions` key.
  - Drop the mod assertions (:56-62, :72, :74), and remove `'modded'` from the loop at :65 while keeping the loop.
  - Keep :73 and :76.
- [ ] **Step 4: Remove the plugin parts.**
  - Delete `palette.json`, the five mod files and `tsconfig.json`, and the `themes` and `extensions` entries in
    `plugin.json`.
  - Delete the lint-allowlist entry (:14-17, and the comma at :13), the `.gitignore` line
    `plugins/**/.claude-plugin/types/`, and the `.gitattributes` line `plugins/default/themes/*.json text eol=lf`.
  - Delete the test "hand-typed Night City colours are in the palette" (`scripts/repo-facts.test.mjs:43-65`).
- [ ] **Step 5: Remove the mods suite.**
  - In `scripts/test.mjs`, remove `GLOBS` at :13, :33, the suite at :72-122, `USAGE` at :144, `needsTrees` at :182,
    and the seven imports that become unused.
  - In `scripts/test.test.mjs`, delete `CLAUDE_SH`/`CLAUDE_CMD`, the mods parts of the "missing tool" test, the
    "mods suite… temp copy" test (:166-208), `mods:` at :261, and the `.claude-plugin` mkdir at :59.
  - In `test.yml`, :52 becomes `node scripts/test.mjs --strict repo node`, and the step name at :42 becomes
    "Claude Code, for plugin validate".
- [ ] **Step 6: Verify.**
  - Run `npm run build:harnesses`, then `npm test` and `npm run typecheck`, and expect PASS.
  - `.claude-plugin/dead-skills/` has no `themes/`, no `skills/setup-night-city` and no `.tsx` file, and its
    `hooks/hooks.json` has no `modules` (`targets/claude-code.ts:104-110` writes them there).
  - `.agents/plugins/dead-skills/` has no `themes/`.
- [ ] **Step 7: Commit:** "Remove the Night City theme and UI mod and the compiler support for both."

### Task 4: Remove the notifications and Onibi

**Does:** The desktop notifications, their icon and the mascot artwork go. The shared hook runtime keeps only the
start-of-session rules.
**Depends on:** Task 3
**Adds:** nothing new
**Size:** ~990

**Files:**

- Delete: `plugins/default/hooks/lib.mjs`
- Delete: `plugins/default/hooks/lib.test.mjs`
- Delete: `plugins/default/icon.png`
- Delete: `plugins/default/assets/mascot.png`
- Delete: `plugins/default/assets/mascot-512.png`
- Delete: `scripts/draw-mascot.mjs`
- Delete: `scripts/draw-mascot.test.mjs`
- Modify: `plugins/default/hooks/hooks.json`
- Modify: `plugins/default/plugin.json`
- Modify: `plugins/catalog.json`
- Modify: `tools/harness-compiler/src/runtime/run.mjs`
- Modify: `tools/harness-compiler/src/targets/codex.ts`
- Modify: `tools/harness-compiler/test/runtime.test.mjs`
- Modify: `tools/harness-compiler/test/fixtures/README.md`
- Modify: `scripts/ci-changes.test.mjs`
- Modify: `README.md`

- [ ] **Step 1: Write the failing test.**
  - In `test/runtime.test.mjs`, change `'notifications'` to `'rules'` at :91 and :180.
  - Delete "shared launch expectations keep notification hooks advisory and bounded" (:115-121).
  - Add an assertion that `--handler notifications` exits non-zero with "Unknown handler".
  - Run it and expect FAIL.
- [ ] **Step 2: Cut the runtime and its inputs.**
  - `run.mjs` drops the `../lib.mjs` import, so `handlers` becomes `{ rules: startupRules }`, and it drops the
    notifications dispatch (:81-82). The event allow-list at :72 stays, since the spec keeps the event vocabulary.
  - `hooks.json` keeps only the `session.started` rules hook, and its description says so.
  - `catalog.json:5` becomes `["rules.md", "hooks/rules.mjs"]`.
- [ ] **Step 3: Remove the files.** Delete `lib.mjs`, its test, `icon.png`, `assets/` and both draw-mascot files.
      Remove the README.md banner (:3).
- [ ] **Step 4: Fix the remaining text.**
  - `plugin.json`'s description becomes "Default bundle: global instructions and Context7."
  - `DESCRIPTIONS['dead-skills']` (`targets/codex.ts:14`) becomes "Shared coding conventions and Context7 setup for
    Codex."
  - Reword `test/fixtures/README.md:30-35`.
  - Drop the lib and register path pairs from `scripts/ci-changes.test.mjs:213-218`, and keep the rules pair.
- [ ] **Step 5: Verify.** Run `npm run build:harnesses`, then `npm test` and `npm run typecheck`, and expect PASS.
      The built Claude `hooks/hooks.json` holds only SessionStart.
- [ ] **Step 6: Commit:** "Remove the desktop notifications and the Onibi artwork."

### Task 5: Docs true to the code

**Does:** Every doc and description says only what remains: the rules, Context7, the installer's colours, and the
cleanup.
**Depends on:** Task 2, Task 4
**Adds:** nothing new
**Size:** ~200

**Files:**

- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `CLAUDE.md`
- Modify: `GLOSSARY.md`
- Modify: `THIRD_PARTY.md`
- Delete: `docs/components/night-city.md`
- Modify: `docs/components/installer.md`
- Modify: `docs/components/harness-compiler.md`
- Modify: `plugins/default/README.md`
- Modify: `scripts/flows-uses.mjs`

- [ ] **Step 1: Root docs.**
  - `README.md`:
    - In :43-44, drop the notifications, the native themes, the UI mods and "Status lines", since nothing sets a
      status line any more.
    - In :53-55, dead-skills "carries Context7 and my global rules".
    - :79-80 becomes "An optional toggle adds dcg", plus one sentence: each run removes the Night City settings and
      the Codex theme that earlier versions wrote.
    - Delete :92-94.
  - `AGENTS.md`:
    - In :21-23, keep the 0.3.0 retirement sentence and drop the rest.
    - Drop "and mascot artwork" at :70, the mod-tests bullet at :145-147, `themes` and `extensions` at :177, and the
      UI-mods sentence at :180-181.
  - `CLAUDE.md:5-7`: keep the identifiers rule, and drop the Night City theme, the UI mods and the "Claude engine
    modules" sentence.
- [ ] **Step 2: Glossary and credits.**
  - `GLOSSARY.md:45` becomes "the global rules and Context7, on every machine". At :226-227, drop "and the Claude
    theme rendered from the shared palette".
  - `THIRD_PARTY.md:136-139`: the heading becomes "Night City (installer colours)", and the text names `NIGHT_CITY`
    in `tools/installer/ui/view.ts`.
- [ ] **Step 3: Component docs.**
  - Move the installer-colour and output-style paragraphs of `docs/components/night-city.md` into
    `docs/components/installer.md`.
  - Add one cleanup paragraph there: the exact values `mergeSettings` deletes, that the ccstatusline config is left
    alone, and the Codex order (the line first, then the `.tmTheme` only while nothing names it, with a hint
    otherwise). Say the cleanup stays in for good, and that rewrites keep the file's mode.
  - At :9-10, "`assets/` the shipped configs and `tools.json`" becomes "`assets/` `tools.json`".
  - Delete `night-city.md`.
  - Remove "theme, " from `harness-compiler.md:7`.
- [ ] **Step 4: Plugin docs.**
  - Rewrite `plugins/default/README.md` down to the rules, Context7 and a "## Hooks" section about `session.started`
    only. Name no harness path or command there (`~/.claude`, `~/.codex`, `CODEX_HOME`, `.claude-plugin`,
    `CLAUDE_PLUGIN_ROOT`, `CLAUDE_CONFIG_DIR`, `claude plugin`, `codex plugin`/`mcp`): `harness-compiler lint` fails
    on them under `plugins/` (`src/lint.ts:17-28`).
  - In `scripts/flows-uses.mjs:72`, drop "and mods" from the comment.
- [ ] **Step 5: Verify.**
  - `npm test` passes.
  - `rg -n -i 'night.?city|onibi|mascot|ccstatusline|setup-night-city|notification' README.md AGENTS.md CLAUDE.md GLOSSARY.md docs/components plugins/default`
    shows only the intended hits: the installer's palette and the cleanup text.
  - Run `treefmt` on the changed files.
- [ ] **Step 6: Commit:** "Bring the docs in line with the Night City removal."
