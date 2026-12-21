# second-brain

An opt-in plugin with one MCP server, `second-brain`: my notes, tasks, project docs and indexed code (scope
`brain.private`, no news), from my server at `https://brain.deadmade.de/mcp`.

It needs my login: after installing, run `/mcp`, pick the server and authenticate. It uses the server's pre-registered
OAuth client `claude-code` with the callback port 8976, so that port must be free during the login.

A user-scope server with the same URL wins, and Claude Code drops the plugin's copy.
