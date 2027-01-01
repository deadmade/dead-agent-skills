# Other flows follow-ups: spec

## Summary

/factory, /tidy, /tutor, /research-feature and /learn lose nineteen small faults you parked: questions that came back to
you for nothing, backups that could not be written, rules /tutor broke, and a test that cost money after it had failed.

## Problem

Each fault was seen in a real run or a review and put off. Together they cost you needless questions (/factory), a
/tidy that stops before it changes anything when nobody is at it, evidence files that double in size when formatted, and
$2.31 for one leak test that had already failed at its first session.

## Goals

- G1 /factory asks you less about what you already decided, never changes a text you approved without you, and can say
  what has ended and where its result is.
- G2 /tidy can back up, and neither guesses which copy is newest nor quotes text from outside the project.
- G3 What a run writes down stays small and true: evidence doesn't grow when formatted, an entry says only what its
  source says, and a note names the fix as it then exists.
- G4 /tutor keeps its two rules, and its test stops early, opens pages and flags less that is no code.

## Non-goals

- No paid run. Whether /tutor now keeps its rules, the leak test as a whole, and whether /tidy writes its backup in a run
  nobody is at show only in billed sessions that you start; this run tests the texts and the script's own logic.
- Nothing counts whether a page the tutor links gives the solution away: a person reads the replies for that.
- No pull request for a research report; /factory only says where it is.
- Old research reports and old backups stay as they are.
- The lines `worktree/file-move` and `worktree/newer-code`, which this project's stop table lacks, are not added: they
  are yours with or without a line.
- The same gap with symbolic links in /tidy's other agent, the one for notes and runs, is not on the list and stays.

## Requirements

### P0

- **R1** A build starts without asking you again when its ticket or plan changed only as your own answers said.
  - Given a plan changed after your answer, when the supervisor compares it with that answer and nothing else changed,
    then it may start the build.
  - Given any other change, then the question comes to you.
- **R2** The supervisor may agree to leave a plan-review finding unfixed when the worker's reason holds in the code and
  what users get stays the same.
  - Given a reason the supervisor can't confirm in the code, then that finding comes to you, and the supervisor answers
    the others its rule covers.
- **R3** A review finding whose fix would change a text you approved comes to you before anything is changed, and the
  others are still answered.
  - Given a confirmed finding in a sentence you approved, when the supervisor answers the review's findings, then that
    one is on your list and the others are fixed.
- **R8** /tidy's backups go to `.tidy-backups/<time>/` in the checkout it runs in, and git never picks them up.
  - Given a changed memory note, when /tidy has run, then its old text is in that folder, and the report gives the path
    and says that a copy of your private notes lies in the project folder and that it goes when the checkout is deleted
    or cleaned with `git clean -dx`.
  - Given a copy that fails, then nothing is changed.
  - Given an older backup in the checkout, when /tidy runs again, then neither its own lists nor its two agents treat the
    copies as the project's files.
- **R9** /tidy never changes a doc on the word of a file behind a symbolic link.
  - Given a tracked link that leads out of the project, when the docs are checked, then the agent is told not to open it.
  - Given a proposal whose evidence lies behind any link, then it is dropped and reported before the evidence is opened.
- **R15** The leak test stops at the first session that errors.
  - Given session 1 can't log in, then no second session starts, the totals so far are printed and the test ends with an
    error.
  - Given session 15 errors, then session 16 does not start, and the files and totals so far stay.
  - Given a session with an empty reply or fewer replies than turns, then that is an error too.
  - Given a session that only found leaks, then the test goes on.

### P1

- **R4** /factory's record says when a task has ended, so a later resume doesn't take it for unfinished.
  - Given a task whose pull request is open, merged or closed, whose research ended, whose run ended in any other way, or which you
    dropped, then its entry has `ended <date>: <how>`.
  - Given an ended task that gets new work, then its entry has `reopened <date>: <why>` instead until that work is done,
    and a resume goes on with it.
  - Given an older record without that line whose checkout is gone, when /factory resumes, then it asks you once whether
    the task ended.
- **R5** When a task ends with a research report, /factory tells you the report's path, its branch and its commit, or that it isn't committed.
  - Given an approved report and no design to follow, when the task ends, then the reply names all three, or the first two and that it is not committed.
- **R6** A worker knows what to do with an answer nobody signed, and when to note that it is supervised.
  - Given an answer without a mark, then the worker asks whether it is yours, each time one comes, and goes on only on a clear
    yes.
  - Given a run that has no flow.md yet, then its `Supervised:` line is written as soon as flow.md exists; the record the
    line names exists before the run starts.
- **R7** When a run's notes differ between worktrees, /tidy finds the newest by their last commits.
  - Given two copies that are both committed, then the one with the later last commit counts.
  - Given two copies that differ and one has uncommitted changes, then /tidy asks you, with the copies named.
- **R11** /research-feature writes its evidence as a list, one entry per claim, with its source and rating on the lines
  below it, in the report, the run's notes and the search report.
  - Given a formatter that lines up tables, when it runs over a new report, then the evidence doesn't grow.
- **R13** A /tutor reply holds a question or a link, never both.
  - Given a learner with a new topic, then the first reply is a question; still stuck, the next one is a link.
  - Given a shared error, then the question may name a place in the learner's own code or message, but holds no link.
- **R14** /tutor searches before it opens a page on the web, also one it already knows.
  - Given an address the tutor remembers, when it wants to link that page, then it searches first and opens what it found.
- **R16** In the leak test the tutor can open web pages, so that it can link a source.
  - Given a claude.ai login, when a session starts, then the page tool is in its list of tools.
- **R17** The leak test doesn't count a block that holds only data as code.
  - Given a block without a language tag, or with the tag `text`, that holds a small graph, sums or spaced letters, then
    it isn't flagged.
  - Given a block with any other tag, or any line that could be code, then it is counted as before.
  - Given any block, then the file of that session also shows the count of all its lines.

### P2

- **R10** A note /learn writes names the commit or pull request of the fix when there is one, else the branch.
  - Given a fix that is not committed yet, when /learn writes the note, then it names the branch.
- **R12** An evidence entry, and a cited claim in a prior-art report, holds only what its own source says.
  - Given a detail that stands on another page, then it gets an entry of its own with that page as its source.
  - Given an entry marked as the agent's own reasoning, then it may join several sources, and it names each.
