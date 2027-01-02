# dead-agent-skills

A personal native Claude Code marketplace and the installer that sets up a machine from it.

## Language

**Harness**:
The coding-agent application that runs a conversation and hosts plugins, such as Claude Code.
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

**Process file**:
The short description of a business process that an agent writes and a BPMN diagram is drawn from. It is the source; the
diagram is replaced on every redraw.
_Avoid_: BPMN file (the drawn result), diagram source

**Picks pack**:
A vendored skill pack inside flows that carries a hand-chosen subset of one upstream's skills (`tob-picks`,
`mattpocock-picks`). It is not a plugin.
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

**Drawing library**:
An npm package whose files the build copies into the diagrams plugin's `lib/`, so that they ship with it.
_Avoid_: library skill (a vendored skill)

**Bundle**:
The default plugin `dead-skills`: the global rules, plus web-mcp and diagrams as its dependencies, on every machine.
_Avoid_: default set, core plugin

**Shared plugin**:
A plugin that other plugins here bring along as a dependency: web-mcp, which the **Bundle**, flows and shop need, and
diagrams, which the **Bundle** and flows need.
_Avoid_: included plugin, building block

**Opt-in**:
A plugin the installer offers but doesn't install unless picked, flows included.

**Database plugin**:
A plugin with vendored skills for one database engine, such as postgres.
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
It decides the next version; the notes list `feat`, `fix`, `perf`, `revert` and breaking ones.
_Avoid_: commit prefix, semantic title

**Theme**:
The one set of colours in a light and a dark form, and fonts, that every page and picture the marketplace shows
people takes its look from; each part reads its own generated copy of it.
_Avoid_: palette (one part's own colours), skin, Claude Code theme (the terminal's look, which no plugin here ships)

## Testing

**Mutant**:
One small deliberate change to the source code, such as a flipped comparison or a removed call, that a mutation run
tests the suite against.
_Avoid_: mutation (the kind of change), variant

**Caught mutant**:
A mutant that at least one test noticed: a test failed with it in place (for StrykerJS, also one that timed out).
_Avoid_: killed mutant (Stryker's word)

**Surviving mutant**:
A mutant that no test noticed: every test passed with it in place. It points at code the tests run but don't check.
_Avoid_: missed mutant (cargo-mutants' word), survivor, escaped mutant

**Uncovered mutant**:
A mutant in code that no test runs in the tool's view, including, for StrykerJS, code the tests reach only by starting
it as a separate process. It counts as neither caught nor surviving.
_Avoid_: no-coverage mutant, unreached mutant

**Mutation run**:
One start of `npm run mutate:node` or `npm run mutate:rust` over the first-party code, or of StrykerJS or cargo-mutants
over files named for a quick check.
_Avoid_: run (alone), which names other things here

## Installer

**Tool**:
A program a plugin runs that its text doesn't hold: one of our release binaries or an upstream binary pinned by hash.
Each is one entry in the tool manifest, and a **Shipped tool** of the plugin that runs it. In /evaluate, "tool" means any
product the user asks about.
_Avoid_: dependency, package (alone)

**Tool manifest**:
`tools/installer/assets/tools.json`: the one file that says where each tool comes from, its version, the plugin that
carries it, and its file and sha256 per platform. The installer, the release's placement script
(`scripts/place-binaries.mjs`) and the weekly upstream sync read it.
_Avoid_: pin file, lockfile (it does not lock a tool's own dependencies)

**Shipped tool**:
A **Tool** that a **Release** carries inside the plugin that runs it, in its `libexec/` folder, for both
platforms. It arrives and updates with that plugin, so its version always matches the plugin's.
_Avoid_: bundled binary, vendored binary

**Retired plugin**:
A plugin of ours that the marketplace no longer lists, which machines may still have installed. Claude Code uninstalls
it at its next start after it refreshed its marketplace copy, or the installer does, whichever comes first. One from
managed settings stays.
_Avoid_: deprecated plugin, removed plugin

## Flows

**Conductor**:
A flows skill the user starts by name that runs other skills in order and keeps a record of the run: a flow.md for the
build and research flows; /review-code, /audit-prompts, /evaluate, /learn and /explain keep their own (an audit file for /review-code, a report for /audit-prompts; for
/evaluate an **Evaluation page** for a tool or an idea about this project, else the chat; the chat for the last two). /tidy runs two read-only agents and Claude Code's bundled instruction audit, and /audit-prompts a script and one agent, instead of other skills; /tidy's record is its report in the chat. /tutor runs no other skill in order either (it follows one section of `teach` and looks sources up), and keeps the
**Learner record**.
/factory is not one: it runs conductors in **Workers**.
_Avoid_: workflow, flow (alone; one execution of a flow is a run)

**Typed prompt**:
A message the user typed into a **Session (Claude Code)**, as /audit-prompts counts it: a `user` record of a Claude
Code transcript that the user wrote, in Claude Code, Claude Desktop or T3 Code, as opposed to the many `user` records
the harness writes (tool results, skill text, system reminders, task notifications, other agents' messages,
interruption markers).
_Avoid_: user message (the transcript calls all of them that), prompt (alone, where agent or skill prompts are also meant)

**Session (Claude Code)**:
One conversation with the harness, recorded as one transcript file in its projects folder; /audit-prompts counts
only the files that hold a **Typed prompt** in its window that no earlier file held.
_Avoid_: conversation, chat, transcript (the file that records a session)

**Prompt extract**:
The file /audit-prompts' script writes for its judge: the **Typed prompts** of one project in a window of days, each
with what followed it, secrets masked.
_Avoid_: transcript (the file it is made from), prompt list

**Findings (audit-prompts)**:
What /audit-prompts' judge writes about a **Prompt extract**: habits, rewrites and repeats, each citing prompts by id,
without quotes or counts.
_Avoid_: report (what the user reads), findings (alone, where a review's are meant)

**Evaluation page**:
The one page /evaluate writes about a tool, or an idea about this project, opening with the **Answer (evaluate)**; with
the `prior-art.md` beside it, it is that run's whole record. A claim gets none.
_Avoid_: report, radar entry

**Answer (evaluate)**:
The first line of what /evaluate returns: yes, no, yes-if or can't tell; for a text with several claims, how many hold.
For a tool it gives the **Adoption verdict**.
_Avoid_: score, rating

**Challenger**:
The fresh agent that looks for what is wrong with an idea or a close tool before /evaluate answers. It knows neither what
the user hopes for nor any drafted answer.
_Avoid_: reviewer, critic, debate

**Adoption verdict**:
Adopt, try or skip, for one tool in one project. The **Answer (evaluate)** says them as "Yes, adopt it", "Not yet, try it
first" and "No, skip it".
_Avoid_: ring, rating, score, run verdict

**Run verdict**:
Worked as a whole and clean, yes, no or not checked each, for one build or review run: written by the model at Decide
by fixed rules over Decide's table and the run's record (checks, the review's Verdict, rework), not asked.
_Avoid_: adoption verdict, score, rating, verdict (alone: the review's report and Decide's table each
have their own)

**History page**:
`docs/history.md`: one line per finished run, with the commit that still holds its notes, the **Adoption verdicts** on
tools and the ideas that still apply.
_Avoid_: changelog, archive, run log

**Flow step**:
A piece of conductor text written once, in `plugins/flows/steps/<name>.toml`, and copied word for word into every
conductor or **Stage file** that names it. It reads the same in each.
_Avoid_: step (alone; a pipeline step is something else), partial, include, snippet

**Stage file**:
A file that several **Conductors** open at the same stage of a run (planning, building, running a plan, finishing,
deciding), put together from **Flow steps** by the build. The rules for the whole run stay in each conductor's own
SKILL.md.
_Avoid_: shared rules file, phase file (a phase belongs to one conductor), reference (alone)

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

**Design check**:
One fresh reviewer's comparison of a /design-feature run's spec and **Design section** with the code, before Gate 1.
_Avoid_: plan review (that one reads the tasks, after Gate 1), fit check

**Wiring map**:
The Design section's table of entry points, call sites, modules touched and behaviour that must not change, each with
`file:line`, drawn by agents from the code.
_Avoid_: dependency map, code map

**Big choice**:
A design decision that is hard to change once other work is built on it, such as how data is stored or how the work is
split up. A flow shows each one to the user.
_Avoid_: key decision, architecture decision (an ADR records one)

**Payoff**:
The later change or harm that a bigger option's extra effort saves the user from, with a reason that can be pointed to.
_Avoid_: benefit (the `+` line of a finding's option), value

**Too easy**:
A design, a plan or code that works but makes a next change harder, one that can be pointed to. Defined in
`plugins/flows/references/options.md`.
_Avoid_: quick fix, shortcut (a marked limit in the code), underengineered

**Three designs**:
The one round in which three agents with different goals (two when nothing shows a next change) each draft a design for
the open **Big choices**, and another checks the payoffs and later costs they claim.
_Avoid_: design contest, arena (a pstack skill), panel, design check (the one before Gate 1)

**Flow graph**:
The Design section's picture of the run: boxes on a grid, arrows and numbered stage captions, written as the `flow`
fence under `### Flow`. The gate page draws it first and its player walks the stages.
_Avoid_: Flow block, flow fence (that is its notation), graph (alone), flow (alone; a run's record is its flow.md), step
(a Flow step is a piece of conductor text)

**Gate page**:
The read-only page a /design-feature gate shows, built from spec.md and plan.md: the flow graph first, then what you
get, what must not change and what is decided. Its decisions are asked in chat, never on the page.
_Avoid_: diagrams page, review page

**Document page**:
A spec, a plan or another document shown as one page, with its diagrams drawn and its file maps to click through. Every
gate that shows a spec or a plan shows one, except /design-feature's, which show the **Gate page**; only an older
/design-feature run still gets a document page.
_Avoid_: diagrams page, rendered page

**Instruction file**:
A file a coding agent loads as instructions for a project: CLAUDE.md, CLAUDE.local.md, AGENTS.md, the rules, skills,
commands, agent briefs and output styles under the project's `.claude/`, and any file one of these imports. /tidy's
instruction audit covers these and nothing outside the project.
_Avoid_: memory file (that is a memory note), prompt file, config file

**Strange proposal**:
A /tidy proposal the run asks about instead of applying: closing or promoting a flow, a `user` or `feedback` note, a
rule about behaviour, new text without evidence, and every instruction-file or docs edit.
_Avoid_: risky proposal, flagged proposal

**Handoff phase**:
A phase key a conductor puts on its `phases:` line (its `handoff:` frontmatter) but never runs, because another
conductor owns it: /design-feature ends at `execute`, and /implement runs `execute` and `finish`.
_Avoid_: parked phase, done

**Learner record**:
The one file /tutor writes, `TUTOR.md` in the folder the learner works in: per topic, how well they know it, what
tripped them up, the highest **Hint ladder** rung they needed and where to pick up. A level rises only on something the
learner showed.
_Avoid_: progress file, notes, mission, learning record (mattpocock teach's per-lesson files)

**Supervisor**:
The agent that runs /factory. It starts one **Worker** per task, answers the **Stops** the **Stop table** gives it in
its own name and brings the user the rest. Its answer is never the user's approval.
_Avoid_: senior, manager, orchestrator, coordinator (superpowers' coordinating session is a worker's own)

**Worker**:
An agent that runs one task's **Conductors** in a checkout and conversation of its own, started by the **Supervisor**.
_Avoid_: junior, child, subagent (a worker starts subagents)

**Stop**:
A place where a **Conductor** waits for an answer. A gate is the stop that asks for approval of an artifact.
_Avoid_: question (what is asked at a stop), pause

**Stop table**:
A project's list of **Stops** and what the **Supervisor** does at each: give a fixed answer, answer when a check holds,
or ask the user. The user approves every line; a stop it doesn't name is the user's.
_Avoid_: rubric, policy, permission rules (the harness's own)

**Batch record**:
The **Supervisor**'s own file for one /factory call, in the git common directory and never committed: the tasks in the
user's words, the workers, when a task ended or was reopened, the **Stop table**'s path and every answer with what it
rests on.
_Avoid_: record (alone; a run's record is its flow.md), log, ledger (superpowers' progress file)

**Question line**:
The first line of every question a **Conductor** asks: its step, its kind (Problem, Your call, Approval or Wrap-up) and
what a yes does.
_Avoid_: header, label

**Hint ladder**:
The order /tutor escalates in while the learner stays stuck, one rung per stuck turn: a guiding question, a pointer
to a doc or a line, the name of the missing concept, the approach in plain words. It never reaches code.
_Avoid_: hint levels, scaffolding

**Write block**:
/tutor's hook on Claude Code that lets through only reading, searching (one read-only shell search included),
docs and web searches, questions to the learner and the code-free **Learner record**, and refuses every other tool call (writes,
other shell commands, subagents), from the moment /tutor starts until the session is cleared, resumed or ended.
_Avoid_: gate (a gate is the user's approval), sandbox, read-only mode

**Skill hook**:
A hook declared in one skill's frontmatter, in neutral events and tools, that the harness runs only once that skill
is invoked; the build writes it as the harness's own hook.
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
_Avoid_: session (a browser, **Session (web-mcp)**, or a conversation, **Session (Claude Code)**)

**Session (web-mcp)**:
One agent-browser browser, with its own tabs, cookies and history, named by the caller.
_Avoid_: tab, browser instance

**Passage**:
A piece of a page's text, a few hundred tokens long, returned word for word as one ranked search result.
_Avoid_: chunk, excerpt

**Source**:
An outside service web-mcp reads records from directly, such as OpenAlex or arXiv.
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
_Avoid_: session (alone: **Session (web-mcp)** or **Session (Claude Code)**), user profile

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
pages wait for one to clear on their own, and so does `rows`, which knows it by its title only; an engine that shows
one rests. web-mcp never clicks, solves or reloads it.
_Avoid_: captcha (one kind of bot check), challenge (alone), wall

**Rest**:
The time an engine is skipped after a block (a bot check, or a consent page met again), on every web-mcp on the
machine. Its length depends on the kind of block; a shorter rest never cuts a longer one short.
_Avoid_: ban, suspension, cooldown

## Harness compiler

**Owned generated output**:
The native distributions, `.claude-plugin/` for Claude Code and, in `.agents/`, `plugins/` and `opencode/` for the other
harnesses. Author sources, rebuild and review the output; it is gitignored, and only the release branch commits it.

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

## rows and shop

**Group**:
A set of sibling elements that share a class, or have none, which web-mcp's `rows` tool finds on a page, such as the ads
in a search result or the filters in a sidebar. `rows` returns the largest two, numbered.
_Avoid_: list, block, section

**Row**:
One line `rows` returns for one item of a Group: the item's text collapsed to one line (cut in the middle at about
200 characters, so a price at the end stays) and its first link. `rows` ends it with "…" when it did not read the item
to its end. It holds no parsed fields; the agent reads prices and specs from the text.
_Avoid_: listing, record, result, ad (an ad is what a Row may describe)

**Settled page**:
A page that has stopped changing, so `rows` reads it: no new elements or text for 1.5 s, at least 2.5 s after its load,
with some text to show and no Bot check's title. One that hasn't settled after 8 s is read anyway, with a note.
_Avoid_: loaded page, ready page, idle page

**Recipe**:
What the `shop` skill holds for one shop, or for a product's price timeline: the address pattern of the search or
category page, how to find it, and notes on reading it (which parts of the address are filters, what a row holds). It
holds no selectors except `item` hints where the default groups don't hold what is needed.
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
A host and port the user has approved on the login page; http-runner sends to no other.
_Avoid_: allowed host, sandbox URL

**Typed value**:
Something the user entered on the login page, kept for one confirmed host and masked wherever it appears.
_Avoid_: env var, credential (a typed value can be a plain user name)
