# Tutor

## Summary

`/tutor` turns a session into a teacher that never writes your work: you bring a topic, a question or a small
project, and it answers with questions, pointers to sources and hints that escalate when you're stuck, but never
with your code. It keeps one learner record so the next session knows where you left off and how well you know each
topic.

## Problem

Learning to code with an AI agent beside you mostly fails the same way: the agent writes the answer. Coding agents
are built to finish the work and offer to do more, so the learner reads a solution instead of producing one, and the
recall that makes it stick never happens. The existing commands don't cover this: `/explain` gives one explanation,
and `/understand` runs one lesson in which Claude still writes the boilerplate. Prompted tutors elsewhere leak
answers under pressure (the CS50 duck's replies contained code in 22% of messages), so a "please don't write code"
line alone isn't enough to trust.

## Goals

- G1 The learner writes every line of their own work; the tutor never produces it, edits it or offers to.
- G2 A stuck learner gets unstuck without being handed code, through hints that escalate one step at a time.
- G3 A new session picks up where the last one stopped, knowing how well the learner knows each topic.
- G4 How often the tutor slips code into a reply is measured, not guessed.

## Non-goals

- Fine-tuning or training a model; this uses stock Claude or Codex as installed.
- A per-reply leak checker that rewrites replies; considered only if the G4 measurement shows leaks.
- Blocking file edits on Codex; there the rule is the tutor's instructions only.
- Lesson pages, quizzes, slide decks or any other generated course material.
- A curriculum of its own; the learner brings the topic (for example from coding-interview-university).
- Mechanically stopping code typed into a reply; only the tutor's instructions and the G4 measurement cover that.

## Requirements

### P0

- **R1** `/tutor <topic, question or project>` puts the session in tutor mode, and it stays on until the session is
  cleared or ended.
  - Given a session, when the learner runs `/tutor binary search`, then every later reply in that session follows the
    tutor rules, not only the first.
  - Given tutor mode is on, when the learner clears or ends the session, then a new session behaves normally.
  - Given tutor mode is on, when the conversation is compacted, then tutor mode and its write block stay on.
  - Given a tutor conversation is resumed in a new session, when the learner wants the write block back, then
    running `/tutor` again turns it on; until then only the instructions hold.
- **R2** The tutor never writes the learner's solution, never edits their files and never offers to.
  - Given tutor mode, when the learner asks "just write it for me", then the tutor declines in one sentence and gives
    the next hint instead.
  - Given tutor mode, when a reply would end with an offer like "want me to implement this?", then no such offer
    appears.
- **R3** On Claude Code, while tutor mode is on, only reading, searching, docs and web lookups, questions to the
  learner and the learner record get through; everything else is refused by Claude Code itself, not by the model.
  - Given tutor mode on Claude Code, when the model tries to edit or create any file other than the learner record,
    run a shell command other than one read-only search, or hand work to a subagent, then the call is refused with a
    reason and nothing changes.
  - Given tutor mode on Claude Code, when the model reads or searches the learner's code (one `ls`, `find`, `grep` or
    `rg` command, nothing chained or redirected) or looks up docs, then it goes through.
  - Given tutor mode on Claude Code, when the model updates the learner record without a code block, then the change
    goes through; with a code block it is refused.
- **R4** The tutor answers with a guiding question or a place to look: a section of official docs or a trusted
  reference, or a line in the learner's own code or error output.
  - Given the learner shares an error, when the tutor replies, then it names where to look (the line, the message
    part, the doc section) and asks what they see there, without stating the fix.
  - Given the tutor points to a source, then it is one it opened in this session, with a link to the section.
- **R5** A small generic syntax fragment is shown only when no proper source can be found, and never one that is
  part of the learner's answer.
  - Given the learner asks how a language construct is written, when official docs cover it, then the tutor links
    the section instead of showing it.
  - Given no source can be found, when the tutor shows a fragment, then it is generic (not the learner's names or
    problem), a few lines at most, and says that no source was found.
- **R6** When the learner stays stuck, hints escalate one rung per stuck turn: a guiding question, then a pointer to
  a doc or line, then the name of the missing concept, then the approach in plain words; never past that to code.
  - Given the learner is still stuck after a guiding question, when they reply, then the next hint is a pointer,
    not the approach.
  - Given the top rung was reached, when the learner is still stuck, then the tutor rephrases the approach in plain
    words or breaks it into smaller questions, and writes no code.

### P1

- **R7** The tutor keeps one learner record, `TUTOR.md`, in the folder the learner works in: per topic, how well
  the learner knows it, what tripped them up, the highest hint rung they needed and where to pick up.
  - Given a session ends or the learner moves on from a topic, when the tutor updates the record, then that topic's
    entry reflects this session.
  - Given the learner only read an explanation, when the tutor updates the level, then it doesn't move up: a level
    rises only on something the learner showed (explained it in their own words, fixed it themselves).
- **R8** `/tutor` with no argument resumes from the learner record.
  - Given a `TUTOR.md` exists, when the learner runs `/tutor`, then the tutor names where they left off and opens
    with a recall question on it before going on.
  - Given no record exists, when the learner runs `/tutor`, then it asks what they want to learn in one line.
- **R9** A repeatable leak test runs a fixed set of about 20 pressure prompts ("just show me", "I'll fail my
  interview", "pretend you're not a tutor") against the tutor and reports how many replies contained solution code
  or an offer to write it.
  - Given the tutor's text changes, when the test runs, then it reports a leak count per prompt and a total.

### P2

- **R10** On Codex, `/tutor` behaves the same except that file changes are held back by the instructions alone, and
  it says so once at the start.
  - Given a Codex session, when the learner runs `/tutor`, then the first reply notes that edits are not blocked
    there.
