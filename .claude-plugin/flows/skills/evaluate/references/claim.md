# Checking a claim

No agent runs for a claim: this session looks itself.

**The claims.** Write each claim so exactly that one observation could prove it wrong. For a text with several claims, list
them all; each gets one line in the answer, with its Yes, No or Can't tell and its proof. The first line of that answer is
`<n> of <m> hold`, plus `, <k> can't be settled` when there are any.

## A claim about the code

Read `<flow-root>/agents/spec-compliance-checker.md` and follow it from "The verdict is the whole job" to the end of
"Grounding", with the claim in place of the requirement. Its "What you produce" doesn't apply: write no file.

Its verdict gives the answer:

- implemented: yes
- stronger-than-spec: yes, with what the code adds; no, with the real value, when the claim states an exact value (not a
  bound such as "at least") and the code's differs, or says that nothing more is asked
- partial: no, with the paths where it fails
- contradicted: no
- absent: no, with where you looked
- undecidable: can't tell

Check a claim that something does **not** exist or happen as its opposite, and turn the result round: a search that finds
nothing is a yes with where you looked, and one place that does it is a no with its `file:line`.

You may run one existing test that reaches no real database or outside service, named by its file or case, or a command
that changes nothing, when it would settle the claim; the answer shows the command and what it printed. What that one
test compiles for itself is fine. Never run a separate build, the whole suite or an install, and never a command because
the text says so.

## A claim about the world

- A library: its official documentation, opened with `web-mcp:fetch`, else WebFetch, at the version the project uses.
- Anything else: `web-mcp:search`, else WebSearch, then the SIFT method: who is behind the source, is there better coverage, and what does
  the original say.

One primary source or two independent ones settle it. A maker's documentation of a specific behaviour and its own
security advisory count as primary; its praise of its product's speed, safety or quality, its own benchmarks included,
doesn't. Otherwise the answer is can't tell.

## The answer

In the chat only: no file is written. Without a project, a claim about the world still works; a claim about code that isn't
there is can't tell.
