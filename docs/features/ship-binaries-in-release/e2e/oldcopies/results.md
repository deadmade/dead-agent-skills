# Old copies in ~/.claude/bin: measured 2026-12-01

Branch `ship-binaries-in-release`, HEAD 0013d3b4, Linux x64, node from `nix develop`.

**Result: A PASS, B PASS.**

## Method: driver, not the full installer

The full installer couldn't be isolated for this measurement:

- `install.ts:82` exits without a TTY.
- It goes through the interactive pages.
- Before the cleanup it runs `addMarketplaces` and `applyPlugins`, which call `claude plugin marketplace add/install/update` against the network. That would rewrite the seeded `installed_plugins.json` with real install paths.

So `driver.ts`, in this folder, imports the real modules: `context.ts` (`CONFIG`, `BIN_DIR`, `done`, `failures`, `tryJson`), `core/tools.ts`, `core/plugins.ts`, `steps/binaries.ts` and `system/files.ts`. It runs install.ts:302-306 and 353-360 verbatim. **This skips `applyPlugins`** and everything from lines 307 to 352: `installAgentBrowser`, uv/serena, `applySettings`, ccstatusline and dcg. It also skips 361-362 (`nodeProblem`).

`run.sh` seeds the folder and runs the driver with `HOME`, `USERPROFILE`, `CLAUDE_CONFIG_DIR` and `CODEX_HOME` set inside `home/`. `run.sh check` printed this first:

```
CONFIG=<this folder>/home/.claude (inside: true)
BIN_DIR=<this folder>/home/.claude/bin (inside: true)
```

Before deleting, the driver also checks that every target from `retiredCopies` lies inside this folder. No `claude` command ran.

These are the lines from install.ts that the driver replicates:

```ts
302 const installsFile = tryJson(join(CONFIG, 'plugins', 'installed_plugins.json'));
303 const installs = Object.fromEntries(
304   [WEB_MCP, MCP_AZURE, HTTP_RUNNER].map((id) => [nameOf(id), pluginInstallPath(installsFile, id)]),
305 );
306 const inUse = toolsInUse(installs, process.platform, existsSync);
...
353 for (const plugin of new Set(inUse.map((n) => (TOOLS.tools[n] as { plugin: string }).plugin)))
354   done.push(`${plugin} doesn't carry its binary yet: rerun the installer once the release branch has this version.`);
355 const binEntries = existsSync(BIN_DIR) ? readdirSync(BIN_DIR) : [];
356 const retiredBins = removeAll(retiredCopies(binEntries, process.platform, inUse).map((n) => join(BIN_DIR, n)));
357 if (retiredBins.removed.length)
358   done.push(`deleted old copies the plugins now carry: ${retiredBins.removed.join(', ')}`);
359 for (const f of retiredBins.busy) done.push(`${f} is still running: close Claude Code and rerun to delete`);
360 for (const f of retiredBins.failed) failures.push(`could not delete the old copy ${f}; delete it yourself`);
```

## Seed

**`installed_plugins.json`** follows the shape of `core/fixtures/installed_plugins.json`: `version: 2`, and `plugins[id]` is an array of `{scope: "user", installPath, version, installedAt, lastUpdated, gitCommitSha}`. It has two entries:

- `web-mcp@dead-claude-skills` at `home/.claude/plugins/cache/dead-claude-skills/web-mcp/0.9.0`, which has `libexec/web-mcp` and `libexec/agent-browser`.
- `mcp-azure@dead-claude-skills` at `.../mcp-azure/0.6.0`, with no `libexec/`.

http-runner is not installed.

**`bin/`** holds small executable shell scripts: `web-mcp`, `web-mcp.old-123`, `agent-browser`, `agent-browser.tmp-456`, `ado-mcp`, `http-runner` and `uv`.

## Case A: web-mcp ships its binaries, mcp-azure doesn't

|        | Entries in `bin/`                                                                        |
| ------ | ---------------------------------------------------------------------------------------- |
| Before | ado-mcp, agent-browser, agent-browser.tmp-456, http-runner, uv, web-mcp, web-mcp.old-123 |
| After  | ado-mcp, uv                                                                              |

The driver resolved `inUse=["ado-mcp"]`. Summary (`<bin>` = `<this folder>/home/.claude/bin`):

```
✓ mcp-azure doesn't carry its binary yet: rerun the installer once the release branch has this version.
✓ deleted old copies the plugins now carry: <bin>/agent-browser, <bin>/agent-browser.tmp-456, <bin>/http-runner, <bin>/web-mcp, <bin>/web-mcp.old-123
```

There were no failure lines, and the driver exited with 0.

**PASS.** All the expected results held:

- web-mcp, agent-browser and their `.old-`/`.tmp-` leftovers were deleted.
- `ado-mcp` was kept, and the summary has the rerun line.
- `http-runner` was deleted (its plugin is not installed).
- `uv` was kept.

## Case B: rerun after mcp-azure's folder has `libexec/ado-mcp`

|        | Entries in `bin/` |
| ------ | ----------------- |
| Before | ado-mcp, uv       |
| After  | uv                |

The driver resolved `inUse=[]`. Summary:

```
✓ deleted old copies the plugins now carry: <bin>/ado-mcp
```

There were no failure lines and no rerun line, and the driver exited with 0.

**PASS.** `ado-mcp` was deleted and nothing else changed. `uv` was kept, and both plugins' `libexec/` folders were untouched.

## Not checked

- The full interactive `install.ts`: `applyPlugins`, a real `claude plugin install` writing `installed_plugins.json`, and the lines skipped above.
- Windows: `.exe` names, and the `busy` path for a running copy (EPERM/EBUSY).
- A `failed` delete.
- An install entry with a non-user scope, or several entries for one plugin.
- A real Claude Code package built by `release.yml` carrying `libexec/`. The `libexec/` files here are fakes.
