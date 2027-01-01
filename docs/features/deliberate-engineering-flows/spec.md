# Deliberate engineering in the flows

## Summary

When you design something with a flow, it shows you the choices that are hard to change later and compares real designs
for them. The harder design is recommended when it names what it pays back; otherwise the easy one is.

## Problem

The recommendations are mixed, but the text around them favours the easy way: every option shows its effort, but never what more effort would give you, and the
agents that build are told to take the first thing that works. The clearest rework came from choices nobody showed you,
such as hand-written SQL. When you overruled a recommendation, you mostly picked the bigger option (20 of 25 times). The
other extreme is real too: you called one of your projects overengineered.

## Goals

- G1 You see every choice that is hard to change later before anything is planned.
- G2 More effort is recommended when it pays off, and only then.
- G3 What you picked is what gets built and reviewed.
- G4 Small work stays as quick as it is today.

## Non-goals

- Always taking the harder way: that would only swap one reflex for another.
- Work outside the flows: this changes the flows, not every session.
- Bug fixes: `/fix` keeps the smallest fix that removes the cause.
- Fixed preferences such as "always an ORM": the flow shows the choice, and you or the project decide.
- Scores or point tables for options: they make the message longer, not the pick better.
- A promise that the pick is right: these are instructions, and an agent can still judge a payoff wrongly.

## Requirements

### P0

- **R1** You see the choices that are hard to change later.
  - Given a request that leaves one open (how data is stored, how the work is split up, a main library, a public format, how it is tested), when /design-feature shows you its approaches, then each such choice is named, also when you didn't mention it.
  - Given the project already settled one, when the flow lists the choices, then it says in one line that this stays as it is.
  - Given a choice that is easy to undo, when the flow meets it, then it decides itself and doesn't list it.
- **R2** Every option says what more effort pays back and what less effort costs later.
  - Given options of different effort, when they are shown, then the harder one names the later change or harm it saves you from, with a reason it can point to in your request, your project or its history, or real harm such as lost data, and the easy one names what it will cost later, or that it costs nothing.
  - Given a harder option whose only reason is a guess about what you might want someday, when the flow recommends, then it recommends the easy one and says why.
  - Given a harder option with a real payoff, when the flow recommends, then "less work" alone doesn't beat it.
- **R3** For big choices you pick from three designs that really differ.
  - Given a choice that is hard to change later and has more than one sensible way, when /design-feature or a restructuring in /refactor gets there, then three agents each draft one design for all big choices together, each from a different goal: the simplest that works, the one that makes the next likely changes easy, and the one you would get if it had been planned from the start. When nothing shows a next change, the second is left out.
  - Given several big choices in one run, when designs are drafted, then there is one round for all of them, never one per choice.
  - Given a big choice that only shows up later, when the flow meets it, also during the build, then it compares the options itself by the same rules and asks you, without a second round.
  - Given the three designs, when you see them, then you get one short comparison with one recommendation, which may combine them, and the full designs are one click away.
  - Given a payoff that a design claims, when the recommendation rests on it, then an agent that wrote none of the designs has checked it, and you see what it could not confirm.
- **R4** Small work doesn't get slower.
  - Given no choice that is hard to change later, or only one sensible way, when the flow runs, then no design agents start, and it says in one line why.
- **R5** What you picked is what gets built.
  - Given a picked design, when the plan is written, then it holds each big choice with its reason, and the agents that build and review get it.
  - Given an agent that builds, when it chooses between two ways the plan leaves open, then it takes the simplest one that fits the picked design and is easy to change later, not the shortest code.
  - Given a build without a picked design, such as a ticket or an upgrade, when an agent builds, then the same rule holds; a bug still gets the smallest fix.
  - Given a feature or option nobody asked for, when an agent wants to add it, then the flows still stop it.

### P1

- **R6** Reviews catch "too easy" as well as "too much".
  - Given a design, a plan or finished code that is too easy, when it is reviewed, then the finding names the next change that gets harder and why; without one it is no finding.
  - Given a big choice the design made without showing it to you, when the design is checked before your approval, then it is reported.
- **R7** /research-feature compares options the same way.
  - Given a research question with options of different effort, when it recommends one, then the rules of R2 hold; it drafts no competing designs, since /design-feature does that with its report.

### P2

- **R8** The flows no longer offer two ways to compare designs.
  - Given a large design, when its plan is reviewed, then the old offer to compare designs at that late point is gone, and so is the helper skill only it used.
