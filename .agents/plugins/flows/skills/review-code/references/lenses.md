# Lenses

One agent per lens that runs, each a fresh agent on the model named, unless the brief names a skill
or agent that runs itself. Every brief ends with the shared tail below, the naming lenses' with naming.md's Naming tail;
in a combined agent each tail holds only for its own briefs.

| Lens           | Runs when                                                                                                                    | Model               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| correctness    | always                                                                                                                       | sonnet  |
| lean           | always                                                                                                                       | opus |
| tests          | source or tests changed                                                                                                      | sonnet  |
| docs           | a doc, an instruction file, a manifest description, or a documented command, path or flag changed                            | sonnet  |
| security       | the diff touches input parsing, auth, the network, files, processes, secrets or dependencies                                 | opus |
| risk           | migrations, a public interface, a wire format, config or a hot path                                                          | opus |
| naming-domain  | the diff adds or renames names (as naming-pattern; prose alone adds none), and the repo has a glossary or the run has a spec | sonnet  |
| naming-pattern | the diff adds or renames names (source, tests, files, config keys, flags)                                                    | sonnet  |
| naming-meaning | the diff adds or renames names in source or tests                                                                            | sonnet  |

**The host's review wording:**

For security review use `security-review` when available; otherwise ask the reviewer to check the scoped diff for
exploitable vulnerabilities, grounding each finding in a concrete input and code path.
For instruction-file review read `<packs>/anthropic-picks/skills/claude-md-improver/SKILL.md` and run its first three
phases (discovery, assessment, report) on the CLAUDE.md and AGENTS.md files the scoped changes touch or make untrue,
leading with what the changes made untrue. Its updates are proposals only: apply nothing until the findings gate.

For `/review-code`'s correctness lens under `branch`, use the built-in `code-review` skill when it is available and
you can start agents. First run `node "<flow-root>/scripts/snapshot.mjs"` in the tree under review: it saves that
tree, uncommitted and new files included, and prints an id. Then call the skill yourself through Skill, beside the lens
agents you start, as `high <merge-base>..<id>` (never `--comment` or `--fix`; never `max` or `ultra` unless the user
asked). It runs forked, takes its diff from that id and returns findings with a file, a line and a failure scenario
each; those are the lens's candidates, except that one on a file Phase 1 skips names its upstream or sync transform,
or is dropped. When the call returns only an agent's name, wait for its findings before Phase 4. The lens brief's
extra checks go to one `general-purpose` agent on the same diff; for a small diff they stay in the combined agent. In
every other case (`all`, `pr`, no built-in, no agents, the snapshot or the call fails, or neither findings nor a plain
"no findings" come back), the lens takes its neutral default brief.

**Small diff** (at most 3 files and about 50 changed lines): agents cost more than they find. One fresh agent on
opus runs every lens that applies, one brief after another, and the report's Lenses line says
`combined`. Where the built-in correctness review of the host's review wording above runs, it runs on its
own, outside the combined agent.

**An agent that a flow started and that can't start agents** runs the briefs of every lens that applies itself, one
after another, also for a larger diff; where a brief names an agent, it follows that agent's file in
`<flow-root>/agents/`. The Lenses line says `combined`. It doesn't verify its own candidates: Phase 4 is skipped, they
go into the audit file marked `not verified`, together with what `interrogate` found, and it returns
`combined, not verified`.

## Briefs

**correctness.** The built-in code review of the host's review wording above, when its conditions hold. Otherwise the
agent follows `<packs>/ponytail/skills/ponytail-review/SKILL.md` sections 1 to 3 with only the **Bug**, **Risk** and
**Scale** items of section 2, and the report's Lenses line says the neutral brief ran, and why. Either way, add:

- swallowed errors and fallbacks that hide a failure (a catch that logs and goes on, a default returned on error, a
  retry that never gives up);
- a finding needs a caller the code supports that reaches it; a helper that fails on input nothing passes it isn't a
  bug;
- nothing reproduced isn't a clean result: say which paths were not exercised;
- a rule in the repo's AGENTS.md or CLAUDE.md that the diff breaks (quote the rule).

**lean.** `<packs>/ponytail/skills/ponytail-review/SKILL.md`, its section 2 **Lean** item only, and its section 3 rule
that a `shortcut:` comment naming its limit is a decision, not a finding (Decide lists it), plus:

- when a plan exists, each task's `**Adds:**` against the diff: new files, types, exported functions, flags, config
  keys or dependencies no `Adds:` names;
- the spec, when there is one: requirements missing or wrong, and code the spec didn't ask for.

**tests.** Agent `flows:pr-test-analyzer` on the diff and its tests, plus the tests rule (one test per behaviour,
through the plan's **Test seams**): missing tests for risky new logic, and excessive ones (tests of private helpers, of
the framework, near-duplicates, tests through a seam the plan's **Test seams** doesn't list); a delete candidate is a
finding too. The agent reads the body of every test that reaches the changed code, never judging from test names or
the seams list. A missing-test finding names the mutation that survives: "change X at `file:line` and every test still
passes", with the tests it read; no surviving mutation, no finding. When the changed source files are more than one
agent can read in full with their tests (more than about 15), split the lens by area (a module or folder each), one
agent per area with that area's code and tests; under `all`, or past 5 areas, ask first with the agent count. Started
by a flow, don't ask: take at most five areas and list the rest as not checked.

**docs.** [docs.md](docs.md): the claims and mechanics checks on the docs in scope, plus the
instruction-file review of the host's review wording above, leading with statements the diff
made untrue. Prose findings only for docs the diff changed.

**security.** One agent following the security review of the host's review wording above, with the diff from Phase 1
in place of a branch diff a skill builds itself. Without the host's security skill, say so: the lens then takes the
fallback that wording gives.

**risk.** pstack `blast-radius` over the change (callers, data, wire formats, configs), plus:

- a migration: does it lock a busy table, can it be reversed, does a backfill run in batches, does old code still run
  against the new schema during a deploy;
- a public interface or wire format: what an existing caller or stored value now breaks;
- a hot path: work repeated per item or per request, unbounded growth.

**naming-domain, naming-pattern, naming-meaning.** Each follows [naming.md](../../../references/naming.md) for its one
kind; naming-domain also gets the glossary and the spec. Under `pr`, the glossary and the conventions are read from the
base, names are searched with `git grep` at the head sha (a name from the PR quoted as pr.md says), and naming-pattern
is skipped, and recorded, when the head couldn't be fetched.

### Shared tail

```
Review only from your lens. Each finding: file:line, what breaks and when (the input or situation that leads to the
wrong result), the fix (smallest that works; prefer deleting code), and how sure you are. No case, no finding. No
style taste, no praise, no summary. "No findings" is a valid answer.
```

## `all`

`all` runs the lenses on every tracked file (vendored skipped, as Phase 1 says), then the main session offers these
passes, each with a recommendation and its cost in agents, and runs only those the user says yes to. The naming lenses
don't run under `all`: with no change there are no new names to judge, and the Lenses line lists them as skipped.

There is no diff here: where their briefs name ponytail-review, correctness and lean follow
`<packs>/ponytail/skills/ponytail-audit/SKILL.md`, written for a whole repository. Correctness also takes its **Speed**
item, lean its section 3 rule for calling code unused. Both also return which files they didn't read, for the report's
"Not checked" line.

| Pass        | Follows                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------ |
| tests, deep | [tests-all.md](tests-all.md): mutation testing, property candidates, untested requirements |
| hardening   | [harden-all.md](harden-all.md): security domains, sharp edges, architecture                |
| every claim | [docs.md](docs.md) **Every claim**                                                         |
