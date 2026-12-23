# Diagrams in one place: spec

## Summary

Everything that draws, Mermaid diagrams, BPMN pictures and the spec, plan and gate pages, comes from one diagrams
plugin. All its libraries are listed in `package.json` and arrive with the plugin, so drawing never downloads anything.

## Problem

Two skills draw today, and each fetches its own libraries. The first BPMN picture and the first checked diagram each
start an npm download on the user's machine, about 410 MB together, and a spec or plan page loads Mermaid from the web
each time it is opened. Without a network such a page is completely empty, its text included. Two library versions sit
in a script, where Dependabot can't update them, so every Mermaid update fails until someone edits the script by hand.

## Goals

- G1 One place to look, change and update for every kind of picture.
- G2 Drawing never downloads or installs anything, and works without a network.
- G3 A library update is one change that Dependabot can make by itself.
- G4 The pictures are at least as good as today's, and a broken one never reaches the user.

## Non-goals

- Mermaid 13: it removed the call the syntax check uses, so it is a piece of work of its own after this one.
- A new process file format or new kinds of BPMN steps: process files already exist in projects.
- Changing what the gate page shows or the forms it reads.
- A dark version of the BPMN pictures: they are pasted into documents, which are light.
- web-mcp's cookie extension, which its Rust code downloads: npm doesn't have it, and it isn't a diagram.
- Drawing without an installed Chrome, Chromium or Edge.

## Requirements

### P0

- **R1** Every kind of picture comes from one diagrams plugin.
  - Given a machine with flows or the default bundle on Claude Code 2.1.319 or newer, when it updates to 0.7.0, then the
    diagrams plugin is there without the user installing it.
  - Given an older Claude Code, when its user reads the README, then it says so and names the command that repairs it.
  - Given Codex, Antigravity or opencode, when the user installs or updates by the README, then its steps bring the
    plugin and name the two new skill names.
  - Given the plugin, when the user looks at the skill list, then `bpmn` and `pages` are its two skills, and flows and
    the default bundle no longer have one of their own.
- **R2** Drawing downloads and installs nothing.
  - Given a machine without a network and without npm, when a BPMN process is drawn, a spec or plan is checked, or its
    page is made and opened, then each works fully.
  - Given any of these runs, when it is over, then no library folder was written to the user's cache.
- **R3** Every drawing library and its version is listed in `package.json` and nowhere else.
  - Given the plugin's scripts, when they are searched, then they hold no library version and no web address of a
    library.
  - Given a Dependabot update of a drawing library, when its pull request opens, then it changes only `package.json`
    and the lockfile, and merging it makes a release.
- **R4** BPMN drawing gives what it gives today.
  - Given an existing process file, when it is drawn, then the `.bpmn` and the picture are the same as before.
- **R5** Spec and plan pages show their diagrams already drawn.
  - Given a document with Mermaid diagrams or file maps, when its page is opened, then every diagram is there at once,
    in the light or dark colours of the system, and the file map can still be clicked through.
  - Given a diagram that can't be drawn, when the page is made, then no page is written and the message names the
    diagram.
  - Given no browser that can draw, because none is installed, a sandbox blocks it or it gets stuck, when the page is
    made, then within 90 seconds the page shows each diagram's text and the reason, and so does the command.
  - Given a page opened on another computer with other fonts, when a label is wider there, then no word is missing.
- **R6** The gates of every flow keep working.
  - Given a flow that reaches a gate, when it shows a spec or plan, then the page is made as today, from the diagrams
    plugin.
  - Given Codex or Antigravity without the diagrams plugin, when a flow reaches a gate, then it names the plugin to
    install and shows the document as text.

### P1

- **R7** The syntax check accepts and rejects what it does today.
  - Given a diagram that passes today, a sequence diagram with a `box` included, when it is checked, then it passes;
    a broken one is named with its line as today.
- **R8** The pages can be shown inside T3 Code.
  - Given a spec or plan page, when T3 Code shows it in the conversation, then it is accepted and complete.
- **R9** The licences of the shipped libraries ship with them.
  - Given the installed plugin, when someone looks for a library's licence, then its text and version are there, and
    the one library under the LGPL is a separate, replaceable file with a link to its source.

### P2

- **R10** The leftovers of the old downloads can be removed.
  - Given a machine that drew something before 0.7.0, when the user reads the diagrams plugin's README, then one
    command there removes the old library folders.
