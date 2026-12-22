# Task factory

## Summary

You type one or more tasks into a thread and get one pull request per task, or a report where you asked a question. A
supervisor agent runs your existing commands for you, answers the stops your table covers, and brings you the rest in
one list.

## Problem

Every task you give to a command such as `/design-feature` or `/fix` stops about a dozen times and waits for you, so two
tasks at once mean sitting in two threads. Many of those stops need no thought from you (a commit, a finished check),
but they look the same as the ones that do. When a question does reach you, it often doesn't say which step it belongs
to or what a yes sets off.

## Goals

- G1 Several tasks run at once without you sitting in their threads.
- G2 Nothing about what gets built, and no skipped or failed check, is decided without you unless your table says so.
- G3 Your answers and the supervisor's stay apart: you can see which is which, and on what basis, and overturn one.
- G4 Every question from a command says what it is about before you read the details.

## Non-goals

- Merging: you review and merge every pull request. No technical block enforces this; the supervisor is told not to.
- Changing which stops your commands have, or letting a command skip one.
- Taking tasks from an issue tracker, a schedule or a webhook: tasks are typed.
- Supervisors that start other supervisors: one level has to work first.
- Running outside T3 Code: the supervisor needs T3 to start agents and to pass their questions on.
- Surviving a T3 restart without help: a waiting worker may be cancelled, and you say when to pick it up again.

## Requirements

### P0

- **R1** You type one or more tasks into a thread, and each one runs as one of your commands in its own checkout and
  thread.
  - Given two typed tasks, when you start the factory, then it shows which command it picked for each and starts both.
  - Given a task, when the command is picked, then it is one of `/research-feature`, `/design-feature`, `/implement`,
    `/fix`, `/refactor` or `/upgrade`; when none fits, you are asked and nothing starts for it.
  - Given a design you approved, when its plan has passed the check in your table, then the same worker goes on to build
    it without another question.
  - Given two tasks that touch the same files, when they are started, then the second waits until you merged the first;
    when the supervisor can't tell, it asks you.
- **R2** Every stop of a worker is looked up in a table you approved, which says: a fixed answer, a check with one line
  on what must hold, or ask you.
  - Given a stop whose line has a fixed answer, when it comes up, then the supervisor gives that answer.
  - Given a stop whose line is a check, when it comes up, then the supervisor opens the document or change itself, runs
    the check itself, and answers only if it holds.
  - Given a stop the table doesn't name, or a check that fails or can't run, when it comes up, then you are asked.
  - Given a project without a table, when the factory first runs there, then it shows you the starting table and starts
    nothing until you approve it as that project's own.
- **R3** Every question from a command opens with one line: the step, the kind of question, and what a yes does. The
  kinds are Your call, Approval, Problem and Wrap-up.
  - Given a command you run yourself, when it asks you something, then that line comes first.
  - Given a worker's question without that line, or with a kind that doesn't fit the question, when it reaches the
    supervisor, then you are asked.
- **R4** What the supervisor can't answer reaches you as one numbered list across all tasks, each entry in plain
  words: the task, what is asked and why, the choices with the recommended one marked, and what to type.
  - Given two tasks waiting on you, when you look at the factory's thread, then both are in one list and you can answer
    both in one message.
  - Given one task waiting on you, when another has no open question, then the other keeps running.
- **R5** Each finished task ends in an opened pull request that you review and merge, or, for a pure question, in a
  report on your list.
  - Given a research task, when its report is done, then you approve it yourself; if the task was to build something, the
    same worker goes on to the design, and otherwise the task ends there without a pull request.
  - Given a finished task, when its pull request is opened, then it holds only that task's commits.
  - Given any pull request, when the factory handles it, then it never merges it and never force-pushes.
- **R6** The supervisor's answers are never passed off as yours.
  - Given a stop the supervisor answered, when the worker records it, then it says the supervisor answered and names the
    table line, and it never says you approved.
  - Given a stop that is yours, when the supervisor tries to answer it itself, then the worker doesn't go on.
  - Given a finished task, when you open its pull request, then its description lists the supervisor's answers and yours
    separately, one short line each. The full record stays on your machine.
  - Given an answer of the supervisor's you don't agree with, when you say so, then the task goes back to that stop and
    goes on with your answer.

### P1

- **R7** Your answer to a forwarded question can become a new line in the table.
  - Given an answer that would fit the same stop next time, when you give it, then the supervisor offers the new line
    and adds it only on your yes.
- **R8** The factory can be picked up again after it was interrupted.
  - Given an interrupted factory, when you start it again without a task, then it says where each task stands and goes
    on with those that can go on.
- **R9** A task that is stuck ends as blocked instead of looping.
  - Given a worker that brings back the same stop a third time, when it does, then the task stops and is on your list
    with what was tried.

### P2

- **R10** The factory looks after an opened pull request until its checks finish.
  - Given a failed check, when the factory hears of it, then the task's worker gets one try at a fix, and after that
    you are asked.
- **R11** The factory limits how many tasks run at once and says which are waiting.
  - Given more tasks than the limit, when you type them, then the rest wait and start as others finish.
