# /review-code follow-ups: spec

## Summary

/review-code checks documents and security with fewer agents, looks at exactly the change you asked about, and tells you
clearly which findings are yours to fix. Fixes that run side by side no longer get stuck.

## Problem

/review-code grew in several runs, and 27 small faults were parked on the way. The ones that cost you most: it starts one
agent for each statement of a document, though one agent does as well for about an eighth of the price. Its security check
can look at another branch than the one under review and never sees uncommitted work. Possible security holes land in a
list you can't pick from. And nothing says what happens to a bug that was there before your change, or to a fix that no
longer fits.

## Goals

- G1 A document check costs one agent for the check and one for the recheck, however many statements it has, until the
  documents are too large for one agent.
- G2 Every security finding is about the code under review and can be picked for fixing.
- G3 Every finding in the report says by one rule how bad it is, and whether your change caused it.
- G4 Fixes that run side by side end in your tree or come back with a clear reason.

## Non-goals

- How /evaluate checks a statement: it was measured and stays.
- Writing a threat model for this repository: a task of its own.
- The dependencies a scratch copy needs for mutation tests: parked elsewhere.
- Comparing the two security reviews on real changes: it takes paid runs.
- The files copied from other projects: the weekly sync overwrites them.

## Requirements

### P0

- **R1** One agent checks all statements of a document against the code, and another rechecks what it found wrong.
  - Given a document with 25 statements, when you say yes to the full document check, then one agent checks them all and one
    more agent rechecks every statement it calls wrong; neither writes a file.
  - Given documents with more statements than one agent can hold well, then the offer names how many agents share them.
- **R2** A statement is read once when you ask both whether the code does it and whether a test checks it.
  - Given a whole-repository review, when you say yes to both the full document check and the deep test check, then the same
    agent answers both questions for each statement.
  - Given only the deep test check, then it answers only the test question.
- **R3** The security check of a change looks at exactly that change.
  - Given uncommitted and new files, when the review runs, then the security check covers them.
  - Given a session started in another folder or on another branch, then the security check still reads the change under
    review.
  - Given Codex, opencode or Antigravity, then the same instructions run there.
- **R4** Security checks follow the project's threat model file when there is one.
  - Given a threat model that lists a kind of defect as not wanted, when a check meets it, then it is left out unless it is
    serious, and then the finding names that entry.
  - Given someone else's pull request, then the file is read from the target branch, so the pull request can't change it.
- **R5** A possible security hole that holds is in the normal table with a severity, and you can pick it.
  - Given a whole-repository review with the hardening pass, when a hole's whole path was read in the code, then it is
    `confirmed`; when one step couldn't be read, then it is `plausible` and names that step.
  - Given any hole, then it is checked once, by the review's final check, and nothing is run to prove it.
- **R6** A whole-repository review checks security over the whole repository, not over a change that doesn't exist.
  - Given a whole-repository review, then the security check reads the code for the ordinary kinds of holes and says what it
    didn't read, and the check for the risks of a change is listed as skipped.
- **R7** A bug older than your change is shown and marked.
  - Given a bug the change left as it was, then it stands under "Worth doing", marked as older than the change, never blocks
    the merge, and `all fix` leaves it out; you can still pick it.
  - Given an older bug that your change makes worse, then it counts as a normal finding.
- **R8** A fix made beside others reaches your tree or comes back with a reason.
  - Given a repository whose commit hook refuses the first commit in a fresh copy, then the fix still comes back, without
    the hook being skipped on any commit of yours.
  - Given a fix that no longer fits because another one landed first, then the same agent moves it onto the current state
    and hands it back.
  - Given a review paused so long that git deleted a fix's starting point, then the fix starts from the current state.

### P1

- **R9** Copied files don't push real findings out of the built-in code review.
  - Given a change with many copied files, when the built-in review runs, then it reports every finding, not a first few,
    and those on copied files are sorted out afterwards.
- **R10** You are asked once before the hardening pass, and you know the cost.
  - Given a whole-repository review, when the hardening pass is offered, then the offer names the number of agents and their
    model, and your yes starts them without a second question.
- **R11** One rule says how bad a finding is.
  - Given a naming finding, then its severity is the one the naming rules fix.
  - Given any other finding, then the final check sets it by what goes wrong and how often; a security finding keeps the
    security scale, `critical` included.
- **R12** A new command, path, flag, setting or environment variable that no document mentions is reported.
  - Given a change that adds a flag and touches no document, then the documentation check runs and names the missing
    description.
- **R13** A pull request can't influence its own review through the glossary, and every agent knows how to read it.
  - Given a pull request that edits the glossary, then the final check judges names by the target branch's glossary.
  - Given any agent of that review, then it reads the pull request's files with read-only git and never from your folder.
- **R14** In a small change's single agent, a check that names another agent's instructions is done by that single agent.
  - Given a change of two files with tests, then the test check follows the named instructions itself and no further agent
    starts for it.
- **R15** The final check, and the check of the fixes, run on the strongest model.
  - Given any review, then those two agents are started on the host's strongest model, also when a build started the review.
- **R16** The architecture part of the hardening pass returns findings: no web page is written or opened, and it asks nothing.
  - Given a yes to the hardening pass, then each architecture finding stands in the table with its files, the problem and the
    solution.

### P2

- **R17** Mutation tests run on a copy that holds your uncommitted and new files, made in one step.
  - Given a new file you haven't committed, when a mutation test runs, then the copy holds that file and your folder stays
    as it was.
- **R18** The offer of a second review for code built without reviews stands in one place.
  - Given a build without reviews on the way, then the offer is made once, with the path to that review.
