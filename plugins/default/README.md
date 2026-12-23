# dead-skills

The default bundle, on every machine:

- **Global rules**: `rules.md`, added to the context at session start.
- **Context7**: up-to-date library docs.
- **diagrams**: the plugin that draws, as a dependency. Its [bpmn](../shared/diagrams/skills/bpmn/SKILL.md) skill draws a
  business process as a BPMN diagram.
- **[web-mcp](../shared/web-mcp/README.md)**: web search, fetch, rows and a browser, as a dependency. It is
  built for Windows and Linux x64 only; on other platforms its server can't start.

It no longer depends on superpowers, ponytail or code-review. superpowers and ponytail are skill packs inside the
[flows](../flows/README.md) plugin that only its conductors read, so outside them Claude runs without ponytail's rules
and band and without superpowers' session bootstrap.

## Hooks

`hooks/hooks.json` declares one hook, in the neutral event `session.started`. The build maps it to the host's
start-of-session event. It runs `hooks/rules.mjs`, which prints `rules.md`; the agent adds that text to the context. Node
must be on PATH.
