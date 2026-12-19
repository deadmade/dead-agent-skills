# BPMN skill

## Summary

On every machine, your agent can turn a described process into a good-looking BPMN diagram quickly. It writes a
short process file, a script draws it, and the agent looks at the picture and fixes it before you get it.

## Problem

You often need to show a process to people who don't know it. They read BPMN without trouble. Building it is the
problem: agents struggle with the BPMN file and take long, because most of that file is positions of boxes and arrows.
Nobody edits the diagrams by hand; agents make and change them.

## Goals

- G1 An agent builds a correct BPMN diagram from a description without writing BPMN or positions.
- G2 The agent has seen the drawn diagram and corrected it before handing it over.
- G3 It takes less writing and time than building the BPMN file directly.
- G4 It is there on every machine, with nothing to pick in the installer.

## Non-goals

- Helping readers with legends or walkthroughs.
- Moving boxes by hand, or keeping changes made to the `.bpmn` in an editor: the next redraw replaces the file.
- Converting a `.bpmn` made elsewhere automatically. An agent can read one and write the process file for it.
- Sub-processes, data objects, inclusive gateways, and running the process in an engine.
- Replacing the Mermaid pictures that flows draws for specs and plans.

## Requirements

### P0

- **R1** The agent describes a process in a process file and gets a `.bpmn` file that BPMN editors open.
  - Given a process file with several organisations, departments, steps, decisions, parallel work, waiting, timers,
    messages and notes, when it is drawn, then every one of them is in the `.bpmn` and in the picture.
  - Given a timer or message that interrupts a step, or one that fires while the step goes on, when it is drawn, then
    the two look different, as BPMN defines them.
  - Given labels with umlauts, quotes or `<` and `&`, when it is drawn, then they appear exactly as written.
- **R2** The agent never sets a position.
  - Given any process file, when it is drawn, then the script has placed every box, arrow and label.
  - Given any process file, when it is drawn, then the script has tried several arrangements by itself and kept the one
    with the fewest crossing, shared and roundabout arrows.
  - Given the same process file, when it is drawn twice, then both diagrams are the same.
- **R3** Mistakes in the process are named before anything is drawn.
  - Given a file with mistakes, when the agent draws it, then it gets every mistake in one answer, each naming the step
    and what is wrong, and no diagram is written.
  - Given an unknown step or kind, an id used twice, an event attached to another event, an arrow that leaves its
    organisation, a message inside one organisation, a step nothing leads to, or a step that leads nowhere without being
    an end, when it is drawn, then each is named as a mistake.
  - Given a message event that no message arrives at while the other organisation is drawn, when it is drawn, then it is
    named as a warning and the diagram is still written.
- **R4** The agent sees the diagram.
  - Given a drawn diagram, when the script finishes, then it has written a PNG and tells the agent to open it.
  - Given a diagram too large for its labels to be readable in one picture, when it is drawn, then the agent also gets
    close-up pictures that together cover all of it, with readable labels.
- **R5** The agent fixes what it sees before handing over.
  - Given a drawn diagram, when the agent has opened the picture, then it compares it with the description, looks for
    wandering or overlapping arrows and misplaced labels, fixes the process file (the steps,
    their department, how a wait or a timer is written) and draws again, up to three rounds.
  - Given something still wrong after that, when it hands over, then it says what.
- **R6** The agent never claims a look it didn't have.
  - Given a machine where no picture can be made, when the `.bpmn` is written, then the script says why and how to fix it,
    and the agent tells the user that nobody has seen the diagram.
- **R7** The skill is on every machine.
  - Given Claude Code or Codex with the default bundle, when an agent is asked for a BPMN diagram, then it has the skill
    without the user having picked anything.

- **R12** Every department has its own colour.
  - Given a process file that says nothing about colours, when it is drawn, then each department's steps share one colour
    and neighbouring departments differ; an organisation without departments counts as one.
  - Given a step with a colour name from the skill's list, when it is drawn, then only that step has that colour.
- **R13** Every arrow can be followed.
  - Given a drawn diagram, when two arrows run the same way, then they run side by side, never on top of each other.
  - Given an arrow with a label, when it is drawn, then the label sits next to the arrow's start and no line runs
    through it.

### P1

- **R8** Messy arrows are pointed out.
  - Given a drawn diagram with crossing arrows, arrows sharing a stretch or long detours, when the script finishes, then
    it names the steps at their ends, so the agent knows where to look.
- **R9** The skill text says how to get a good diagram.
  - Given the skill, when an agent writes a process, then it has rules for names (object and verb, decisions as
    questions with answers on the arrows), for which department a decision or an end belongs in, and for splitting a
    process of more than 50 elements into several diagrams.
- **R10** Changing a diagram is as easy as making one.
  - Given a diagram the skill made, when an agent is asked to change it, then it finds the process file next to the
    `.bpmn`, changes it and draws again.

### P2

- **R11** The first use explains itself.
  - Given a machine that has never drawn one, when the script downloads what it needs, then it says so once; without a
    network it says that the download failed and what to do.
