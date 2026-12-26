# Hardening pass (`all`)

What makes the code fragile?

## Passes

The main session offers the pass with its number of agents: one hunter for each domain file it picked, one agent for
sharp edges and one for architecture. Every agent of this pass runs on {{model:strongest}}. The yes to this pass is the
approval the pack asks for: ask no second time.
<!-- overrides security-audit/skills/security-audit/SKILL.md: "Before launching agents, tell the user how many, the model, and the expected time, then wait for approval." -->

One message, in parallel, each given the scope:

- **Security domains:** cloudflare `security-audit`'s domain files, in its guidance mode only: none of its audits or
  reviews (unit, diff, six-phase), scripts, output folder or ledger. From
  `<packs>/security-audit/skills/security-audit/`, the main session reads, before the offer, each domain file's **When
  to use this file** and picks those whose boundary the scope has: a source fact (an MCP server, a release workflow, a
  D-Bus call), not a dependency name. None picked: no hunters, and the offer says so; the other two still run.
  - One fresh hunter per picked file, given the scope, the threat model with its rules (lenses.md, **The threat
    model**), and that file's **Core discipline**, attack-class sections, **Universal moves** and **Validation
    rules**, verbatim. It hunts that file's classes only (the security lens covers injection, access control, memory
    safety and crypto), reads source and runs no target code, and returns each candidate with its source trace from
    entry point to sink, the boundary it crosses, and the result. Where one of those sections asks for a reproduction
    or for `needs_validation`, return the candidate all the same and name the step you couldn't establish.
  - A candidate gets no checker of its own: all of them join the review's candidates, and Phase 4's verifier reads each
    one once. The pack's `needs_validation` isn't used.
    <!-- overrides security-audit/skills/security-audit/VALIDATION-AND-REPORTING.md: "`confirmed`: source-grounded vulnerabilities with complete local execution evidence" -->
    <!-- overrides security-audit/skills/security-audit/SKILL.md: "Guidance mode: For security questions, focused reviews, methodology, triage, or investigation of specific findings, use only the relevant parts of this skill:" -->
- **Sharp edges:** tob `sharp-edges` on the scope's public APIs, config schemas and defaults: what is easy to misuse.
- **Architecture:** step 1 (**Explore**) of mattpocock `improve-codebase-architecture`, by the agent itself, with the
  vocabulary of `<packs>/mattpocock-picks/skills/codebase-design/SKILL.md` and pstack `principle-boundary-discipline`
  as a lens: a concern carried through many modules instead of resolved at one boundary is a finding. Each candidate
  comes back as a finding with its files, the problem, the change it makes harder, and the solution. No page is
  written or opened, and nobody is asked; the grilling runs later, on a pick.
  <!-- overrides mattpocock-picks/skills/improve-codebase-architecture/SKILL.md: "Then spawn a sub-agent with a fresh context window to walk the codebase." -->
  <!-- overrides mattpocock-picks/skills/improve-codebase-architecture/SKILL.md: "Write a self-contained HTML file to the OS temp directory so nothing lands in the repo." -->
  <!-- overrides mattpocock-picks/skills/improve-codebase-architecture/SKILL.md: "After the file is written, ask the user: "Which of these would you like to explore?"" -->

## Report

Merged into the audit file's table with the lenses' findings. A security finding keeps the pack's scale (`critical` and
`informational` stay as written). One whose deciding fact lies outside the code, such as a deployment setting, is
`plausible` and names that fact.

## Fix (per pick)

A deletion shows the suite still passes. An architecture pick runs `improve-codebase-architecture`'s grilling on
it (mattpocock `grilling` and `domain-modeling`, read by path), which may turn it into a `/design-feature` or
`/implement` instead: offer that.
<!-- overrides mattpocock-picks/skills/improve-codebase-architecture/SKILL.md: "Once the user picks a candidate, call the Skill tool twice, for "grilling" and "domain-modeling"." -->

For everything else a pick follows [fix.md](fix.md): its **Files** list, what stops it as a deviation, and the fresh
agent that checks it.
