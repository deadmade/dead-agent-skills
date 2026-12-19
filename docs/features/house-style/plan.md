# House style for generated HTML documents

## Design

Drawn from the code at 596e8230, for approach B (one style file plus a wrapper script) and the look of
[looks-5.html](mocks/looks-5.html).

### Wiring map

| kind            | where                                                                  | what                                                                                                              | req            |
| --------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------- |
| entry point     | `plugins/default/rules.md:6`                                           | the global rules get one line: an HTML document goes through the house-style skill when it is installed            | R1             |
| entry point     | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:1214`             | `gatePage` writes the gate page                                                                                   | R2             |
| entry point     | `plugins/flows/skills/diagrams/scripts/render.mjs:576`                 | `renderPage` writes the diagrams page                                                                             | R2             |
| call site       | `plugins/flows/skills/review-code/references/harden-all.md:25`         | the architecture report is written through the wrapper; an override marker quotes the vendored sentence it replaces | R2             |
| call site       | `plugins/flows/skills/diagrams/scripts/render.mjs:365`                 | `mermaidConfig` gives Mermaid the house style's colours and letters                                               | R2, R8         |
| module touched  | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:521`              | `CSS` keeps its layout and takes colours and letters from the style file                                          | R2, R8         |
| module touched  | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:249`              | the letter widths the flow graph is laid out with are measured again for the new letters                          | R2             |
| module touched  | `plugins/flows/skills/diagrams/scripts/render.mjs:18`                  | `THEME` goes; its colours and letters come from the style file                                                    | R2, R8         |
| module touched  | `plugins/flows/skills/diagrams/tests/gate-page.test.mjs:443`           | allows letters stored in the page, still refuses anything loaded from outside                                     | R5             |
| module touched  | `plugins/flows/skills/diagrams/tests/render.test.mjs:534`              | the same for the diagrams page                                                                                    | R5             |
| module touched  | `scripts/flows-uses.test.mjs:67`                                       | a second flows skill may load on its own                                                                          | R1             |
| new file        | `plugins/flows/skills/house-style/SKILL.md`                            | when to use the house style and which building blocks a document has                                               | R1, R3, R6     |
| new file        | `plugins/flows/skills/house-style/scripts/style.mjs`                   | the one place that holds colours, letters and the document's CSS                                                  | R4, R7, R8, R9 |
| new file        | `plugins/flows/skills/house-style/scripts/page.mjs`                    | the wrapper: content in, finished document out                                                                    | R1, R3, R5, R6 |
| must not change | `plugins/flows/skills/diagrams/tests/gate-page.test.mjs:452`           | no module the gate page loads starts a program or needs npm                                                       |                |
| must not change | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:236`              | the gate page's layout, flow graph and player work as they do now                                                 | R2             |
| must not change | `plugins/flows/packs/mattpocock-picks/skills/improve-codebase-architecture/HTML-REPORT.md:3` | the vendored report recipe is not edited                                                    |                |

### Flow

```flow
you    @1,2  You                                    {stage 1}
agent  @2,2  Any agent | in any project             {stage 1}
wrap   @3,2  Wrapper | content in, page out         {key, new, stage 2}
style  @3,1  Style file | colours and letters       {new, stage 2}
built  @4,1  Gate and diagrams | keep their layout  {stage 3}
doc    @4,2  Your document | one file               {new, stage 2}
you -> agent: asks            {stage 1}
agent -> wrap: only content   {new, hot, stage 2}
style -> wrap                 {new, stage 2}
wrap -> doc                   {new, hot, stage 2}
style -> built                {new, stage 3}
stage 1: You ask for something that becomes an HTML document.
stage 2: The agent writes only the content. The wrapper adds the look.
stage 3: The two pages that scripts already build take the same look.
```

### Files

```files
+ plugins/flows/skills/house-style/SKILL.md  tells an agent when and how to use the wrapper
+ plugins/flows/skills/house-style/scripts/style.mjs  the one place for colours, letters and document CSS
+ plugins/flows/skills/house-style/scripts/page.mjs  turns content into a finished document
+ plugins/flows/skills/house-style/tests/page.test.mjs  contrast, nothing loaded from outside, refusals
+ plugins/flows/skills/house-style/assets/bricolage-grotesque.woff2  heading letters
+ plugins/flows/skills/house-style/assets/figtree.woff2  text letters
+ plugins/flows/skills/house-style/assets/OFL.txt  both letters' licence and copyright lines
~ plugins/flows/skills/diagrams/scripts/gate-page.mjs  takes colours and letters from the style file
    ~ CSS  layout stays, own colours and letters go
    ~ labelWidth  measured again for the new letters
    ~ titleWidth  measured again for the new letters
~ plugins/flows/skills/diagrams/scripts/render.mjs  takes colours and letters from the style file
    - THEME  replaced by the style file
    ~ css  the document CSS comes from the style file
    ~ mermaidConfig  reads the style file's colours
~ plugins/flows/skills/diagrams/tests/gate-page.test.mjs  allows letters stored in the page
~ plugins/flows/skills/diagrams/tests/render.test.mjs  allows letters stored in the page
~ plugins/flows/skills/review-code/references/harden-all.md  the architecture report goes through the wrapper
~ plugins/default/rules.md  one line points to the house style
~ scripts/flows-uses.test.mjs  a second flows skill may load on its own
~ plugins/flows/README.md  names the new skill
~ docs/components/flows.md  says how the style file and wrapper work
~ AGENTS.md  diagrams is no longer the only flows skill that loads on its own
~ THIRD_PARTY.md  the two fonts
~ GLOSSARY.md  the new terms
```

### Seams

- The look (colours, letters, light and dark): resolved in `house-style/scripts/style.mjs`; never seen by agents' content, the conductors or the packs.
- Whether a page gets the house style: resolved in the house-style skill, which the global rule points to; never seen by the wrapper, the gate page or the diagrams page.

### Decisions

- **D1** How does the style reach every document? → One style file and a wrapper script; agents write only the content.
- **D2** Which look? → Round 5: plum colours, Bricolage Grotesque headings, Figtree text, light and dark, no drawing on everyday documents.
- **D3** Where does it live? → In flows, as a skill that loads on its own, because the gate and diagrams pages there share it and plugins can't import from each other.
- **D4** What does an agent hand to the wrapper? → Plain HTML content with a title and a one-sentence summary, which needs no Markdown reader and allows boxes, tables and drawings.
- **D5** What if the content brings its own colours or letters? → The wrapper refuses and names the line, so the page is fixed before you see it.
- **D6** Is there a hook that checks every HTML file an agent writes? → No: it would also hit web apps. The global rule and the skill do it, so an agent can still forget.
- **D7** When does the cat appear?
- **D8** Do drawn Mermaid diagrams need to work without the internet?
- **D9** Do pages published on claude.ai or shown in the chat have the house style?
- **D10** How much of the gate page changes?
- **D11** What is not a document?
