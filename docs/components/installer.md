# The installer

`tools/installer/`, in TypeScript, by layer. `install.ts` is the entry point and only runs the flow (read state,
screens, steps, summary); `context.ts` holds the shared paths, version and summary lines; `core/` the pure decisions by
topic (`settings`, `plugins`, `binaries`, `options`, `config`, `release`,
`tools`: pins and where each tool is); `system/` everything that touches the OS (file writes and clean-slate
backup/delete, processes, system certificates); `steps/` one file per thing the installer applies; `ui/` the screens; `assets/`
`tools.json`, the manifest of every tool a plugin carries (`core/tools.ts` resolves the manifest; a tool's `plugin`
names the package `scripts/place-binaries.mjs` writes it into at release; bump a pin with
`npm run sync -- apply agent-browser`), and `i-have-adhd/`, the vendored default output style (refreshed with
`npm run sync -- apply i-have-adhd`).

The plugins carry web-mcp, ado-mcp, http-runner and agent-browser in `libexec/` (ADR 0018), and the installer downloads
none of them. It exits on anything but Linux x64 and Windows x64, and when `claude` is not on PATH. It runs `agent-browser install` with web-mcp's shipped copy. It
checks that node is on the PATH Claude Code gets
(`hostNode`: the login shell's on Linux; on Windows only its own, a weak check since npx's node is always on it), because the plugins'
hooks are Node scripts. A login shell that fails or takes over 10 s gets a "not checked" or "took too long" line
instead of "missing".

No runtime npm dependencies: Node's standard library only (`typescript` and `@types/node` are devDependencies, for
`npm run typecheck` and the build). New logic goes into `core/` or `system/` with a test next to it, not into
`install.ts` or a step. `core/` reads no files, with two exceptions at load time: `core/release.ts` reads `package.json` and
`core/tools.ts` reads `assets/tools.json`, which makes each the single owner of the repository slug and of the tool pins.
Tests of `system/` use the real system, so the cases for Windows are skipped elsewhere. A parser
of another program's output is tested on captured output in `core/fixtures/`, not on a shape we assume.

Rewrites of `settings.json` keep a regular file's mode (`writeAtomic` in `system/files.ts`).

Every run refreshes our marketplace (`addMarketplaces` in `steps/plugins.ts`), because `claude plugin marketplace add`
leaves an existing copy as it is; a refresh that fails is reported and the run goes on. It then updates our installed
plugins that are older than what this release ships (`outdated` in `core/plugins.ts`), except the ones picked for
removal. `claude plugin update` exits 0 when the marketplace copy has nothing newer, so the summary goes by the
`newVersion` in its answer (`reachedVersion`), and a plugin that stayed behind is a problem line. A clean slate keeps
dcg's own command in `settings.json`, because nothing else here would put it back, and drops a command that shares its
entry. A hook line that starts with dcg's path and a space, then chains another command (`dcg && fmt.sh`), is kept
whole. Built-in plugins (`…@builtin`) can't be uninstalled, so they are left out of the removal. The installer still
removes retired plugins itself, although Claude Code does too, because a run can come before the next start.

The default output style is i-have-adhd. `steps/output-style.ts` writes the vendored `assets/i-have-adhd/i-have-adhd.md`
to `~/.claude/output-styles/i-have-adhd.md` on every run when it differs, overwriting a hand edit (the installer owns
that name), before the settings step and again after a clean slate's delete. The file's output-style frontmatter is
built at sync time from upstream's skill (`tools/upstream-sync/src/adapters/i-have-adhd.ts`). A symlinked
`output-styles` folder or file that already holds the identical style counts as in place; one that differs is left
alone and reported. To customise the style, copy it under another file name, change its `name:`, and set `outputStyle`
to that name. Only when the file is in place (`ensureOutputStyle` returns true) does `mergeSettings` set `outputStyle`
to `i-have-adhd`, on every run, when it is unset; a style you chose stays.

Programs start through `system/proc.ts` (`which`, `start`/`startSync`), never by bare name: on Windows that searches the
current folder first, and a `.cmd` shim needs cmd.exe.

Node runs the `.ts` files as they are (type stripping; Node 26+, `engines`), so only erasable syntax: no `enum`,
`namespace` or parameter properties (`erasableSyntaxOnly`), and imports name the `.ts` file.

Node won't strip types under `node_modules`, so npx can't run them: `release.yml` packs the installer (`npm pack`, whose
`prepack` builds the packages, runs `tsc` and writes `tools/installer/**/*.js`, gitignored) as
`installer.tgz` on the release, and users run `npx --allow-remote=root <release>/latest/download/installer.tgz` (npm 12
refuses tarball URLs without the flag). npx caches by URL and keeps running the first installer it fetched
(`--prefer-online` too), so each run reads the tag `latest/` redirects to and, when it is newer, hands over to that
release's versioned URL (`newerInstaller`).
