# Remove Night City: spec

<!-- Revised 2026-12-03 after plan review round 1 (F1-F3): goal 6, goal 7 and Constraints. Gate 1 reopened for those items. -->

## Intent

Night City has become dead weight. The owner mostly runs t3code now, so the Claude Code theme, its UI mod, the
ccstatusline look, the mascot and the desktop notifications go unused, and they aren't happy with them anyway. Remove
all of it except the installer's own coloured screens. Leave machines that already installed it clean, without stale
settings that point at things that no longer ship.

Read against `origin/main` (6b36ede1). Local `main` is 44 commits behind. File references are to `origin/main`.

## Goals

1. **Theme gone.** `plugins/default` ships no theme: no `themes/palette.json`, no `themes` entry in `plugin.json`, no
   built Claude `themes/night-city.json`, no Codex `night-city.tmTheme`, and no `setup-night-city` skill on either
   harness.
2. **UI mod gone.** `hooks/register.tsx`, `background.ts` and `words.ts` are removed, with their tests, the `extensions`
   entry, `plugins/default/tsconfig.json` and its lint-allowlist entry. That removes the OSC 11 background, the
   spinner and turn-end words, and the `JACKED OUT` reaction.
3. **Onibi gone.** `assets/mascot.png`, `assets/mascot-512.png`, `icon.png`, `scripts/draw-mascot.mjs` and its test are
   removed, and so is the README banner.
4. **Notifications gone.** `hooks/lib.mjs` and its test are removed. `hooks/hooks.json` keeps only the
   `session.started` rules hook. `catalog.json` drops the `icon.png` and `hooks/lib.mjs` resources. The packaged hook
   runtime (`tools/harness-compiler/src/runtime/run.mjs`) keeps only the `rules` handler and no longer imports
   `../lib.mjs`.
5. **Compiler support removed.** No plugin uses the harness compiler's `themes` support or its `extensions` (ui-mod)
   support any more, so both go: the schema fields, model types, load and emit code, the per-target theme and module
   output, the theme-setup skill templates, and their tests and fixtures. With the fields gone from the schema, a
   stray `themes` or `extensions` key fails validation.
6. **Installer stops writing Night City settings.** `mergeSettings` stops setting `syntaxHighlightingDisabled`,
   `CLAUDE_CODE_TMUX_TRUECOLOR`, the old-theme-id migration and `preferredNotifChannel`. The ccstatusline toggle goes:
   its step, its two config assets, `isShipped`, its option, its summary line, and the `ccstatusline` binary check.
   The Codex step no longer copies a theme.
7. **Installer cleans up what it wrote** (approach A). On every run:
   - `theme` is deleted when it equals `custom:dead-skills:night-city` or `custom:night-city:night-city`.
   - `syntaxHighlightingDisabled` is deleted when it is `true`.
   - `env.CLAUDE_CODE_TMUX_TRUECOLOR` is deleted when it is `"1"`. (`env` never ends up empty, because
     `mergeSettings` always writes two defaults into it.)
   - `preferredNotifChannel` is deleted when it is `"notifications_disabled"`.
   - `statusLine` is deleted when its `command` is exactly `ccstatusline`, which is what the installer wrote
     (`settings.ts:34`). A ccstatusline set up another way, for example `npx -y ccstatusline@latest`, is left alone.
     The current `isOurStatusLine` matches any command containing the word, which is too broad now that this runs
     on every installer run, so it is narrowed or replaced.
   - `~/.config/ccstatusline/settings.json` is left alone. Once our `statusLine` is gone, the file does nothing, and
     ccstatusline's own uninstall keeps it too (prior-art.md). Owner's pick at plan review F1, 2026-12-03: deleting
     it couldn't be tied to whose status line still runs.
   - Codex, in this order (owner's pick at plan review F2):
     1. In `$CODEX_HOME/config.toml`, the line `theme = "night-city"` is removed from the `[tui]` table, together
        with its line break. Only that exact line goes. Nothing happens when `config.toml` is missing or is a
        symlink. The edit is pure text, like the existing `mcpEnvironment` edit (`steps/codex.ts:285-291`). Owner's
        pick, 2026-12-03: without the line, Codex would warn "Theme not found" on every start.
     2. Then `$CODEX_HOME/themes/night-city.tmTheme` is deleted, if it is a regular file and `config.toml` no longer
        holds the quoted whole value `"night-city"` or `'night-city'` (left by a single-quoted value, a trailing
        comment, or a symlinked config the installer can't edit; a project path containing `night-city` doesn't
        count). A failure in this cleanup becomes one failures line, and the Codex step goes on (owner's picks at
        plan review round 2, S1 and S2). Otherwise the file stays, and the summary says to remove `theme = "night-city"` where
        `config.toml` is managed. A symlink or a non-file is never deleted. Only `themes/` and the file itself are
        checked with `lstat`, so a symlinked `$CODEX_HOME` still works.
   - Known limits, accepted at plan review: the Codex cleanup runs only when the Codex step runs (Codex selected and
     on PATH); the line edit doesn't understand TOML multi-line strings; a symlinked
     `settings.json` gets no list of the stale keys; and the value-keyed deletes also remove the same values if a
     user sets them by hand later. Found at the final review: the `.tmTheme` goes by its fixed name, so a user's own
     `night-city.tmTheme` selected by the exact `[tui]` line loses both (the old installer kept a differing file).
     Found at /review-code: only `$CODEX_HOME/config.toml` is read, so a theme chosen in a project's
     `.codex/config.toml` or with `-c` doesn't keep the file.
   - Measured on the owner's machine: `/theme` saved the pick in `~/.claude/settings.json`
     (`"theme": "custom:dead-skills:night-city"`), and `~/.claude.json` holds no `theme`. Codex's `config.toml` has
     `theme = "night-city"` under `[tui]`.
8. **Installer colours unchanged.** `ui/view.ts`'s `NIGHT_CITY` map and `paint` stay exactly as they are.
9. **Docs true to the code.** README.md, AGENTS.md, CLAUDE.md, GLOSSARY.md, THIRD_PARTY.md, `plugins/default/README.md`,
   `plugin.json` and the Codex package `description`s, `docs/components/harness-compiler.md` and
   `docs/components/installer.md` describe only what remains. `docs/components/night-city.md` is deleted.

## Pictures

Files that go, with their line counts on `origin/main` (about 1,630 lines in these alone), and the files that
change because they reference them. This is predicted from the grounding; the plan settles the full list.

```files
- plugins/default/themes/palette.json  106 lines; the theme
- plugins/default/hooks/register.tsx  70; the UI mod
- plugins/default/hooks/background.ts  59; OSC 11 background
- plugins/default/hooks/words.ts  41; spinner and turn words
- plugins/default/hooks/register.test.ts  104
- plugins/default/hooks/background.test.ts  98
- plugins/default/hooks/lib.mjs  169; notifications
- plugins/default/hooks/lib.test.mjs  165
- plugins/default/tsconfig.json  17; only for the mod
- plugins/default/icon.png  notification icon
- plugins/default/assets/mascot.png  Onibi
- plugins/default/assets/mascot-512.png  Onibi, README banner
- scripts/draw-mascot.mjs  513; draws the PNGs
- scripts/draw-mascot.test.mjs  62
- tools/harness-compiler/src/transforms/themes.ts  60; palette to Claude and Codex themes
- tools/harness-compiler/test/themes.test.ts  95
- tools/installer/steps/ccstatusline.ts  31; the toggle's step
- tools/installer/assets/ccstatusline.json  stock config, kept only to be recognised
- tools/installer/assets/ccstatusline-night-city.json  Night City config
- docs/components/night-city.md  38
~ plugins/default/plugin.json  drops themes and extensions
~ plugins/default/hooks/hooks.json  keeps only session.started
~ plugins/catalog.json  drops icon.png and hooks/lib.mjs
~ tools/harness-compiler/src/runtime/run.mjs  only the rules handler
~ tools/harness-compiler/src/schema/manifest.ts  drops themes and extensions
~ tools/harness-compiler/src/targets/claude-code.ts  no theme or module output
~ tools/harness-compiler/src/targets/codex.ts  no theme output
~ tools/installer/core/settings.ts  stops writing; deletes our leftovers
    ~ mergeSettings  deletes the keys we wrote
~ tools/installer/steps/codex.ts  calls the Codex cleanup
~ tools/installer/system/harness-setup.ts  installCodexTheme goes
    - installCodexTheme  replaced by the cleanup
    + cleanCodexNightCity  the tui line first, then the tmTheme
~ scripts/repo-facts.test.mjs  palette drift check goes
plugins/catalog.json uses plugins/default/hooks/lib.mjs
tools/harness-compiler/src/runtime/run.mjs uses plugins/default/hooks/lib.mjs
tools/installer/steps/codex.ts uses tools/installer/system/harness-setup.ts
```

What the installer does on an existing machine at its next run (goal 7). Every delete is keyed on a value we wrote.

```mermaid
flowchart LR
  run[installer run] --> merge[mergeSettings]
  merge -->|value is exactly ours| k[delete theme, highlighting, truecolor, notif channel, statusLine]
  run --> codex[Codex step] --> line[remove the tui theme line]
  line -->|nothing names night-city| d2[delete tmTheme]
  line -->|still named| hint[keep tmTheme, print a hint]
```

## Non-goals

- Changing the installer's look.
- Changing the rules hook (`rules.md`, `hooks/rules.mjs`), Context7, the `outputStyle` default or any other setting
  `mergeSettings` writes.
- Changing the neutral hook event vocabulary (`turn.finished`, `permission.requested` and the rest in `model.ts` and the
  targets' event maps). It is generic, and a future hook may use it.
- Removing a picked theme from project, local or managed settings files, or from `~/.claude.json`. The installer only
  reaches user settings.
- Editing anything in Codex's `config.toml` other than the one `[tui]` theme line.

## Anti-goals

- Deleting a setting or file the installer can't tie to itself: a `theme` other than the two Night City ids, a
  status line other than the exact `ccstatusline` command, any ccstatusline config, a `.tmTheme` symlink, or a
  `.tmTheme` that `config.toml` still names.
- Touching `docs/features/*` history beyond what check-repo requires.

## Constraints

- The repo's AGENTS.md rules apply: Node standard library only in the installer, erasable TypeScript, new installer
  logic in `core/` or `system/` with a test beside it, never hand-edit `.claude-plugin/` or `.agents/plugins/`,
  `npm test` and `npm run typecheck` green, and the installer's line-coverage floor never lowered.
- Pieces that must change together:
  - The compiler and the Codex step: `steps/codex.ts:303` reads the built `.tmTheme`.
  - `icon.png`, `catalog.json:5`, `lib.mjs` and `run.mjs`: `load.ts` throws on a missing resource.
  - `palette.json`, `themes.test.ts` and `scripts/repo-facts.test.mjs:43-65`, which checks palette.json against
    `view.ts`. That check goes, and `view.ts` becomes the only copy of the palette.
- A rewritten file keeps its mode. `writeAtomic` (`system/files.ts`) currently gives the rewritten file the umask
  default, which turns the owner's `0600` `config.toml` into `0644` (measured on the owner's machine; the reviewer
  ran the same calls). It now keeps an existing file's mode, which fixes every caller. Owner's pick at plan review
  F3.
- This ships as an ordinary patch release. Plugin users get it through marketplace auto-update, and the settings
  cleanup runs at the next installer run.

## Approaches

**What stays.** The owner picked "keep the installer colours as they are, remove the rest". Also offered: keeping the
notifications with plain wording, keeping the ccstatusline toggle with a plain config, and keeping highlighting off and
truecolor.

**Claude Code's own notifications.** Picked: stop writing `preferredNotifChannel`, and delete it while it still reads
`notifications_disabled`. Without our notifications, forcing Claude Code's off would leave none at all. Rejected:
keep forcing it off; stop writing it but leave the old value.

**Compiler support.** Picked: remove both `themes` and `extensions`. Neither has a consumer left, and git history keeps
them. Rejected: remove themes but keep mods; keep both, unused.

**Existing installs.** Picked A: clean up what we provably wrote (prior-art.md, approach A). Rejected:

- B, leave settings alone. Stale keys stay, and an orphaned status line keeps running.
- C, remap the theme id to a built-in theme. It picks a theme for the user.
- D, keep a stub theme. It buys nothing at runtime.

The known cost of A: `syntaxHighlightingDisabled: true` has no marker, so a value the user set themselves is dropped
too. Deleting `theme` can bring back an older `theme` held in `~/.claude.json` (prior-art.md, Pitfalls). Both are
accepted.

## Seams

- Ownership of leftover Night City settings: resolved in `tools/installer/core/settings.ts` (`mergeSettings`, which
  keys on exact values); never seen by `ui/`, `steps/` other than ccstatusline and Codex retirement, or
  `tools/harness-compiler`.
- Ownership of leftover Night City files: resolved in `system/harness-setup.ts` (`cleanCodexNightCity`: the Codex
  `[tui]` line and then the `.tmTheme`, keyed on the fixed name); never seen by `ui/` or `tools/harness-compiler`. The
  text edit of `config.toml` is a pure function in `core/codex.ts` (`withoutNightCityTheme`), tested there.

## Decided

These were my calls; the owner confirmed them all in grill round 1 on 2026-12-03.

- `dead-skills` keeps its name, even though it now holds only the global rules and Context7. Installs key on the
  plugin name, so a rename would retire and reinstall it everywhere.
- No ADR. Git keeps the whole theme, so reversing this isn't hard. CLAUDE.md and AGENTS.md are updated to say what is
  true now, which reverses the "Preserve Night City in both" line of `harness-independent-plugins/spec.md`.
- GLOSSARY.md is edited on the branch. `dead-skills` (line 45) becomes "the global rules and Context7", and the
  build-output entry (line 226) drops "the Claude theme rendered from the shared palette".
- ~~The ccstatusline config is recognised by keeping the two shipped configs as fingerprints.~~ Reversed by the
  owner at plan review F1 (2026-12-03): the config file is left alone (goal 7).
- The cleanup in goal 7 stays in the code for good, like the existing `outputStyle` and old-sandbox migrations. It is
  cheap and idempotent.
- `docs/components/night-city.md` is deleted. Its installer-colour and output-style paragraphs move to
  `docs/components/installer.md`. The notification paragraphs go with the notifications.
- THIRD_PARTY.md keeps the ccthemes credit, because `view.ts`'s `NIGHT_CITY` map still derives from it. The credit
  points at `tools/installer/ui/view.ts` instead of palette.json.
- `scripts/test.mjs`'s `mods` suite and the AGENTS.md mod-tests line are removed along with ui-mod support.
- Nothing saves installer choices and there is no `--ccstatusline` flag: the toggle is preselected from the current
  `statusLine` (`install.ts:169`), so it only leaves `TOGGLES`, the System page, `HINTS` and `install.ts` (verified,
  `core/options.ts:32,76,104`). The System page's blurb becomes "Command guard."

## Left to the builder

- Task order and size, provided every step leaves `npm test` and `npm run typecheck` green.
- The wording in the docs.
