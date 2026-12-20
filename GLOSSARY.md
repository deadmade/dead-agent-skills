# dead-agent-skills

Personal native Claude Code and Codex marketplaces and the installer that sets up a machine from it.

## Language

**Harness**:
The coding-agent application that runs a conversation and hosts plugins, such as Claude Code or Codex.
_Avoid_: model (the model is selected within a harness)

**Plugin definition**:
The authored description of a plugin's shared resources, behavior and integration needs across harnesses.
_Avoid_: native manifest (a particular harness's package description)

**Harness adapter**:
The integration that translates shared plugin definitions and behavior to one harness's supported features.
_Avoid_: plugin (the feature being integrated), harness (the application being integrated with)

**Native package**:
A plugin's distribution in the form a particular harness can install and run.
_Avoid_: plugin definition (the shared authored description)

**Native extension**:
A plugin feature available through a particular harness's integration facilities without a shared equivalent.
_Avoid_: fallback (a substitute for another feature)

**Process file**:
The short description of a business process that an agent writes and a BPMN diagram is drawn from. It is the source; the
diagram is replaced on every redraw.
_Avoid_: BPMN file (the drawn result), diagram source

**Picks plugin**:
A vendored plugin that carries a hand-chosen subset of one upstream's skills (`tob-picks`, `mattpocock-picks`).
_Avoid_: bundle, collection

**Language plugin**:
A vendored plugin that carries all of one language ecosystem's upstream skills.
_Avoid_: language pack, LSP plugin

**Router skill**:
A generated skill in a language plugin whose body indexes library skills for one area. It is the only part Claude
Code lists.
_Avoid_: entry skill, hub

**Library skill**:
An upstream skill vendored into a language plugin's unscanned library, reached only through a router skill.
_Avoid_: sub-skill

**Bundle**:
The default plugin `dead-skills`: the global rules, Context7 and the `bpmn` skill, plus web-mcp as its dependency, on every machine.
_Avoid_: default set

**Default plugin**:
The bundle, `dead-skills`. Every machine gets it.
_Avoid_: core plugin

**Shared plugin**:
A plugin that flows depends on and the bundle doesn't: a building block the conductors run.
_Avoid_: included plugin, building block

**Opt-in**:
A plugin the installer offers but doesn't install unless picked. Flows and some shared plugins are opt-ins too; the
plain opt-ins are the ones nothing else depends on.

**Database plugin**:
A plugin for one database engine. It can combine vendored skills with an MCP
server.
_Avoid_: DB pack, language plugin

**Release**:
One tagged `vX.Y.Z` cut of the whole repository: the installer, the marketplace and the binaries that machines get
together. Its number is the repo's, not any plugin's.
_Avoid_: version (alone), plugin release

**Release pull request**:
The one open pull request that names the next version and its notes. Merging it makes the **Release**.
_Avoid_: version bump, release branch (the branch machines install from)

**Typed title**:
A pull request title that starts with the kind of change (`feat`, `fix`, `docs`, …), with `!` when it breaks something.
It decides the next version and appears in the notes.
_Avoid_: commit prefix, semantic title

**Plugin version**:
The number a vendored pack synced from an upstream release carries: upstream's own. Every other plugin takes the
repo's version.
_Avoid_: release version

**Repo fact**:
A value the repository states once and many files need: a path list, a name, a version, a command.
_Avoid_: setting, config

**Owner file**:
The one file that holds a repo fact. Tools read it; none restates it, and where a copy must stay, a check fails when it
differs.
_Avoid_: source of truth, manifest

## Installer

**Tool**:
A program a plugin runs that its text doesn't hold: one of our release binaries or an upstream binary pinned by hash.
Each is one entry in the tool manifest. On Claude Code the binaries a plugin starts are
**Shipped tools**; the installer downloads every binary for Codex.
_Avoid_: dependency, package (alone)

**Tool manifest**:
`tools/installer/assets/tools.json`: the one file that says where each tool comes from, its version, the plugin that
carries it, and its file and sha256 per platform. The installer's engine, the release's placement script
(`scripts/place-binaries.mjs`) and the weekly upstream sync read it.
_Avoid_: pin file, lockfile (it does not lock a tool's own dependencies)

**Shipped tool**:
A **Tool** that the release distribution carries inside the plugin that runs it, in its `libexec/` folder, for both
platforms. It arrives and updates with that plugin on Claude Code, so its version always matches the plugin's.
_Avoid_: bundled binary, vendored binary

**Our copy**:
The copy of a **Tool** that the installer downloads for Codex: the binaries its Codex step registers, in
`<codex home>/dead-agent-skills/bin`. A **Shipped tool** on Claude Code is never an **Our copy**. A copy elsewhere on PATH is never used, except by
the Codex step, which looks on PATH first for web-mcp, ado-mcp and http-runner, and for agent-browser only where no
build is pinned.
_Avoid_: managed copy, local copy

**Retired plugin**:
A plugin of ours that the marketplace no longer lists, which machines may still have installed, with what it left
there (a data folder, uv tools, an old uv copy). The installer uninstalls it and cleans what it left
(`steps/leftovers.ts`).
_Avoid_: deprecated plugin, removed plugin

## Flows

**Conductor**:
A flows skill the user starts by name that runs other skills in order and keeps a record of the run: a flow.md for the
build and research flows; /review-code, /understand, /evaluate, /learn and /explain keep their own (an audit file, a
scratch file, an evaluation page, the chat for the last two). /tidy runs one agent instead of other skills, and its record is its report in the chat. /tutor runs no other skill in order either (it follows one section of `teach` and looks sources up), and keeps the
**Learner record**.
_Avoid_: workflow, flow (alone; one execution of a flow is a run)

**Evaluation page**:
The one page /evaluate writes: for a tool it ends in an **Adoption verdict**, with the `prior-art.md` beside it; for a
document it opens with a **Page verdict** over one **Requirement state** per requirement, with the saved document and
the requirement list beside it. Either way it is that run's whole record.
_Avoid_: report, radar entry

**Adoption verdict**:
Adopt, try or skip, for one tool in one project.
_Avoid_: ring, rating, score, run verdict

**Requirement state**:
Agrees, diverges, doc stale or can't tell: how one requirement of a document compares with the code. Doc stale needs
evidence newer than the document that the code's behaviour is intended.
_Avoid_: row state (a **Row** is a line `rows` returns), status, compliance verdict, tob verdict

**Page verdict**:
The one line that sums up the **Requirement states** of a document's **Evaluation page**: diverges in N of M, can't
tell, holds with the document out of date, or holds, decided by a fixed rule.
_Avoid_: adoption verdict, run verdict, score

**Run verdict**:
Worked as a whole and clean, yes, no or not checked each, for one build or review run: written by the model at Decide
by fixed rules over Decide's table and the run's record (checks, the review's Verdict, rework), not asked.
_Avoid_: adoption verdict, page verdict, score, rating, verdict (alone: the review's report and Decide's table each
have their own)

**Seeded document**:
A made-up document with planted claims and an answer key, checked against a made-up codebase to measure a doc-vs-code
pass against a plain model.
_Avoid_: seeded page, test page, benchmark, eval fixture (the fixture is the code it is checked against)

**Flow step**:
A piece of conductor text written once, in `plugins/flows/steps/<name>.toml`, and copied word for word into every
conductor that names it. It reads the same in each.
_Avoid_: step (alone; a pipeline step is something else), partial, include, snippet

**Naming rubric**:
The one file, `plugins/flows/references/naming.md`, that says what makes a new name bad (domain, pattern, meaning,
plan text) and what evidence a naming finding cites. Plan review's Naming angle and `/review-code`'s naming lenses read
it. Its Naming tail is the closing reporting rules of a naming reviewer's prompt.
_Avoid_: naming guide, style guide

**Host token**:
A placeholder in flows text that the build replaces with the wording one harness needs, such as its question tool or
its model names.
_Avoid_: variable, placeholder (alone)

**Design section**:
The first section of a /design-feature run's plan.md: the wiring map, the flow graph and the files block, written
before brainstorming asks anything, and the seam lines and decision list, which brainstorming and the grill fill. Gate 1
approves it with the spec; tasks come after.
_Avoid_: design doc, architecture section

**Wiring map**:
The Design section's table of entry points, call sites, modules touched and behaviour that must not change, each with
`file:line`, drawn by agents from the code.
_Avoid_: dependency map, code map

**Flow graph**:
The Design section's picture of the run: boxes on a grid, arrows and numbered stage captions, written as the `flow`
fence under `### Flow`. The gate page draws it first and its player walks the stages.
_Avoid_: Flow block, flow fence (that is its notation), graph (alone), flow (alone; a run's record is its flow.md), step
(a Flow step is a piece of conductor text)

**Gate page**:
The read-only page a /design-feature gate shows, built from spec.md and plan.md: the flow graph first, then what you
get, what must not change and what is decided. Its decisions are asked in chat, never on the page.
_Avoid_: diagrams page (that is /flows:diagrams' page, still used by other conductors), review page

**Handoff phase**:
A phase key a conductor puts on its `phases:` line (its `handoff:` frontmatter) but never runs, because another
conductor owns it: /design-feature ends at `execute`, and /implement runs `execute` and `finish`.
_Avoid_: parked phase, done

**Learner record**:
The one file /tutor writes, `TUTOR.md` in the folder the learner works in: per topic, how well they know it, what
tripped them up, the highest **Hint ladder** rung they needed and where to pick up. A level rises only on something the
learner showed.
_Avoid_: progress file, notes, mission, learning record (mattpocock teach's per-lesson files)

**Hint ladder**:
The order /tutor escalates in while the learner stays stuck, one rung per stuck turn: a guiding question, a pointer
to a doc or a line, the name of the missing concept, the approach in plain words. It never reaches code.
_Avoid_: hint levels, scaffolding

**Write block**:
/tutor's hook on Claude Code that lets through only reading, searching (one read-only shell search included),
docs and web searches, questions to the learner and the code-free **Learner record**, and refuses every other tool call (writes,
other shell commands, subagents), from the moment /tutor starts until the session is cleared, resumed or ended.
Codex has none.
_Avoid_: gate (a gate is the user's approval), sandbox, read-only mode

**Skill hook**:
A hook declared in one skill's frontmatter, in neutral events and tools, that the harness runs only once that skill
is invoked; the build renders it for Claude Code and drops it, with a diagnostic, where a harness can't scope a hook
to a skill.
_Avoid_: plugin hook (runs whenever the plugin is enabled), frontmatter hook

**Plan header**:
Everything in a plan.md above its first Task heading (glance's block, the Design section, Global Constraints, Review
Focus, Test seams). superpowers' `task-brief` puts it at the top of the task-brief file the implementer and the task
reviewer both read; a heading such as `Phase 2` above the tasks ends it early.
_Avoid_: preamble, plan intro

**Deferred minor**:
A `minor (deferred)` line in superpowers' ledger: a Minor finding, or an out-of-scope observation, that a review
recorded instead of fixing in its fix loop; the final review may still fix it.
_Avoid_: parked finding (a finding the fix loop's breaker parked with a ruling), nit

## web-mcp

**Archive**:
Everything web-mcp has pulled into a project: pages, searches, PDFs, images and screenshots, kept in `.web/`.
_Avoid_: cache, store

**Run**:
The part of the archive written by one web-mcp server process, one folder per run.
_Avoid_: session (that word belongs to the browser)

**Session**:
One agent-browser browser, with its own tabs, cookies and history, named by the caller.
_Avoid_: tab, browser instance

**Passage**:
A piece of a page's text, a few hundred tokens long, returned word for word as one ranked search result.
_Avoid_: chunk, excerpt

**Lookup**:
One request for one record about a target, such as a domain's DNS records or a CVE, answered by sources rather than
by search.
_Avoid_: query, probe

**Source**:
An outside service web-mcp reads records from directly, such as OSV or crt.sh.
_Avoid_: provider, backend

**Engine**:
A search site whose result page web-mcp opens and reads, such as Google, Bing or Google Scholar; a search may name the
engines it uses.
_Avoid_: source, provider, backend

**Snippet**:
The short text an engine shows under one result; web-mcp ranks it alongside the passages of that search's pages.
_Avoid_: passage, summary

**Search profile**:
The browser profile web-mcp's searches run in, with cookies and settings of its own and never the user's.
_Avoid_: session (one browser), user profile

**Automation flag**:
`navigator.webdriver` reading `true`: what a browser started for automation tells every page. web-mcp's window turns
it off ([ADR 0009](docs/adr/0009-no-automation-flag.md)). Bot checks read it first; in the spike, Google sent the flagged window's typed search to `/sorry`.
_Avoid_: stealth, webdriver mode

**Typed search**:
A search that types its query into the search box of the engine's result page already open in its tab and presses
Enter, instead of loading a result URL. DuckDuckGo also types on a new tab, from its home page.
_Avoid_: reuse, follow-up URL

**Bot check**:
A page a site or engine shows instead of its content to test whether the visitor is a person, such as Cloudflare's
"Just a moment…", Anubis, Brave's proof-of-work check or Google's "Verifying your request". `fetch` and a search's
pages wait for one to clear on their own; an engine that shows one rests. web-mcp never clicks, solves or reloads it.
_Avoid_: captcha (one kind of bot check), challenge (alone), wall

**Rest**:
The time an engine is skipped after a block (a bot check, or a consent page met again), on every web-mcp on the
machine. Its length depends on the kind of block; a shorter rest never cuts a longer one short.
_Avoid_: ban, suspension, cooldown

## Harness compiler

**Capability diagnostic**:
A target-specific explanation of an optional feature omitted during package generation. Required unsupported
features fail the build; matching event names alone do not establish support.

**Rules receipt**:
A runtime record tying startup rule handling to exact packaged rules/adapter bytes, version and effective instruction
source. It supports migration checks; installation alone is not hook trust or consent to remove instructions.

**Owned generated output**:
Both native distributions (`.agents/plugins/` and `.claude-plugin/`) and both root marketplaces. Author sources, rebuild and review the outputs; they are gitignored, and only the release branch commits them.

## Azure DevOps (mcp-azure)

**Collection**:
The top level of an Azure DevOps Server instance, holding projects; it is the first path segment after the server
(`https://server/tfs/DefaultCollection`). The cloud service calls the same level an organization.
_Avoid_: organization, org (for the self-hosted server)

**Pull request iteration**:
One push to a pull request's source branch, as the server numbers them; "the PR's files" means the files changed as
of the latest iteration.
_Avoid_: revision, update

**Thread**:
A conversation on a pull request: one or more comments with a status (active, fixed, won't fix, closed, by design,
pending), optionally anchored to a file and line.
_Avoid_: comment (for the whole conversation), discussion

**System thread**:
A thread the server writes itself to record an event, such as a vote, a reviewer change or a push; never shown to
Claude.
_Avoid_: activity, event comment

**Pipeline**:
A YAML pipeline definition in a project. Classic release pipelines are not meant.
_Avoid_: build definition, release

**Run** (pipeline):
One execution of a pipeline, with a result. The REST API calls it a build. web-mcp's Run is a different thing.
_Avoid_: build, job (a job is one part of a run)

**Test run**:
One set of test results a pipeline run published: one per job and attempt, and one per result file unless the
publishing task merges them; a run can publish several.
_Avoid_: run (alone), test pass

**Hit**:
One search result: a file, a work item or a wiki page. A place inside a file that matched is a match.
_Avoid_: result, match (for the whole hit)

**Step**:
One task inside a run's job, with its own result and log.
_Avoid_: task, timeline record

**Work item**:
A tracked unit of work of some type (bug, user story, task, …) in a project's process.
_Avoid_: issue, ticket

**Read tool**:
An mcp-azure tool that never changes anything on the server; the user may allow it once for good.
_Avoid_: query tool

**Write tool**:
An mcp-azure tool that changes something on the server; Claude Code asks the user before every call, in every
permission mode but `dontAsk`, which denies it.
_Avoid_: action, mutation

## shopping-search

**Group**:
A set of sibling elements of one kind that web-mcp's `rows` tool finds on a page, such as the ads in a search result or
the filters in a sidebar. `rows` returns the largest two, numbered.
_Avoid_: list, block, section

**Row**:
One line `rows` returns for one item of a Group: the item's text collapsed to one line (cut at about 200 characters)
and its first link. It holds no parsed fields; the agent reads prices and specs from the text.
_Avoid_: listing, record, result, ad (an ad is what a Row may describe)

**Recipe**:
What the `shop` skill holds for one shop: the address pattern of its search and notes on reading it (which parts of the
address are filters, what a blocked page looks like). It holds no selectors except one `item` hint where the guess ranks the wrong group.
_Avoid_: adapter, parser, scraper

## http-runner

**Request file**:
A `.http` file the agent writes in VS Code REST Client's format, holding the requests for one API.
_Avoid_: collection, script

**Chain**:
The named requests a request refers to, which run before it on every call.
_Avoid_: dependency, flow

**Saved reply**:
One real exchange with an API, kept in the project with its credentials masked; the only source for test fixtures.
_Avoid_: sample, recording, cassette

**Login page**:
The local page the server opens by itself, where the user types a login. The agent never learns its address.
_Avoid_: setup page, form

**Confirmed host**:
A host name the user has approved on the login page; http-runner sends to no other.
_Avoid_: allowed host, sandbox URL

**Typed value**:
Something the user entered on the login page, kept for one confirmed host and masked wherever it appears.
_Avoid_: env var, credential (a typed value can be a plain user name)
