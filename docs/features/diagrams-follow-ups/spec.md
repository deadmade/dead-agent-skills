# Diagrams follow-ups: spec

## Summary

The 19 parked leftovers of the diagrams plugin are done: finished pages contact no computer they shouldn't, a plan can be
approved again during its build, mistakes are named with their true cause, and the gaps in the tests are closed.

## Problem

The diagrams plugin works, but its earlier runs left known gaps. A diagram in a spec can make the finished page contact
another computer when it is opened. A plan that is approved again after building has started gets no approval page. Some
messages name the wrong cause or none, so whoever reads them looks in the wrong place. A few promises, such as the time
limit of a page, are held by no test, so a later change could break them unnoticed.

## Goals

- G1 Opening a finished page contacts no other computer, except for http and https pictures and links the user follows.
- G2 An approval page is shown for a plan that is approved again during its build.
- G3 Every message this list names says the true cause and the part it is about.
- G4 A picture or page is right in the cases this list names: names beside notes, code blocks inside code blocks, one
  unreadable file, a plan without a title.
- G5 Each promise this list names as untested has a test that fails when the promise is broken.

## Non-goals

- Learning which harmless error lines browsers print on Windows and macOS: that needs those machines (dg-11b).
- Trying the network share on a Windows machine: there is none here.
- Pictures from the user's own disk in a page: the user chose the browser's rule, which can't tell them from another
  computer's.
- Checking whether the hand-kept licence texts are up to date: only a missing entry is noticed.
- Moving the names of events that have no note, or that sit on the edge of a step.
- Anything else in the plugin that is not one of the 19 items.

## Requirements

### P0

- **R1** A finished spec or plan page contacts no other computer on opening, except for http and https pictures (dg-13).
  - Given a diagram whose styles, label or drawing attributes name an address like `//host/a.png`, when the page is
    opened, then the browser blocks the request.
  - Given a page without any diagram, when it is opened, then the same rule holds.
  - Given a picture from an http or https address, or one embedded in a diagram, when the page is opened, then it loads.
    One embedded in the text itself shows its description, as today.
  - Given a picture from the user's own disk in the text, when the page is opened, then its description shows instead.
- **R2** A form written into a diagram's label can't send anything from the finished page (dg-15).
  - Given a label with a form that names an address, when the reader clicks its button, then nothing is sent.
- **R3** A plan that is approved again after building has started gets its approval page (ft-2).
  - Given a plan with tasks that are built or begun, when the agent names those tasks, then the page is built although
    their files exist, are changed or are gone.
  - Given the same plan, when a task that hasn't started names a wrong path, then the page is refused and the path is
    named.
  - Given a first approval, when a file the plan says to create exists, then the page is refused as today.
  - Given the agent names a task the plan doesn't have, then the page is refused and the task is named.
- **R4** All certain mistakes of a process file are listed in one go (hr-9a).
  - Given a file with an unknown key and an arrow to a missing step, when it is drawn, then both are named.
  - Given a part that can't be read, when it is drawn, then a complaint that may only follow from that part is left out.

### P1

- **R5** A diagram whose picture comes from an address is refused by the checker with the cause (dg-9).
  - Given a box whose picture is not embedded, when the document is checked, then the message names the block, the box
    and the address, and says to embed the picture.
- **R6** A browser that fails is reported with its true reason (dg-5, dg-11a).
  - Given a browser that prints more than the limit, when it is stopped, then the message says so, not that it took too
    long, and no other browser is tried.
  - Given a browser that prints a warning before its error, when it doesn't start, then the message quotes the error: a
    fatal line first, then an error, then any other, never a D-Bus line.
- **R7** One unreadable file costs only its own outline (hr-8b).
  - Given a file map with one unreadable file, when the page is written, then the other files have their outlines and a
    warning names the unreadable one with the reason.
- **R8** A code block that holds shorter code blocks confuses no page and no plan overview (hr-8a).
  - Given a task with a four-backtick block that holds one three-backtick line, when the plan is read, then the tasks
    after it are found and each file map belongs to its own task, on the document page, the approval page and in the
    overview.
  - Given a longer code block that holds an example of a flow graph or file map, when the approval page is built, then
    the real one is shown.
  - Given a line of text that opens and closes with three backticks, when a document is read, then it hides nothing.
- **R9** The name of an event that has a note stands clear of the note, its dotted line and every arrow, wherever one of
  six places around the event is clear (hr-9b).
  - Given an event with a note, when it is drawn, then its name takes the first place that is clear of notes, dotted
    lines and other boxes and names: centred below, centred above, then beside its middle, above or below. A centred
    place on the side of a message is left out; when a note covers that side, the other centred place is left out too.
  - Given a message to or from such an event, when it is drawn, then it ends at the event's edge.
  - Given a crowded spot where none of the six is clear, when it is drawn, then the name takes the first of them that
    isn't left out.
  - Two rare exceptions: arrows are drawn after the names, so an arrow can still cross a name, also one that today's
    drawing keeps clear; and the name of an event that has no clear place can meet the name of another.
  - Given a diagram without a note on an event, when it is drawn, then it looks exactly as before.
- **R10** A plan without a title is called the same on every run, and its page isn't named after a table (sf-3).
  - Given a plan without a title, when the overview is written twice, then both runs say `Plan: Plan`.
  - Given a plan without a title that has an overview, when its page is written, then the page's title is `Document`.
- **R11** The build names the package when a drawing library can't be shipped as it is (dg-1, dg-2, dg-3).
  - Given a package without a licence file and without an entry in the hand-kept list, when the build runs, then it
    stops and names the package. The entry is found by the package's name, whatever its version.
  - Given a package without a source address, or without a module the build can copy, when the build runs, then it stops
    with a sentence that names the package.
  - Given a package with a licence file called `ThirdPartyNotices.txt`, when the build runs, then its text is shipped.

### P2

- **R12** The time limits of the browser are held by tests (dg-4, dg-8).
  - Given a first browser that failed and no time left for the next, then a test expects the first one's reason.
  - Given a page command at second 85, then a test expects that no browser starts, and just before it that one does.
- **R13** A test notices when drawing or checking uses the network itself (dg-6).
  - Given the BPMN command and the page checker, when either opens a connection, then its test fails.
- **R14** The Windows test of a broken browser is skipped when its own setup has no browser, never on CI (dg-16).
- **R15** A 120-step process is drawn with its pictures in a test, which replaces the 60-step one (tt-4).
