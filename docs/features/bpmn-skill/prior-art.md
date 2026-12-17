Source check (independent agent, 2026-12-16): 36 claims confirmed, 7 not supported, 0 could not be opened. The unsupported ones are corrected or dropped below.

Gaps: not researched or not verified: elkjs-based BPMN layouters; Camunda's own AI/copilot; the current bpmn-js version; whether a bpmn-js SVG export carries the watermark; how datakurre's jsdom shim works; which bpmn-auto-layout version claude-bpmn-skill uses. Context7 was not used (web fetch only). Several pages were read as search-result excerpts, marked "(excerpt)".

# BPMN authoring by agents: prior art

## Facts that constrain the design

- **bpmn-auto-layout**: npm `latest` is 1.3.0; `next` is 2.0.0-alpha.2 ([dist-tags](https://registry.npmjs.org/-/package/bpmn-auto-layout/dist-tags)). MIT, depends on bpmn-moddle ([npm metadata](https://registry.npmjs.org/bpmn-auto-layout/latest)).
- **1.3.0 limits**: only the first participant of a collaboration is laid out, sub-processes come out collapsed, and groups, text annotations, associations and message flows are not laid out ([v1.3.0 README](https://raw.githubusercontent.com/bpmn-io/bpmn-auto-layout/v1.3.0/README.md)).
- **2.0 alpha** replaces the grid layouter with a semantic one ([releases, v2.0.0-alpha.0](https://github.com/bpmn-io/bpmn-auto-layout/releases)). The main-branch README says it supports processes and collaborations, needs Node 22.12+, returns `{xml, warnings}` and ships a CLI ([README](https://github.com/bpmn-io/bpmn-auto-layout)). I did not check that alpha.2 matches main.
- **Layout contract (main branch)**: [LAYOUT.md](https://github.com/bpmn-io/bpmn-auto-layout/blob/main/docs/LAYOUT.md) covers
  - nested lanes, expanded and collapsed sub-processes, boundary events, text annotations, data references, groups, and pools with message flows;
  - an unchanged `layout` result for unchanged input (byte-identical);
  - discarded existing coordinates (layout always regenerates the DI);
  - typed `LayoutError`s for bad input;
  - The main-branch README, not LAYOUT.md, adds that layout is synchronous and CPU-bound, so a deadline needs a worker.
- **Other layout libraries** (found after the report, compared in flow.md): [tramito-layout](https://www.npmjs.com/package/tramito-layout) 2.8.1 (Apache-2.0, on elkjs) and [yet-another-bpmn-auto-layout](https://www.npmjs.com/package/yet-another-bpmn-auto-layout) 2.0.3 (MIT).
- **libavoid-js** 0.5.0 (LGPL-2.1-or-later) routes arrows around boxes that are already placed ([README](https://github.com/Aksem/libavoid-js)).
- **bpmn-moddle**: reads and writes BPMN 2.0 XML in Node and the browser, MIT, and `toXML` returns `warnings` ([README](https://github.com/bpmn-io/bpmn-moddle)).
- **bpmnlint**: a Node API (`Linter` over a moddle tree) and CLI, MIT, configs `recommended`, `correctness` and `all`, and plug-in rules ([README](https://github.com/bpmn-io/bpmnlint)).
- **bpmn-js license**: MIT-style plus a clause that the code showing the bpmn.io watermark linking to bpmn.io "MUST NOT be removed or changed". The watermark must stay fully visible in a website or application that uses it ([LICENSE](https://raw.githubusercontent.com/bpmn-io/bpmn-js/main/LICENSE), same text at [bpmn.io/license](https://bpmn.io/license/)). The repo README says it targets the browser ([README excerpt](https://github.com/bpmn-io/bpmn-js)).
- **Headless bpmn-js**: a 2017 issue reports `getBBox is not a function` in `saveSVG` under jsdom ([#689](https://github.com/bpmn-io/bpmn-js/issues/689)). A maintainer reply that bpmn-js "is not meant to work on jsdom" is confirmed in the issue's comments; they recommend a headless browser. Two MCP servers (datakurre, dattmavis) still advertise SVG export through jsdom; its quality is untested.
- **bpmn-to-image**: renders with bpmn-js in Puppeteer to PNG, SVG or PDF. `--no-footer` strips "title and logo"; the README does not say which logo ([README](https://github.com/bpmn-io/bpmn-to-image)).

## Approach A: the agent writes semantic-only XML, a script adds the DI

- **Shape**: the agent writes `bpmn:process` XML with no `bpmndi` block. A Node script runs bpmn-auto-layout, then validates and lints.
- **Example**: [claude-bpmn-skill SKILL.md](https://github.com/architawr/claude-bpmn-skill/blob/main/skills/bpmn/SKILL.md) says "we never hand-write DI". Its tool offers `layout`, `validate` (a shape for every flow element, no overlaps per plane), `lint` (its own control-flow checks, such as AND-join after XOR-split, stuck tokens and unreachable nodes), `diff` and `summarize`. It installs `bpmn-moddle` and `bpmn-auto-layout` with `npm install` in its own folder on first use (the Mermaid skill here uses a user cache instead). It says every pool is laid out, not just the first participant, and has `/bpmn:explain`, which explains a diagram in plain language. [README](https://github.com/architawr/claude-bpmn-skill/blob/main/README.md) (excerpt).
- **Good at**: files stay editable in Camunda Modeler and bpmn.io, and there is no new DSL to teach. Layout is deterministic and the agent does not touch coordinates.
- **Costs**: XML is verbose. In a paper, XML took 1832 output tokens against 688 for JSON, and 24.8 s against 13.4 s on average ([BPMN Assistant, §4.6](https://www.mdpi.com/2076-3417/16/5/2213)). Dangling IDs are the agent's problem.
- **Bad fit if** you need several pools and use 1.3.0 alone [source: 1.3.0 README]. claude-bpmn-skill shows it can be done; how was not checked.

## Approach B: the agent writes a small JSON or DSL, a compiler emits XML and DI

- **Shape**: the agent writes a compact plan. Deterministic code validates it, emits BPMN XML, and (usually) calls bpmn-auto-layout for the DI.
- **Examples**:
  - BPMN Assistant: nested JSON with `has_join` and `next`, a validate-and-retry loop, and bpmn-auto-layout in a Node service ([§3.2, §3.5, §3.7](https://www.mdpi.com/2076-3417/16/5/2213)).
  - bpmnkit: the `ProcessPlan` JSON compiled by `casen synth`, "no skill ever writes BPMN XML by hand" ([plugin guide](https://docs.bpmnkit.com/guides/claude-code-plugin/)).
  - BPMN Sketch Miner: a line-per-element text syntax ([reference](https://www.bpmn-sketch-miner.ai/doc/10-ref.html), excerpt).
  - ProMoAI: an LLM generates process models through code generation and error handling ([abstract](https://arxiv.org/abs/2403.04327)).
- **Good at**:
  - Fewer syntax and reference errors. The paper counts fewer failed generations for JSON, but only its JSON path had retries (§6).
  - Nesting makes split and join pairs structural. [inferred]
- **Costs**:
  - A schema, a compiler and a prompt to maintain.
  - Frontier models had better conformance precision with raw XML: Claude 4.5 Sonnet 0.75 against 0.73, GPT-5.1 0.71 against 0.54 ([§4.4](https://www.mdpi.com/2076-3417/16/5/2213)).
  - Nested JSON needs escape hatches such as `next` for loops, and the paper's JSON covers only a subset of event types.
- **Bad fit if** the chosen format lacks what you need: BPMN Assistant has no pools or lanes, while Sketch Miner supports pools, boundary events and annotations. BPMN Assistant could not lay out multi-pool diagrams ([§3.2](https://www.mdpi.com/2076-3417/16/5/2213)).

## Approach C: a stateful MCP tool API over a modeler

- **Shape**: tools such as `add_bpmn_elements`, `connect_bpmn_elements` and `layout_bpmn_diagram`. The server holds the diagram; datakurre and dattmavis run bpmn-js headless, oisee uses its own engine.
- **Examples**:
  - [datakurre/bpmn-js-mcp](https://github.com/datakurre/bpmn-js-mcp): 27 tools, bpmn-js on jsdom, layout through a bpmn-auto-layout fork, bpmnlint feedback appended to every mutating call, and `.bpmn` files that open in Camunda Modeler.
  - [oisee/mcp-bpmn](https://github.com/oisee/mcp-bpmn) and [dattmavis/BPMN-MCP](https://github.com/dattmavis/BPMN-MCP): simpler generators (excerpts).
- **Good at**: incremental edits with immediate lint feedback. 
- **Costs**:
  - Many tools and lots of context, so it offers a `core` tier of 10.
  - Per-diagram state, and a heavy dependency set.
  - Its default lint config turns off `no-overlapping-elements` for "false positives in headless layout mode".
- **Bad fit if** you want plain text skills with no server, or no per-diagram state. [inferred]

## Rendering (all approaches)

- Reliable SVG or PNG means bpmn-js in a real browser: Puppeteer via bpmn-to-image [source], or the agent-browser [inferred].
- [inferred] A static HTML page that loads bpmn-js `NavigatedViewer` from a CDN follows the same pattern as the Mermaid page. It keeps the watermark visible, which the license requires.

## Readable BPMN for non-experts

- **Camunda** ([readable models](https://docs.camunda.io/docs/components/best-practices/modeling/creating-readable-process-models/)):
  - Labels matter most.
  - Model left to right, with the happy path straight in the centre.
  - Use explicit gateways in matched split and join blocks, and always show start and end events.
  - Avoid lanes. Use separate pools with message flows instead.
  - Avoid many data objects, and avoid changing symbol size or colour.
- **Camunda naming** ([naming](https://docs.camunda.io/docs/components/best-practices/modeling/naming-bpmn-elements/)):
  - Tasks are object plus verb.
  - Events are object plus state.
  - Exclusive gateways ask a question, and their flows are labelled with the answers.
  - Avoid technical terms and abbreviations.
- **7PMG** ([Mendling et al.](https://www.vdaalst.com/publications/p574.pdf)):
  - Model as structured as possible, and use one start and one end event.
  - Avoid OR gateways.
  - Use verb-object labels.
  - Split a model of more than 50 elements.
- The agent-facing summary of the Camunda rules (not 7PMG) in [bpmn-js-mcp](https://github.com/datakurre/bpmn-js-mcp) is the closest ready-made prompt text.

## A study of the same approach

[BPMN Assistant](https://www.mdpi.com/2076-3417/16/5/2213) (Applied Sciences, February 2026) compares a JSON format with
writing BPMN XML: 13.42 s against 24.82 s, 688 against 1832 output tokens, similarity 0.72 against 0.70, fewer failures
in total. Claude 4.5 Sonnet's F1 was better with XML (0.78 against 0.74). It lays out with bpmn-auto-layout, version
not named, and can't reliably lay out several pools or lanes. It did not assess how the diagrams look.

## Unestablished

claude-bpmn-skill can explain a diagram in plain language as a separate command. No project that puts a legend or a walkthrough beside the picture turned up. [inferred]
