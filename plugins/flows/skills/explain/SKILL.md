---
name: explain
description: "Explain a topic so you can read it once and come away with a basic understanding: a concept, a tool or library, or a part of this repo. Finds sources first (the repo through pstack how, and why for a decision you ask about; a library through Context7, anything else through web search), then explains in chat by pstack teach's rules and lists what it read. Explains only; to practise, use /understand. Use for /explain <topic>."
disable-model-invocation: true
argument-hint: 'What do you want explained? (a concept, a tool or library, or a part of this repo)'
uses: dead-skills:context7, pstack-picks:teach, pstack-picks:unslop
---

# explain

An explanation is only as good as what it rests on. This flow reads the sources first, then explains plainly, at the
user's pace.

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

This flow adds:

- No gates, and nothing is written to the repository.
- Every fact the explanation states rests on a source opened in this run; a sentence no source covers carries the
  literal tag `(general knowledge)`. A cited page is one actually opened here, never one from memory.
- An explanation isn't a report: the reply ends with its **Sources** line, with no "Not checked" footer.
- This flow's reply shape (the short answer first, no section headers, **Sources** last) wins over the session's
  output style.

**A missing piece** (a plugin or a pack file this flow uses):

[step: missing-piece]

## Start

/explain keeps no flow.md: its record is the chat. Wherever a rule above says flow.md, the chat stands in. The
argument is the topic; without one, ask for it in one line.

## Phase 1: Identify

<!-- runs: nothing · output: one topic, with what the user knows and why they ask -->

If the topic has several common meanings ("flux": Flux CD, the FLUX image model, the Flux UI pattern) and the
conversation doesn't settle which, ask once, with {{ask-user}}: one line listing the likely meanings, with the one you
would pick. Explain nothing before the answer. What the user already knows and why they ask are read from the
conversation, never asked.

## Phase 2: Ground

<!-- runs: one route: `pstack-picks:how` (and `pstack-picks:why`), Context7, or web search and fetch · output: the sources the explanation rests on -->

Pick one route from the topic and match its size to the question: a basic explanation needs a few sources, not a
survey. Look a term up in this repository before choosing **search**. A web or Context7 query names only the public
topic, never this repository's paths, code or identifiers.

**repo** (a path, a subsystem, or a term in this repository's code or GLOSSARY.md), with `pstack-picks:why` only for
a decision the user asks about. What `how` and `why` return is source material for Phase 3; don't show it:

<!-- overrides pstack-picks/skills/how/SKILL.md: "Present the subagent's output." -->

[step: ground-code]

**library** (a library, tool, framework or service): its documentation through `dead-skills:context7` (resolve the
library id, then query); without it, its official docs via {{web-fetch}}.

**search** (anything else): {{web-search}}, then open the best few pages with {{web-fetch}}: official docs and specs
first, then maintainer guides and established references (MDN, a standards body, a textbook publisher), blog posts
last and labelled as such.

## Phase 3: Explain

<!-- runs: `pstack-picks:teach`'s explaining part, `pstack-picks:unslop` · output: the explanation and its Sources line -->

Read `pstack-picks:teach` (`<flow-root>/packs/pstack-picks/skills/teach/SKILL.md`) and follow its steps 1, 3, 4 and 5,
its style paragraph (`pstack-picks:unslop`, at `<flow-root>/packs/pstack-picks/skills/unslop/SKILL.md`) and its
**Reply** rule, with what Ground found. Ground replaces its intro and step 2, so nothing here runs `how` or `why`
again; on the repo route, its rule to keep `why`'s confidence language intact still holds. A spatial idea gets a
Mermaid diagram, or an image only where the host has an image-generation tool. Where its Reply rule names threads to
chase with `how` or `why`, offer instead to explain any part further, or `/understand <topic>` to practise it.
<!-- overrides pstack-picks/skills/teach/SKILL.md: "Get your bearings on what the work is and what it touches, then run `how` for how it works and `why` for why it's that way." -->
<!-- overrides pstack-picks/skills/teach/SKILL.md: "Read the code yourself to get oriented, then run `how` for how it works and `why` for why." -->
<!-- overrides pstack-picks/skills/teach/SKILL.md: "When the idea is spatial, like layout, overlap, scroll position, or a before and after, reach for the image-generation tool and draw it marker-on-whiteboard style with a few short labels, since image models garble long text." -->
<!-- overrides pstack-picks/skills/teach/SKILL.md: "Generate that picture, don't settle for describing it in words." -->
<!-- overrides pstack-picks/skills/teach/SKILL.md: "The build-up rule holds for generated images too." -->
<!-- overrides pstack-picks/skills/teach/SKILL.md: "Lead with the main point, then the plain account of what it is, how it works, and why, and the threads worth chasing with `how` or `why`." -->

The reply's last line is **Sources**: only the pages or `file:line` read in this run, and any source that couldn't be
opened. When none could be read (the tools are missing or every page fails), it says so, and the explanation goes on
from general knowledge.

A follow-up in the same chat ("go deeper on X") adds a layer from the sources, reading more when it needs to; it
doesn't restart Identify.
