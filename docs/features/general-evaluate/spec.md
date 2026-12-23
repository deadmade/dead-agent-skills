# General-purpose /evaluate: spec

## Summary

You ask `/evaluate` a yes or no question about anything: whether a claim is true, whether a tool makes sense for you, or whether an idea is good. You get a clear yes or no with the proof behind it, the strongest point against it, and what wasn't checked.

## Problem

`/evaluate` answers one question today: is this tool useful here? A claim, a file, pasted text or an idea is turned away. A plain question in the chat does get an answer, but it tends to agree with what the user seems to hope for, and nobody checks its sources.

## Goals

- G1 One command answers any yes or no question with a clear answer and its proof.
- G2 The research fits the question: a claim is looked up, an idea is researched and challenged.
- G3 The answer is honest: it isn't pulled towards what you hope for, and it says so when the evidence doesn't settle it.
- G4 Tool evaluations stay as thorough as they are today.

## Non-goals

- Judging style or wording. A sentence is checked for being true, not for sounding good.
- Reviewing a branch or a pull request. `/review-code` does that.
- Working out several ways to build something. `/research-feature` does that; `/evaluate` ends on one answer.
- A debate with an agent for and an agent against. Studies showed little or no gain over one careful answer.
- Starting on its own. It still runs only when you type it.

## Requirements

### P0

- **R1** You can ask any yes or no question: about a claim, a tool or an idea.
  - Given a claim, a tool or an idea, when you run `/evaluate <question>`, then it works out which of the three it is and researches it that way.
  - Given a tool's name or link without a question, when you run it, then it is judged as a tool, as today.
- **R2** The first line is the answer: "Yes", "No", "Yes, if …" or "Can't tell, because …".
  - Given the evidence settles the question, when the answer comes, then it starts with yes or no, followed by the reasons, each with its proof.
  - Given the answer depends on something unproven, then it says "Yes, if" and names that condition.
  - Given the evidence doesn't settle it, then it says "Can't tell" and what would settle it, instead of guessing.
  - Given any answer, then it also shows the strongest point against it and what wasn't checked.
- **R3** A claim is checked against the thing itself.
  - Given a claim about the code, when it is checked, then the answer cites the lines that do the work, never only a name that sounds right.
  - Given an existing test or a command that changes nothing would settle the claim, then it may be run, and the answer shows what it printed.
  - Given a claim that something doesn't exist in the code, then the answer says where it looked.
  - Given a claim about the world, a library included, then the answer links the sources it opened.
  - Given a text with several claims, then each claim gets its own line, and the first line says how many hold and how many can't be settled.
- **R4** A tool gets today's research, and its answer starts with "Yes, adopt it", "Not yet, try it first" or "No, skip it".
  - Given a tool, when it is judged, then the project, the alternatives and the tool's facts are researched and the sources checked, as today.
  - Given a rule that limits a tool to "try" today, then the answer is at most "Not yet, try it first".
- **R5** An idea is judged on whether it is useful, whether it is doable and what must be true for it to work.
  - Given an idea for this project, when it is judged, then the answer says what the project already has for it and how it went for others, from checked sources.
  - Given an assumption the idea depends on that nobody has proven, then the answer is at most "Yes, if" and names it.
- **R6** What you hope for doesn't change the answer.
  - Given a question that shows a hope ("this is a great idea, right?"), when it is researched, then it is first turned into a neutral question, and that question is shown with the answer.

- **R10** It runs through without stopping.
  - Given a question it can't make sense of, when you run it, then it asks you once, before it starts.
  - Given it has started, then it never stops to ask; what it couldn't find out is listed in the answer.
  - Given a tool you ask about, then it is never installed or run.

### P1

- **R7** Ideas, and tools where the answer is close, are challenged before you get the answer.
  - Given such a question, when the research is done, then a fresh agent that knows neither what you hope for nor any drafted answer looks for what is wrong.
  - Given an objection, then it is checked against the evidence before it changes the answer, and the strongest one that holds is shown.
  - Given the challenger can't run, then the answer says it wasn't challenged.
- **R8** A request that belongs to another command is sent there in one line.
  - Given a branch or pull request, then it names `/review-code`; given a question that asks for ways to build something, then `/research-feature`.

- **R11** Answers about tools and ideas can be looked up later.
  - Given a tool or an idea, when the answer comes, then it is shown in the chat and saved as a page in the project's docs folder.
  - Given a claim, then the answer is only in the chat and no file is written.
  - Given the same tool or idea was judged before, then the new page names the earlier answer and its date, and a page about something else is never overwritten.

### P2

- **R9** A question that isn't about a project works outside one.
  - Given a folder without a project, or a claim or an idea that isn't about the project you are in, then you get an answer and nothing is saved; a tool question still needs a project.
