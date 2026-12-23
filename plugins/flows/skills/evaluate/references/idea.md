# Judging an idea

## Research

In the Research phase. Once the folder is settled, start both in one message:

[step: ground-code]
[step: prior-art]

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
