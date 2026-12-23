# A second package for other harnesses

The user wants to try OpenAI's, Google's and other providers' models without giving up the flows, web tools and rules.
So releases carry the plugins a second time, in `.agents/`: one folder per plugin that Codex and Antigravity each
install with their own small files, and a settings file that points opencode at the same folders.

This replaces "Claude Code only" in [ADR 0023](0023-claude-code-only-with-neutral-sources.md). The rest of it stays: the
sources in `plugins/` name no harness and a check enforces it. Claude Code's package comes out byte for byte as before.

The new package is built from `plugins/` with the same build code, never from Claude Code's package. The flows keep
Claude's wording in it. Shortening the long flows, which Antigravity cut after 24,000 bytes, was a step of its own
([ADR 0026](0026-flows-open-stage-files.md)).

## Considered options

- **Agent Plugins files, the shared format.** Rejected: with them Codex 0.179.0 sends only the first 8,000 bytes of a
  skill, without them all of it, and Antigravity 1.5.13 reads them only behind a setting (measured).
- **Build the package by copying and rewriting Claude Code's.** Rejected by the user: the two should not depend on each
  other.
- **opencode alone, for all other models.** Rejected by the user, who picked the vendors' own programs beside it.
- **Ask Antigravity for the project.** It picks MCP 2026-07-28, in which a server can't ask for the workspace; only
  without that version on offer does it fall back to an older one and answer (measured with a scratch build). The user
  chose on 2026-12-23 to keep offering that version, and to remove the question from both servers, because no known
  harness gets to answer it (inferred).

## Consequences

- In Antigravity, fetched pages are saved in `~/.local/share/web-mcp/.web/` (measured), and the reply gives the full
  path. An Azure DevOps question has to name the project and repository there (inferred: `ado-mcp` looks for the
  project the same way and was not run).
- The three harnesses change on their own schedule. A weekly run tries the package in their newest versions against a
  fake model and fails when one stops taking it. It doesn't notice when Antigravity could answer the question again. How
  a real model follows a flow stays untested.
- The programs are in both packages, so a checkout of the `release` branch grows by about 140 MB on every machine, those
  with only Claude Code included. The download barely grows, because git stores identical files once (inferred).
- Codex shows the marketplace as `dead-agent-skills`, the name it had in 0.6. An old install that added it from GitHub
  updates to this package. One made by the 0.6 installer points at a local folder and has to be moved by hand (README).
- opencode's settings file expects the clone in `~/.local/share/dead-agent-skills`.
