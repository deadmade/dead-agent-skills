# BPMN diagrams come from a process file, placed by one library and routed by another

Agents took long to build BPMN files and got them wrong, because most of such a file is positions. So an agent writes a
process file, a short JSON format of our own, and a script in the default bundle (since
[ADR 0028](0028-the-diagrams-plugin-ships-its-libraries.md) in the diagrams plugin) turns it into BPMN. Only agents edit
the diagrams, so the process file is the source and a redraw replaces the `.bpmn`.

`bpmn-auto-layout` places the boxes. Its stable 1.3.0 drops all organisations but the first, so we pin 2.0.0-alpha.2.
Its arrows overlap in processes with many messages, so `libavoid-js` draws every arrow again around the placed boxes.
`bpmn-moddle` reads and writes the BPMN, and `bpmn-js` draws the picture in an installed browser. All are
downloaded from npm at exact versions and are not shipped in this repository (replaced by
[ADR 0028](0028-the-diagrams-plugin-ships-its-libraries.md)).

## Considered options

- **The agent writes BPMN without positions.** Rejected: in our trial it took longer and was three to nine times the
  size. It made fewer logic mistakes, so the script checks the process and the agent looks at the picture.
- **An existing short format (Sketch Miner, bpmnkit).** Rejected: either ties us to another project's layout and checks, and
  ours is fifteen lines to explain and covers what we draw.
- **bpmnlint for the process checks.** Rejected: it reads BPMN, so it can't name mistakes of the process file itself, such as
  an unknown step or an id used twice.
- **An MCP server around a BPMN editor.** Rejected: many tools and state to keep for what one command does.
- **The layout library alone.** Rejected: a fresh reader judged the hardest of three samples not understandable, and
  "mostly" understandable with the router.
- **tramito-layout or yet-another-bpmn-auto-layout.** Rejected: labels on top of arrows; messages through boxes.

## Consequences

- Process files are kept in users' projects, so changing the format later breaks files that already exist.
- The default bundle (replaced by [ADR 0028](0028-the-diagrams-plugin-ships-its-libraries.md)) depends on an alpha.
  Only `draw.mjs` calls it, so it can be replaced without touching the format.
- Changes someone makes to a `.bpmn` in an editor are lost on the next redraw.
