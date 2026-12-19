# House style for generated HTML documents: spec

## Summary

Every HTML document your agents make for you looks the same: plum colours, friendly letters, the short version first, and
light or dark following your computer. Agents write only the content; the look is added for them.

## Problem

Documents made as HTML (plans at a gate, review reports, explanations) each come with their own look, because every skill or
agent styles its page itself. You have to find your way around anew each time, and many of them are dense or dull to read.

## Goals

- G1 Every new HTML document looks like it comes from the same place, whichever skill or agent made it.
- G2 A document is easy to read: you get the point from its top, without scrolling.
- G3 The look stays pleasant after many documents.
- G4 The look can be changed in one place.

## Non-goals

- Documents that already exist: they keep their look.
- Forms and apps, such as http-runner's login page or a web app in a project: they are not documents.
- Pages for a project that has its own brand or design: that design wins.
- Word files, PDFs, slides and spreadsheets.
- A separate colour or drawing per kind of document: it would be several styles again.
- Documents made on a machine where the flows plugin is not installed.

## Requirements

### P0

- **R1** Every HTML document an agent writes by itself, in any project, comes in the house style.
  - Given flows is installed, when you ask an agent for a report, explanation or comparison as an HTML page, then the page has the house style without you asking for it.
  - Given the project has its own design for pages, when the page is part of that project, then the project's design is used.
  - Given you ask for a different look, when the page is made, then your wish wins.
- **R2** The gate page, the diagrams page and the architecture report have the house style too.
  - Given a spec or plan goes to a gate, when its page opens, then it has the same colours and letters as any other document, and its layout and working parts are as before.
  - Given /review-code checks a whole repository, when it writes its architecture report, then the report has the house style and its diagrams are still there.
- **R3** A document starts with its title, one sentence that sums it up and, when there is more to say, an "In short" box.
  - Given a document with several sections, when you open it on a computer, then title, sentence and box are visible without scrolling.
  - Given a document that fits on one screen, when you open it, then it has no "In short" box repeating it.
- **R4** Text is easy to read in light and in dark.
  - Given your computer is set to dark, when you open a document, then it is dark; set to light, it is light.
  - Given any text in a document, when its contrast with its background is measured, then it is at least 4.5:1 in both.
  - Given a wide screen, when you read a paragraph, then its lines stay short enough to follow (about 64 characters).
- **R5** A document is one file that looks right without the internet.
  - Given no connection, when you open a document, then its letters, colours and layout are all there.
  - Given you send the file to someone, when they open it, then it looks the same for them.

### P1

- **R6** Everyday documents carry no drawing; the cat appears only on rare occasions.
  - Given a plan, review or explanation, when you open it, then it has no drawing.
  - Given a special occasion, when its document opens, then the cat sits at the top and takes no room from the title.
- **R7** A document works on a phone-sized window.
  - Given a window 390 pixels wide, when you open a document, then nothing is cut off and the page itself never scrolls sideways.
  - Given a wide table or diagram, when the window is narrow, then only that part scrolls.
- **R8** Changing the look once changes it for every document made afterwards.
  - Given a colour is changed in the house style, when a gate page, a diagrams page and a report are made, then all three show the new colour.

### P2

- **R9** A document prints well.
  - Given a document in dark mode, when you print it, then it comes out dark on white and no box is split when it fits on a page.
