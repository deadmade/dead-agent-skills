# Headless Chromium exits at once: as root, or with a long TMPDIR

- **Seen:** 2026-12-23, trying the diagrams plugin without a network: "chromium did not start (exit code 1, no page)"
  under `unshare -rn`, and "exit code 0, no picture" with a temporary folder deep in a session's scratch folder.
- **Cause:** `unshare -r` makes the caller root, and Chromium refuses to run as root without `--no-sandbox`. Its profile
  lock is a socket below `TMPDIR`, and a socket's path may have about 107 characters.
- **Fix:** `unshare -n --map-current-user` takes the network away and keeps the user. Use a short `TMPDIR` such as
  `mktemp -d /tmp/x.XXXX`.
- **Spot it next time:** `withBrowser` now adds the browser's own first line to its message ("Running as root without
  --no-sandbox is not supported", "Socket path too long").
