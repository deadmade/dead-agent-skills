---
name: bpmn
description: 'Draws a business process as a BPMN diagram (.bpmn file plus picture) from a short process file. Use whenever someone wants to draw, change or explain how work runs between people, departments or companies: a workflow, an approval, an order, a ticket, a handover, a swimlane or process diagram, also when they do not say BPMN. Not for software diagrams in specs and plans.'
---

# BPMN diagrams

You write a short process file. A script checks it, places every box, arrow and label, and takes a picture. You look at
the picture and fix the process file until a reader who does not know the process can follow it.

## The process file

`<name>.process.json`, in the folder where the diagram belongs:

```json
{
  "pools": [
    {
      "name": "Customer",
      "steps": { "need": "start: Goods needed", "send": "send: Order", "got": "receive: Goods", "done": "end" },
      "arrows": ["need > send > got > done"]
    },
    {
      "name": "Supplier",
      "lanes": {
        "Sales": {
          "in": "message start: Order received",
          "check": "user: Check order",
          "ok": "xor: Order complete?",
          "ask": "user: Clarify missing details",
          "late": "continuing timer on ask: 2 days",
          "told": "end: Customer reminded"
        },
        "Warehouse": { "ship": "send: Ship goods", "out": "end: Order shipped" }
      },
      "arrows": ["in > check > ok", "ok > ship: Yes", "ok > ask: No", "ask > check", "late > told", "ship > out"],
      "notes": { "ship": "Express orders go first" },
      "colours": { "ask": "red" }
    }
  ],
  "messages": ["send > in: Order", "ship > got: Goods"]
}
```

- A **pool** is an organisation. It has either `steps` or `lanes` (departments, each with its steps). A step is
  `"id": "kind: Label"`.
- **Kinds**: `start`, `message start`, `timer start`, `end`, `message end`; `task`, `user` (at a screen), `manual` (by
  hand), `send`, `receive`, `service` (automatic); `xor` (one way), `and` (all ways at once; a second `and` joins them),
  `wait` (whichever of the next `message`, `timer` or `receive` steps comes first); `message`, `timer` (wait for it here).
- **On a step**: `timer on <id>` and `message on <id>` stop that step and go another way. With `continuing` in front the
  step goes on.
- **Arrows** stay inside a pool; the label belongs to the last arrow of its line. **Messages** go between pools, from a
  task or a `message end` to a task or a message event, never into an end.
- **Colours**: departments get four colours in turn, so neighbours differ. `colours` is for single steps: blue, orange,
  green, purple, red.

## Where its files are

`<skill-dir>` below is the folder this SKILL.md sits in; it holds `scripts/`. The host gives its full path when it
loads the skill (a "Base directory" line or the path in the skill list): use that, never the working directory.

## Draw it

```sh
node "<skill-dir>/scripts/draw.mjs" <name>.process.json
```

The command writes `<name>.bpmn` and `<name>.png` beside the process file. The picture needs an installed Chrome, Chromium
or Edge. If a sandbox blocks it, ask to run it outside the sandbox. Mistakes come all at once, each with its step.

1. Open every picture the command names.
2. Compare it with the description, step by step: is everything there, in the right department and order?
3. Look at the arrows it lists, and for others that wander, run through something or cannot be followed, and for labels that
   are unclear or far from their arrow.
4. Fix the process file, never the `.bpmn`, and draw again. What helps: another department for a step, a timer or message
   on a step instead of a detour, one step fewer. A crossing that does not confuse may stay.
5. Stop after three rounds and tell the user what is still wrong.

If it says `No picture:`, tell the user the reason and that nobody has seen the diagram.

## What makes it readable

- Steps are verb and object ("Check order"). Decisions are questions, with the answers on their arrows.
- A decision or an end belongs to the department where it happens, which may not be the one that started the work. An
  `and` that splits belongs with the step before it, one that joins with the step after it.
- A reminder is `continuing timer on` the step it is about, not a loop back.
- Every organisation that only sends or receives still gets its few steps; leave out what the reader does not need.
- Over 50 steps, split the process into several diagrams and say which one follows which.
- Where the description leaves something open, ask, or draw it and say what you assumed.

## Change a diagram

Edit the `.process.json` beside the `.bpmn` and draw again. If there is none, read the `.bpmn`, write the process file, and
tell the user first that a redraw replaces changes made by hand in an editor.
