# Stale path check: spec

## Summary

`npm test` and every pull request fail when a document names a file of this repository that no longer exists, and say
which document, which line and which path.

## Problem

Files move and are deleted, and the documents keep naming the old places. After a refactoring, four notes about solved
problems kept naming files in a folder that was gone, and nobody was told. A reader, or an agent that follows the note,
then looks for a file that isn't there.

## Goals

- G1 A file that is moved or deleted without its documents turns the checks red.
- G2 Correct documents stay green, so that nobody learns to ignore the check.
- G3 A note about the past can still name a file that is gone.

## Non-goals

- Links between documents. None is broken today, and the parked item is about paths in backticks.
- Paths inside a longer command, such as `node scripts/test.mjs`. The two it would report today are both correct.
- The run folders (`docs/features/`), the review reports (`docs/audits/`), the generated changelog, and the texts of
  skills, which name files in other people's projects.
- Folder names alone (`core/`) when they don't start at a top folder of the repository: most are built folders, branch
  or package names.
- Names without a file ending under a top folder, unless they close with `/` or are a `LICENSE`: such a name can be a
  branch.
- Correcting a path by itself. The check reports it; a person or an agent decides what the text should say.
- A new rule for the commit hook. It runs these tests when code is part of the commit, as today; a commit of documents
  alone is caught by `npm test` or the pull request.

## Requirements

### P0

- **R1** A path in backticks that names no file fails the checks.
  - Given a page under `docs/` names `tools/installer/install.mjs` and the repository has no such file
  - When `npm test` runs, or a pull request's checks run
  - Then the run fails with the document, the line number and the path
- **R2** Short paths are checked too, also when their top folder is gone.
  - Given a page names `core/tools.ts` and a file in the repository has that ending, then the page passes
  - Given a page names `crates/web-mcp/src/profile.rs` and no file has that ending, then the checks fail
- **R3** What is no claim about a file here stays green.
  - Given a placeholder (`docs/features/<slug>/`), a pattern (`docs/*.md`), a branch name (`origin/main`) or a package name (`@types/node`), then it is
    not read as a path
  - Given `scripts/test.mjs:49`, then the line number is left off and the file is looked for
  - Given a file that a build makes or another program owns, such as one in `.claude-plugin/`, then it passes
- **R4** A page may name a file that is gone by its name alone.
  - Given a note writes `install.mjs` without a folder, then it passes
  - Given the two notes that name a gone file today, then they are reworded this way and the checks are green

### P1

- **R5** The list of what may be missing can't go stale itself.
  - Given an entry of that list that no document needs any more
  - When the checks run
  - Then they fail and name the entry
- **R6** The rule is written down where the checks are described, and the parked idea is taken off the list.
  - Given someone whose change turns this check red, then the page about the checks says what is read, what is skipped
    and how to name a file that is gone
- **R7** The weekly update of vendored files still opens its pull request when a page names a file the update removes.
  - Given such an update, then its pull request opens and is red there, where the page can be corrected
