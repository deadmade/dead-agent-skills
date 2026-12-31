# A test that starts a program it has just written fails with "Text file busy"

- **Seen:** 2026-12-24, browser-core's tests as threads of one process (`cargo test`, which `npm run mutate:rust` uses):
  8 of 300 runs failed, once with `ExecutableFileBusy`. Under nextest, one process per test, 0 of 60.
- **Cause:** Linux refuses to start a file that is open for writing. While one test writes its program, another test's
  thread starts a process; that fork holds the open file until its own `exec`, so the program stays busy for a moment
  after the write has ended.
- **Fix:** `wait_until_startable` in the tests of `tools/web/browser-core/src/profile.rs` starts the program until it is
  no longer busy: 0 of 300 afterwards (commit 711c4a79).
- **Spot it next time:** a test that writes a program and starts it needs that wait, also when it passes under nextest.
  Try it with `cargo test` in a loop.
