# /explain: spec

Short design (a small change: one new conductor, one vendored skill, docs). The run's folder keeps its first slug,
`teach`; the command is `/explain` (renamed at plan review, 2026-12-05).

## Goal

`/explain <topic>` explains a topic so the user can read it once and come away with a basic understanding: a concept
("what is flux"), a tool or library, or a part of this repo. It explains; `/understand` walks you through by making you
do the key parts. Facts come from sources fetched in the run, not from the model's memory.

Non-goals: no quizzes, exercises or retrieval practice (that is `/understand`); no stored lessons, course or workspace
files (that is `mattpocock-picks:teach`, which `/understand` already borrows from); no HTML page (option C, not
picked).

## What the user sees

```mermaid
flowchart LR
  A["/explain flux"] --> B{one meaning?}
  B -- no --> Q[ask which, one line] --> C
  B -- yes --> C[find sources]
  C --> D[short plain answer + Sources]
  D --> E{ask more?}
  E -- yes --> D
  E -- practise --> U["/understand"]
```

1. **Identify the topic.** If the topic has several common meanings (Flux CD, the FLUX image model, the Flux UI
   pattern) and the conversation doesn't settle which, ask once, in one line, with the likely ones and a
   recommendation. What the user already knows and why they ask are read from the conversation, never asked (pstack
   `teach` step 1).
2. **Ground.** One route, picked from the topic:
   - **repo** (a path, a subsystem, a term in its code or GLOSSARY.md): the shared `ground-code` step (pstack `how`,
     and `why` for a decision the user asks about).
   - **library** (a library, tool, framework or service): its docs through Context7; else its official docs through
     web fetch.
   - **search** (anything else): web search, then fetch the best few pages: official docs and specs first, then
     maintainer guides and established references, blog posts last and labelled.
     Match the size to the question: a basic explanation needs a few pages, not a survey.
3. **Explain.** Follow pstack `teach`'s explaining part (vendored, read by path): steps 1, 3, 4 and 5, its style
   paragraph (written through `unslop`) and its **Reply** rule. Ground replaces its intro and step 2: nothing in this
   phase runs `how` or `why` again. The plain definition first, the smallest complete answer, layers only when asked,
   diagrams built up one part at a time, no quizzes. Every fact rests on Ground's sources; a sentence no source covers
   carries the literal tag `(general knowledge)`. The reply's last line is **Sources**: only pages or `file:line` read
   in this run, and any source that couldn't be opened. An explanation isn't a report: no "Not checked" footer.
4. **Close.** Offer to explain any part further (the user just asks, in the same chat; a follow-up adds a layer from
   sources and doesn't restart Identify), or `/understand <topic>` to practise it.

The record is the chat: no flow.md, no scratch file, no gates.

## Where it sits

```mermaid
flowchart LR
  T["/explain (flows conductor)"] --> R{route}
  R -- repo --> HW["ground-code step: pstack how / why"]
  R -- library --> C7[Context7 docs]
  R -- search --> W["web-mcp search + fetch"]
  HW --> PT["pstack teach's explaining part (pack, read by path)"]
  C7 --> PT
  W --> PT
  U["/understand"] -. practise .- T
```

## Seams

- Where facts come from (repo, library docs or web): resolved in `/explain`'s Ground phase; never seen by pstack
  `teach`'s explanation rules, which explain from what Ground hands them.

## Changes

- **Vendor pstack `teach`.** Move `teach` from `SKIPPED` to `SKILLS` in `tools/upstream-sync/src/adapters/pstack.ts`,
  raise the pstack-picks skill count from 18 to 19 in `tools/upstream-sync/src/sources.ts` and in
  `docs/components/packs.md`, and sync with
  `npm run sync -- apply pstack-picks --ref 43fc4fd50d73f4f32cca95cf8563a4c7b24b80c9`, the commit `UPSTREAM` already
  pins: the only pack change is the new `skills/teach/` (measured by two reviewers in a scratch clone). `teach` has the
  same text there as on upstream `main` (both opened 2026-12-05).
- **New conductor** `plugins/flows/skills/explain/SKILL.md`: user-invoked only (`disable-model-invocation: true`,
  like every conductor), on both harnesses, composed from the shared steps (ADR 0011), the repo route through
  `[step: ground-code]`. Its `uses:` lists `pstack-picks:teach`, `pstack-picks:unslop` and `dead-skills:context7`
  (`how` and `why` come with `ground-code`). Where it changes a pack rule it quotes the sentence in an `overrides`
  marker:
  - pstack `teach`'s intro and step 2 (run `how` and `why`): replaced by Ground.
  - Its image-generation sentences: only where the host has an image tool; otherwise a Mermaid diagram or none.
  - Its **Reply** line's "threads worth chasing with `how` or `why`": the reply offers to explain any part further,
    or `/understand`.
- **No ADR** (easy to reverse, no real trade-off) and **no new glossary term**: the **Conductor** entry gains
  `/explain`.
- **Docs that list conductors:** `plugins/flows/README.md` (intro and table row; the tree is generated), AGENTS.md
  (CLAUDE.md only includes it), `docs/components/flows.md` (list, and the `/tidy` line that calls it the one conductor
  without phases), GLOSSARY.md's **Conductor** entry (`/explain` keeps the chat as its record), and `/understand`'s
  description gets "To only read an explanation, use /explain."
- THIRD_PARTY.md: no change; its pstack entry ("a picked set of skills") already covers it (checked by a reviewer).

```files
+ plugins/flows/skills/explain/SKILL.md  the new /explain conductor
+ plugins/flows/packs/pstack-picks/skills/teach/SKILL.md  pstack's teach, vendored by the sync
~ tools/upstream-sync/src/adapters/pstack.ts  teach moves from SKIPPED to SKILLS
    ~ SKIPPED  loses teach
~ tools/upstream-sync/src/sources.ts  pstack-picks skill count 18 to 19
~ docs/components/packs.md  skill count 18 to 19
~ plugins/flows/skills/understand/SKILL.md  description points at /explain for reading only
~ plugins/flows/README.md  intro and table row for /explain
~ AGENTS.md  conductor list
~ docs/components/flows.md  conductor list and the /tidy line
~ GLOSSARY.md  Conductor entry names /explain's record
plugins/flows/skills/explain/SKILL.md uses plugins/flows/packs/pstack-picks/skills/teach/SKILL.md
```

## Calls I made (reopen any at Gate 1)

- User-invoked only, like every conductor: "what is X" in a normal chat doesn't start it.
- Chat only, no saved page.
- Repo topics go through `ground-code` instead of the web.
- Sources: a fetched source for every fact, `(general knowledge)` on the rest, never a cited page that wasn't opened.
- pstack `teach` stays vendored (tracks upstream) rather than its rules restated inline.
