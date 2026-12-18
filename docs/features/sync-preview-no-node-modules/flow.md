---
flow: fix
phase: done
now: 'Done: PR handed over for sync-preview-no-node-modules.'
---

# sync preview without node_modules: flow

## Request

/flows:fix on a screenshot of issues #235 and #234; the user chose both, one run each, #234 second.

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/234
- Branch `sync-preview-no-node-modules`, worktree `.worktrees/sync-preview-no-node-modules`, cut from origin/main
  596e8230.

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report: 2026-12-14

## Skipped

- pstack `interrogate`: offered and declined by the user, 2026-12-14. Accepted at Decide, 2026-12-14.
- Rust checks: cargo not on PATH; no Rust changed. Accepted at Decide, 2026-12-14.
- Windows junction path: not run here; CI's windows-latest runs this test file. Accepted at Decide, 2026-12-14.

## Grounding

- `tools/upstream-sync/src/application.ts:83` `preview` makes a detached `git worktree` of HEAD under a temp folder
  and runs `sync` (`:36`) with that checkout as `root`. `sync` then runs the harness build from the checkout
  (`:48`, `node <checkout>/tools/harness-compiler/src/cli.ts build`), whose `compose.ts` imports `smol-toml`.
- npm installs every package in the root `node_modules` (workspaces; `tools/harness-compiler` and `tools/upstream-sync`
  have none of their own). A new worktree holds only tracked files, so the checkout has no `node_modules`, and Node
  resolves bare imports only up the folder tree, never through `NODE_PATH` for ESM.
- `apply` (`:64`) syncs the repo itself, which has `node_modules`: CI's `sync.yml` uses it and is unaffected.
- Callers: only `cli.ts:56` (`preview`). Test: `application.test.mjs:63` drives `preview` with a fake `perform`.
- `git log`: `application.ts` last changed in #116; the build step in `sync` came then, after `preview`'s worktree.

## Findings

Reproduction (measured, node 26.14.0, after `npm ci`, clean tree at 596e8230):

    npm run sync -- preview write-spec
    write-spec unchanged at ac1fedc8… (no vendored changes)
    Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'smol-toml' imported from
      /tmp/sync-preview-ThKVu3/checkout/tools/harness-compiler/src/flows/compose.ts
    exit 1

Cause: `preview`'s temporary worktree has no `node_modules` (untracked), and the harness build `sync` runs there
imports `smol-toml`, which Node can only find in a `node_modules` above the importing file.

Regression test (Phase 4, author runs, node 26.14.0): `node --test --test-name-pattern=preview
tools/upstream-sync/src/application.test.mjs` failed before the fix (`AssertionError: The expression evaluated to a
falsy value`: the checkout had no `node_modules/smol-toml`) and passes after it.

End to end after the fix: `npm run sync -- preview write-spec` exit 0 (harness build ran, `Sync write-spec to
7c79abd1…`, `0 new upstream skills`); the repo's `node_modules/smol-toml` still there, no worktree or `/tmp/sync-preview-*`
left.

Checks after the fix: `npm run typecheck` exit 0; `npm test` exit 0 at 596e8230 + working tree (repo passed, node
passed; rust NOT RUN: cargo not on PATH, no Rust touched).

## Options

### Fix

Picked: A, link the repo's node_modules into the preview checkout and unlink it before the worktree is removed.

- **A (recommended).** In `preview`, after `git worktree add`, link the repo's `node_modules` into the checkout
  (`symlinkSync(join(root, 'node_modules'), join(checkout, 'node_modules'), 'junction')`; a junction needs no symlink
  rights on Windows), and remove that link before `git worktree remove --force`, so the cleanup can never reach into
  the real `node_modules`. Files: `tools/upstream-sync/src/application.ts`, `tools/upstream-sync/src/application.test.mjs`
  (regression test: the fake `perform` sees the repo's `node_modules` inside the checkout, and the repo's
  `node_modules` is intact after preview), `docs/components/packs.md` if it needs a line.
- B. Run `npm ci` in the checkout. Minutes per preview, needs the network.
- C. Build with the repo's own compiler against the checkout. The working tree's compiler would build HEAD's sources,
  so a preview could pass or fail for code that isn't committed.

## Plan review

## Tasks

Task 1: base 596e823096ff3d224894711a88e69f23f8dddc1d, untracked at start: docs/features/sync-preview-no-node-modules/flow.md; files clean

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal                                                    | plan task     | file:line                                    | test                                                            |
| ------------------------------------------------------- | ------------- | -------------------------------------------- | --------------------------------------------------------------- |
| #234: `preview`'s checkout can load the repo's packages | Task 1        | `tools/upstream-sync/src/application.ts:107` | `tools/upstream-sync/src/application.test.mjs:110`              |
| cleanup never reaches the repo's `node_modules`         | Task 1, Fix 1 | `tools/upstream-sync/src/application.ts:117` | `tools/upstream-sync/src/application.test.mjs:110` (runner spy) |

## Review

- Audit: [docs/audits/2026-12-14-review-sync-preview-no-node-modules.md](../../audits/2026-12-14-review-sync-preview-no-node-modules.md)
- Verdict: ready. Pick 1 fixed 2026-12-14 (runner spy guards the unlink order), fix check PASS; finding 2 not picked.

## Learned

- `docs/solutions/sync-preview-cannot-find-package-smol-toml.md`: the root cause, the fix, and that a stubbed step hides missing packages.

## Run verdict

Worked as a whole: yes; clean: yes (rust not run, no Rust changed; the Windows junction path runs only in CI). By Decide's rules, 2026-12-14.
