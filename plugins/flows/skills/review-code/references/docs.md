# Docs lens

Do the docs tell the truth about the code?

## Scope

The docs are READMEs, `docs/` (not `docs/audits/` or `docs/features/*/` working files), CLAUDE.md and CONTRIBUTING.md
files, the `description` fields of manifests (`package.json`, `plugin.json`, a marketplace, `Cargo.toml`), and CLI
help text and skill descriptions that document behaviour.

- **all:** every such doc, vendored ones skipped (Phase 1).
- **branch:** docs the diff changed, plus docs that name what the diff changed: grep them for each changed file path,
  exported symbol, command, flag, config key and env var. New public surface (a command, option, tool, setting, env var,
  or a path people use) with no doc naming it is itself a finding.

## Claims

Follow `<packs>/tob-picks/skills/spec-to-code-compliance/SKILL.md` with the docs as the specification and the scope's
code as the implementation. The lens checks each claim it can hold against the code itself, and starts no agents. The
claims it can't hold (under `all`, or in a long doc) it returns as a list, each with its quote and `file:line`, for the
**every claim** pass below. Per doc, every verdict but `implemented` is a finding; quote the doc and the code with
`file:line`:

- What the code does for users and no doc mentions (`stronger-than-spec`) is one too.
- `undecidable`: the doc is too vague to check; a finding against the doc.

## Every claim

The main session offers this pass, on the claims the lens returned (under `all`, on every scoped doc), and runs it only
on the user's yes. In a review the user started, that is after the lenses, and its findings join the candidates of Phase
4, whose agent writes no file for them. In a review a flow started, it is with the report: then one more fresh agent on
{{model:strongest}} does Phase 4 of `<flow-root>/skills/review-code/SKILL.md` for what the pass found. It writes no
file. It gets the findings, the diff command, the tree's path and every decision record of the run, and returns each
finding as confirmed, plausible, dropped or settled (with the decision's `file:line`), with its severity and whether it
is older than the change.

One fresh agent on {{model:strongest}} checks all the claims in one go; it starts no agents, runs nothing from the
project and writes no file, not in a copy either. What it says about code when it runs is read, not measured, and its
answer says so. It gets the docs, the tree, and the claims the lens returned; under `all` it lists them itself, each
with its quote and `file:line`. For each claim it follows `<flow-root>/agents/spec-compliance-checker.md` from "The
verdict is the whole job" to the end of "Grounding", and answers what it was asked:
<!-- overrides tob-picks/skills/spec-to-code-compliance/SKILL.md: "Run `/tob-picks:spec-compliance <path>`." -->
<!-- overrides tob-picks/skills/spec-to-code-compliance/SKILL.md: "For a single requirement, dispatch the `tob-picks:spec-compliance-checker` agent at it." -->

1. **Does the code do it?** Its findings are sorted as **Claims** says. After the claims it goes once through what the
   scope offers its users (commands, flags, config keys, env vars, exports) and lists what no doc names; the checker's
   "Judge this requirement only" holds for a claim, not for this step. In a split set only the first agent does it,
   over all the docs.
2. **Does a test check it?** Only when the user said yes to the deep tests pass; with a yes to that pass alone, this
   is the only question. It then also gets the test map. The answer names the test that would fail, or says that none
   would.

It returns one line per claim with the verdict and the line it read, then the findings. A claim it didn't get to is
listed as not checked, never as `implemented`.

One agent holds about 60 claims. Count them before the offer (under `all`, an estimate), split a larger set by doc,
and a long doc by its sections, one agent for each part. The offer names the number of agents; in a review that a flow
started, the verifier counts as one of them. Every prompt ends with: "Return every finding in full in your answer (the
structured result, when you are asked for one); a separate findings tool doesn't reach the reader." Without subagents
the pass is skipped.

## Mechanics

In the scoped docs, check what can be checked by running something:

- **Paths and links:** every repo path exists; every relative link and anchor resolves.
- **URLs:** fetch each with {{web-fetch}}; report errors, and redirects to a different page.
- **Commands:** the binary, script, subcommand and flag each exist (`--help`, the script's source, the manifest).
  Run a documented command only when it's read-only or the repo's own check; never one that installs, deletes,
  pushes or publishes.
- **Versions and names:** versions, plugin and package names, env vars and config keys match their source.
- **Plugin manifests:** the host's plugin validator on the plugin folder, when the host provides one.

Under `pr`, the local tree is not the PR's: paths, links, scripts and manifests are checked at the head sha
(`git show <head sha>:<path>`, `git ls-tree <head sha>`), no command from the PR runs, and without a fetched head the
checks that need its files are recorded as not checked. A URL the PR adds or changes is never fetched: it is recorded
as not checked.

## Prose

Docs the diff changed, read as a reader who wasn't in the conversation would read them. Findings only, severity low
unless the wording misleads.

## Severity and fixes

Severity by consequence per `<packs>/tob-picks/skills/spec-to-code-compliance/resources/DIVERGENCE_RUBRIC.md`; its
Critical is `high` here. A fix changes the doc to match the code. When the code looks like the bug (the doc describes
the intended behaviour), say so: that finding's options are fix the code or fix the doc, and the user picks. A vendored
doc's fix goes into its sync script's transform.
