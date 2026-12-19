# dead-skills

The default bundle, on every machine:

- **Global rules**: `rules.md`, added to the context at session start.
- **Context7**: up-to-date library docs.
- **[bpmn](skills/bpmn/SKILL.md)**: draws a business process as a BPMN diagram. The agent writes a short
  `<name>.process.json`; the skill's script writes `<name>.bpmn` and `<name>.png` beside it, and the agent looks at the
  picture and fixes the process file. The first run downloads its libraries from npm into the user's cache folder
  (`dead-agent-skills/bpmn-node`, about 15 MB); the picture needs an installed Chrome, Chromium or Edge.
- **[web-mcp](../shared/web-mcp/README.md)**: web search, fetch, rows, lookups and a browser, as a dependency. It is
  built for Windows and Linux x64 only; on other platforms its server can't start.

It no longer depends on superpowers, ponytail or code-review. superpowers and ponytail are skill packs inside the
[flows](../flows/README.md) plugin that only its conductors read, so outside them Claude runs without ponytail's rules
and band and without superpowers' session bootstrap. The installer removes old installs of both.

## Hooks

`hooks/hooks.json` declares one hook, in the neutral event `session.started`. Each distribution maps it to its agent's
start-of-session event; the hook is required, so a distribution that can't run it fails the build. A small packaged
adapter decodes the agent's input, runs the rules and encodes the agent's context. Node must be on PATH.

The hook adds `rules.md` to the context. Where a distribution's hook reads the agent's global instructions, it skips
`rules.md` when the same rules already sit there as a managed block, so nothing is loaded twice. Fresh installs receive the rules through the hook rather than a second
global block. Unrelated or changed global instructions stay untouched.
