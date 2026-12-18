# `npm run sync -- preview` fails with `Cannot find package 'smol-toml'`

- **Seen:** 2026-12-14 (#234), `npm run sync -- preview write-spec`: `ERR_MODULE_NOT_FOUND: Cannot find package
'smol-toml' imported from /tmp/sync-preview-…/checkout/tools/harness-compiler/src/flows/compose.ts`.
- **Cause:** `preview` (`tools/upstream-sync/src/application.ts`) syncs into a temporary `git worktree` of HEAD, which
  holds only tracked files, so it has no `node_modules`; the harness build `sync` runs there imports `smol-toml`, and
  Node resolves packages only from `node_modules` folders above the importing file.
- **Fix:** `preview` links the repo's `node_modules` into the checkout as a junction (no symlink rights needed on
  Windows) and unlinks it before `git worktree remove --force`; the test checks both, the order with a runner spy.
  Branch `sync-preview-no-node-modules`.
- **Spot it next time:** any code that runs repo scripts inside a fresh `git worktree` needs the packages there too; a
  test that stubs the step needing them (here `perform`) can't show it, so run the real command once.
