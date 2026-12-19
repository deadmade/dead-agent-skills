# BPMN skill: plan

<!-- glance -->
```
Plan: BPMN skill: plan · 6 tasks · ~1480 lines · 29 files
 1  [1 Process file to BPMN]
 2  [2 The draw command ←1]
 3  [3 Arrows that can be foll… ←2]
 4  [4 The picture ←3]
 5  [5 The skill, on every mac… ←4]
 6  [6 Proof with fresh agents ←5]

#  does                                                          files  adds                            size
1  Checks the agent's process file and turns it into a BPMN fi…  2      `scripts/convert.mjs` with `c…  ~340
2  One command checks the file, places the boxes and writes th…  6      `scripts/draw.mjs` with `pack…  ~300
3  Draws every arrow again around the placed boxes, tries ten …  5      `scripts/arrows.mjs` with `ro…  ~370
4  Makes a picture of the diagram with a browser already on th…  4      `scripts/picture.mjs` with `t…  ~260
5  Writes the instructions agents follow and ships them in the…  11     skill `bpmn` in dead-skills     ~170
6  Fresh agents draw three processes with only the skill, and …  1      nothing new                     ~40
```
<!-- /glance -->

## Design

### Wiring map

| kind | where | what | req |
| --- | --- | --- | --- |
| new file | `plugins/default/skills/bpmn/SKILL.md` | when to draw a process, the process file format, the look-and-fix loop | R4, R5, R6, R9, R10 |
| new file | `plugins/default/skills/bpmn/scripts/draw.mjs` | the one command the agent runs | R1, R4, R11 |
| new file | `plugins/default/skills/bpmn/scripts/convert.mjs` | checks the process file and turns it into BPMN without positions, and picks the colours | R1, R3, R12 |
| new file | `plugins/default/skills/bpmn/scripts/picture.mjs` | finds a browser and makes the PNGs | R4, R6 |
| new file | `plugins/default/skills/bpmn/scripts/arrows.mjs` | draws every arrow anew around the placed boxes, puts the labels | R2, R8, R13 |
| new file | `plugins/default/skills/bpmn/package.json` | pins the layout library, the arrow router, the BPMN reader and writer, and the viewer | R2, R13 |
| entry point | `plugins/catalog.json:5` | the bundle ships the folders listed here; `skills` is added | R7 |
| module touched | `tools/harness-compiler/src/targets/codex.ts:13` | Codex's own description of the bundle names the skill | R7 |
| module touched | `tools/harness-compiler/src/templates/codex.ts:48` | Codex's generated README names the skill | R7 |
| module touched | `tools/installer/steps/codex.ts:130` | the installer's line about the bundle names the skill | R7 |
| module touched | `.github/dependabot.yml:23` | keeps the skill's npm packages current, except the layout library | R2 |
| module touched | `.github/skill-scanner.yaml:35` | allows this skill's script to run npm and the browser | R4 |
| must not change | `plugins/default/rules.md:1` | the global rules and their session hook stay as they are | |
| must not change | `plugins/flows/skills/diagrams/scripts/check.mjs:149` | the diagrams skill and its cache folder stay as they are | |
| must not change | `tools/installer/core/plugins.ts:50` | the bundle still brings no other plugin with it | R7 |

### Flow

```flow
you    @1,1  You | need a process drawn               {stage 1}
agent  @2,1  Agent | writes the process file            {key, stage 1}
check  @3,1  Check | names every mistake              {new, stage 2}
layout @4,1  Layout | places boxes, then arrows       {new, stage 3}
bpmn   @5,1  .bpmn file                               {new, stage 3}
pic    @4,2  Picture | PNG and close-ups              {new, stage 4}
you -> agent: describe it        {hot, stage 1}
agent -> check: draw             {hot, stage 2}
check -> layout: no mistakes     {hot, stage 3}
layout -> bpmn: writes           {stage 3}
layout -> pic: browser           {hot, stage 4}
pic -> agent: looks, fixes       {hot, stage 4}
stage 1: You describe the process; the agent writes a process file.
stage 2: The script checks the logic and lists all mistakes at once.
stage 3: One library places the boxes, another draws the arrows around them, and the BPMN file is written.
stage 4: The agent looks at the picture, fixes the process file and draws again.
```

### Files

```files
+ plugins/default/skills/bpmn/SKILL.md  the skill text and the process file format
+ plugins/default/skills/bpmn/package.json  pins bpmn-auto-layout, libavoid-js, bpmn-moddle and bpmn-js
+ plugins/default/skills/bpmn/package-lock.json  exact versions
+ plugins/default/skills/bpmn/scripts/draw.mjs  the command; installs the packages into a user cache
+ plugins/default/skills/bpmn/scripts/convert.mjs  checks and converts
+ plugins/default/skills/bpmn/scripts/arrows.mjs  arrows and labels around the boxes
+ plugins/default/skills/bpmn/scripts/picture.mjs  browser and PNGs
+ plugins/default/skills/bpmn/tests/convert.test.mjs  each mistake and each kind of step
+ plugins/default/skills/bpmn/tests/arrows.test.mjs  no overlaps, labels free of lines
+ plugins/default/skills/bpmn/tests/draw.test.mjs  the command end to end
~ plugins/catalog.json  the bundle ships its skills folder
~ plugins/default/plugin.json  description names the skill
~ plugins/default/README.md  describes the skill
~ .github/dependabot.yml  the skill's packages
~ .github/skill-scanner.yaml  scoped reason for npm and browser starts
~ docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md  why our own format and two libraries (written already)
~ docs/features/bpmn-skill/flow.md  the proof run's numbers and verdict
~ tools/harness-compiler/src/targets/codex.ts  the bundle's Codex description
~ tools/harness-compiler/src/templates/codex.ts  the bundle's Codex README
~ tools/installer/steps/codex.ts  the installer's line about the bundle
~ GLOSSARY.md  Process file, and what the bundle carries
~ README.md  the default bundle's contents
~ AGENTS.md  layout bullet and hand-picked versions
```

### Seams

- box positions: resolved in the layout library that `draw.mjs` calls, the gaps between organisations in `arrows.mjs`; never seen by `SKILL.md` or `convert.mjs`
- arrow paths and their labels: resolved in `arrows.mjs`; never seen by `SKILL.md`, `convert.mjs` or `picture.mjs`
- BPMN XML: resolved in `convert.mjs`; never seen by the agent
- which browser: resolved in `picture.mjs`; never seen by `draw.mjs` or `convert.mjs`

### Decisions

- **D1** How does the agent build a diagram? → It writes a short JSON file of our own; a script turns it into BPMN.
- **D2** Who edits the finished diagrams? → Only agents, so the process file is the source and redrawing may replace the `.bpmn`.
- **D3** Must the agent see the diagram? → Yes, always, before it hands it over; if it can't, it says so.
- **D4** Is the skill optional? → No, it ships in the default bundle on every machine.
- **D5** Where does the browser that makes the picture come from? → From the machine: the one web-mcp uses, else an installed Chrome, Edge or Chromium. The skill brings none.
- **D6** When does the skill load on its own? → For any business process. Software diagrams in specs and plans stay Mermaid.
- **D7** What draws the diagram: the layout library alone (an alpha), or the library for the boxes plus a router for the arrows? → Both: `bpmn-auto-layout` 2.0.0-alpha.2 places the boxes, `libavoid-js` 0.5.0 draws the arrows, each pinned to that exact version.
- **D8** What shows that agents really draw well with the skill before it ships? → Fresh agents draw three sample processes with only the skill, one also as plain BPMN to compare the time, and you look at the pictures.
- **D9** What happens when a layout is ugly? → The script tries several arrangements and keeps the tidiest; the agent fixes the modelling; what is left, it reports.
- **D10** Are diagrams coloured? → Always, one colour per department; a single step can get another colour.
- **D11** Who reads and writes the finished BPMN? → `bpmn-moddle`, which the layout library already brings along; no regex over XML.
- **D12** How many arrangements does the script try? → Ten.
- **D13** Which department does an event on a step belong to? → Always its step's, wherever the file lists it.
- **D14** What is the key for connections in the process file? → `arrows`.
- **D15** How does the agent find the command on every harness? → By the absolute path of the skill's own folder, which the skill text tells it to work out.
- **D16** Does a proof agent run in Codex? → No, only in Claude Code; the skill stays untested in a real Codex session.

## Global Constraints

- box positions: resolved in the layout library that `draw.mjs` calls, the gaps between organisations in `arrows.mjs`; never seen by `SKILL.md` or `convert.mjs`
- arrow paths and their labels: resolved in `arrows.mjs`; never seen by `SKILL.md`, `convert.mjs` or `picture.mjs`
- BPMN XML: resolved in `convert.mjs`; never seen by the agent
- which browser: resolved in `picture.mjs`; never seen by `draw.mjs` or `convert.mjs`
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Exact pins: `bpmn-auto-layout` 2.0.0-alpha.2, `libavoid-js` 0.5.0, `bpmn-moddle` 10.4.0, `bpmn-js` 18.33.1. No other direct dependency.
- The bpmn.io mark in the picture stays visible (bpmn-js licence).
- `plugins/` names no harness, and a plugin imports nothing from another plugin.
- Commit messages are one sentence without co-author lines; stage files by name.
- Stack: plain Node `.mjs`; no skill in `stack-packs.md` matches.
- [prototype.md](prototype.md) holds the throwaway code the values below were measured with: read it, don't copy it.

## Test seams

- `convert(text)`: catches wrong BPMN, missed mistakes and wrong colours; misses whether the layout accepts it.
- `node draw.mjs <file>`: catches wrong files, messages and exit codes, overlapping arrows and lines through labels; misses
  whether the picture looks good, which Task 6 covers.
- `takePictures(xml, viewerFile, base)`: catches a viewer that drops steps; misses browsers the machine doesn't have.

## Review Focus

- A label with a colon, `>` or umlauts (`"a > b: Ratio 1:2 > ok"`): only the first colon separates, the rest is text. Task 1.
- A step id that is a JavaScript property name (`constructor`): the step is in the picture too, not only in the file. Tasks 1 and 4.
- Three or more organisations, with a message that passes one: it goes around that organisation's steps. Task 3.
- Two agents drawing for the first time at once: both get their diagram. Task 2.
- A path with spaces or umlauts, as in a Windows user folder: everything is written next to the process file. Task 4.

### Task 1: Process file to BPMN

**Does:** Checks the agent's process file and turns it into a BPMN file without positions.
**Delivers:** R1, R3, R12
**Depends on:** none
**Adds:** `scripts/convert.mjs` with `convert`
**Size:** ~340

**Files:**

- Create: `plugins/default/skills/bpmn/scripts/convert.mjs`
- Test: `plugins/default/skills/bpmn/tests/convert.test.mjs`

**Interfaces:**

- Produces: `convert(text: string) -> { xml: string, colours: Map<elementId, {fill, stroke}>, mistakes: string[], warnings: string[] }`,
  where `text` is the process file. With mistakes, `xml` is `''`. It never throws on bad input.

The format:

- `{"pools": [...], "messages": ["a > b: Label"]}`. A pool has `name`, then `steps` (id to `"kind: Label"`) or `lanes`
  (lane name to steps), `arrows` (`"a > b > c"`, `"a > b: Label"`, the label goes on the last arrow), and optional
  `notes` (id to text) and `colours` (id to colour name).
- Kinds and BPMN elements: `start`, `message start`, `timer start` (startEvent); `end`, `message end` (endEvent);
  `task`, `user`, `manual`, `send`, `receive`, `service` (their task element); `xor` (exclusiveGateway), `and`
  (parallelGateway), `wait` (eventBasedGateway); `message`, `timer` (intermediateCatchEvent); `message on <id>`,
  `timer on <id>` (boundaryEvent), and `continuing ` before those two (`cancelActivity="false"`).
- Ids match `^[A-Za-z][\w-]*$`. In the BPMN, a step's id is `s_<id>`; generated ids start with another letter and `_`. The
  viewer drops a step whose bare id is `constructor`, and the prefix prevents that.
- An event on a step goes into its step's department, wherever the file lists it.
- Colour names, fill and stroke: blue `#BBDEFB` `#0D4372`, orange `#FFE0B2` `#6B3C00`, green `#C8E6C9` `#205022`,
  purple `#E1BEE7` `#5B176D`, red `#FFCDD2` `#831311`. Departments take the first four in file order, counted across all
  pools and starting over after the fourth; red is only for the pool's `colours`.

- [ ] **Step 1: Write the failing tests.** One process file that uses every kind is the base; each test changes a copy.
  - `every kind becomes its BPMN element`: the XML has each element above once per step, `cancelActivity="false"` only
    on the two continuing events, and every node lists its `incoming` and `outgoing` flows.
  - `labels survive`: `Größe "A" < B & C` reads back unchanged after unescaping; arrow `"a > b: Ratio 1:2 > ok"` gives the
    name `Ratio 1:2 > ok`.
  - `ids named constructor and toString work like any other`, and no bare id from the file is an XML id.
  - `notes`: each gives a text annotation and an association to its step.
  - `an event on a step of another lane lands in that step's lane`.
  - `all mistakes come in one answer`: a file with three different mistakes gives three, and `xml` is `''`.
  - `each mistake names the step`: a table of one file per mistake, asserting that the id and the reason are in the text:
    unknown step in an arrow, unknown kind, id used twice across lanes, id used twice inside one lane (`JSON.parse` hides
    it, so scan the text), bad id, event on an event, arrow leaving its pool, arrow with one step, arrow into a start or an
    event on a step, arrow out of an end, message
    inside one pool, message into a timer, gateway or plain start, nothing leads to it, leads nowhere without being an
    end, `wait` followed by something other than `message`, `timer` or `receive`, unknown colour, note or colour on an
    unknown step.
  - `a file of the wrong shape is a mistake, not a crash`: broken JSON, `null`, `[]`, `{}`, a step that is a number, `arrows` as text.
  - `a message event nobody sends to is a warning` only when another pool is in the file; `xml` is still written.
  - `departments get colours in order`: five departments give blue, orange, green, purple, blue; `colours: {"x": "red"}`
    changes only `x`; a pool with `steps` counts as one department; a boundary event has its step's colour.
- [ ] **Step 2: Run them.** `node --test plugins/default/skills/bpmn/tests/convert.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `convert`** by building text with one escape function; no XML library.
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** the two files: `Add the BPMN skill's process file converter`.

### Task 2: The draw command

**Does:** One command checks the file, places the boxes and writes the `.bpmn`; it downloads its libraries on first use.
**Delivers:** R1, R2, R3, R11, R12
**Depends on:** Task 1
**Adds:** `scripts/draw.mjs` with `packagesFolder`, `package.json`, `package-lock.json`, four npm packages, the cache folder `dead-agent-skills/bpmn-node`
**Size:** ~300

**Files:**

- Create: `plugins/default/skills/bpmn/package.json`
- Create: `plugins/default/skills/bpmn/package-lock.json`
- Create: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Create: `plugins/default/skills/bpmn/tests/draw.test.mjs`
- Modify: `.github/dependabot.yml`
- Modify: `.github/skill-scanner.yaml`

**Interfaces:**

- Consumes: `convert(text)` from Task 1.
- Produces: `packagesFolder() -> Promise<string>`, the folder that holds `node_modules`, installed on first use. The command runs
  only when the file is started itself, not on import: compare `realpathSync(process.argv[1])` as at the end of
  `plugins/flows/skills/diagrams/scripts/check.mjs`, since older Node versions on users' machines lack `import.meta.main`. The command
  `node draw.mjs <name>.process.json`, which writes `<name>.bpmn` beside it.

- [ ] **Step 1: Write the failing tests**, each starting `draw.mjs` as a process in a temporary folder. Where the libraries
  can't be installed (offline), the tests that need them skip with the reason, as in
  `plugins/flows/skills/diagrams/tests/check.test.mjs:42`, but fail when `CI` is set.
  - `draws`: the order sample from prototype.md (with `arrows` for its `flows`) gives exit 0 and `order.bpmn`, with a shape
    for every step, note, department and pool and an edge for every arrow and message. `bpmn-moddle` reads it with 0 warnings,
    the root declares the `bioc` and `color` namespaces, and every step's shape has `bioc:fill`, `bioc:stroke`,
    `color:background-color` and `color:border-color`.
  - `same file, same diagram`: two runs write identical bytes.
  - `mistakes`: exit 1, every mistake on its own line on stderr, and an existing `.bpmn` is left as it was.
  - `warnings`: a message event nobody sends to gives exit 0, the `.bpmn`, and a `Warning: ` line that names the step.
  - `not a process file`: a missing file and a name that doesn't end in `.process.json` each give exit 1 and one line that
    names the file.
  - `no npm`: with an empty cache folder and an empty PATH, exit 1 and a line that says npm was not found.
  - `failed download`: with an empty cache folder, `npm_config_cache` set to an empty folder and
    `npm_config_registry` on a closed local port (npm's own cache would otherwise serve the files), the `First use:` line,
    then exit 1 and both causes: no network, or a sandbox that blocks it. Nothing stays behind in the cache.
  - `two first runs at once`: two processes with the same empty cache folder both exit 0.
- [ ] **Step 2: Run them.** `node --test plugins/default/skills/bpmn/tests/draw.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Write `package.json`** (private, `type: module`, the four exact pins) and create the lock with
  `npm install --package-lock-only --ignore-scripts --prefix plugins/default/skills/bpmn`.
- [ ] **Step 4: Implement `packagesFolder()`.** Follow `findNpm`, `run` and `cacheDir` in
  `plugins/flows/skills/diagrams/scripts/check.mjs:109` with one difference: install into
  `bpmn-node/<sha256 of both package files>` by way of a sibling temporary folder that is renamed when `npm ci
  --ignore-scripts --no-audit --no-fund --fetch-retries=1` is done; more retries keep a sandboxed agent waiting over a minute.
  When the rename fails, use the target if its `node_modules` is there,
  else try again up to five times 200 ms apart: Windows gives `EPERM` both for a folder that exists and for an open file.
  Errors while deleting the temporary folder are ignored. Before a download, print
  `First use: downloading the drawing libraries.`
- [ ] **Step 5: Implement the command**: convert, print the warnings, lay out once, read the result with `bpmn-moddle`,
  declare both colour namespaces on the root (`$attrs['xmlns:bioc']`, `$attrs['xmlns:color']`), set the four colour attributes
  on each step's shape, write it. When the library rejects the process, exit 1 with its reason.
- [ ] **Step 6: Run the tests again.** Expected: PASS.
- [ ] **Step 7: Add the dependabot entry** for `/plugins/default/skills/bpmn` (weekly, Monday, one group `bpmn`), with
  `bpmn-auto-layout` ignored because its alpha is chosen by hand, and the skill-scanner suppression
  `COMMAND_INJECTION_JS_CHILD_PROCESS` for skill `bpmn`, paths `scripts/draw.mjs` and `tests/draw.test.mjs`, with the reason.
- [ ] **Step 8: Commit** the six files: `Add the BPMN skill's draw command`.

### Task 3: Arrows that can be followed

**Does:** Draws every arrow again around the placed boxes, tries ten arrangements and keeps the tidiest.
**Delivers:** R2, R8, R13
**Depends on:** Task 2
**Adds:** `scripts/arrows.mjs` with `routeArrows`
**Size:** ~370

**Files:**

- Create: `plugins/default/skills/bpmn/scripts/arrows.mjs`
- Modify: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Modify: `plugins/default/skills/bpmn/tests/draw.test.mjs`
- Test: `plugins/default/skills/bpmn/tests/arrows.test.mjs`
- Modify: `.github/skill-scanner.yaml`

**Interfaces:**

- Consumes: `packagesFolder()` from Task 2; `AvoidLib` from `libavoid-js` in that folder.
- Produces: `routeArrows(definitions, Avoid) -> { score: number, messy: string[] }`. `definitions` is the tree `bpmn-moddle` read;
  the arrows, labels and gaps in it are changed in place. `messy` has one line per crossing, shared stretch, line through a
  label or detour (an arrow over three times the direct distance), with the steps at its ends.

Values from the prototype: widen each gap between neighbouring pools to 50 px plus 34 px per message that crosses it, and
move everything below down, notes included. Router: buffer 12, nudging distance 16, segment penalty 40, crossing penalty
120, shared path penalty 300, port direction penalty 100. Score: 10 per line through a label and per shared stretch, 3 per
crossing, 0.3 per bend, 1 per 1500 px of arrow; lowest wins.

- [ ] **Step 1: Write the failing tests** on the `.bpmn` that `draw.mjs` writes for the three samples in prototype.md; they skip offline
  like Task 2's.
  - `no two arrows share a stretch`: 0 on all three. Two arrows share one when parallel parts closer than 4 px overlap by
    more than 4 px.
  - `every part of every arrow is horizontal or vertical`, also for a step with four incoming arrows and for one with a
    timer on it and three incoming arrows.
  - `no arrow runs through a step, or through a label`: names of events and gateways and labels of arrows, all samples.
  - `a message enters an event from above or below` in the order and ticket samples.
  - `a label sits by its arrow's start`: within 80 px of it along the arrow.
  - `three pools`: a message from the first to the third crosses no step of the second, and the third pool's notes moved
    with it.
  - `messy names the steps`: a process with an unavoidable crossing gives a line with all four labels.
  - `the tidiest of ten` in `draw.test.mjs`: for a process whose order as written has a crossing that another order avoids,
    the written file has none.
- [ ] **Step 2: Run them.** `node --test plugins/default/skills/bpmn/tests/arrows.test.mjs`. Expected: FAIL on shared stretches.
- [ ] **Step 3: Implement `routeArrows`.** Each step gets attachment points for incoming, outgoing and message arrows, never
  two on one spot, and at least as many as it has arrows. A gateway's name moves to its top left, and the name of an event
  with a message from below moves above it. A label takes the first free spot along its arrow from the start; when none is
  free it takes the first spot and counts as a line through a label.
- [ ] **Step 4: Use it in `draw.mjs`**: ten times, the first as written and then from the parsed process file with the
  steps inside each department and the arrows shuffled by a generator with a fixed seed, each through `convert` again.
  Organisations and departments keep their order, so the colours stay. Keep the lowest score. Print the kept one's messy lines after `Look at these arrows:`, and add
  `messy arrows are named` to `draw.test.mjs`.
- [ ] **Step 5: Run both test files.** Expected: PASS, and the ticket sample draws in under 8 s.
- [ ] **Step 6: Commit** the five files, the scanner suppression extended to `tests/arrows.test.mjs`: `Route the BPMN skill's arrows around the boxes`.

### Task 4: The picture

**Does:** Makes a picture of the diagram with a browser already on the machine, so the agent can look at it.
**Delivers:** R4, R6
**Depends on:** Task 3
**Adds:** `scripts/picture.mjs` with `takePictures`
**Size:** ~260

**Files:**

- Create: `plugins/default/skills/bpmn/scripts/picture.mjs`
- Modify: `plugins/default/skills/bpmn/scripts/draw.mjs`
- Modify: `plugins/default/skills/bpmn/tests/draw.test.mjs`
- Modify: `.github/skill-scanner.yaml`

**Interfaces:**

- Consumes: the `.bpmn` text, and bpmn-js's `dist/bpmn-navigated-viewer.production.min.js` from `packagesFolder()`.
- Produces: `takePictures(xml: string, viewerFile: string, base: string) -> Promise<string[]>`, the PNG paths; it rejects with
  one line that names the cause and the fix.

- [ ] **Step 1: Write the failing tests** in `draw.test.mjs`. Those that need a browser skip with a reason where there is none.
  - `a picture`: `order.png` exists, is a PNG, and has more than one colour in it; stdout says `Open and look at:` and its path.
  - `close-ups`: a process of 60 steps in a row gives `big.png` plus `big.part-1.png` and so on, whose areas cover the diagram; a
    picture `big-1.png` of another process is left alone.
  - `fewer close-ups than before`: after the process shrinks, the old part pictures are gone.
  - `every step is drawn`: `order.png` is made for a process with the ids `constructor` and `toString`; `takePictures` called
    with BPMN whose bare step id is `constructor` rejects and says that steps are missing.
  - `a broken browser`: with a first candidate that exits at once and a working second, there is a picture.
  - `spaces and umlauts in the folder`: the order sample in `Prozesse für Müller` gives both files.
  - `no browser`: with `WEB_MCP_CHROME` naming a missing file, exit 0, the `.bpmn` is written, an older PNG is removed, and
    stdout has `No picture: ` with the reason and `Nobody has seen this diagram.`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement the browser choice**, the first that exists and starts; one that fails to start is skipped, except
  the one the user named: `WEB_MCP_CHROME` (set but missing is an error); every
  `~/.agent-browser/browsers/chrome-<version>/`, newest first by number (`chrome.exe`, `chrome-win64/chrome.exe`, `chrome`,
  `chrome-linux64/chrome`); Chrome then Edge in `ProgramFiles`, `ProgramFiles(x86)` and `LOCALAPPDATA`, or in
  `/Applications`; `helium`, `chromium`, `google-chrome`, `microsoft-edge` on PATH.
- [ ] **Step 4: Implement the pictures.** Start the browser without a shell, headless, with a temporary profile that is
  deleted afterwards and 40 s per start. The page is a temporary file with the viewer and the XML in it, `<` escaped. The
  first start passes `--dump-dom` and `--screenshot` together: the page must say that it drew without a warning and drew as
  many shapes and arrows as the file has, else there is no picture and the reason is given. Close-ups take one start each.
  The size comes from the `.bpmn`. Full size up to 2000 px a side; beyond that the overview shrinks to 2000 px and close-ups of
  1600 by 1000 px at full size cover it with 200 px overlap.
- [ ] **Step 5: Run the tests again.** Expected: PASS. Open `order.png` and compare it with the sample.
- [ ] **Step 6: Extend the scanner suppression** to `scripts/picture.mjs`.
- [ ] **Step 7: Commit** the four files: `Show the agent a picture of its BPMN diagram`.

### Task 5: The skill, on every machine

**Does:** Writes the instructions agents follow and ships them in the default bundle.
**Delivers:** R5, R7, R9, R10
**Depends on:** Task 4
**Adds:** skill `bpmn` in dead-skills
**Size:** ~170

**Files:**

- Create: `plugins/default/skills/bpmn/SKILL.md`
- Modify: `plugins/catalog.json`
- Modify: `plugins/default/plugin.json`
- Modify: `plugins/default/README.md`
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `GLOSSARY.md`
- Modify: `tools/harness-compiler/src/targets/codex.ts`
- Modify: `tools/harness-compiler/src/templates/codex.ts`
- Modify: `tools/installer/steps/codex.ts`
- Modify: `docs/adr/0020-bpmn-diagrams-come-from-a-process-file.md`

- [ ] **Step 1: Write `SKILL.md`**, at most 90 lines, since every machine lists it.
  - Description: loads for any business process, meaning how work runs between people, departments or companies; says that
    software diagrams in specs and plans are not for it.
  - The format from Task 1 and one example with two pools, two departments and a message.
  - The command `node "<skill-folder>/scripts/draw.mjs" <name>.process.json`, where `<skill-folder>` is the absolute path of the
    folder that holds this SKILL.md. Not `${PLUGIN_ROOT}`: in Codex that becomes a path that only works from the skill's folder.
  - The command needs the network once, the user's cache folder and a browser. In a sandbox that blocks them, ask to run it
    outside.
  - The loop: open every picture; compare it with the description step by step; look for wandering arrows and misplaced
    labels; fix the process file, never the `.bpmn`; at most three rounds; say what is still wrong. With `No picture:`, tell
    the user that nobody has seen the diagram.
  - Changing a diagram: edit the `.process.json` beside the `.bpmn` and draw again. A `.bpmn` without one: read it, write the
    process file, and say that a redraw replaces hand-made changes.
  - Rules: steps are verb and object; decisions are questions with the answers on the arrows; an end belongs to the
    department where the work ends; a reminder is `continuing timer on`, not a loop back; over 50 steps, split the process.
- [ ] **Step 2: Add `skills`** to dead-skills' `resources` in `plugins/catalog.json`, and name the skill in the two READMEs,
  `plugin.json`'s description, AGENTS.md (layout bullet, the dependabot sentence, `bpmn-auto-layout` as bumped by hand), the
  Bundle entry in GLOSSARY.md, `DESCRIPTIONS['dead-skills']` in `targets/codex.ts`, the README text in `templates/codex.ts`
  and the `core` line in the installer's `steps/codex.ts`. ADR 0020 exists already, untracked.
- [ ] **Step 3: Build and check the output.** `npm run build:harnesses`, then in both `.claude-plugin/dead-skills/skills/bpmn/`
  and `.agents/plugins/dead-skills/skills/bpmn/`: `SKILL.md`, `package.json`, `package-lock.json` and four scripts are there,
  and `tests/` is not. Run each built `draw.mjs` by its absolute path from another folder, on the order sample.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and the skill scan; without `pipx`, use the `uvx` form in
  `docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md`. A benign finding gets a scoped suppression with its reason. Expected: no failure
  beyond the known `EPERM ... symlink` ones on Windows.
- [ ] **Step 5: Commit** the files above, and `.github/skill-scanner.yaml` if it changed: `Ship the BPMN skill in the default bundle`.

### Task 6: Proof with fresh agents

**Does:** Fresh agents draw three processes with only the skill, and you look at the pictures before it ships.
**Delivers:** R5
**Depends on:** Task 5
**Adds:** nothing new
**Size:** ~40

**Files:**

- Modify: `docs/features/bpmn-skill/flow.md`

- [ ] **Step 1: Give three fresh Claude Code agents one description each** in plain words, the built skill and nothing else
  from this run: an order, a leave request, a support ticket. A fourth draws the ticket as plain BPMN with positions, without the skill.
- [ ] **Step 2: Check each result yourself**: every step, decision and message of the description is there, and the agent
  opened its picture. Record per agent: time, rounds, size written, mistakes.
- [ ] **Step 3: Show the user the four pictures and the times, and wait for their verdict.** What they reject goes back to
  the task that owns it.
- [ ] **Step 4: Record the numbers and the verdict** in flow.md and commit it: `Record the BPMN skill's proof run`.
