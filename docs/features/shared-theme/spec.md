# Shared theme: spec

## Summary

The spec, plan and gate pages with their Mermaid diagrams, BPMN pictures and the http-runner login page all use one
calm theme, warm Paper with a Cobalt accent, in light and dark, and the installer's terminal colours match it. The
theme is changed in one place.

## Problem

Five parts draw their own colours and share nothing: the spec and plan pages are warm paper with blue links, the gate
page green-grey with amber, the login page cool cobalt, BPMN pictures pastel on white, the installer whatever the
terminal picks. Moving between them feels like moving between tools, some text is below a comfortable contrast, and
changing the look means editing each part in its own language.

## Goals

- G1 Everything the skills show people looks like one product, in light and in dark.
- G2 The look is easy on the eyes every day: a calm base, one accent that stands out without reading as a warning, and
  text that is comfortable to read.
- G3 The theme is changed in one place, and no part can quietly drift from it.

## Non-goals

- A dark version of BPMN pictures: the diagrams merge (`diagrams-in-one-place`) settles it.
- Moving the diagram tools into one plugin: the diagrams merge follows this work and takes the theme like any other
  part.
- A light/dark switch on the pages: they keep following the system setting.
- Downloaded fonts: the system's own fonts stay.
- The vendored brainstorm companion and architecture-report pages, which change only through their upstream.
- Changing what any page shows or how it is laid out.
- Claude Code's own terminal theme.

## Requirements

### P0

- **R1** The spec, plan and gate pages use the theme in both modes.
  - Given a spec, plan or gate page, when it is opened with the system in light mode, then its background, text, lines
    and accent are the theme's light values; when in dark mode, its dark values.
  - Given any of these pages, when it is opened, then it still loads no font and no stylesheet from outside, and it
    uses the theme's one system font and one monospace font.
- **R2** Mermaid diagrams on those pages match the theme in both modes.
  - Given a page with a Mermaid diagram, when it is opened in light or dark mode, then the diagram's boxes, lines and
    text use the theme's colours for that mode.
- **R3** Everything stays readable in both modes.
  - Given the theme, when the repository checks run, then every text colour, dimmed text included, reaches 4.5:1, and
    every graph line, BPMN outline, input border and focus ring 3:1 against the backgrounds it sits on, in light and
    in dark. Hairline dividers between rows may be lighter.
  - Given a theme change that breaks one of those ratios, when the checks run, then they fail and name the pair and its
    ratio.
- **R4** The theme is changed in one place.
  - Given a colour changed in the theme file, when the update is run, then every page, picture and the login page use
    the new colour, with no other file edited by hand.
  - Given a part whose copy of the theme no longer matches the theme file, when the repository checks run, then they
    fail and say how to update it.
- **R5** The http-runner login page uses the theme in both modes.
  - Given the login page, when it is opened in light or dark mode, then it uses the theme's values for that mode, and it
    still carries its style inline and loads nothing from outside.

### P1

- **R6** The accent marks only what should catch the eye.
  - Given any themed page, when it is shown, then Cobalt appears only on what should catch the eye (the selected tab
    or row, links, count chips, the key box and main arrow of a graph, focus rings, the main button, selected text);
    everything else is the base's greys.
  - Given the change marks (new, changed, gone, moved), when they are shown, then each has its own colour (green,
    amber, red, blue-green) and none is the accent's blue.
- **R7** BPMN pictures use the theme's colours.
  - Given a process file, when its picture is drawn, then text, lines and the page use the theme's light values and the
    departments get toned-down fills from the theme, each with an outline that reaches 4.5:1 on its fill, since other
    BPMN tools draw the label in the outline colour.
  - Given a process file drawn before this change, when it is drawn again, then the picture has the same boxes, labels
    and arrows; only the colours change.
  - Given a process file that names a department colour (blue, orange, green, purple or red), when it is drawn, then
    that department gets the theme's fill and outline for that name.
- **R8** The installer's terminal colours match the theme.
  - Given the installer's screen, when it shows changes, then new, outdated and removed use the terminal's green,
    yellow and red, its frame and pointer the terminal's blue, and its page headings no colour.
  - Given `NO_COLOR` or a pipe, when the installer prints, then it prints no colour, as today.

### P2

- **R9** A new part gets the theme without touching the theme file.
  - Given a new script that shows people a page or picture, when it is added, then it gets its own copy of the theme
    from the same file, held to it by the same check.
