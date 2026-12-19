# dead-agent-skills

My personal skills, flows and MCP integrations for **Claude Code and Codex**, so every machine (Linux, Windows) gets the same setup. It's
built for me; use it if it fits, but expect it to change without notice.

Both native marketplaces ship on this repository's `release` branch, which every release moves forward. **The
installer is optional.** No build or npm setup is needed to add either marketplace or install its skills; `main`
holds only the sources, so name the branch.

**Claude Code** — add the marketplace, then pick plugins:

```text
/plugin marketplace add deadmade/dead-agent-skills@release
/plugin install dead-skills@dead-claude-skills
/plugin install flows@dead-claude-skills
```

**Codex** — add the same repository using Codex's native marketplace commands:

```sh
codex plugin marketplace add deadmade/dead-agent-skills --ref release
codex plugin add flows@dead-agent-skills
codex plugin add dead-skills@dead-agent-skills
codex plugin add web-mcp@dead-agent-skills
```

On that branch the Claude catalog is `.claude-plugin/marketplace.json`; the Codex catalog is `.agents/plugins/marketplace.json`.
They have separate plugin selections and host-specific packages. The repository moved to this GitHub name, but
Claude's marketplace/plugin identifiers remain stable for existing users.

The native packages live under `.agents/plugins/` (Codex) and `.claude-plugin/` (Claude Code), including skill packs, reviewer briefs, C# libraries and licenses.
They install directly from the Git marketplace. Codex does not apply Claude's plugin dependency declarations, so
install the companion plugins shown above for flows. Flows also document fallbacks when an integration is missing.
Standalone options include shop (price checks on Kleinanzeigen and Geizhals through web-mcp), Rust, C# and Postgres skills, plus MCP setup plugins for GitHub, Azure,
http-runner and Atlassian. MCP setup skills provide native `codex mcp add` commands and authentication instructions; installing a
setup skill alone does not configure a global server. No setup skill requires the project installer.

Each MCP setup skill and package README carries the exact `codex mcp add` command, the release binary it needs and
the environment variables to set, so no setup is spelled out here. Credentials are not embedded in the marketplace.

Shared startup rules have packaged adapters for both harnesses. Flows share phases, approval gates and saved state through host adapters. Without
subagents the main session does delegated work (searching, exploring) itself; independent checks are skipped and
recorded as not checked.

For automated machine setup, the optional installer manages either or both agents and handles binaries, native MCP
registration and safe migration from existing managed global rules. It accepts `--agents=codex`, `--agents=claude-code`, or both separated by a
comma. Codex installer state lives under `$CODEX_HOME/dead-agent-skills` (default `~/.codex/dead-agent-skills`).
The old executable name remains an alias.

For Claude Code, the default bundle, **[dead-skills](plugins/default/README.md)**, carries Context7, my global rules and a skill that draws business processes as BPMN diagrams, and brings
[web-mcp](plugins/shared/web-mcp/README.md) for web search read in one browser window of its own, page fetching, a page's
repeating items as numbered rows, passive lookups and a browser with an archive of everything it pulled (built for
Windows and Linux x64 only: on other platforms its server can't start). Everything else is opt-in: language
servers, language and database skills (rust, csharp, postgres), integrations (GitHub, [Azure DevOps Server](plugins/opt-in/mcp/mcp-azure/README.md), http-runner, which runs `.http` files against an API and saves each real reply with its secrets masked, Atlassian on Codex), and the shop
skill.

The opt-in [flows](plugins/flows/README.md) plugin ties the rest together: conductor skills (`/design-feature`,
`/fix`, `/review-code`, `/learn` and more), nearly all of which run the other plugins' skills in order,
most with approval gates. Build and research flows keep a flow.md to resume from; /review-code keeps an audit file.
They keep the number of agents small, ultracode included, and run each on a model suited to its job rather than the one you picked. Picking flows installs every plugin its conductors use.
flows also carries the skill packs they read by path from `plugins/flows/packs/` (superpowers, ponytail, paper-lookup,
Cloudflare's security-audit, Anthropic's claude-md-improver and write-spec, and the mattpocock, pstack and Trail of Bits picks). The packs are not plugins: nothing in them loads on its own, so
their skills, hooks and ponytail's band stay out of your sessions outside the conductors, and the installer removes
old installs of them.

    npx --allow-remote=root https://github.com/deadmade/dead-agent-skills/releases/latest/download/installer.tgz

The installer (Node standard library only, written in TypeScript and attached to each release built to JS) shows one page per category where you pick what to install, remove or
update, then applies only the changes. It points the marketplace at the `release` branch, which follows the newest
release, so Claude Code updates the plugins on its own, their binaries included (Codex still needs a rerun for new
binaries), and
it always denies Claude reading `.env` files and credential dirs and keeps session transcripts (Claude Code deletes them after 30 days unless `cleanupPeriodDays` is set). It
lets at most 8 workflow agents run at once (`CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS`, unless you set your own) and
compacts the context at 350K tokens (`autoCompactWindow`, unless you set your own; it only matters on 1M-context models). It writes the [i-have-adhd](https://github.com/ayghri/i-have-adhd) output style (next action first, numbered steps, one closing "Next:" step) to `~/.claude/output-styles/i-have-adhd.md` on every run, overwriting a hand edit; to customise it, copy it under another file name, change its `name:`, and set `outputStyle` to that name. On every run it sets `outputStyle` to `i-have-adhd` when it is unset, `Concise` or `concise`; another style you chose stays. If the file can't be written, or the folder or file is a symlink to something else, the setting isn't switched. It also turns on the experimental Code Mode (`CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1`, unless you set your own; Claude Code 2.1.323+ asks once before the first session). Each run also cleans what the retired headroom-trim and serena plugins left: headroom-trim's data folder, the
installer's old uv copy and uv's cache, and the uv tools `serena-agent` and `graphifyy` (also when you installed them
yourself). Each run also removes the Night City settings and the ccstatusline status line that earlier versions wrote, and the Codex step removes their Codex theme. An optional
toggle adds dcg; the danger zone can strip all foreign plugins or reset `~/.claude` to a clean slate (after a backup).
Contributor steps — versioning and releases, the Rust workspace, authoring plugins and building both harness
packages — are in [AGENTS.md](AGENTS.md), which this file doesn't repeat.

Native hooks require Node on PATH; on Linux the installer checks the login shell's PATH, which Claude Code gets.
web-mcp, mcp-azure and http-runner start their binaries directly and don't need it.
Review native hook trust before enabling them in Codex, then verify startup in a
fresh session. Installation alone does not prove trust. Existing installer-managed instructions stay until a matching
runtime receipt and your explicit verification allow removal of only our block; unrelated instructions remain.
Do not delete the block manually just because a plugin appears installed. Effective `AGENTS.override.md` sources
are respected, and changed blocks or paths are preserved.
