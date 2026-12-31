# Installer and packages follow-ups

## Summary

The installer's summary names the plugin versions a machine really has, plugins this repository drops disappear on their
own, and the servers work in Codex behind a proxy. A clean slate no longer fails on Claude Code's built-in plugins and
keeps nothing but dcg's own hook command.

## Problem

Nine leftovers of earlier runs are still open. The installer says "updated" for a plugin that stayed at its old version.
A dropped plugin stays, with a load error, until someone runs the installer. In Codex the servers get no proxy settings, so
they can't reach the network behind a proxy. A clean slate reports errors for plugins nobody can uninstall, and lets
a foreign command survive beside dcg's. Some code and one setting field do nothing.

## Goals

- G1 What the installer reports is what happened.
- G2 A machine follows what this repository ships, without hand repair.
- G3 The servers get the same network and folder settings in Codex as in Claude Code.
- G4 No unused code is left in the parts this work touches.

## Non-goals

- Hiding the Azure token in Antigravity: its prompt has no way to do that.
- Switching off more of Claude Code's built-in plugins than today.
- Removing dropped plugins on their own in Codex, Antigravity or opencode.
- A list of old plugin names in the marketplace file.
- Removing plugins that managed settings install: Claude Code keeps these.

## Requirements

### P0

- **R1** The installer's summary names the version each update really reached.
  - Given the marketplace could not be refreshed and web-mcp is at 0.6.9, when the installer tries to update it to 0.7.0, then the summary has a problem line that web-mcp is still at 0.6.9 and that this release has 0.7.0, and no "updated" line for it.
  - Given the marketplace could not be refreshed, when the installer goes on, then the failed refresh is still a problem line of its own.
  - Given an update reached the new version, when the summary is shown, then it says "updated" with the old version and the one reached.
  - Given the update command itself fails, when the summary is shown, then it gives the command's error, as today.
- **R2** Claude Code uninstalls a plugin this repository no longer ships, without an installer run.
  - Given an installed plugin that the newest marketplace no longer lists, when Claude Code has refreshed its copy and starts a session, then it uninstalls the plugin without asking.
  - Given the same plugin, when the installer runs first, then the installer uninstalls it, as today.
- **R3** In Codex, the plugins' servers get the user's proxy and folder settings.
  - Given `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY` or `NO_PROXY` is set, in upper or lower case, when Codex starts one of the servers, then the server gets it.
  - Given `XDG_DATA_HOME`, `WEB_MCP_SEARCH_DIR`, `WEB_MCP_AGENT_BROWSER` or `HTTP_RUNNER_DIR` is set, when Codex starts one of the servers, then the server gets it.
  - Given none of them is set, when Codex starts a server, then it starts as today.
  - Given `WEB_MCP_SEARCH_DIR`, or on Linux `XDG_DATA_HOME`, names another folder than web-mcp's default, when web-mcp runs in Codex for the first time after the update, then it uses the same browser profile as in Claude Code, and logins made only in Codex's old profile have to be made again.
  - Given `HTTP_RUNNER_DIR`, or on Linux `XDG_DATA_HOME`, names another folder than http-runner's default, when http-runner runs in Codex for the first time after the update, then it uses the logins Claude Code saved, asks again for those typed only in Codex, and leaves the old `logins.json` where it is.

### P1

- **R4** The installer never tries to uninstall Claude Code's built-in plugins.
  - Given a clean slate or "strip defaults", when the installer removes what this setup doesn't use, then no built-in plugin is in the list to remove, and none is a problem line.
  - Given the same run, when it writes the settings, then the two built-in plugins it switches off today are still switched off.
- **R5** A clean slate keeps dcg's own hook command and no other.
  - Given dcg shares its hook entry with another command, when a clean slate runs, then dcg's command stays with the entry's matcher and the other command is gone.
  - Given an entry that holds only dcg, when a clean slate runs, then it stays as it is.

### P2

- **R6** The README says that Antigravity shows the Azure token while you type it.
  - Given someone sets up `mcp-azure` in Antigravity, when they read the README, then it says that the token is readable on screen while typed and is saved as plain text.
- **R7** The unused parts are gone, and nothing people see changes.
  - Given the installer's code, when it resolves one of our own servers, then it builds no download address.
  - Given a plugin source whose setting has an `env` field, when the packages are built, then the build stops and names the unknown field.
  - Given the installer saves the Azure settings, when it calls Claude Code, then it uses the arguments that the test checks, with the token only on stdin.
