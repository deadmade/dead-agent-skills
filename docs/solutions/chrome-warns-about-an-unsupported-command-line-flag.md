# web-mcp's window shows "You are using an unsupported command-line flag"

- **Seen:** 2026-12-15, Chrome for Testing 159 on Windows, when web-mcp's window opens: "You are using an unsupported
  command-line flag: --disable-blink-features=AutomationControlled", and "Chrome for Testing … is only for automated
  testing".
- **Cause:** Chromium lists `--disable-blink-features` as a bad flag (`chrome/browser/ui/startup/bad_flags_prompt.cc`) and
  adds its bar once per browser process, to the first tab. ADR 0009 needs the switch. Chrome for Testing adds its own
  bar.
- **Fix:** `--disable-infobars` in `owner_config` (`tools/web/browser-core/src/profile.rs`). Outside Chrome for Testing it
  works only with `--headless`. It hides every bar except confirm bars with buttons, so the tab-sharing bar goes too.
  `--test-type` hides only the flag bar.
- **Spot it next time:** after changing the launch switches, look at the window's first blank tab, not the page opened
  after it.
