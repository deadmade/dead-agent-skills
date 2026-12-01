# agent-browser's browser download is never retried after a failed first run

- **Seen:** 2026-10-21, self-review of `fix/agent-browser-binary`: `tools/installer/install.mjs` `applyAgentBrowser` ran
  `agent-browser install` only right after downloading the binary.
- **Cause:** once `~/.claude/bin/agent-browser --version` matched the pin, the plan was `skip`, so a failed browser
  download (network, a declined sudo) was never run again and `browser` failed at runtime while reruns looked clean.
- **Fix:** the installer runs `agent-browser install` on every run, on the copy it is given (`installAgentBrowser` and
  `useAgentBrowser` in `tools/installer/steps/agent-browser.ts`). On Claude Code that is the copy the web-mcp plugin
  ships in its `libexec/`, chosen in `tools/installer/install.ts`; on Codex it is the installer's own download, which
  `ensureTool` (`tools/installer/steps/tools.ts`) fetches for `steps/codex.ts`.
- **Spot it next time:** a setup step that runs only after a download is never retried: run idempotent setup on every
  run, gated on the binary in use, not on whether it was just fetched.
