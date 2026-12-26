# Diagrams follow-ups

<!-- glance -->

```
Plan: Diagrams follow-ups · 9 tasks · ~1030 lines · 40 files
 1  [1 The library copy names …]  [2 The browser's true reas…]  [3 One rule for code blocks]
     [5 The finished page's pol…]  [7 Every certain mistake a…]  [8 Event names clear of no…]
 2  [4 The checker names the b… ←3]  [6 The gate page of a plan… ←3]
 3  [9 Tests for the network, … ←4]

#  does                                                          files  adds                            size
1  The build stops with a sentence that names the package when…  3      nothing new                     ~95
2  A browser that fails is reported with the reason that stopp…  3      nothing new                     ~70
3  Code blocks that hold shorter code blocks no longer hide ta…  9      `fenceTracker`, `documentTitl…  ~165
4  The checker refuses a diagram whose picture is not embedded…  7      nothing new                     ~75
5  A finished page tells the browser to load only web and embe…  4      nothing new                     ~75
6  The agent can name the tasks that have started, and the gat…  5      the `--started <ids>` argumen…  ~95
7  A process file's shape mistakes and logic mistakes are list…  3      nothing new                     ~170
8  The name of an event with a note takes the first clear one …  3      nothing new                     ~190
9  Tests notice a network request of the scripts, cover a 120-…  3      `networkGuardEnv` (exported b…  ~95
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                               | what                                                             | req         |
| --------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------- |
| entry point     | `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs:1232`   | the gate page command                                            | R3          |
| entry point     | `plugins/shared/diagrams/skills/pages/scripts/check.mjs:283`        | the checker, also run by the page renderer                       | R5, R7, R8  |
| entry point     | `plugins/shared/diagrams/skills/bpmn/scripts/draw.mjs:44`           | the BPMN command                                                 | R4, R9      |
| module touched  | `tools/harness-compiler/src/libraries.ts:22`                        | licence files, licence entries and package shapes                | R11         |
| module touched  | `plugins/shared/diagrams/scripts/browser.mjs:46`                    | the quoted reason and the reason for too much output             | R6          |
| module touched  | `plugins/flows/scripts/glance.mjs:79`                               | the code-block rule and the title                                | R8, R10     |
| module touched  | `plugins/shared/diagrams/scripts/glance.mjs:79`                     | flows' file, copied over                                         | R8, R10     |
| module touched  | `plugins/shared/diagrams/skills/pages/scripts/check.mjs:51`         | which task a file map belongs to, outline warnings, web pictures | R5, R7, R8  |
| module touched  | `plugins/shared/diagrams/skills/pages/scripts/parse.mjs:28`         | names a node whose picture is not embedded                       | R5          |
| module touched  | `plugins/shared/diagrams/skills/pages/scripts/outline.mjs:104`      | one unreadable file no longer ends the run                       | R7          |
| module touched  | `plugins/shared/diagrams/skills/pages/scripts/render.mjs:483`       | what a page may load or send, its title                          | R1, R2, R10 |
| module touched  | `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs:30`     | the code-block rule and the path checks                          | R3, R8      |
| module touched  | `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs:70`         | the name of an event that has a note                             | R9          |
| module touched  | `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs:101`       | shape and logic mistakes in one go                               | R4          |
| must not change | `plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs:107`       | the saved BPMN samples stay byte for byte the same               | R9          |
| must not change | `plugins/shared/diagrams/skills/pages/tests/syntax.json`            | the saved Mermaid verdicts                                       | R5          |
| must not change | `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs:630` | a first approval still refuses a new file that exists            | R3          |
| must not change | `plugins/shared/diagrams/README.md:20`                              | pictures from the web in a document's text still load            | R1          |

### Flow

```flow
doc     @1,1  Spec or plan
gate    @2,1  Gate page | knows started tasks       {key}
check   @2,2  Checker | names the cause           {key}
render  @3,2  Page renderer
page    @4,2  Your page | loads less              {key}
file    @1,3  Process file
bpmn    @2,3  BPMN drawing | all mistakes at once {key}
browser @3,3  Browser starter | the real reason   {key}
doc -> gate: at a gate
doc -> check
check -> render: no error    {hot}
render -> browser: draws
render -> page: writes       {hot}
file -> bpmn
bpmn -> browser: pictures
```

### Files

```files
~ tools/harness-compiler/src/libraries.ts  licence and shape checks that name the package
    ~ licenceEntry
~ tools/harness-compiler/test/libraries.test.ts  tests
~ plugins/shared/diagrams/scripts/browser.mjs  the real reason
    ~ explanation
    ~ withBrowser
~ plugins/shared/diagrams/scripts/browser.test.mjs  tests
~ plugins/flows/scripts/glance.mjs  one code-block rule, the title outside code
    ~ stripComments
    ~ parse
    ~ glance
~ plugins/shared/diagrams/scripts/glance.mjs  the copy
    ~ stripComments
    ~ parse
    ~ glance
~ plugins/flows/tests/glance.test.mjs  tests
~ plugins/shared/diagrams/skills/pages/scripts/check.mjs  file maps, outline warnings, web pictures
    ~ extractBlocks
    ~ taskFences
    ~ outlineFiles
    ~ checkMarkdown
~ plugins/shared/diagrams/skills/pages/scripts/parse.mjs  names a picture that is not embedded
    ~ inspect
~ plugins/shared/diagrams/skills/pages/scripts/outline.mjs  goes on after an unreadable file
~ plugins/shared/diagrams/skills/pages/scripts/render.mjs  what the finished page may load
    ~ renderPage
~ plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs  started tasks and the code-block rule
    ~ sections
    ~ fence
    ~ checkPath
    ~ pageData
    ~ run
~ plugins/shared/diagrams/skills/pages/tests/check.test.mjs  tests
~ plugins/shared/diagrams/skills/pages/tests/render.test.mjs  tests
~ plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs  tests
~ plugins/shared/diagrams/skills/pages/tests/fixtures/call-main.mjs  the network guard for both skills' tests
~ plugins/shared/diagrams/skills/pages/references/gate-page.md  a gate reopened during the build
~ plugins/shared/diagrams/skills/pages/SKILL.md  the same, and the warning for one unreadable file
~ plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs  a free place for the name
    ~ routeArrows
~ plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs  every mistake in one go
    ~ shapeMistakes
    ~ convert
~ plugins/shared/diagrams/skills/bpmn/tests/arrows.test.mjs  tests
~ plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs  tests
~ plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs  tests
~ docs/components/diagrams.md  what changed
~ plugins/shared/diagrams/README.md  what a page may load
```

### Seams

- What a finished page may load or send: resolved in `render.mjs` (the page's policy); never seen by `check.mjs`,
  `browser.mjs` or `gate-page.mjs`.
- Which tasks have started: resolved in `gate-page.mjs`'s `run` from its `--started` argument, which the agent fills
  from flow.md's **Tasks**; never seen by `glance.mjs`, the page's drawing or the flows' gate step.
- What is a code block: resolved in `glance.mjs` (`fenceTracker`); `check.mjs`, `gate-page.mjs` and `render.mjs` ask it.
  Only `extractBlocks` keeps its own reader, because it needs each block's text: the same rule for length and closing,
  but as today only for a block indented by at most three spaces.
- Which mistakes of a process file are certain: resolved in `convert.mjs`; never seen by `draw.mjs`.

### Decisions

- **D1** How does a finished page stop contacting other computers? → A policy in the page that the browser enforces:
  pictures only from http, https or embedded ones, no forms. Pictures from the user's disk no longer load (User).
  Locking Mermaid's settings or filtering each drawing isn't added: the policy blocked every form tried, and https
  pictures may load anyway.
- **D2** Which pages carry it? → Every document page, with or without a diagram (User).
- **D3** What happens to a plan approved again during its build? → The agent passes the tasks that have started; their
  files are skipped and all others checked (User).
- **D4** Which mistakes are listed after a part of a process file can't be read? → Only those that are certain (User).
- **D5** Which line of a browser's output is the reason? → A fatal one, then an error, then any other; never D-Bus
  (User).
- **D6** How is a very large picture tested? → One 120-step test instead of two, about 7 seconds more (User).
- **D7** Where do names beside a note go? → The first clear one of six places around the event, for every event with a
  note, not only a start; the first of them when none is clear (User). A centred place on a message's side is left out;
  when a note covers that side, the other centred one is too. Every message then finds a place on the event's edge
  (User). Arrows are drawn after the names, so in rare cases one still crosses a name, also one that today's drawing
  keeps clear: 12 of 15,760 names in random drawings. That stays, and the spec says so (User). It also says that the
  name of an event without a clear place can meet another name (2 of 15,760).
- **D8** Who refuses a picture from an address? → The checker, by the box (User).
- **D9** What follows too much browser output? → It stops, like a stuck browser, with the true reason (User).
- **D10** What does one unreadable file cost? → Its own outline, with a warning (User).
- **D11** Where is the code-block mistake fixed? → In all three walks by one shared rule, and in the two other readers
  of code blocks: the gate page's `fence` and the checker's `extractBlocks` (User).
- **D12** Is the page's own title fixed for a plan without a title? → Yes, with the overview (User).
- **D13** Which wrong lines of a process file hide others? → An arrow line that can't be followed counts as unread, so
  no complaint about missing arrows follows from it (User).

## Global Constraints

- What a finished page may load or send: resolved in `render.mjs` (the page's policy); never seen by `check.mjs`,
  `browser.mjs` or `gate-page.mjs`.
- Which tasks have started: resolved in `gate-page.mjs`'s `run` from its `--started` argument, which the agent fills
  from flow.md's **Tasks**; never seen by `glance.mjs`, the page's drawing or the flows' gate step.
- What is a code block: resolved in `glance.mjs` (`fenceTracker`); `check.mjs`, `gate-page.mjs` and `render.mjs` ask it.
  Only `extractBlocks` keeps its own reader, because it needs each block's text: the same rule for length and closing,
  but as today only for a block indented by at most three spaces.
- Which mistakes of a process file are certain: resolved in `convert.mjs`; never seen by `draw.mjs`.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Before you write: list every place the change must reach (callers, tests, fixtures, docs) and what it could break for
  users.
- The scripts under `plugins/shared/diagrams/` and `plugins/flows/` import only Node's own modules, each other and
  `lib/`.
- `plugins/` names no harness.
- When `plugins/shared/diagrams/lib/` is missing, run `npm run build:harnesses` before a diagrams test. Never run two
  builds or two `npm test` at once.
- A test that needs a browser is skipped without one, but never on CI. Fake browsers use shell builtins only and are
  skipped on Windows.
- Format only changed files (`treefmt <files>`). A commit message is one sentence without a co-author line, staged by
  name. One commit at a time, because each runs the hook's build and tests. Where git has no identity, pass
  `-c user.name=… -c user.email=…` with those of the repository owner's own last commit, for that command only.
- `plugins/shared/diagrams/scripts/glance.mjs` is only ever a copy of `plugins/flows/scripts/glance.mjs`.

## Test seams

- `copyLibraries(root)`: catches a wrong licence file, a message without the package's name. Misses stale licence texts.
- `withBrowser(use)` in a process of its own with fake browsers: catches order, limits and messages. Misses what real
  browsers print on Windows and macOS.
- `glance(text)`, `parse(text)` and `run(path)`: catch wrong tasks and titles. Miss how the table looks.
- `check.mjs`'s `main`, `planMap`, `outlineFiles` and its command: catch wrong messages and file maps. Miss how the page
  looks.
- `render.mjs`'s `main`, and its page opened with `withBrowser`: catch what the page loads and sends in the installed
  browser. Miss other browsers and a Windows share.
- `pageData(spec, plan, options)` and `gate-page.mjs`'s `run`: catch path checks and messages. Miss an agent that names
  the wrong tasks.
- `convert(text)`: catches the mistakes. Misses the drawing.
- `draw.mjs`'s command: catches the drawn positions and the pictures' sizes. Misses whether a picture is pleasant to
  read.

## Review Focus

- A plan's four-backtick block inside a list step, indented: its tasks and file maps stay right (Task 3).
- A misspelled `steps` with arrows and messages that name its steps: two mistakes about the key, none per arrow (Task
  7).
- An event with its note below and a message from above: the name is on neither (Task 8).
- A web picture in the document's text on a page with the policy: it still loads (Task 5).
- `--started` with a task the plan lacks, or with nothing after it: refused, not ignored (Task 6).

### Task 1: The library copy names the package

**Does:** The build stops with a sentence that names the package when its licence, address or module is missing.
**Depends on:** none
**Delivers:** R11
**Adds:** nothing new
**Size:** ~95

**Files:**

- Modify: `tools/harness-compiler/src/libraries.ts`
- Modify: `tools/harness-compiler/test/libraries.test.ts`
- Modify: `docs/components/diagrams.md`

- [ ] **Step 1: Fixtures.** `fixture()` also copies the plugin's `licences.txt` into the temporary root. In
      `fakePackages`, `install(name, code, { version, into, files = { LICENSE: 'text' }, json = {} })` writes `files`
      into the package and merges `json` over its package.json; a key set to `undefined` is left out by
      `JSON.stringify`.
- [ ] **Step 2: Failing tests.**
  - `'a package without a licence needs its entry in licences.txt, by name'`:
    `install('bpmn-moddle', '', { files: {} })` copies and `package-licences.txt` holds `see ../licences.txt`, although
    the entry there has another version. With `licences.txt` replaced by a text that only mentions bpmn-moddle in a
    sentence, `copyLibraries` throws `bpmn-moddle has no licence file, and licences.txt has no entry for it`.
  - `'a package of another shape is named'`: `json: { repository: undefined }` throws
    `bpmn-moddle: its package.json has no repository address`; each of `exports: undefined`,
    `exports: { '.': { default: './a.js' } }` and `exports: { '.': { import: { default: './a.js' } } }` throws
    `bpmn-moddle: its package.json names no ES module in "exports"`.
  - `'every usual name of a licence file is found'`: for `ThirdPartyNotices.txt`, `third-party-notices.md` and
    `THIRD_PARTY_NOTICES`, a package with only that file has its text in `package-licences.txt`.
- [ ] **Step 3:** `node --test tools/harness-compiler/test/libraries.test.ts` fails on the three new tests.
- [ ] **Step 4: Implement** in `licenceEntry` and `copyModule`. An entry in `licences.txt` is the line after a line of
      80 `=` that starts with the package's name and a space; read it with `\r?\n`. `LICENCE_FILE` accepts `third`,
      `party` and `notices` with `_`, `-` or nothing between them. The supported `exports['.']` shapes stay a string and
      `{ import: <string> }`.
- [ ] **Step 5:** The same command passes, and `npm run build:harnesses` leaves
      `plugins/shared/diagrams/lib/package-licences.txt` as it was (compare a copy made before).
- [ ] **Step 6:** In `docs/components/diagrams.md`, **`licences.txt` is kept by hand** also says that the build stops
      when a package without a licence file has no entry, matched by name. Run `npm run typecheck`.
- [ ] **Step 7: Commit** `fix: name the package when a drawing library lacks a licence, an address or a module`.

### Task 2: The browser's true reason

**Does:** A browser that fails is reported with the reason that stopped it, and its untested time limit gets a test.
**Depends on:** none
**Delivers:** R6, R12
**Adds:** nothing new
**Size:** ~70

**Files:**

- Modify: `plugins/shared/diagrams/scripts/browser.mjs`
- Modify: `plugins/shared/diagrams/scripts/browser.test.mjs`
- Modify: `docs/components/diagrams.md`

- [ ] **Step 1: Tests**, all with fake browsers.
  - `'the reason is a fatal line, then an error, then any other'`: a fake prints a D-Bus ERROR line, a `WARNING` line,
    an `ERROR` line and a `FATAL` line in Chromium's form (`[7:7:1223/183128.549212:FATAL:a.cc(1)] fatal words`) and the
    message quotes `fatal words`; without the FATAL line it quotes the error; with only the warning and an unmarked line
    after it, it quotes the warning, the first of the others; with only D-Bus lines, it quotes nothing (`no page)`).
  - `'a browser that prints too much is named, and no other is tried'`: the first fake doubles a string to 16 MB with
    shell assignments and prints it in an endless loop, the second writes a file. The message matches
    `/chrome-2\S* printed more than 256 MB\. /`, not `/got stuck/`, and the file doesn't exist. It takes about 6
    seconds.
  - `'a browser that failed is the reason when no time is left for the next'`: `use` replaces `performance.now` with a
    function that returns 0 on its first call and 60000 after it, and loads with `until: 30000`; fakes `2: 'exit 3'` and
    `1:` one that writes a file. The message matches `/chrome-2\S* did not start \(exit code 3, no page\)/`, and the
    file doesn't exist. This one passes before the change: break line 105 by hand once and see it fail.
- [ ] **Step 2:** `node --test plugins/shared/diagrams/scripts/browser.test.mjs`: the first two fail.
- [ ] **Step 3: Implement.** `explanation(err)` drops blank and D-Bus lines and takes the first `FATAL`, else the first
      `ERROR`, else the first line left. In `load`, an error with the code `ERR_CHILD_PROCESS_STDIO_MAXBUFFER` throws
      `failure(<browser> printed more than 256 MB)` at once, as `stuck` does.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5:** **The browser** in `docs/components/diagrams.md` gives the order of the reasons and the limit on
      output.
- [ ] **Step 6: Commit** `fix: report the true reason when a browser fails to draw`.

### Task 3: One rule for code blocks

**Does:** Code blocks that hold shorter code blocks no longer hide tasks, and a plan without a title keeps its name.
**Depends on:** none
**Delivers:** R8, R10
**Adds:** `fenceTracker`, `documentTitle` (exported by glance.mjs)
**Size:** ~165

**Files:**

- Modify: `plugins/flows/scripts/glance.mjs`
- Modify: `plugins/shared/diagrams/scripts/glance.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/scripts/check.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/scripts/render.mjs`
- Modify: `plugins/flows/tests/glance.test.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`

**Interfaces:**

- Produces: `fenceTracker(): (line: string) => '' | 'open' | 'inside' | 'close'`. The returned function takes a
  document's lines in order and says what each is to a code block; `''` is outside.
- Produces: `documentTitle(text: string): string | undefined`, the first `# ` line outside comments and code blocks,
  without its `# `.

- [ ] **Step 1: Failing tests.**
  - glance, `'a longer fence that holds a shorter one hides no task'`: a first task with a four-backtick block around
    one three-backtick line, once at the margin and once indented under a list step, then a second task; `parse` finds
    both. The same with a `~~~` block around a three-backtick line, and with a line of prose that starts with three
    backticks and closes them on the same line.
  - glance, `'a plan without a title keeps its name on a second run'`: `glance(glance(text))` equals `glance(text)`, and
    the block starts `Plan: Plan ·`. A plan without a title whose first code block holds `# a comment` also says
    `Plan: Plan`, and its block goes to the top, not into the code block. With `<!--\n# old\n-->\n# Real` the block goes
    below `# Real`.
  - check, `'a longer fence that holds a shorter one keeps each file map with its task'`: two tasks, the first with such
    a block, each with its own `files` fence with a why; `planMap` gives each entry its own why. The same with a prose
    line that opens and closes with three backticks before the first task's fence.
  - gate-page, `'a longer fence that holds a shorter one hides no section'`: such a block inside the spec's Problem; the
    data keeps its goals. A four-backtick block with a one-box `flow` example and a `files` example before the real ones
    leaves the real boxes and file counts, also when the real block starts right below the example's last line.
  - render, `'a plan without a title is not named after its overview'`: `glance(text)` of such a plan gives a page whose
    `<title>` is `Document`.
- [ ] **Step 2:**
      `node --test plugins/flows/tests/glance.test.mjs plugins/shared/diagrams/skills/pages/tests/{check,gate-page,render}.test.mjs`
      fails on the new tests.
- [ ] **Step 3: Implement** `fenceTracker` in flows' glance.mjs: a fence opens with three or more backticks (none later
      in that line) or tildes, at any indent, and closes with at least as many of the same character and nothing after
      them, at most three spaces deeper than it opened (changed 2026-12-26, **Deviations** in flow.md).
      `stripComments`, `parse`, `taskFences` and `sections` use it, and `isFence` goes. `parse` takes its title
      from `documentTitle`, and `glance` puts a new block after that same line of the text, so it skips code blocks and
      the comments `stripComments` removes. In gate-page.mjs, `fence` finds only a block that opens outside another one
      and ends at its own closing line. `extractBlocks` keeps its reader, and its opener refuses backticks later in the
      line. `render.mjs` takes the page's title from `documentTitle`, and keeps `Document` when there is none.
- [ ] **Step 4:** Copy flows' glance.mjs over the diagrams one. The tests of step 2 pass, and so does
      `node scripts/test.mjs repo`.
- [ ] **Step 5: Commit** `fix: read plans with nested code blocks or without a title correctly`.

### Task 4: The checker names the box and the file

**Does:** The checker refuses a diagram whose picture is not embedded, and one unreadable file costs only its own
outline.
**Depends on:** Task 3
**Delivers:** R5, R7
**Adds:** nothing new
**Size:** ~75

**Files:**

- Modify: `plugins/shared/diagrams/skills/pages/scripts/parse.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/scripts/outline.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/scripts/check.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`
- Modify: `docs/components/diagrams.md`
- Modify: `plugins/shared/diagrams/README.md`
- Modify: `plugins/shared/diagrams/skills/pages/SKILL.md`

**Interfaces:**

- Produces: a flowchart's result of `parseDiagrams` has `pictures: [{ id, address }]` only when a node's `img` doesn't
  start with `data:`, so `syntax.json` stays as it is. `outlineFiles` maps a file that can't be read to
  `{ error: <reason> }`.

- [ ] **Step 1: Failing tests.**
  - `'fails a picture that is not embedded'`: for `https://e.com/a.png` and `pics/a.png` in
    `a@{ img: "…", label: "p" } --> b`, exit 1 and the line
    `error: block 1: node "a" takes its picture from <address>, but drawing loads nothing: embed it in the text as data:`.
    A `data:` picture and an `<img src='https://…'>` in a label exit 0.
  - `'a file that can’t be read costs only its own outline'`: a root with `a.ts` (`export function f() {}`) and a folder
    `d.ts`; the block names both, `a.ts` with `+ f` and `d.ts` with `~ g`. The output has `f already exists` and a line
    that starts `warning: not outlined: d.ts: ` and names the reason, and nothing about `g`.
- [ ] **Step 2:** `node --test plugins/shared/diagrams/skills/pages/tests/check.test.mjs` fails on both.
- [ ] **Step 3: Implement.** `outline.mjs` catches only the reading and parsing of one file. Loading the library or a
      grammar stays outside: when that fails, all outlines are lost with today's warning, which
      `'a library that is damaged is a warning too, with the reason'` holds. `outlineFiles` accepts a list, null or
      `{ error }`. `checkMarkdown` warns once per unreadable file and stores null for it, so `render.mjs` stays
      untouched.
- [ ] **Step 4:** The file passes, and so does `node --test plugins/shared/diagrams/skills/pages/tests/render.test.mjs`.
- [ ] **Step 5:** In `docs/components/diagrams.md`, **The outlines** and the sentence about a node with a picture from
      the web say what happens now; README's **No network** line says the checker names it. The sentence on missing
      outlines at the end of SKILL.md's **Steps** also names the warning for one file,
      `warning: not outlined: <file>: <reason>`.
- [ ] **Step 6: Commit**
      `fix: name the node with a remote picture and keep the other outlines when a file is unreadable`.

### Task 5: The finished page's policy

**Does:** A finished page tells the browser to load only web and embedded pictures and to send no form.
**Depends on:** none
**Delivers:** R1, R2, R12
**Adds:** nothing new
**Size:** ~75

**Files:**

- Modify: `plugins/shared/diagrams/skills/pages/scripts/render.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/render.test.mjs`
- Modify: `docs/components/diagrams.md`
- Modify: `plugins/shared/diagrams/README.md`

- [ ] **Step 1: Tests.**
  - `'every page carries its policy'`: a page with and one without a diagram have, before any other element that loads,
    `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src http: https: data:; form-action 'none'`.
  - `'the finished page contacts no host and sends no form'`, with the real browser: a document with four diagrams that
    name `//host/…` in `themeCSS`, in `fontFamily` (`x; background: url(//host/f.png)`), in a label's `style` and in a
    label's SVG `mask`, one with a label `<form action='//host/f'><button>go</button></form>`, an embedded PIXEL picture
    in a diagram, and in the text `![w](https://host/w.png)` and `![own](../<folder>/own.png)`, a real PNG in a
    temporary folder beside the one `withBrowser` makes. Draw it, put a script right after the policy that collects
    `securitypolicyviolation` events into an attribute of the root element and clicks the form's button after the load,
    and open the result with `withBrowser`. The events are at least five `img-src`, all with the blocked address `file`,
    and one `form-action`; none names `https`. The picture `own` has a `naturalWidth` of 0 and its description `own`.
  - `'no browser is started from second 85 on'`, with a fake browser that writes a file: the test file's helper `render`
    gets a parameter for a clock that stands still at a given time; without it the clock runs from 0 as today. The
    script itself gets none. At 85 000 the warning is `diagrams not drawn: no time was left to start a browser` and the
    file doesn't exist; at 84 999 the warning is another one; at 80 000, which leaves the browser 5 seconds, the file
    exists. This one passes before the change: set `85_000` to `95_000` and to `84_500` once each and see it fail.
    (Tried here with `withBrowser`, the last one at 84 000: three runs, always so.)
- [ ] **Step 2:** `node --test plugins/shared/diagrams/skills/pages/tests/render.test.mjs` fails on the first two.
- [ ] **Step 3: Implement**: `filled` passes the policy to `page` for every document. The `shortcut:` comment above
      `FILL` goes. `safe()` stays: it also covers links, which no policy does.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5:** `docs/components/diagrams.md` says what the user's page may load, why a picture from the user's disk
      can't be told from another computer's, and no longer that `url()` is unchecked. README's **No network** line adds
      that pictures from the user's disk don't show.
- [ ] **Step 6: Commit** `fix: keep a finished page from contacting other computers`.

### Task 6: The gate page of a plan being built

**Does:** The agent can name the tasks that have started, and the gate page then skips the path checks of their files.
**Depends on:** Task 3
**Delivers:** R3
**Adds:** the `--started <ids>` argument of gate-page.mjs, the `started` option of `pageData`
**Size:** ~95

**Files:**

- Modify: `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/references/gate-page.md`
- Modify: `plugins/shared/diagrams/skills/pages/SKILL.md`
- Modify: `docs/components/diagrams.md`

**Interfaces:**

- Produces: `pageData(spec, plan, { gate, root, started = [] })`, `started` being task ids such as `'1'` or `'8c'`;
  `node gate-page.mjs <1|2> <spec.md> <plan.md> <out.html> [--started <id>,<id>…]`.

- [ ] **Step 1: Failing tests.**
  - `'the files of a started task are not checked, at either gate'`: a plan whose Files fence has `+ a.txt`, `~ b.txt`
    and `- c.txt`, whose wiring map has a `new file` row for `a.txt` and a `module touched` row for `b.txt:5`, and whose
    Task 1 creates, modifies and deletes them; the root has `a.txt`, a `b.txt` of one line and no `c.txt`. With
    `started: ['1']`, gates 1 and 2 give the page's data; without it, both throw `a.txt already exists`.
  - `'a task that has not started is still checked'`: the same plan with a Task 2 that modifies `typo.txt`; with
    `started: ['1']`, gate 2 throws only `plan.md: Task 2: typo.txt does not exist`.
  - `'a started task the plan lacks is a problem'`: `started: ['9']` throws
    `plan.md: --started names Task 9, which the plan doesn't have`.
  - `'a plan that does not parse is said once'`: the same plan with a second, bare `### Task 1: Again` heading without a
    `Depends on` line, on which glance's `parse` throws; with `started: ['1']`, gate 1 throws the parser's sentence, and
    gate 2's message holds it exactly once. The gate 2 half passes today and guards it.
  - In the test of `run`, with that same plan, but with a Task 2 that creates `d.txt` in place of its wrong path, and
    the files in the test's folder, because the fixture plan has no tasks: at gate 2, `--started 1` works; once `d.txt`
    exists, `--started 1` refuses it and `--started 1,2` works; `--started` with nothing after it, `--started x`,
    `--started 1,` and an unknown option return code 2 with the usage.
- [ ] **Step 2:** `node --test plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs` fails on them.
- [ ] **Step 3: Implement.** With `started`, `pageData` reads the tasks through glance's `parse`; a plan that doesn't
      parse is a problem with its message, said once, also at gate 2. `checkPath` skips a path that a started task's
      Files list names, after the check that it lies in the repository. The usage text and the comment at the top of the
      file name `--started`.
- [ ] **Step 4:** The file passes.
- [ ] **Step 5: Wording.** In `gate-page.md` and SKILL.md's **The gate page**: a gate that is reopened once tasks are
      built or begun is built with `--started` and the number of every `Task <N>:` line in flow.md's **Tasks** that
      plan.md still has, whatever `phase:` says. The rest of today's sentence stays, now for an "already exists" or
      "does not exist" line that is left after that: never edit the approved spec.md or Design section to clear it, and
      show the documents as text or as the document page instead. A wrong path in a task that hasn't started is
      corrected in that task, as for any problem. In `gate-page.md`, "before anything is built" in the opening paragraph
      and the command in step 1 also say it. `docs/components/diagrams.md` gets one sentence.
- [ ] **Step 6:** `npm run build:harnesses` passes its lint. Run `nix shell nixpkgs#pipx -c npm run scan-skills`.
- [ ] **Step 7: Commit** `fix: show the gate page of a plan that is approved again during its build`.

### Task 7: Every certain mistake at once

**Does:** A process file's shape mistakes and logic mistakes are listed together, without ones that only follow from
others.
**Depends on:** none
**Delivers:** R4
**Adds:** nothing new
**Size:** ~170

**Files:**

- Modify: `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs`
- Modify: `plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs`
- Modify: `docs/components/diagrams.md`

- [ ] **Step 1: Tests.** A table `[what, change, expected mistakes in order]` on BASE, one test per row, compared whole.
      The five rows marked _(today)_ already give this list and guard it; the others fail before the change:
  - an unknown key `colors` in the buyer's pool and the arrow `ask > nowhere` → both;
  - a step with the value 5, and the arrow `ask > nowhere` → the step's mistake and the arrow's, and nothing else about
    the step;
  - _(today)_ `steps` misspelled `step` in the buyer's pool → the unknown key and "needs either", and no "no such step";
  - _(today)_ `arrows` misspelled `arows` in the seller's pool → the unknown key, and no "nothing leads to it" or "leads
    nowhere";
  - `messages` as a text, and a kind `usr` → both;
  - _(today)_ one lane of the seller that is a text → its mistake, and no "no such step";
  - a pool that is null, and a colour `pink` in the other → both;
  - _(today)_ the key `arrows` twice in one pool (raw JSON text) → only `arrows: used twice in the same place.`;
  - the chain `need > ask > w > yes > done` of BASE with `ask` typed `aks`, and the same line without any `>` → only the
    line's own mistakes (one, and two: no such step, needs two steps);
  - an arrow line of BASE's chain that leaves the organisation → only that mistake;
  - _(today)_ `lanes` misspelled `lane`, with a department and its steps, beside a valid `steps`, and an arrow to one of
    its steps → the unknown key, and no "no such step";
  - a start with the kind `strat` → only the unknown kind, no longer "nothing leads to it" as well.
- [ ] **Step 2:** `node --test plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs` fails on the unmarked rows
      and only on them.
- [ ] **Step 3: Implement.** `shapeMistakes` also returns what could be read, and `convert` goes on with that:
  - A file that isn't an object, or has no list of pools, still ends the check.
  - What has the wrong type is dropped: a pool counts as empty, a list keeps its texts, a map keeps its text values.
  - A step whose value isn't text, whose kind is unknown or whose id is used twice in one place stays known, and no
    check says anything about its role or its arrows.
  - "No such step" and "There are no steps" are said only when all steps could be read: no pool or lane was dropped, no
    pool lacks or doubles `steps` and `lanes`, and no key other than a step's id is used twice.
  - "Nothing leads to it" and "leads nowhere" are said only when, besides that, the pool's arrows could all be read: no
    item was dropped, every arrow line could be followed, no unknown key stands in a pool without `arrows`, and
    beside `arrows` nothing misplaced holds a `>` (changed 2026-12-26, **Deviations** in flow.md).
  - An unknown key that holds an object of objects counts as a dropped lane map.
- [ ] **Step 4:** The file passes, and so does `node --test plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`.
- [ ] **Step 5:** **bpmn** in `docs/components/diagrams.md` states the rule in two sentences.
- [ ] **Step 6: Commit** `fix: list a process file's shape and logic mistakes in one go`.

### Task 8: Event names clear of notes

**Does:** The name of an event with a note takes the first clear one of six places, and its messages end at its edge.
**Depends on:** none
**Delivers:** R9
**Adds:** nothing new
**Size:** ~190

**Files:**

- Modify: `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs`
- Modify: `plugins/shared/diagrams/skills/bpmn/tests/arrows.test.mjs`
- Modify: `docs/components/diagrams.md`

In this task, "beside" means that the name starts 14 px right of the event's middle or ends 14 px left of it. "Below" is
6 px under the event's box and "above" 6 px over it. A note **covers** a side when it meets the 24 px square outside
that side's middle: from 12 px left to 12 px right of the middle, directly above or below the box.

- [ ] **Step 1: Failing test** `'the name of an event with a note is clear of notes and lines'`. In each case but the
      two crowded ones the name meets no note, no part of an arrow and no point of a note's dotted line, which can be
      slanted. A place is compared with 1 px of tolerance, because the layout library puts a name 5 px under its event.
      `ASKED` is `Customer has asked for a new contract`.
  - note below: `a` = `start: ASKED`, `t0` = `task: Do`, `t1` = `task: Do more`, `b` = `start: Other way in`, `e` =
    `end: Done`; arrows `a > t0 > t1 > e`, `b > t1`; note `Hi` on `a`. The name is centred above;
  - name off to the side: lanes `L0` (`t1` = `task: T1`, `e` = `end: Done`, `b` = `start: Other way in`) and `L1` (`a` =
    `start: ASKED`, `t0` = `task: T0`, `t2` = `task: T2`), arrows `a > t0 > t1 > t2 > e`, `t1 > t0`, `b > t1`, `a > t2`;
    note `Hi` on `a`. The name is centred below;
  - a note on an end: `a` = `start: Go`, `t0` = `task: Do`, `e` = `end: Done`, `a > t0 > e`, note `Hi` on `e`; and one
    on a timer: `a` = `start: Go`, `t0` = `task: Do`, `c` = `timer: Wait a day`, `t1` = `task: More`, `e` = `end: Done`,
    `a > t0 > c > t1 > e`, note `Hi` on `c`. Both pass today;
  - the message cases, each with an organisation `O` (`o1` = `start: S`, `o2` = `task: Ask`, `o3` = `end: E`) once above
    and once below. The layout library can put `O` on the other side, so each case first asserts where `O` was drawn.
    "The upper edge" is the y of the event's box, "the lower edge" its y plus its height, and the message's end at the
    event must lie on the edge named:
    - `a` = `message start: Goods needed`, `t0` = `task: Do`, `e` = `end: Done`, `a > t0 > e`, note `Hi` on `a`, message
      `o2 > a`. From above: the upper edge, name centred below. From below: the lower edge, name centred above. Both
      pass today; the second fails when "centred below" isn't left out, because the message then goes round and enters
      from above;
    - `a` = `start: Go`, `t0` = `task: Do`, `m` = `message: Goods needed`, `t1` = `task: Do more`, `e` = `end: Done`,
      `a > t0 > m > t1 > e`, note `Hi` on `m`, which is drawn below it, message `o2 > m`. Both times: the upper edge,
      name beside to the right, above. From above it fails when "centred above" isn't left out, from below when the note
      that covers the lower side doesn't leave it out too;
    - `a` = `start: Go`, `t0` = `task: Do`, `e` = `message end: Goods needed`, `a > t0 > e`, note `Hi` on `e`, message
      `e > o2`. From above: the upper edge, name centred below. From below: the lower edge, name centred above. Both
      pass today;
  - crowded, where the name may meet a note: lanes `L0` (`a` = `start: Goods needed`, `t0` = `message: Go`, `b` =
    `start: Other way in`) and `L1` (`e` = `end: Done`), arrows `a > t0 > e`, `b > t0`, notes `Only on weekdays` on `a`
    and `Hi` on `b`. None of the six places of `a` is clear, so its name is centred below. It passes today too, and
    guards the first place as the fallback;
  - crowded with places left out: `a` = `timer start: ASKED`, `m` = `message: Goods needed`, `c` =
    `timer: Goods needed`, `t` = `task: Do`, `e` = `message end: Go`, `a > m > c > t > e`, notes `Hi` on `a` and `c` and
    `Only on weekdays` on `m`, `O` below, message `o2 > m`. Both centred places are left out and none of the other four
    is clear, so the name of `m` is beside to the right, above.
- [ ] **Step 2: Failing tests, one per part of the rule**, in a table. Each fails today or without the part its name
      says, and passes with all of them. In the first three, every message that touches `a` ends on the outline of `a`
      (at least 15 px from its middle). In the last, the name of `a` is centred above it and meets no note.

```js
const LONG = 'This only happens on weekdays when the office is open and somebody answers the phone';
const ASKED = 'Customer has asked for a new contract';
const org = (n) => ({
  name: n,
  steps: { [`${n}1`]: 'start: S', [`${n}2`]: 'task: Ask', [`${n}4`]: 'task: Ask again', [`${n}3`]: 'end: E' },
  arrows: [`${n}1 > ${n}2 > ${n}4 > ${n}3`],
});
const FOUR = ['O2 > a', 'O4 > a', 'Q2 > a', 'Q4 > a'];
const PARTS = {
  'messages come first': {
    pools: [
      org('O'),
      {
        name: 'P',
        lanes: { L0: { e: `message end: ${ASKED}` }, L1: { s: 'message start: Goods needed', a: `message: ${ASKED}` } },
        arrows: ['s > a > e'],
        notes: { a: 'Hi' },
      },
      org('Q'),
    ],
    messages: FOUR,
  },
  'no arrow ends beneath a name beside the event': {
    pools: [
      org('O'),
      {
        name: 'P',
        lanes: {
          L0: { t4: 'timer: Goods needed' },
          L1: { t3: 'timer: Goods needed', e: 'end: Go' },
          L2: { a: `message start: ${ASKED}`, t0: 'timer: Goods needed', b: 'start: Other way in' },
        },
        arrows: ['a > t0 > t3 > t4 > e', 'b > t0'],
        notes: { a: LONG, b: 'Hi' },
      },
      org('Q'),
    ],
    messages: FOUR,
  },
  'a note on the side of a message frees the other side': {
    pools: [
      org('O'),
      {
        name: 'P',
        steps: {
          s: `start: ${ASKED}`,
          t0: `message: ${ASKED}`,
          t1: 'task: Do t1',
          t2: 'message: Goods needed',
          t3: 'timer: Goods needed',
          a: 'message end: Go',
        },
        arrows: ['s > t0 > t1 > t2 > t3 > a', 't3 > t0'],
        notes: { t2: 'Only on weekdays', t3: 'Hi', a: LONG },
      },
    ],
    messages: ['O2 > t2', 'a > O2'],
  },
  'names are placed twice': {
    pools: [
      {
        name: 'P',
        steps: {
          a: `timer start: ${ASKED}`,
          t0: `message: ${ASKED}`,
          t2: 'task: Do t2',
          e: 'end: Goods needed',
          b: 'start: Other way in',
        },
        arrows: ['a > t0 > t2 > e', 'b > t2'],
        notes: { a: LONG, t0: 'Hi', b: 'Hi' },
      },
      org('Q'),
    ],
    messages: ['Q2 > t0'],
  },
};
```

The order of the four places beside the event has a test too, `'the places beside an event are tried in order'`. The
name of `a` stands where the key says; each case fails when its place and the next one are swapped, and the first passes
today.

```js
const BOTH = ['O2 > a', 'Q2 > a'];
const ORDER = {
  'right above': {
    pools: [
      org('O'),
      { name: 'P', steps: { a: 'message start: Goods needed', e: 'end: Done' }, arrows: ['a > e'], notes: { a: 'Hi' } },
      org('Q'),
    ],
    messages: BOTH,
  },
  'right below': {
    pools: [
      org('O'),
      {
        name: 'P',
        steps: { a: `message start: ${ASKED}`, t0: 'timer: Go', e: 'end: Done' },
        arrows: ['a > t0 > e'],
        notes: { a: 'Hi', t0: 'Hi' },
      },
      org('Q'),
    ],
    messages: BOTH,
  },
  'left above': {
    pools: [
      {
        name: 'P',
        lanes: {
          L0: { t2: 'message: Goods needed', b: 'start: Other way in' },
          L1: { a: 'start: Goods needed', t3: 'task: Do', e: 'end: Done' },
        },
        arrows: ['a > t2 > t3 > e', 'b > t3'],
        notes: { a: LONG },
      },
    ],
  },
};
```

- [ ] **Step 3:** `node --test plugins/shared/diagrams/skills/bpmn/tests/arrows.test.mjs` fails on the new tests, except
      for the cases marked as passing today and the row `'no arrow ends beneath a name beside the event'`. That row
      passes today and guards its part of the rule.
- [ ] **Step 4: Implement** in `moveNames` and `addPins`. Gateways, events that sit on a step and events without a note
      keep today's branches.
  - `moveNames` runs after `widenGaps` and once the notes are read, and it runs twice: a name can only take a place that
    another one has left.
  - For an event that is the source of a `bpmn:Association` and doesn't sit on a step, it tries in this order: centred
    below, centred above, beside to the right above and below, beside to the left above and below. Each centred place is
    left out when a message connects the event to an organisation on that side. When a note also covers that side, the
    other centred place is left out too.
  - It takes the first place that is at least 2 px clear of every note, of every part of every dotted line, slanted ones
    included (`partsOf` gives only their boxes, which are too large), and of every other step's box and name, as they
    stand at that moment; else the first that isn't left out.
  - In `addPins`, three things change, and only for an event with a note whose name is beside it; one with a centred
    name keeps today's pins. The name closes neither side (`nameIs`), no pin goes where the name is in the way
    (`addPinsOn`'s `isFree`, as for a note), and on the upper and lower side messages get their pins before the event's
    own arrows, which mostly have one on the left or right.
- [ ] **Step 5:** The file passes, and `'draws each fixture byte for byte'` in draw.test.mjs passes with unchanged
      fixtures. Then take out each part once by hand (the second run, the other centred place, the pins beneath the
      name, the messages' turn) and see its test of step 2 fail.
- [ ] **Step 6: Measure.** A script in the scratchpad draws 300 random processes per seed, with at least three seeds:
      notes on starts, `message` and `timer` steps and ends, one to three lanes, up to two more organisations that each
      send up to two messages. It looks only at events with a note.
  - No message ends in the event's middle. One that does is reported with its drawing, not worked around.
  - Every name that meets a note, a dotted line, an arrow or another step's box or name is of one of three kinds, and
    the script says which: none of its places that aren't left out is clear; an arrow crosses it; or it is met by the
    name of another event with a note, and none of that event's places is clear. Any other kind is a mistake.
  - The numbers are for the report, not a limit, because they depend on the generator. A prototype of this rule on 20
    seeds: 0 of 6,568 messages in the middle against 940 today, and 182 names that meet something against 2,410, of the
    three kinds 168, 12 and 2.
  - The script also counts the event's own arrows that end in its middle, new against today. This rule isn't about them,
    and they should stay about as rare: on 7 of the seeds the prototype has 29 of 10,554 against 34 today. When there
    are clearly more than today, find the cause before you go on: the pins, or the name's new place.
  - The report gives the script's full path, the seeds and the command, so that the reviewer can repeat it.
- [ ] **Step 7:** Draw three cases with a browser and look at the pictures. **bpmn** in `docs/components/diagrams.md`
      gets three sentences: the places, the messages, and that an arrow can still cross a name.
- [ ] **Step 8: Commit** `fix: keep the name of an event clear of its note`.

### Task 9: Tests for the network, the largest picture and Windows

**Does:** Tests notice a network request of the scripts, cover a 120-step picture and skip correctly on Windows.
**Depends on:** Task 4
**Delivers:** R13, R14, R15
**Adds:** `networkGuardEnv` (exported by the test fixture call-main.mjs)
**Size:** ~95

**Files:**

- Modify: `plugins/shared/diagrams/skills/pages/tests/fixtures/call-main.mjs`
- Modify: `plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs`
- Modify: `plugins/shared/diagrams/skills/pages/tests/check.test.mjs`

- [ ] **Step 1: The guard.** `networkGuardEnv(log)`, exported by `call-main.mjs`, which both skills' tests can import,
      returns `{ NETWORK_LOG: log, NODE_OPTIONS: '--import=data:text/javascript,' + encodeURIComponent(code) }`. The
      code replaces `net.Socket.prototype.connect` with a function that appends to the file `NETWORK_LOG` names and
      throws. Child processes inherit both variables. (Tried here: `fetch` leaves the log, a script without a request
      doesn't.)
- [ ] **Step 2: Tests.**
  - check, `'the network guard notices a request'`: `node -e "fetch('http://127.0.0.1:8099').catch(() => {})"` with
    `networkGuardEnv(log)` leaves the log.
  - Both tests `'needs no npm and writes no cache'` start the real command with `networkGuardEnv(log)`, the log outside
    the home folder, and assert that it doesn't exist. `check()` passes `env` on when it starts the command.
  - `'a very large process is drawn'` and `'close-ups, and fewer of them than before'` become one test on the 120-step
    process with three lanes: without a browser it asserts exit code 0; with one, also what the 60-step test asserted
    (the whole picture is 2000 px wide, every picture is named, the close-ups cover the diagram's width, a smaller
    redraw leaves no old close-up). If the lanes make the close-ups lie in rows, compare their area with the diagram's
    instead.
  - `'a broken browser'` is skipped by a probe of its own that draws with the test's `WEB_MCP_CHROME: ''`; on CI it is
    never skipped. It runs only on Windows, so step 3 tries it here by hand.
- [ ] **Step 3:** Add `await fetch('http://127.0.0.1:8099').catch(() => {})` to `draw.mjs` and `parse.mjs` by hand once,
      see both tests fail, and take it out. For `'a broken browser'`, set `TESTED_THERE` to `false` for the moment and
      run only that test with `WEB_MCP_CHROME` naming a browser, `HOME` an empty folder and `PATH` only Node's folder:
      it is skipped, with `CI=1` it runs and fails, and with the machine's own `HOME`, when that has a browser of
      web-mcp's, it passes. With the old probe the first run fails. (Tried here: so in all four.) Then set it back. The
      report gives the result of each run.
- [ ] **Step 4:**
      `node --test plugins/shared/diagrams/skills/bpmn/tests/draw.test.mjs plugins/shared/diagrams/skills/pages/tests/check.test.mjs`
      passes. Note the time of draw.test.mjs before and after; about 7 seconds more are approved.
- [ ] **Step 5: Commit** `test: notice network use and photograph a 120-step process`.

## After the last task

- `npm test`, `npm run typecheck` and `nix shell nixpkgs#pipx -c npm run scan-skills` pass for the whole branch. A scan
  finding is judged as `docs/components/ci.md` says. When one fails, the task whose file causes it is corrected in a
  commit of its own, and all three run again.
