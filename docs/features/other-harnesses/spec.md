# Your plugins in Codex, Antigravity and opencode

## Summary

Releases carry your plugins a second time, for Codex, Antigravity and opencode, with each harness's own files. It is
built from your sources, like Claude Code's package and never from it. Claude Code keeps the package it has.

## Problem

You want to try other providers' models without giving up your workflow. Only Claude Code gets your flows, web tools and
rules as they are meant to work. Copies made by hand work in part: web tools are missing or save in the wrong place,
your rules don't load, and helper agents are rejected.

## Goals

- G1 You can try your flows on OpenAI, Google and other providers' models without rewriting anything yourself.
- G2 Your MCP servers, rules and helper agents work there.
- G3 Claude Code behaves as it does today.
- G4 A further harness later needs only its own files, not another copy of everything.

## Non-goals

- Shortening the long flows. Your other run does that. Codex and opencode get them whole today; in Antigravity a flow
  you start by name is cut after 24,000 bytes, which the shorter flows should fit.
- Wording for other models. The flows still name Claude's tools and models, and `/tutor` still says edits are blocked,
  which only Claude Code does.
- The installer setting up any of the three.
- Signing in to `second-brain` from the three. They get its address; the login is untested.
- `/audit-prompts` and `/factory` there. The first reads Claude Code's chat logs; the second is untested.
- Windows for the three harnesses. Only Linux was tried.
- Helper agents as native agents in Codex and opencode: there the flows read the agent's instructions and hand them to a
  general one.

## Requirements

### P0

- **R1** Codex, Antigravity and opencode get your plugins from a release.
  - Given a release, when you add it in Codex and install `flows`, then Codex lists all your flows.
  - Given a release, when you install a plugin's folder with Antigravity's command, then it lists that plugin's skills.
  - Given a release and opencode pointed at the shipped settings, when you start opencode, then `dead-skills`, the web
    tools and your flows load and your own settings still apply. You add other plugins with a block from the README.
- **R2** The web tools work there and never save into the plugin's own folder.
  - Given Codex or opencode started in a project, when the agent fetches a page, then it is saved under the project's
    `.web/`.
  - Given a harness that names no project (Antigravity: decided 2026-12-23), when the agent fetches a page, then it is saved in a folder in your home
    directory and the reply gives the full path.
- **R3** Your global rules apply there.
  - Given your rules are installed, and the startup hook approved where the harness asks, when you start a session, then
    the model has your rules.
- **R4** Claude Code is unchanged.
  - Given a release with the new package, when Claude Code updates, then its plugins are the same as before and the web
    tools save into your project.
- **R5** Releases publish it.
  - Given a published release, when you add the `release` branch in Codex, then you can install and later update the
    plugins.
  - Given a checkout of the `release` branch, when Antigravity or opencode use it, then the servers' programs are in it.

### P1

- **R6** Your Azure DevOps server works there.
  - Given `ADO_ORG_URL` and `ADO_PAT` set where Codex or opencode starts, when you install `mcp-azure` in Codex or add its
    block in opencode, then its tools are listed.
  - Given Antigravity, when you turn `mcp-azure` on, then it asks you for the URL and the token.
  - Given Codex or opencode working in an Azure DevOps clone, when you ask about its pull requests, then you don't have
    to name the project and repository. In Antigravity you name them (decided 2026-12-23).
- **R7** All four helper agents load in Antigravity.
  - Given `flows` installed, when Antigravity loads it, then none of the four agents is rejected.
- **R8** A flow starts only when you ask for it, as in Claude Code.
  - Given `flows` installed in any of the three, when a task merely resembles a flow, then the model doesn't have that
    flow on offer.
  - Given opencode or Antigravity's window, when you type `/design-feature`, then that flow starts.

- **R10** One command tells you whether the three harnesses still work with your plugins.
  - Given a built release, when you run `npm run check:harnesses`, then it installs into an empty throwaway home, uses a
    fake model on your machine, and reports per harness what failed. It needs no account and leaves your settings alone.
  - Given any of the three, when it runs, then it checks that skills are found, your rules and web tools reach the
    model, a fetched page lands in the project, and it names each long flow that arrives cut.
  - Given a week has passed, when GitHub runs it against the newest versions, then a change that breaks something shows
    as a failed run.

### P2

- **R9** The README tells you how to use it.
  - Given the README, when you set up one of the three, then it names the commands to install and update, which plugins
    to install together, how to add more in opencode, the two Azure variables, and that commands the agent runs may be able to read the token, and where Antigravity saves it.
