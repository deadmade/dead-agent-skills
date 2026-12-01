# A spawnSync timeout never ends an interactive shell, so the installer hangs

- **Seen:** 2026-12-01, task review of `ship-binaries-in-release`: `hostNode` (`tools/installer/system/proc.ts`) runs
  `$SHELL -lic 'command -v node'` with a 10 s timeout; `spawnSync(bash, ['-lic', 'while :; do :; done'], {timeout: 300})`
  never returned, while the same call with `-lc` stopped at 302 ms.
- **Cause:** `-i` makes bash and zsh interactive, and an interactive shell ignores SIGTERM, which is `spawnSync`'s
  default `killSignal`. An rc file that blocks (a keychain prompt, `exec tmux`) then freezes the caller for good.
- **Fix:** `killSignal: 'SIGKILL'` on the call (commit 577108f4), with a test whose fake shell execs
  `/bin/sh -ic 'while :; do :; done'` (`tools/installer/system/proc.test.ts`). SIGKILL reaches only the direct child; a
  grandchild an rc file forks is orphaned, but the caller returns.
- **Spot it next time:** a timeout test against a `#!/bin/sh` script proves nothing for an interactive shell: test the
  timeout with a real `-i` shell, and pass SIGKILL whenever the child is a shell started with `-i`.
