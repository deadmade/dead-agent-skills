# The installer

`tools/installer/`.

`tools/installer/`: TypeScript, by layer. `install.ts` is the entry point and only runs the flow (read state, screens,
steps, summary); `context.ts` holds the shared paths, version and summary lines; `core/` the pure decisions by topic
(`settings`, `plugins`, `binaries`, `options`, `config`, `catalog`, `agents`, `codex`, `rules-migration`, `release`,
`tools`: pins and what to download); `system/` everything that touches the OS (file writes and clean-slate
backup/delete, processes, downloads); `steps/` one file per thing the installer applies; `ui/` the screens; `assets/`
`tools.json`, the manifest of every downloaded tool (dcg comes from its own
upstream install script, `dcgCommand` in `core/options.ts`; `core/tools.ts` resolves the manifest; a tool's `plugin`
names the Claude Code package `scripts/place-binaries.mjs` writes it into at release; bump a pin with
`npm run sync -- apply agent-browser`), and `i-have-adhd/`, the vendored default output style (refreshed with
`npm run sync -- apply i-have-adhd`).

On Claude Code the plugins carry web-mcp, ado-mcp, http-runner and agent-browser in `libexec/` (ADR 0018). The
Claude step downloads none of them. It runs
`agent-browser install` with web-mcp's shipped copy and deletes the old copies of web-mcp, ado-mcp, http-runner and
agent-browser in `~/.claude/bin`, with their `.old-*` and `.tmp-*` leftovers, once their plugin is not installed or its
installed folder carries them (`retiredCopies`; until then a summary line asks for a rerun). It checks that node is on
the PATH Claude Code gets
(`hostNode`: the login shell's on Linux; on Windows only its own, a weak check since npx's node is always on it), because the plugins'
hooks are Node scripts. A login shell that fails or takes over 10 s gets a "not checked" or "took too long" line
instead of "missing". The Codex step is unchanged: it
downloads the binaries and registers them by absolute path, so Codex needs a rerun for new ones.

No runtime npm dependencies: Node's standard library only (`typescript` and `@types/node` are devDependencies, for
`npm run typecheck` and the build). New logic goes into `core/` or `system/` with a test next to it, not into
`install.ts` or a step. `core/release.ts` reading `package.json` and `core/tools.ts` reading `assets/tools.json` at load
time are the two exceptions, needed to make each the single owner of the repository slug and of the tool pins.

The leftovers step (`steps/leftovers.ts`) cleans what retired plugins left, keyed on what is on disk, since Claude Code
may have uninstalled the plugins already. When headroom-trim's data folder exists, the server on its fixed port 47811
is asked to stop and the folder is deleted, before the plugin step. When an old uv copy of the installer's exists
(`<config>/bin/uv`; on Codex also `<codex home>/dead-agent-skills/bin/uv`), `uv tool list` runs and `graphifyy` and `serena-agent` are
uninstalled if listed; only when all of that succeeded do `uv cache clean` run and the copy go, with its `.old-*` and
`.tmp-*` siblings. Otherwise it stays, with a summary line, for the next rerun. Each uv run is killed after 2 minutes
(`uv cache clean` waits for a cache lock that a running `uvx` server may hold); a failed cache clean gets a summary
line but doesn't keep the copy. uv's managed Pythons stay (a user venv
may use them); the summary names their folder, and `~/.serena` and the `.serena/` folders in repositories when
serena-agent was found. Codex removes the serena plugin and its MCP entry through `RETIRED` in `core/codex.ts`.

Earlier installers also set up the Night City theme, its terminal settings and the ccstatusline status line. Nothing
writes them any more, and the cleanup stays in for good, since a machine may skip any number of releases.
`mergeSettings` (`core/settings.ts`) deletes only the exact values those installers wrote or migrated: `theme` set to
`custom:dead-skills:night-city` or `custom:night-city:night-city` (a `/theme` pick of the removed theme, which
installers moved to the new id), `syntaxHighlightingDisabled: true`,
`env.CLAUDE_CODE_TMUX_TRUECOLOR: "1"`, `preferredNotifChannel: "notifications_disabled"`, and the whole `statusLine` when
its `command` is exactly `ccstatusline`. A value set since stays. `~/.config/ccstatusline/settings.json` is left alone:
it may be the user's by now. The Codex step (`cleanCodexNightCity` in `system/harness-setup.ts`) first removes the exact
line `theme = "night-city"` from the `[tui]` table of `config.toml`, when that is a regular file
(`withoutNightCityTheme` in `core/codex.ts`). It then deletes `$CODEX_HOME/themes/night-city.tmTheme`, a regular file
in a real folder only, and only while `config.toml` no longer names
`"night-city"` or `'night-city'`; otherwise it keeps the file and prints a hint. It reads only that `config.toml`: a
theme chosen in a project's `.codex/config.toml` or with `-c` doesn't keep the file. A failure becomes one line in the
step's failures and the step goes on. Rewrites keep a regular file's mode (`writeAtomic` in `system/files.ts`).

The installer's own colours are Night City's palette: `paint` (`ui/view.ts`) maps named colours to the `NIGHT_CITY`
table where the terminal has 24-bit colour and leaves the rest to `styleText`.

The default output style is i-have-adhd. `steps/output-style.ts` writes the vendored `assets/i-have-adhd/i-have-adhd.md`
to `~/.claude/output-styles/i-have-adhd.md` on every run when it differs, overwriting a hand edit (the installer owns
that name), before the settings step and again after a clean slate's delete. The file's output-style frontmatter is
built at sync time from upstream's skill (`tools/upstream-sync/src/adapters/i-have-adhd.ts`). A symlinked
`output-styles` folder or file that already holds the identical style counts as in place; one that differs is left
alone and reported. To customise the style, copy it under another file name, change its `name:`, and set `outputStyle`
to that name. Only when the file is in place (`ensureOutputStyle` returns true) does `mergeSettings` set `outputStyle`
to `i-have-adhd`, on every run, when it is unset, `Concise` or `concise` (earlier installers wrote the last two, and a
hand-picked `Concise` can't be told apart); another style stays. Otherwise `concise` still becomes `Concise`.
Earlier installers shipped their own `concise` style, whose file (`~/.claude/output-styles/concise.md`) is deleted
when its frontmatter still matches. It is part of the Claude Code setup only; the Codex step does not touch it.

Programs start through `system/proc.ts` (`which`, `start`/`startSync`), never by bare name: on Windows that searches the
current folder first, and a `.cmd` shim needs cmd.exe. The one exception is `system/net.ts`'s `tar` (System32's on
Windows, elsewhere `which` with a bare `tar` as the fallback).

Node runs the `.ts` files as they are (type stripping; Node 26+, `engines`), so only erasable syntax: no `enum`,
`namespace` or parameter properties (`erasableSyntaxOnly`), and imports name the `.ts` file.

Node won't strip types under `node_modules`, so npx can't run them: `release.yml` packs the installer (`npm pack`, whose
`prepack` builds the native distributions and runs `tsc` and writes `tools/installer/**/*.js`, gitignored) as
`installer.tgz` on the release, and users run `npx --allow-remote=root <release>/latest/download/installer.tgz` (npm 12
refuses tarball URLs without the flag). npx caches by URL and keeps running the first installer it fetched
(`--prefer-online` too), so each run reads the tag `latest/` redirects to and, when it is newer, hands over to that
release's versioned URL (`newerInstaller`).
