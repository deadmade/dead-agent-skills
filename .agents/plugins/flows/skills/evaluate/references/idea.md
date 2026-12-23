# Judging an idea

## Research

In the Research phase. Once the folder is settled, start both in one message:


- **Codebase.** When the request hands over an approved research run, its flow.md's **Grounding** is this grounding: link
  it and run only what it doesn't cover.
  - `pstack-picks:how` on the subsystems the work touches.
  - `pstack-picks:why` only for the concern the work moves or the user asks about, with that concern as its question.
  - Read the domain docs (the glossary and the ADRs) that
    `<flow-root>/packs/mattpocock-picks/skills/setup-matt-pocock-skills/domain.md` lists.

- **Prior art:** one fresh agent in the background, with the prompt in `<flow-root>/references/prior-art.md`, with
  `docs/features/<slug>/prior-art.md` as its `<report path>`; it searches with `web-mcp:search`, else WebSearch and opens pages with
  `web-mcp:fetch`, else WebFetch. Don't wait for it. When it lands, run that file's **Source check** on the report before presenting
  options.
  An approved research report the request hands over is the prior art: link it and skip this agent.

Without subagents: run the prior-art prompt yourself, to the same path; its source check is skipped and recorded under
**Skipped**.

The grounding covers what the project already has for the idea. The prior-art prompt takes the idea in place of the feature
and also asks for a **How it went** section: who did this, what came of it, and who dropped it and why, each marked
`[source]`. When the report lands, run the **Source check** of `<flow-root>/references/prior-art.md` on it, and remove
every claim that comes back `not supported` or `couldn't open` before the answer.

## The three criteria

Answer them from the evidence; never put them to the user.

- **Useful:** who has the problem, how often, and what they do today instead.
- **Doable:** the hardest part, what it depends on, and what it costs to build and to keep.
- **Must be true:** each assumption that would sink the idea if it were wrong, as proven, refuted or open. Proven needs a
  `file:line`, the output of a command that only reads or a source the check confirmed. When the source check was
  skipped, an assumption that rests on a web source is open.

## The answer

In the Answer phase. The first that fits:

1. **No** when an assumption is refuted, the project already has what it would add, it can't be done, or the evidence
   shows that the cost outweighs the use.
2. **Can't tell** when nothing settles whether it is useful or doable.
3. **Yes, if** when an assumption is open; name each.
4. **Yes** otherwise.

## Without a project

Also for an idea that isn't about this one: no codebase grounding, `prior-art.md` goes to a temporary folder outside any
repository, and the answer is in the chat only.
