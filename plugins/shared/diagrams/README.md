# diagrams

Everything here that draws a picture, in two skills:

- **[bpmn](skills/bpmn/SKILL.md)** draws a business process as a BPMN diagram. Ask in plain words, such as "Draw how an
  order goes from sales to the warehouse". You get three files: `order.process.json`, a short text the agent writes and
  changes, `order.bpmn` for any BPMN editor, and the picture `order.png`.
- **[pages](skills/pages/SKILL.md)** shows a spec, a plan or another Markdown file as one page with its Mermaid diagrams
  drawn and its file maps to click through: `/diagrams:pages docs/search.md`. The flows use it at their gates;
  `/design-feature`'s gates get a page of another kind. A diagram that is broken is named and never shown.

## What it needs

- An installed Chrome, Chromium or Edge, which draws the pictures. `WEB_MCP_CHROME`, the path of a browser, picks
  another one. Without a browser you still get the `.bpmn` file, and a page that shows each diagram's text and the
  reason.
- `node` on your PATH.
- No network: the libraries come with the plugin, and drawing downloads and installs nothing. So a flowchart node with a
  picture from the web can't be drawn, and the checker names that node and refuses the diagram; one embedded in its text
  as `data:` can. Pictures from the web elsewhere in the document load when you open the page. Pictures from your disk
  don't show, only their descriptions.

## Remove the old downloads

Before version 0.7.0, drawing downloaded about 400 MB of libraries into a cache folder. Nothing uses them any more. This
removes them on Linux and macOS:

```sh
rm -rf "${XDG_CACHE_HOME:-$HOME/.cache}/dead-agent-skills"
```

On Windows, in PowerShell:

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\dead-agent-skills"
```

## Licences

The installed plugin has the licence of each library with its version in `lib/package-licences.txt`. `licences.txt` has
those of the packages inside Mermaid's and bpmn-js's files, and bpmn-auto-layout's.

- libavoid-js is under the LGPL. It is two files of its own, `lib/libavoid.mjs` and `lib/libavoid.wasm`, which you can
  replace; `lib/package-licences.txt` links to its source.
- BPMN pictures must keep the bpmn.io mark in their corner.
