# Audit-prompts follow-ups: spec

## Summary

/audit-prompts counts only what you typed, hides more real secrets and fewer ordinary words, and shows every finding it
could not back. All 38 parked follow-ups are done, plus two kinds of host text found while measuring.

## Problem

The audit judges how you prompt, but part of what it reads isn't yours: messages from other agents and notices the host
writes count as typed prompts, and work they started counts for the prompt before them. Its masking lets several common
tokens through while it hides ordinary words, and some findings disappear from the report without a line. The parked list
also holds missing tests, unclear names and documents that no longer match the script.

## Goals

- G1 On this machine's transcripts, no message from another agent and no host notice counts as a typed prompt.
- G2 Every secret form the items name is hidden, and every harmless example they name stays readable.
- G3 Each habit, rewrite and repeat the judge names is either in the report or listed under Not checked with a reason.
- G4 Each rule the items call untested has a test that fails when the rule is removed.
- G5 The glossary and the component page say only what the script does or what was measured.

## Non-goals

- Transcripts of other harnesses: the audit reads Claude Code's only.
- Agent messages from hosts other than T3 Code: none were on this machine to measure.
- A general scan for random-looking text: an earlier measurement showed it hides paths and commit ids and no secret.
- Token forms no item names (GitHub's app and refresh tokens, Azure's shared access signatures).
- A token that stands after "bearer" and two spaces, a tab or a line break: it still shows, as today.
- A secret-sounding name in quotes or backticks in a sentence (the "db_password" is hunter2): the word after it still
  shows, as today.
- Real records for bash mode and for local-command errors: this machine has none.

## Requirements

### P0

- **R1** The audit leaves out every message you didn't type.
  - Given a message another T3 Code agent sent, when the audit reads the session, then it is no typed prompt.
  - Given a "Delegated task" report or an "Update on pull request" notice T3 Code wrote, then it is no typed prompt.
  - Given a prompt you typed that begins "Update on pull request #12, please", then it still counts.
  - Given a tag the harness writes, such as a system reminder, in another letter case, then it is no typed prompt.
- **R2** Work is counted for the prompt that started it.
  - Given a typed prompt, then a message from another agent or a script, when that turn calls tools, replies or is
    interrupted, then none of it counts for the typed prompt.
  - Given a typed prompt, then a background task that reports back, when the agent goes on, then its tool calls still count
    for the typed prompt.
  - Given a later prompt you typed, then counting starts again for that one.
- **R3** Nothing the judge names disappears without a word.
  - Given a habit with no citation, or with none that resolves, then Not checked names the habit.
  - Given a citation with extra parts (`s1p1.text.zzz`), then it goes to Not checked and is not quoted.
  - Given the same citation twice in one finding, then its quote is printed once.
  - Given a repeat for which the judge didn't clearly say whether it is already in the project's instructions, then it goes
    to Not checked with that reason and isn't offered as a rule; the rest of the report stays.
- **R4** The forms of secret the items name are hidden.
  - Given a GitLab access token, a GitHub OAuth token or an npm token, then it is hidden.
  - Given an assignment whose name ends in account key or access key (`AccountKey=`, `AWS_SECRET_ACCESS_KEY=`), then its
    value is hidden.
  - Given "the password is hunter2" (or any other name whose value is hidden after "=", such as db_password; also "ist" and
    "lautet"), then the word is hidden,
    because it holds a digit or a symbol inside.
- **R5** Ordinary text stays readable.
  - Given `compat: true`, then nothing is hidden; given `ADO_PAT=` or `dbpassword=` with a value, then the value is hidden.
  - Given "the password is wrong" or "the password is case-sensitive", then nothing is hidden.
  - Given "the bearer of bad news" or "bearer token-based login", then nothing is hidden; given "bearer" and a token, then
    it is hidden, except a token of letters only, in one case or with one capital at the start, which reads as a plain word.
  - Given `token: Bearer` and a token (or another name whose value is hidden after ":" or "="), then "Bearer" and the token
    are both hidden, also when the token is a plain word.
  - Given hyphenated words whose parts are each lower-case, capitalised or all capitals, such as `JWT-based` or
    `Read-Only`, after "bearer" or "the password is", then they stay readable; given a part in mixed case, such as
    `GitHub-hosted`, then the word is hidden.
  - Given a public key block, then it stays readable; given a private key block without its last line, then everything after
    its first line is hidden.

### P1

- **R6** The report's account of what was read is right and the same on every machine.
  - Given a session with no counted prompt, then its working folder isn't listed.
  - Given typed prompts without an id, then each one counts.
  - Given two sessions that start at the same moment, then their order doesn't depend on how the folder is listed.
  - Given a session whose working folder isn't text, then it is listed as skipped with a readable reason.
- **R7** A report is complete even when nobody answers the pick.
  - Given a run that ends at the question, then Applied and Parking lot say "none".
  - Given picked rules of which none is a skill fix, then Parking lot says "none".
  - Given a picked skill fix, then it stands under Parking lot only, never under Applied.
- **R8** The command's own text gives one rule for each case.
  - Given a script run that fails, then the command says its output and stops without a report, in both phases by the same
    sentence.
  - Given picked rules, then the three homes are named in the command itself, with no pointer to /learn's different rules.
- **R9** Rules without a test get one.
  - Given a message with another origin than you or a script, one whose two origin marks disagree, or one from an older
    build started by a script, then a test covers the decision.
  - Given a findings file that is valid JSON of the wrong shape, or a Windows path in another letter case, then a test covers
    it.
  - Given the caveat a local command leaves, then the test data has the form Claude Code writes.

### P2

- **R10** The glossary and the component page are true.
  - Given the glossary, then it names both kinds of session where it warns about the word, counts sessions as the script
    does, lists the kinds of question in the order of the rule, limits the separate-process remark to StrykerJS, defines the
    prompt extract and the judge's findings, and calls this command's record a report.
  - Given the component page, then it says what was measured about typed prompts, on what and when, and no longer lists the
    supervisor's messages as a gap.
- **R11** Names and code in the script say what they do.
  - Given the script, then the interruption text stands in it once, the unused folder setting is gone, and the helpers and
    both ends of the time window have names that match their job.
