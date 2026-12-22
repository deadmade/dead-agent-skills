# Factory trial hint: spec

## Summary

Someone about to run `/factory` for the first time can read one sentence that tells them to read their project's stop
table first, and why.

## Problem

`/factory` answers some questions without asking you, and the project's stop table decides which. When a project already
has a table, `/factory` uses it without showing it to you, so on a first run you can miss that it exists.

## Goals

- G1 A first-time user knows, before any worker starts, that they should read the stop table, where it is and why.

## Non-goals

- Explaining `/factory` or the stop table in full: the hint is one sentence.
- A link to the documentation of `/factory`: that isn't on `main` yet.
- Linking to the hint from anywhere, or keeping it: it is a throwaway from a trial, and its pull request isn't merged.

## Requirements

### P0

- **R1** The document `docs/factory-trial-hint.md` holds a title and the hint, and nothing else.
  - Given the document, when you open it, then you see the title "Factory trial hint" and exactly one sentence below it.
  - Given that sentence, when you read it, then it says: "Read your project's stop table (`docs/stop-table.md`) before
    `/factory` starts any workers: it decides which questions `/factory` answers without asking you."

### P1

None.

### P2

None.
