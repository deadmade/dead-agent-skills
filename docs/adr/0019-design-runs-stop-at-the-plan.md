# Design runs stop at the approved plan; gates are decided in chat

/build-feature took a run from request to merged code, and its Gate 1 approved a spec before anyone knew the wiring.
In the research run's count (`docs/features/conductor-rework/research.md`), Gate 1 reopened in 21 of 44 runs, and 19
of 22 reasons named the plan review. The user's account: the agent pushed to build before either of them understood
the problem and the wiring.

So the conductor is renamed /design-feature and stops at Gate 2. Agents draw the wiring map into plan.md's Design
section before brainstorming asks anything; Gate 1 approves the spec (what users get) and the Design section (how)
together; Gate 2 approves the tasks. The run then shows `phase: execute`, a hand-off phase that /implement owns, and
/implement builds it. Runs keep `flow: feature`, so every older run still resumes.

Each gate shows a read-only gate page built from spec.md and plan.md, and every decision on it, including the verdict,
is asked in chat. The page holds no controls, because nothing the reader writes on a local page reaches the agent.

## Considered options

- **Keep one conductor from request to merge.** Rejected: the reopen count above.
- **A new parked phase key, or `phase: done` at Gate 2.** Rejected: `done` hides the run from /implement, /review-code's
  intent lookup and /tidy; a new key teaches four conductors and the template a state nobody runs.
- **Answers and comments on the gate page, copied back as one reply** (visual-explainer's design). Rejected: the user
  asked for the decisions in chat; a pasted reply is a second channel the agent must trust as data.
- **visual-explainer's renderer or its `flow.mjs` for the page.** Rejected: its renderer writes a second copy the
  agent authors, and `flow.mjs` draws fixed 140-wide boxes with one-elbow arrows, which can't draw the design the user
  locked. Our renderer derives the page from the documents, so it can't drift.

## Consequences

- /design-feature and /implement are always two starts; a small feature costs one more command.
- /design-feature lists `execute` on its phases line without an Execute phase; the state rule has to allow a hand-off
  phase.
- Only /design-feature's gates use the gate page. /implement, /refactor and /upgrade keep the diagrams page, which
  loads from a CDN and starts node processes.
- The gate page drops the diagrams page's tree-sitter symbol check and Mermaid check; its path checks run in-process.
