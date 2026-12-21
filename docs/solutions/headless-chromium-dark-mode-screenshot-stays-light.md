# A headless Chromium screenshot in dark mode comes out light

- **Seen:** 2026-12-21, checking the diagrams page and the gate page in both modes for the shared theme:
  `$WEB_MCP_CHROME --headless=new --force-dark-mode --screenshot=… file://…` gave a PNG byte for byte the same as the
  light one.
- **Cause:** `--force-dark-mode` darkens the browser's own UI. It does not switch the page's
  `prefers-color-scheme` media query, and our pages pick their colours only from that query (`ROOT_CSS` in
  `plugins/flows/skills/diagrams/scripts/theme.mjs`).
- **Fix:** set the media feature over the DevTools protocol before loading the page:
  `Emulation.setEmulatedMedia` with `features: [{ name: 'prefers-color-scheme', value: 'dark' }]`, then
  `Page.captureScreenshot`.
- **Spot it next time:** take the light and the dark shot first and compare their bytes; identical files mean the mode
  never switched.
