# Stryker with `--tempDirName` outside the checkout fails at once: `Cannot find package 'smol-toml'`

- **Seen:** 2026-12-21, `npm run mutate:node -- … --tempDirName "$T/stryker"` (trying to put Stryker's sandbox in the
  temporary HOME): the sandbox appeared under `$T`, then the run failed after 9 s with `Cannot find package
'smol-toml'` from `tools/harness-compiler/src/cli.ts build`.
- **Cause:** StrykerJS 10.2.0 runs `buildCommand` before it links `node_modules` into the sandbox
  (`node_modules/@stryker-mutator/core/dist/src/sandbox/sandbox.js:43-47`). Inside the checkout (`.stryker-tmp/`),
  Node's package lookup walks up to the checkout's `node_modules`; outside it, nothing is there. The same missing-
  `node_modules` failure as `sync-preview-cannot-find-package-smol-toml.md`, from a different copy.
- **Fix:** keep the sandbox in `.stryker-tmp/` (the default) and stop git there with `GIT_CEILING_DIRECTORIES`
  (`package.json` `mutate:node`). The idea is parked in `docs/features/mutation-testing/flow.md` (F6).
- **Spot it next time:** a Stryker option that moves the sandbox needs a quick run
  (`npm run mutate:node -- --mutate tools/upstream-sync/src/text.ts`, about 2 min) before anything relies on it; a
  build step in the config fails first.
