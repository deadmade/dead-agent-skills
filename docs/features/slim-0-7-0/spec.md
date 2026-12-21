# Slim 0.7.0

## Summary

The repository drops what its one user doesn't need, and releases are made by merging a pull request that release-please
keeps up to date from typed commits. 0.7.0 is the first release made that way.

## Problem

One person keeps this repository going, and it carries a lot of baggage: 277,000 tracked lines, of which about a third are
finished run notes, old review reports and vendored files nothing reads. The installer still cleans up after versions as
old as 0.1.0, and everything is built for Codex too, though only Claude Code is used. Releases have been stuck since
0.6.95 on 18 December 2026: every merge tries to release a patch, one test fails while doing so, and eight merges wait.

## Goals

- G1 A release happens when the user merges the release pull request, and its number and notes come from the commit types.
- G2 Releases work again, and a failed build never reaches a machine.
- G3 The installer only knows the present: no clean-up, renames or migrations for older versions.
- G4 The repository is at least 100,000 lines smaller, and everything the user said they use still works.
- G5 The tests that stay each guard the user's files, secrets, releases or a tool they use.

## Non-goals

- Support for a second harness: only the door stays open, because the user doesn't know yet when or how they want it.
- Dropping csharp-skills, postgres, http-runner, shop, mcp-azure, the whole-repository mode of /review-code, the picture
  pages or the installer's clean slate: the user wants to keep them.
- Shrinking the git history: that needs a rewrite of every clone and worktree, and deleting files doesn't need it.
- Version 1.0.0: the user chooses it later by hand.
- Stopping new run notes from being merged: the user wants them in the history.
- Releases without any click: that needs an extra access token.

## Requirements

### P0

- **R1** Releases work again, and the merges waiting since 0.6.95 reach the user's machines as a last 0.6 release.
  - Given the merges waiting on main, when the repair is merged, then a 0.6 release with them is published.
  - Given a run of the tests without a network, when the installer's tests run, then none of them downloads anything.
- **R2** The user releases by merging one pull request that always shows the next version and its notes.
  - Given main has a `fix:` or `feat:` merge that isn't released, when the workflow has run, then one open pull request names the next version and lists the change.
  - Given that pull request, when the user merges it, then the version is tagged, built and published.
  - Given only `chore:`, `docs:`, `ci:` or `test:` merges, when the workflow has run, then no release pull request is opened.
- **R3** The commit types decide the number.
  - Given version 0.7.0, when a `feat:` or any type with `!` is released, then the next version is 0.8.0.
  - Given version 0.7.0, when only `fix:` is released, then the next version is 0.7.1.
- **R4** A release reaches machines only when it is complete.
  - Given a release whose build fails, when a machine looks for updates, then it still gets the release before it.
  - Given a published release, when it is opened, then the installer and the servers for Windows and Linux are attached.
- **R5** The installer sets up and updates Claude Code and carries nothing for older versions or for Codex.
  - Given a fresh machine, when the installer runs, then it installs the picked plugins, settings, output style and browser as before.
  - Given a machine set up by the last 0.6 release, when the installer or Claude Code updates it, then it ends on 0.7.0 with its plugins and the user's own settings intact.
  - Given a plugin that 0.7.0 no longer offers, when the installer runs, then that plugin is uninstalled.
- **R6** Codex, mcp-github, web-mcp's lookup tool, /understand, the document kind of /evaluate, and the installer's dcg toggle, updates page and extras are gone.
  - Given the built marketplace, when its plugins are listed, then mcp-github is missing and every other Claude Code plugin is there.
  - Given web-mcp, when its tools are listed, then lookup is missing and search, fetch, browser and rows work as before.
  - Given a machine with dcg, when 0.7.0 is installed, then dcg and its hook stay as they are.
- **R7** Every Claude Code session still starts with the global rules.
  - Given dead-skills 0.7.0, when a session starts, resumes or is compacted, then the rules are in its context.
- **R8** The conductors work as before.
  - Given the built flows plugin, when it is compared with the one before, then every conductor except /understand is there, /tutor included, and they differ only where they named something removed.
  - Given /explain, when its reader wants to practise, then it offers /tutor.

### P1

- **R9** Old run notes, old review reports, superseded decisions and vendored files nothing reads are gone, and one history page keeps what matters.
  - Given an old run, when the user looks it up on the history page, then one line says what it was about, what came out of it and the commit that holds its notes.
  - Given a tool that was evaluated before, when the user looks it up there, then the verdict is there.
  - Given the repository after the clean-up, when its remaining documents are read, then no link points at a deleted file.
  - Given the next weekly sync, when it runs, then it brings no deleted file back and reports no removed skill as new.
- **R10** A pull request without a typed title can't go unnoticed.
  - Given a pull request titled without a type, when its checks run, then one check fails and names the allowed types.
  - Given a pull request by Dependabot or the weekly sync, when it is opened, then its title has a type.
- **R11** Tests that repeat others, pin wording, test the test tools or never run are gone, and the required checks are green on Linux and Windows.
  - Given a pull request that changes nothing, when its required checks run, then all pass without an admin bypass.
- **R12** The sources stay ready for a second harness.
  - Given a Claude-only tool name written into a plugin source, when the checks run, then they fail and name the line.
  - Given a wish for Codex again, when the user looks in the decision records, then one names the last commit that supported it.

### P2

- **R13** The README, the agent instructions and the component pages describe only what is there, in fewer words.
  - Given a thing removed in 0.7.0, when the documents are searched for it, then only decision records, the history page, the kept notes it links and the changelog name it.
