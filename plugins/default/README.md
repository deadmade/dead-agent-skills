# dead-skills

The default bundle, on every machine:

- **Global rules**: `rules.md`, added to the context at session start.
- **Context7**: up-to-date library docs.
- **second-brain**: my notes, tasks, project docs and indexed code (scope `brain.private`, no news), from my server at
  `brain.deadmade.de`. It needs my login: `/mcp`, then authenticate. A user-scope server with the same URL wins, and
  Claude Code drops the plugin's copy.
- **[bpmn](skills/bpmn/SKILL.md)**: draws a business process as a BPMN diagram. The agent writes a short
  `<name>.process.json`; the skill's script writes `<name>.bpmn` and `<name>.png` beside it, and the agent looks at the
  picture and fixes the process file. The first run downloads its libraries from npm into the user's cache folder
  (`dead-agent-skills/bpmn-node`, about 15 MB); the picture needs an installed Chrome, Chromium or Edge.
- **[web-mcp](../shared/web-mcp/README.md)**: web search, fetch, rows and a browser, as a dependency. It is
  built for Windows and Linux x64 only; on other platforms its server can't start.

It no longer depends on superpowers, ponytail or code-review. superpowers and ponytail are skill packs inside the
[flows](../flows/README.md) plugin that only its conductors read, so outside them Claude runs without ponytail's rules
and band and without superpowers' session bootstrap.

## Hooks

`hooks/hooks.json` declares one hook, in the neutral event `session.started`. The build maps it to the host's
start-of-session event. It runs `hooks/rules.mjs`, which prints `rules.md`; the agent adds that text to the context. Node
must be on PATH.
