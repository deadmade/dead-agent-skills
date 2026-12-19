---
flow: implement
phase: done
now: 'Done: PR handed over for t3/move-web-mcp-to-default.'
---

# Move web-mcp to default: flow

## Request

Lets pls move web-mcp to default!

## Artifacts

- Input: the request above (no ticket or plan file).

## Gates

- Gate 1, ticket approved: 2026-12-18
- Gate 2, review-code: report approved: 2026-12-18, picks 1-8
- Gate 3, decide: decisions confirmed: 2026-12-18

## Skipped

- pstack `interrogate`: offered, declined by the user; accepted.
- Rust checks: no Rust changed; accepted.

## Grounding

- `plugins/catalog.json:2-8`: dead-skills (the bundle, `plugins/default`) has `dependencies: []`.
- `plugins/catalog.json:37-43`: web-mcp is its own plugin at `plugins/shared/web-mcp`; flows (`:13`) and shop (`:48`) depend on it.
- `tools/installer/core/plugins.ts:46-54`: the bundle is dead-skills plus its dependencies; everything else is an opt-in.
- `tools/installer/core/options.ts:58-62`: web-mcp is an opt-in on the installer's Tools page, with the `web-builtins-off` toggle.
- `tools/installer/core/options.ts:99-104`: an opt-in whose release binary is missing for the platform is unavailable (web-mcp: Windows and Linux x64 only).
- `scripts/plugin-dirs.mjs:7`: `plugins/default` is a plugin folder, not a GROUPS folder.
- `tools/installer/install.ts:258`: `wantedIds` starts from `BUNDLE_ID` only, and `deps` covers opt-ins only, so a bundle dependency never reaches `selected`; `install.ts:295-301` then skips agent-browser and the web-builtins-off toggle.
- `tools/installer/install.ts:260-263`: `planPlugins` sees only installed `[BUNDLE_ID, ...opts]`, so a selected bundle dependency would be reinstalled every run.
- `tools/installer/steps/codex.ts:95-97`: Codex options are every catalog plugin but dead-skills; `core/catalog.ts:59-67` already adds dead-skills' dependencies to the selection.

### Ticket

Make web-mcp part of the default bundle: dead-skills depends on web-mcp, so every install gets it. Plugin name, folder and tool ids stay. macOS (no web-mcp build) is accepted as is, like flows today.

Acceptance:

1. Both built marketplaces' dead-skills manifest lists web-mcp as a dependency.
2. Claude installer: web-mcp is no longer an opt-in; it is always selected (agent-browser step and web-builtins-off toggle still run), and a run with it installed doesn't reinstall it.
3. Codex installer: web-mcp is no longer offered as an option; it is still installed.
4. README.md, AGENTS.md, plugins/default README and description, docs/components/installer.md say web-mcp is in the bundle.
5. `npm test` and `npm run typecheck` green.

**Files**: `plugins/catalog.json`, `plugins/default/plugin.json`, `plugins/default/README.md`, `tools/installer/install.ts`, `tools/installer/core/options.ts`, `tools/installer/steps/codex.ts`, `README.md`, `AGENTS.md`, `docs/components/installer.md`, plus the tests that assert web-mcp is an opt-in.

## Findings

## Options

### What "default" means

Picked: web-mcp becomes a dependency of the dead-skills bundle.

Offered: bundle dependency (recommended: smallest, nothing renamed), merge into dead-skills (renames tool ids), default-ticked opt-in.

### macOS

Picked: accept that web-mcp's server can't start there, as flows already does.

## Plan review

## Tasks

Task 1: base dccfd01aec40b6f652aa6d1aab7636f477d84d33, untracked at start: docs/features/move-web-mcp-to-default/flow.md, deviation (file: `scripts/flows-uses.test.mjs`), see Deviations; otherwise files clean

Fix 1-8: base 2ccdaacb1031b03278182a4262b5dac1c6b06299, untracked at start: docs/features/move-web-mcp-to-default/flow.md, docs/audits/2026-12-18-review-move-web-mcp-to-default.md; GLOSSARY.md, install.ts, codex.ts, codex.test.ts: files clean (each named by its finding)

## Rulings

- 2026-12-18, Fix 8: the auto-flag reinstall now covers every selected plugin except dead-skills, not just opt-ins — web-mcp installed by Claude Code as a dependency is auto and could be pruned under an older dead-skills — one extra `plugin install web-mcp` on the first run where it is auto. — confirmed

- 2026-12-18, Task 1: install.ts lists the bundle as `dead-skills and web-mcp, always installed` from `bundleIds(bundle)` — the summary would otherwise hide that web-mcp is always installed — a label only. — confirmed
- 2026-12-18, Task 1: tests that assumed web-mcp is an opt-in (catalog, plugins, agents, codex step) were updated to the new behaviour — they pinned the old contract — none. — confirmed
- 2026-12-18, Task 1: Codex can't carry a plugin dependency, so acceptance 1 holds for the Claude marketplace; Codex gets web-mcp through `portableSelection` in the installer (measured in codex.test.ts) — Codex's native format has no dependencies — a manual `codex plugin add dead-skills` doesn't bring web-mcp, as README already lists it separately. — confirmed

## Parking lot

- `scripts/flows-uses.mjs` (check): writeDeps should keep the file's line endings, so "writeDeps … byte for byte" passes in a `core.autocrlf=true` checkout; it fails there on main today (measured on dccfd01a). — follow-up

## Deviations

### Codex installer aborts where web-mcp has no build

Status: decided 2026-12-18: keep the throw; Codex setup fails on macOS and arm64 until a web-mcp build exists. Confirmed at Decide.

With web-mcp in the bundle, `portableSelection` always wants it, so `tools/installer/steps/codex.ts:243-245` throws
`No web-mcp release for this platform` on macOS and arm64 (measured: codex.test.ts "Codex hides every web-mcp-dependent
plugin..." fails with that error). Today such a machine just doesn't get web-mcp offered. The ticket accepted that web-mcp's
server can't start on macOS, not that the Codex install fails.

Options: (a, recommended) Codex skips web-mcp's MCP setup where no build and no binary on PATH exist, with a note line,
and still installs the rest; (b) keep the throw.

### Test outside the Files list

Status: decided 2026-12-18: keep the fix. Confirmed at Decide.

`scripts/flows-uses.test.mjs`'s 120-column writeDeps test matched the first non-empty `dependencies` line in catalog.json,
now dead-skills' `["web-mcp"]`. Fixed to look inside the flows entry (measured: passes, as on base).

## Walkthrough

| goal                                                     | plan task | file:line                                                                                          | test                                                                                                                                                               |
| -------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Claude dead-skills manifest lists web-mcp             | Task 1    | `plugins/catalog.json:6`                                                                           | `tools/installer/core/plugins.test.ts` "bundle ids are the bundle and web-mcp"                                                                                     |
| 2. Claude installer always selects web-mcp, no reinstall | Task 1    | `tools/installer/install.ts:258-263`, `tools/installer/core/options.ts:61-62`                      | `plugins.test.ts` optIns list (no direct test of install.ts, the entry script)                                                                                     |
| 3. Codex: not offered, still installed                   | Task 1    | `tools/installer/steps/codex.ts:95-98`                                                             | `codex.test.ts` "Codex offers shared catalog choices…", "Codex offers shop…", "Codex MCP setup fails when web-mcp…"; `core/catalog.test.ts`, `core/agents.test.ts` |
| 4. Docs say web-mcp is in the bundle                     | Task 1    | `README.md:50-53`, `AGENTS.md:17-22`, `plugins/default/README.md`, `plugins/default/plugin.json:2` | none (prose)                                                                                                                                                       |
| 5. npm test and typecheck green                          | Task 1    | —                                                                                                  | `npm test` (pre-existing reds only), `npm run typecheck`                                                                                                           |

## Review

[Audit](../../audits/2026-12-18-review-move-web-mcp-to-default.md). Verdict: 4 to fix before merge; picks 1-8, all fixed and confirmed by a fresh fix check. Latest run after fixes: `npm test` red only on the 8 pre-existing failures, `npm run typecheck` green.

## Learned

- AGENTS.md, Checks: the "writeDeps … byte for byte" test fails in a `core.autocrlf=true` checkout; pre-existing (cost a base-commit comparison this run).
- Parking lot: a check that makes writeDeps keep line endings.
- Nothing else kept: the bundle-dependency handling is now in the code (`bundleIds` in install.ts, `portableSelection` in steps/codex.ts).

## Run verdict

Worked as a whole: yes; clean: yes (npm test red only on 8 pre-existing failures: 7 symlink EPERM on this machine and the CRLF writeDeps test, measured failing on dccfd01a; one review round, fix check passed). By Decide's rules, 2026-12-18.
