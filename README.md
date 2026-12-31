# dead-agent-skills

My personal skills, flows and MCP servers for **Claude Code**, so every machine (Linux, Windows) gets the same setup.
They also work, with some limits, in Codex, Antigravity and opencode. It's built for me. Use it if it fits, but expect
it to change without notice.

## Install

The installer sets up a whole machine. It needs Node 26 or newer and Claude Code 2.1.334 or
newer (in an older one, a terminal session can start without the global rules):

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

### Updating to 0.7.0

Everything that draws is now in a new plugin, `diagrams`. `/flows:diagrams` is now `/diagrams:pages`, and
`dead-skills:bpmn` is `diagrams:bpmn`; the old names no longer work. In Codex you write `$diagrams:pages` and
`$diagrams:bpmn`; opencode calls the two skills `pages` and `bpmn` and has no command for them, so ask for one by that
name.

Version 0.7.0 needs Claude Code 2.1.319 or newer. An older one doesn't install the new plugin with the update, and then
loads neither dead-skills nor flows. This repairs it:

    claude plugin install diagrams@dead-claude-skills

In Codex and Antigravity you add the plugin yourself, as their update steps below say. Drawing no longer downloads
anything: [one command](plugins/shared/diagrams/README.md#remove-the-old-downloads) removes the old downloads.

Context7 is gone from `dead-skills`: the flows now read a library's documentation on the web, through web-mcp. To keep
Context7 in Claude Code, add it yourself:

    claude mcp add --scope user --transport http context7 https://mcp.context7.com/mcp

## Codex, Antigravity and opencode

A release also holds these plugins for Codex, Antigravity and opencode. The installer doesn't set them up, so you run
the commands below. Only Linux was tried.

In Codex and Antigravity, install `dead-skills`, `diagrams`, `web-mcp` and `flows` together: neither installs what a
plugin needs, as Claude Code does. Every other plugin in the table below installs the same way, by its name. In all
three, the web tools also need [a browser](#a-browser-for-the-web-tools), and
[diagrams](plugins/shared/diagrams/README.md) needs one to draw.

### Codex

```sh
codex plugin marketplace add deadmade/dead-agent-skills@release
codex plugin add dead-skills@dead-agent-skills
codex plugin add diagrams@dead-agent-skills
codex plugin add web-mcp@dead-agent-skills
codex plugin add flows@dead-agent-skills
```

At the next start, Codex asks you to review a hook. It loads my global rules, so without your trust they don't apply. It
needs `node` on your PATH. Start a flow with `$flows:fix`.

To update, run `codex plugin marketplace upgrade`, which also updates the installed plugins, and restart open sessions.
If you installed before 0.7.0, also run this once, after the upgrade: `codex plugin add diagrams@dead-agent-skills`.

A setup made by the 0.6 installer doesn't update that way, because it installed from a folder on your disk. You have one
if `codex plugin marketplace list` shows a path in `~/.codex/dead-agent-skills/`. These commands move all its plugins to
the new release and remove the installer's own servers and files:

```sh
codex plugin marketplace add deadmade/dead-agent-skills@release && codex plugin marketplace upgrade && {
  codex plugin add diagrams@dead-agent-skills
  codex plugin remove mcp-github@dead-agent-skills
  codex plugin remove atlassian@dead-agent-skills
  for name in dead-skills web-mcp http-runner mcp-azure mcp-github atlassian serena; do
    codex mcp remove "dead-agent-skills-$name"
  done
  rm -r ~/.codex/dead-agent-skills
}
```

- The GitHub and Atlassian plugins no longer exist. To keep their servers, leave `mcp-github` and `atlassian` out of the
  `for` line.
- If `~/.codex/AGENTS.md` has a block from `<!-- dead-agent-skills:start -->` to `<!-- dead-agent-skills:end -->`, delete
  it. The hook loads these rules now.
- If `codex mcp list` shows `web` with another command than `./libexec/web-mcp`, that server is your own and hides
  web-mcp's. Give yours another name in `~/.codex/config.toml`.

If `codex plugin marketplace list` shows `dead-claude-skills`, Codex has Claude Code's packages. Remove each plugin you
installed from there, then that marketplace, and start again with the five commands at the top of this section:

```sh
codex plugin remove <name>@dead-claude-skills
codex plugin marketplace remove dead-claude-skills
```

### Antigravity

Clone the `release` branch and install the plugins from it:

```sh
git clone -b release https://github.com/deadmade/dead-agent-skills ~/.local/share/dead-agent-skills
agy plugin install ~/.local/share/dead-agent-skills/.agents/plugins/dead-skills
agy plugin install ~/.local/share/dead-agent-skills/.agents/plugins/diagrams
agy plugin install ~/.local/share/dead-agent-skills/.agents/plugins/web-mcp
agy plugin install ~/.local/share/dead-agent-skills/.agents/plugins/flows
```

Start a flow with `/flows:fix`. In `agy -p`, `/fix` alone loads nothing.

Antigravity never tells the servers which project you are in:

- Fetched pages are saved in `~/.local/share/web-mcp/.web/`, not in the project. The reply gives the full path.
- A question about Azure DevOps has to name the project and the repository.

To update, first update the clone:

```sh
git -C ~/.local/share/dead-agent-skills fetch origin release &&
  git -C ~/.local/share/dead-agent-skills reset --hard origin/release
```

This discards anything you changed in that folder. Don't use `git pull`: every release rewrites that branch.

Then run the `agy plugin install` commands again, because Antigravity copies the plugins. If you installed before 0.7.0,
the one for `diagrams` is new; run it too.

### opencode

Install opencode, clone the `release` branch to exactly this folder (Antigravity uses the same clone), and add the
`export` line to your shell profile:

```sh
npm install -g @opencode/cli
git clone -b release https://github.com/deadmade/dead-agent-skills ~/.local/share/dead-agent-skills
export OPENCODE_CONFIG=~/.local/share/dead-agent-skills/.agents/opencode/opencode.json
```

That file brings `dead-skills`, `diagrams`, `web-mcp` and `flows`, and your own settings still apply. Start a flow with
`/fix`. To update, update the clone as for Antigravity and restart opencode.

The other plugins go into your own file, `~/.config/opencode/opencode.json`. Paste the block of each one you want. If
the file already has a `skills` list or `mcp.servers`, add the entry there.

`rust-skills`, and the same with `csharp-skills`, `postgres` or `shop` in its place:

```json
{ "skills": ["~/.local/share/dead-agent-skills/.agents/plugins/rust-skills/skills"] }
```

`mcp-azure`:

```json
{
  "mcp": {
    "servers": {
      "ado": {
        "type": "local",
        "command": ["{env:HOME}/.local/share/dead-agent-skills/.agents/plugins/mcp-azure/libexec/ado-mcp"],
        "codemode": false,
        "environment": { "ADO_ORG_URL": "{env:ADO_ORG_URL}", "ADO_PAT": "{env:ADO_PAT}" }
      }
    }
  }
}
```

`http-runner`:

```json
{
  "skills": ["~/.local/share/dead-agent-skills/.agents/plugins/http-runner/skills"],
  "mcp": {
    "servers": {
      "http": {
        "type": "local",
        "command": ["{env:HOME}/.local/share/dead-agent-skills/.agents/plugins/http-runner/libexec/http-runner"],
        "codemode": false
      }
    }
  }
}
```

`second-brain`:

```json
{ "mcp": { "servers": { "second-brain": { "type": "remote", "url": "https://brain.deadmade.de/mcp" } } } }
```

### A browser for the web tools

`search`, `browser` and `rows` open a browser window, and `fetch` does when a page needs it. Without a browser only
plain `fetch` works. web-mcp uses the browser that `WEB_MCP_CHROME` names, else the Chrome for Testing that the command
below downloads, else `helium` or `chromium` from your PATH; it never picks Google Chrome by itself. If you have none of
these, download Chrome for Testing with the program that web-mcp brings:

```sh
~/.local/share/dead-agent-skills/.agents/plugins/web-mcp/libexec/agent-browser install
```

With only Codex you have no clone. The same program is then in `~/.codex/plugins/cache/dead-agent-skills/web-mcp/`,
under the version's `libexec/`. If the browser misses system libraries, add `--with-deps`, which uses `sudo`. A Linux
without a display also needs Xvfb.

### Azure DevOps

For `mcp-azure` in Codex and opencode, set `ADO_ORG_URL` (the collection's URL) and `ADO_PAT` (your access token) in the
shell you start them from. Commands the agent runs may be able to read both. With a proxy set, list `localhost`,
`127.0.0.1` and your internal hosts in `NO_PROXY`, or requests to them go through the proxy.

Antigravity keeps the plugin off until you turn it on under `/plugin`, where it asks for the two values. It can't hide
the token, so it is readable on the screen while you type it, and it is saved as plain text in
`~/.gemini/config/config.json`.

### What doesn't work yet

- The flows still name Claude's tools and models. How well another model follows them is untested.
- `/tutor` says that edits are blocked. Only Claude Code blocks them.
- `/audit-prompts` reads Claude Code's transcripts, and `/factory` is untested.
- Signing in to `second-brain` is untested.
- Of the three, only Antigravity loads the flows' helper agents. In Codex and opencode, the test checker of
  `/review-code` and the two agents of `/tidy` are missing. How the flows cope with that is untested.

## Plugins

| Plugin                                                    | What you get                                                                                                                                                                                         |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [dead-skills](plugins/default/README.md)                  | The bundle for every machine: my global rules at session start, web-mcp, and diagrams, which draws business processes as BPMN.                                                                       |
| [web-mcp](plugins/shared/web-mcp/README.md)               | Web search, page fetching, a browser, and the repeating items of a page as numbered rows. It uses one browser window of its own and keeps everything it read in the project. Comes with dead-skills. |
| [diagrams](plugins/shared/diagrams/README.md)             | Draws business processes as BPMN pictures and shows specs and plans as pages with their diagrams, with an installed Chrome, Chromium or Edge. Comes with dead-skills and flows.                      |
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
- points the marketplace at the `release` branch, so Claude Code updates the plugins and their servers on its own. At
  its next start after such an update, Claude Code also uninstalls plugins this repository no longer offers, those
  dropped in earlier releases included, with their saved settings; plugins from managed settings stay
- denies Claude reading `.env` files and credential folders such as `~/.ssh`
- keeps session transcripts, which Claude Code deletes after 30 days otherwise
- lets at most 8 workflow agents run at once
- leaves Claude's co-author line off commits, unless you set `attribution` yourself
- turns on the experimental Code Mode (Claude Code 2.1.323 or newer; it asks you once)
- writes the [i-have-adhd](https://github.com/ayghri/i-have-adhd) answer style and makes it the default if you have none. It
  overwrites your edits in that file, so change a copy under another name
- installs web-mcp's browser, and then turns off the built-in web search and fetch, unless you untick that

The danger zone can remove all other plugins, or back up `~/.claude` and reset it to a clean slate, which keeps dcg's hook.

How to work on this repository is in [AGENTS.md](AGENTS.md).
