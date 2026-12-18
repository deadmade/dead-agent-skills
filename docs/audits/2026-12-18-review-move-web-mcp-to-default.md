# Review: move-web-mcp-to-default

branch: t3/move-web-mcp-to-default ← main (merge-base dccfd01a), 13 files + flow.md, ~105 changed lines, uncommitted

Checks (commit dccfd01a, tree uncommitted as listed above): `npm test` red only on pre-existing failures: 7 symlink
`EPERM` tests (no symlink rights on this Windows machine, as AGENTS.md describes) and `writeDeps … byte for byte` (CRLF
checkout; measured failing on dccfd01a in a scratch worktree). `npm run typecheck` green. Rust not run: no Rust changed.

Lenses: correctness (neutral brief: tree uncommitted, so the built-in code-review didn't apply), lean, tests, docs,
security, risk, naming-pattern, naming-meaning. 12 candidates, 1 verifier.

## Findings

| #   | severity | where                                    | finding                                                                                                                                                            | evidence                                                                                                                         | fix (recommended)                                                                                       | bucket           |
| --- | -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | med      | `tools/installer/steps/codex.ts:96`      | The new local `bundle` is a list of plugin names (bundle plus web-mcp), while `bundle` in install.ts:136 is the dead-skills manifest.                              | confirmed: codex.ts:96 `const bundle = portableSelection(definitions, [])`; install.ts:136 `const bundle: PluginJson`            | Rename to `alwaysInstalled`.                                                                            | fix before merge |
| 2   | low      | `tools/installer/steps/codex.ts:117-121` | Codex review lists "install web-mcp" on every rerun for anyone with flows or shop, and the quit prompt counts a change that doesn't exist.                         | confirmed: deps filters only `dead-skills`; `current` has no web-mcp key; ui/view.ts changeList counts deps with falsy `current` | Filter deps with `!alwaysInstalled.includes(n)` and drop empty entries.                                 | fix before merge |
| 3   | low      | `tools/installer/steps/codex.ts:130`     | Codex summary still says "shared rules + Context7, always installed" though web-mcp is now always installed (the Claude label was updated).                        | confirmed: codex.ts:130                                                                                                          | "Codex: shared rules, Context7 and web-mcp, always installed".                                          | fix before merge |
| 4   | low      | `GLOSSARY.md:45`                         | Bundle entry says dead-skills is "the global rules and Context7, on every machine".                                                                                | confirmed: GLOSSARY.md:45                                                                                                        | Add web-mcp (as a dependency).                                                                          | fix before merge |
| 5   | low      | `tools/installer/steps/codex.ts:101-142` | `'web-mcp'` in the hidden list, `dependents`, the "requires" suffix and the `blocked` filter can no longer trigger: no plugin depends on mcp-azure or http-runner. | confirmed: keys exclude bundle members; catalog dependency targets are only dead-skills and web-mcp                              | Delete them.                                                                                            | worth doing      |
| 6   | low      | `tools/installer/install.ts:294-298`     | `selected.includes(WEB_MCP)` guards are always true now.                                                                                                           | confirmed: wantedIds starts with bundleIds(bundle)                                                                               | Drop the guards and trim the comment at 173-174.                                                        | worth doing      |
| 7   | low      | `tools/installer/steps/codex.ts:243`     | `plan.wanted.includes('web-mcp')` is always true.                                                                                                                  | confirmed: portableSelection always adds web-mcp                                                                                 | Drop the condition.                                                                                     | worth doing      |
| 8   | low      | `tools/installer/install.ts:268`         | A web-mcp marked `auto` (installed with flows) may be pruned if the user removes flows while keeping an old dead-skills (update skipped or failed) in one run.     | plausible: plugins.ts runs `plugin prune` after removals; not run against real Claude Code                                       | Also clear `auto` on selected bundle dependencies: `selected.filter((id) => id !== idOf(BUNDLE) && …)`. | worth doing      |

Dropped: 1 (no case: a test title). Merged: 4 duplicates.

Gate 2, review-code: report approved: 2026-12-18

Picks: 1, 2, 3, 4, 5, 6, 7, 8

Fixed 2026-12-18: 1
Fixed 2026-12-18: 2
Fixed 2026-12-18: 3
Fixed 2026-12-18: 4
Fixed 2026-12-18: 5
Fixed 2026-12-18: 6
Fixed 2026-12-18: 7
Fixed 2026-12-18: 8

Fix check (fresh agent): all 8 fixed, no new problem. Finding 2 has the test `a Codex rerun with flows and the bundle installed has nothing to change` (measured failing before the fix, passing after).

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- pstack `interrogate`: offered (native execution), the user declined.
- Rust checks: no Rust changed.

## Run verdict
