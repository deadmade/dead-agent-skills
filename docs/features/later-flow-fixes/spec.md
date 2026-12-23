# Later flow fixes

## Summary

Six places where the flows' texts contradict themselves are corrected, and one new find with them. In every build, bugs are
now hunted by Claude Code's built-in review, which found the most in a comparison. Your approvals and the build's own
decisions always end up in the run's notes.

## Problem

The run `smaller-flows` found ten contradictions in the flows' texts and fixed four; the other six are still there. Your
last two approvals are rarely written down (25 of 57 builds for the decisions, 2 of 51 for the pull request). The build's own
decisions are copied only after their original file is deleted. Claude Code's built-in review never fits a build, because
nothing is committed yet, although it found 75% of 16 known bugs in a comparison and the flow's own review 41%.
`/review-code all` offers a pass that repeats the others. /tidy forbids two things it then asks for, and /learn wants proof
from a check that doesn't exist yet. New: some reviewers hand their findings to a separate reporting tool, where the review
doesn't see them (11 of 24 runs in the comparison).

## Goals

- G1 Every approval you give, or the supervisor gives for you, can be found in the run's notes.
- G2 Nothing the build decided on its own is lost.
- G3 Every build gets the better bug review, and no finding is lost on the way.
- G4 No rule asks for what another rule beside it forbids.

## Non-goals

- The eleven similar mistakes found nearby. They stay on this run's list for you to pick from.
- Changes to the vendored packs.
- A bug review of our own that replaces the built-in: the one tried found 53%.
- The built-in review for someone else's pull request, for `all`, or in Codex, Antigravity and opencode.
- What /factory's supervisor may answer by itself.
- A new script or check that enforces any of this.

## Requirements

### P0

- **R1** Your last two approvals get a line in the run's notes, like every other approval.
  - Given a build, when you confirm its decisions, then its notes have one line under Gates with the date.
  - Given a build that ends in a pull request, when you approve its text, then the closing commit holds one line under Gates
    with the date.
  - Given a run /factory supervises, when the supervisor answers one of the two, then that line says so.
  - Given a review you started yourself, when you confirm its decisions, then the line is in its report, where it is today.
- **R2** The build's own decisions and its small open review notes are in the run's notes before their original file can be
  deleted.
  - Given a build with a plan, when its last review is done or skipped, then each decision and each small note that is
    missing from the run's notes is copied from the original file, and only then may that file be deleted.
  - Given a build that keeps that file, when it finishes, then the same copy is made.
- **R3** In Claude Code, every review of a branch uses the built-in review to hunt bugs, uncommitted work included.
  - Given a build with uncommitted changes and a new file git doesn't know, when its review runs, then the built-in review
    sees both.
  - Given that review, when it is done, then your branch, your files and what is staged are as they were.
  - Given a review where the built-in can't run, when it starts, then today's bug review runs instead and the report says so
    and why.
- **R4** No reviewer's findings get lost.
  - Given a reviewer of /review-code, when it found something, then the finding is in its answer itself.

### P1

- **R5** `/review-code all` no longer offers the pass that repeats the normal reviewers, and loses none of its checks.
  - Given `/review-code all`, when the extra passes are offered, then "bloat" isn't among them.
  - Given `/review-code all`, when the reviewers for bugs and for needless code run, then they follow the text written for a
    whole repository, slow code included.
  - Given the security pass, when it runs, then it uses the security pack only as guidance: none of the pack's own audits,
    reviews, scripts or output folders.
- **R6** /tidy can check a quote from an old conversation within its own rules.
  - Given a suggestion that quotes an old conversation, when /tidy checks it, then the search and the temporary file it needs
    are both named as allowed, and nothing else is added.
  - Given that temporary file, when it is written, then it holds the quote and no empty line, so a quote that isn't there is
    never counted as found.
- **R7** /learn never claims that a check ran that doesn't exist.
  - Given a suggested check, when /learn writes it down, then it names the mistake to catch and where that is, and says that
    whoever builds the check first shows that it fails there.

### P2

- **R8** The flows' documentation says what the flows now do.
