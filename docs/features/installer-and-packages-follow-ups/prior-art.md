# Prior art: installer and package follow-ups

Source check (a fresh agent, every link opened): 30 confirmed, 1 partly supported and corrected here, 0 not supported,
0 couldn't open. Of the inferred claims, 2 did not follow from a cited page; they are marked.

## Not researched

- No documented minimum Claude Code version for `renames` or `forceRemoveDeletedPlugins`, so support in 2.1.319 is unverified.
- The fields `plugin update --json` adds beyond `command`, `outcome`, `message` are not listed in the [CLI reference](https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-json-result). Nothing was run.
- Several searches timed out. Chrome's proxy variable names (its man page) were not opened. Codex and Antigravity docs and source are unpinned (`main`/latest).

## (a) Removing plugins no longer shipped

**1. The catalog declares it.** `renames: {old: null}` plus `forceRemoveDeletedPlugins: true`. Used by Claude Code marketplaces ([docs](https://code.claude.com/docs/en/plugins/host-marketplace.md#rename-or-remove-a-plugin)).

- Good: `null` drops the old key from user, project and local settings; forced removal uninstalls at session start [source].
- Cost: it acts only after the user's marketplace copy refreshes; project/local removal covers only the session's folder; managed-only installs stay [source]. Third-party auto-update is off by default ([loading](https://code.claude.com/docs/en/plugins/loading.md#which-marketplaces-and-plugins-auto-update)) [source].
- Constraints: "Treat `renames` as append-only history." On 2.1.348+, a marketplace source with a non-default `path` keeps removed plugins [source, same page].
- Bad fit: if other code reads the installed list to learn what was retired, since the host changes it first [inferred].

**2. Reconcile against a desired list.** The tool uninstalls what its list lacks: [`brew bundle cleanup`](https://docs.brew.sh/Manpage) ("Uninstall all dependencies not present in the `Brewfile`"; prompts without `--force`), and this installer.

- Good: can ask first [inferred]. Works on any host version [inferred, no page says it].
- Cost: only runs when the user runs it [inferred].

**3. Orphan pruning.** `claude plugin prune` removes only unneeded auto-installed dependencies and "never removes a plugin you installed yourself" ([CLI](https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-prune)). Bad fit for retired plugins users chose [inferred].

## (b) Environment for Codex MCP servers

Codex's Unix default is HOME, LOGNAME, PATH, SHELL, USER, `__CF_USER_TEXT_ENCODING`, LANG, LC_ALL, TERM, TMPDIR, TZ ([utils.rs, `DEFAULT_ENV_VARS`](https://raw.githubusercontent.com/openai/codex/main/codex-rs/rmcp-client/src/utils.rs)). **The comment "only HOME, LANG and PATH" in `codex-antigravity.ts` is wrong.** Windows has a list of its own, with LOCALAPPDATA, APPDATA, SYSTEMROOT and others ([shell_environment.rs](https://raw.githubusercontent.com/openai/codex/main/codex-rs/protocol/src/shell_environment.rs)). Listed names that are unset are skipped; custom CA variables are forwarded anyway [source, utils.rs].

**1. Safe default plus a named allowlist.** `env_vars`: "Additional environment variables to whitelist" ([config reference](https://learn.chatgpt.com/docs/config-file/config-reference)). The MCP [TypeScript](https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/v1.x/src/client/stdio.ts) and [Python](https://raw.githubusercontent.com/modelcontextprotocol/python-sdk/v1.x/src/mcp/client/stdio/__init__.py) SDKs do the same with a smaller default plus explicit `env`.

- Good: unrelated secrets stay out [inferred].
- Cost: every variable a server or its libraries read must be listed [inferred].

**2. Inherit policy.** Codex _shell commands_ (not MCP) offer all/core/none, with `*KEY*`, `*SECRET*`, `*TOKEN*` excludes (shell_environment.rs). A plugin cannot choose this for MCP [inferred].

**3. Literal `env` with placeholders.** Antigravity's `env` with `${VAR}` for declared variables ([build plugins](https://antigravity.google/docs/build-plugins/#plugin-path-variables)). Bad fit for optional pass-through, since it prompts the user [inferred].

What the listed names must cover:

- reqwest reads `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY` and lower-case forms by default ([docs.rs](https://docs.rs/reqwest/latest/reqwest/#proxies)). That section does not mention `NO_PROXY`; forwarding the proxy without it would send excluded hosts to the proxy [inferred, no page says it; reqwest 0.13.5's own source reads `NO_PROXY` and `no_proxy` in `src/proxy.rs`].
- Chromium on Linux uses GNOME/KDE settings, else flags or environment variables ([proxy_config](https://chromium.googlesource.com/chromium/src/+/main/docs/linux/proxy_config.md)).
- Unset `XDG_DATA_HOME` means `$HOME/.local/share`; relative values are invalid ([XDG](https://specifications.freedesktop.org/basedir/latest/#variables)).
- Pitfall: plugin users have no good way to add values to a plugin's server; a partial `config.toml` override breaks it ([codex#24401](https://github.com/openai/codex/issues/24401), issue report).

## (c) Antigravity secret field

No. The documented `variables` fields are `name`, `title`, `description`, `link` ([table](https://antigravity.google/docs/build-plugins/)). Neither that page nor the [MCP page](https://antigravity.google/docs/mcp) mentions masking, a secret type or storage for them. That does not show whether the dialog masks input.

## (d) Reporting after a failed refresh

**1. Carry on with the stale index, and say so.** `claude plugin install` proceeds from cache and reports `marketplace not refreshed` ([loading](https://code.claude.com/docs/en/plugins/loading.md#when-claude-code-refreshes-a-marketplace-before-an-install)). Homebrew records fetch failures and prints them; auto-update exits quietly ([update.sh](https://raw.githubusercontent.com/Homebrew/brew/main/Library/Homebrew/cmd/update.sh)).

- Good: works offline. Cost: "latest" means latest in cache [inferred].

**2. Fail the refresh and skip upgrades.** `apt-get update -e any`: "Fail the update command if any error occured, even a transient one" ([apt-get](https://manpages.debian.org/bookworm/apt/apt-get.8.en.html)); a script then stops before `upgrade`.

- Good: no false success [inferred]. Bad fit: one failed source blocks upgrades from reachable ones [inferred].

**3. Report the measured outcome per item.** rustup prints `updated` / `unchanged` / `update failed` with versions, and exits non-zero on any error ([common.rs](https://raw.githubusercontent.com/rust-lang/rustup/main/src/cli/common.rs)).

- Here: read `version` from `plugin list --json` afterwards ([schema](https://code.claude.com/docs/en/plugins/cli-reference.md#json-output)) [inferred].
- Bad fit alone: an unchanged version does not prove it is the newest [inferred].

**Pitfall:** `claude plugin update` refreshes the marketplace itself, and on failure printed "already at the latest version" with exit 0 ([claude-code#94516](https://github.com/anthropics/claude-code/issues/94516), issue report against 2.1.236). So keep the refresh failure in the summary even when versions are measured [inferred].
