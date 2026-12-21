# dead-agent-skills

My personal skills, flows and MCP servers for **Claude Code**, so every machine (Linux, Windows) gets the same setup. It's
built for me. Use it if it fits, but expect it to change without notice.

## Install

The installer sets up a whole machine. It needs Claude Code and Node 26 or newer:

    npx --allow-remote=root https://github.com/deadmade/dead-agent-skills/releases/latest/download/installer.tgz

You don't need it to use the plugins. In Claude Code, add the marketplace and pick what you want:

```text
/plugin marketplace add deadmade/dead-agent-skills@release
/plugin install dead-skills@dead-claude-skills
/plugin install flows@dead-claude-skills
```

Name the `release` branch: it follows the newest release and holds the built plugins, while `main` holds only the sources.
The repository was renamed, but the marketplace is still called `dead-claude-skills`.

The plugins' hooks are Node scripts, so Claude Code needs `node` on its PATH. The MCP servers don't need it. They run on
Windows and Linux x64 only.

## Plugins

| Plugin                                                    | What you get                                                                                                                                                                                         |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [dead-skills](plugins/default/README.md)                  | The bundle for every machine: my global rules at session start, Context7, a skill that draws business processes as BPMN diagrams, and web-mcp.                                                       |
| [web-mcp](plugins/shared/web-mcp/README.md)               | Web search, page fetching, a browser, and the repeating items of a page as numbered rows. It uses one browser window of its own and keeps everything it read in the project. Comes with dead-skills. |
| [flows](plugins/flows/README.md)                          | Conductor skills such as `/design-feature`, `/fix`, `/review-code` and `/learn`. They run other skills in order, most with approval gates, and bring the skill packs they need.                      |
| [shop](plugins/opt-in/shop/skills/shop/SKILL.md)          | Help with buying decisions, and price checks on Kleinanzeigen and Geizhals through web-mcp.                                                                                                          |
| rust-skills, csharp-skills, postgres                      | Best-practice skills per language or database, copied from others and kept current by a weekly sync.                                                                                                 |
| [mcp-azure](plugins/opt-in/mcp/mcp-azure/README.md)       | Pull requests, work items, pipelines, search and wikis of an Azure DevOps Server.                                                                                                                    |
| [http-runner](plugins/opt-in/mcp/http-runner/README.md)   | Runs `.http` files against an API and saves each real reply with its secrets masked.                                                                                                                 |
| [second-brain](plugins/opt-in/mcp/second-brain/README.md) | My notes, tasks, project docs and indexed code from my own server. Needs my login.                                                                                                                   |

The installer also offers Anthropic's skill-creator.

## What the installer does

It shows one page per category, where you pick what to install or remove, and then applies only the changes. It asks before it
writes `settings.json`, and values you set yourself stay. Every run also:

- updates this repository's plugins that are out of date, and removes those it no longer offers
- points the marketplace at the `release` branch, so Claude Code updates the plugins and their servers on its own
- denies Claude reading `.env` files and credential folders such as `~/.ssh`
- keeps session transcripts, which Claude Code deletes after 30 days otherwise
- lets at most 8 workflow agents run at once, and compacts the context at 350K tokens (this matters only on 1M models)
- turns on the experimental Code Mode (Claude Code 2.1.323 or newer; it asks you once)
- writes the [i-have-adhd](https://github.com/ayghri/i-have-adhd) answer style and makes it the default if you have none. It
  overwrites your edits in that file, so change a copy under another name
- installs web-mcp's browser, and then turns off the built-in web search and fetch, unless you untick that

The danger zone can remove all other plugins, or back up `~/.claude` and reset it to a clean slate, which keeps dcg's hook.

How to work on this repository is in [AGENTS.md](AGENTS.md).
