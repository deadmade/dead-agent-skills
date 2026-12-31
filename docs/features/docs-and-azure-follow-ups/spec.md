# Docs and Azure follow-ups

## Summary

`pipeline_view` counts and lists every failed test of a pipeline run, also one somebody has already analysed. The checklist for
the check at work asks for everything still unknown, and documents that no longer match the repository are corrected.

## Problem

Thirteen leftovers of earlier runs are still open. In `pipeline_view` a failed test that somebody has analysed probably shows as
skipped and isn't listed, so a red run looks better than it is. The checklist for the check at work doesn't ask for two things
only the real server can answer, so you would have to go through it twice. The tests of the Azure DevOps server leave a folder
behind for each server they start; one mutation run left 1385. AGENTS.md, three decision records, two solution notes and
the history page say things that are no longer true or leave something out, and one note about a full disk was never
committed.

## Goals

- G1 The test counts of `pipeline_view` say how the tests ended, whether or not somebody has analysed them.
- G2 One pass through the checklist at work answers every open question about the server.
- G3 Running the Azure server's tests leaves nothing behind.
- G4 What the 13 items name in the documents is true today.

## Non-goals

- The check at work itself: only you can reach that server.
- Replacing the invented test data with a real answer. It needs the result of that check.
- History lines for the other twelve finished runs, and deleting any run folder.
- The temp folders that other tests leave (web-mcp's, the diagrams plugin's).
- An automated check that notices a missing place for a new conductor, or a document that names a missing file.

## Requirements

### P0

- **R1** `pipeline_view` counts a test as failed by how it ended, and lists it.
  - Given a test run whose only failure somebody has analysed, when you view the pipeline run, then that test counts as failed,
    not as skipped, and is listed with its error.
  - Given tests that were aborted, timed out or ended in an error, when you view the pipeline run, then they count as failed and
    are listed; every other test that didn't pass counts as skipped.
  - Given a failed test that the server marks as flaky, when you view the pipeline run, then it counts as failed and is listed.
  - Given a test run where all tests passed or already count as failed, when you view the pipeline run, then nothing more is
    asked of the server than today.
  - Given a server that doesn't answer the extra question, or answers it with nothing, when you view the pipeline run, then
    the test runs it gave no answer for keep today's counts, and one line says why those may be too low.
  - Given the plugin's README, when you read about `pipeline_view`, then it says what counts as failed.
- **R2** The checklist for the check at work asks for everything the server still has to answer.
  - Given a pipeline run with tests, when you run the checklist's script, then it prints only the names and nesting of the
    fields in a test run's reference, how many test runs came and whether `runStatistics` is filled, never a field's value,
    and doesn't show your token; when the server refuses, only the status number; when there is no reference, no list of
    test runs or no answer at all, one fixed line that says so.
  - Given a pipeline run with a failure somebody has analysed, when you follow the checklist, then it tells you what to compare
    and what to paste back.
  - Given the checklist, when you have gone through it, then every tool of the server was called once.
  - Given an answer, when you want to keep it, then the checklist ends with a Result section that has a row for each of its
    sections.

### P1

- **R3** The Azure server's tests delete their temp folders.
  - Given a full run of its tests, when it has ended, then the temp directory holds no new `ado-mcp-it-*` folder.
  - Given a test that fails, when it has ended, then its folders are gone too.
- **R4** AGENTS.md says what a session needs, and nothing outdated.
  - Given someone who tests browser-core alone, when they read AGENTS.md, then it names the build that makes only the fake
    browser.
  - Given someone who changes a mutation testing config, when they read the layout, then it sends them to the page about it.
  - Given a Windows checkout with `core.autocrlf=true`, when someone reads the traps, then the `writeDeps` test isn't called a
    known failure.
  - Given someone who adds a conductor, when they read AGENTS.md, then one line leads them to the list of places it goes.
- **R5** The decision records and solution notes match today's code.
  - Given the record about the one browser window, when you read what runs in it, then `rows` is named.
  - Given the record about not announcing automation, when you read how long a blocked engine rests, then it says that this
    depends on the kind of block, from 1 minute to 2 hours.
  - Given the record about release-only packages, when you copy its marketplace command, then it has the repository's name of
    today, and the record points to the one about release pull requests.
  - Given the two notes about the Azure server, when you follow their code paths, then the files exist.
  - Given a full disk that emptied a file, when you search the solution notes, then the note about it is there.

### P2

- **R6** The history page has the line for the run `later-flow-fixes`.
  - Given the history page, when you read that line, then it gives the result of the review comparison: of 32 chances the
    built-in review found 24, our own brief 13 on sonnet and 18 on opus, and our rewrite 17.
  - Given the ideas that still apply, when this run is built, then the two it finished are no longer listed.
