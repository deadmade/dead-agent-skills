Source check (2026-12-03, a fresh agent on another model): 15 confirmed, 3 partly supported, 1 not supported, 0
couldn't open; the binary fallback (inferred) confirmed with `strings` on 2.1.334, TUI not run. Corrections are
applied in place below.

Gaps: Claude Code's official docs say nothing about a `custom:` theme id whose theme is gone; the fallback below comes from strings in the local Claude Code 2.1.334 binary (minified, not official). Not done: a live TUI check, and how the Codex package installs our theme. No project found that retires a plugin-shipped theme plus installer-written settings in one step; the examples are neighbours.

# Prior art: retiring a shipped theme and the settings that point at it

## What the hosts do with a missing theme

- Claude Code: `theme` may be `custom:<plugin-name>:<slug>` ([settings-reference](https://code.claude.com/docs/en/settings-reference.md), `theme`). In 2.1.334 the resolver takes the custom theme's base `|| "dark"` with no overrides, so a stale id renders as plain `dark`, no crash [inferred, local binary]. Any other unknown string is dropped by the schema (`.catch(undefined)`) [same].
- Codex: `tui.theme` is a syntax-highlighting override only ([config-reference](https://learn.chatgpt.com/docs/config-file/config-reference), `tui.theme`). A missing name warns `Theme "x" not found. Using the default theme.` and picks catppuccin latte or mocha by terminal background ([highlight.rs](https://raw.githubusercontent.com/openai/codex/refs/heads/main/codex-rs/tui/src/render/highlight.rs), `validate_theme_name`). The setting is not rewritten.
- ccstatusline keeps its config at `~/.config/ccstatusline/settings.json` and says uninstall preserves it ([README](https://github.com/sirmalloc/ccstatusline), Quick Start).

## Approaches

**A. Delete shipped files, reset only settings we can prove we wrote**

- Shape: remove theme, mod and config file; in `settings.json` unset `theme` only if it starts with our id, `statusLine` only if it is ours.
- Used by: ccstatusline `uninstallStatusLine` backs up, then deletes `statusLine` and its own hooks in one write, and aborts on an unreadable file ([claude-settings.ts](https://raw.githubusercontent.com/sirmalloc/ccstatusline/main/src/utils/claude-settings.ts)). oh-my-zsh `uninstall.sh` saves the current `.zshrc`, restores the pre-install copy only on a yes, and warns about a leftover `source` line ([uninstall.sh](https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/uninstall.sh)).
- Good at: no dangling id; user edits survive [inferred].
- Cost: an ownership test per key. `syntaxHighlightingDisabled: true` is written for everyone with no marker, so ours and the user's look the same [inferred, from `mergeSettings`].
- Bad fit: keys without a marker. ccstatusline deletes `statusLine` whoever owns it [source].

**B. Delete shipped files only, leave settings alone**

- Shape: ship the removal; touch no user settings.
- Used by: VS Code at startup falls back to the default theme in memory and writes nothing ([workbenchThemeService.ts](https://raw.githubusercontent.com/microsoft/vscode/main/src/vs/workbench/services/themes/browser/workbenchThemeService.ts), `initializeColorTheme`; `writeConfiguration` returns on an undefined target in [themeConfiguration.ts](https://raw.githubusercontent.com/microsoft/vscode/main/src/vs/workbench/services/themes/common/themeConfiguration.ts)). oh-my-zsh prints `theme 'x' not found` and loads none ([oh-my-zsh.sh](https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/oh-my-zsh.sh)).
- Good at: no JSON-rewrite risk [inferred].
- Cost: Codex keeps warning while the name stays [inferred, from `set_theme_override`]; Claude lands on `dark`, not `auto`, on a light terminal [inferred]; the stale `statusLine` and env keys stay.
- Bad fit: Codex users; anyone who wants `/config` to show a valid theme [inferred].

**C. One-release remap to a built-in, then drop the code**

- Shape: installer rewrites the retired id to `auto`; the remap stays N releases.
- Used by: VS Code rewrites legacy ids on startup (`migrateColorThemeSettings`), and on live removal writes the default theme (`'auto'` target) and remembers the old id for a reinstall (`prevColorId`). This repo already remaps `custom:night-city:night-city` in `mergeSettings`.
- Good at: an explicit, valid value [inferred].
- Cost: needs an installer rerun; marketplace auto-update brings a dead-skills without the theme without one (repo AGENTS.md), leaving a window with a stale id, which approach B's fallback covers [inferred].
- Bad fit: machines that never rerun the installer [inferred].

**D. Keep a stub theme (name and base only)**

- No project found doing this. In 2.1.334 it renders like the missing-theme fallback, so it buys nothing at runtime [inferred].

## Pitfalls

- Deleting `theme` from `settings.json` can bring back an older `theme` in `~/.claude.json`, which applies when no settings file sets it ([settings-reference](https://code.claude.com/docs/en/settings-reference.md), `theme`) [source].
- `theme` and `syntaxHighlightingDisabled` also work in project, local and managed files (same page, Scope lines); the installer reaches user scope only [inferred].
- Settings are strict JSON; a bad file raises a Settings Error ([settings](https://code.claude.com/docs/en/settings.md), Fix a broken settings file). Parse, edit, write whole, back up first [inferred]; ccstatusline gives backups the source file's mode ([claude-settings.ts](https://raw.githubusercontent.com/sirmalloc/ccstatusline/main/src/utils/claude-settings.ts)) [source].
- Claude applies most settings edits to the running session without a restart; the page lists exceptions and doesn't name `theme` ([settings](https://code.claude.com/docs/en/settings.md), When edits take effect).
- Plugin themes are read-only; a `/theme` edit saves a copy under `~/.claude/themes/` ([components](https://code.claude.com/docs/en/plugins/components.md), Themes and output styles) [source]. Those copies are the user's and not dangling [inferred].
- Uninstall deletes the plugin's options, secrets and data directory ([cli-reference](https://code.claude.com/docs/en/plugins/cli-reference.md), What an uninstall deletes and keeps) [source]; the page doesn't say what happens to settings keys.
- OSC 11 sets the terminal background, OSC 111 resets it ([ctlseqs](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html), Operating System Commands). Removing the mod mid-session skips its reset; `printf '\033]111\007'` clears it [inferred; the mod's README says the same after a kill].
- Claude fixed a launch crash on a malformed `theme` value in `~/.claude.json` in 2.1.277 ([changelog](https://code.claude.com/docs/en/changelog.md)); write only values Claude accepts [source].
