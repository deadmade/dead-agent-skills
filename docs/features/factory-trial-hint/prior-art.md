# Prior art: one-sentence first-run hint

Source check (2026-12-22, a fresh agent on another model): 29 sourced claims, 20 confirmed, 9 not supported, 0 couldn't
open. The 9 are corrected or dropped below. Trade-offs without a link are inferred.

Gaps: no first-run hints found for Aider, Codex CLI or Cursor (a search timed out), no UX-writing source on onboarding
hints, and no source on how first-run hints fail.

## Examples

1. **git status, as quoted in clig.dev.** Some state lines carry a next step in brackets:
   `(use "git add <file>..." to update what will be committed)`. [clig.dev, Output](https://clig.dev/#output)
2. **yubikey-agent, in the same section.** An instruction with its condition ("When the YubiKey blinks, touch it to
   authorize the login") and, on its own line, a flagged warning about losing the key.
   [clig.dev, Output](https://clig.dev/#output)
3. **`gh repo create`.** The confirm prompt states the outcome before the act:
   `This will create "%s" as a %s repository on %s. Continue?`.
   [create.go](https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/repo/create/create.go)
4. **Claude Code agent view, which runs several agents.** The dispatch step of the quick start states a limit in plain
   text: "Each session uses your subscription quota independently, so see Limitations before dispatching many at once."
   [agent view](https://code.claude.com/docs/en/agent-view)
5. **Claude Code worktrees.** A prerequisite with its reason: run `claude` there once and accept the trust dialog,
   otherwise it exits with an error. [worktrees](https://code.claude.com/docs/en/worktrees)

## Approaches

- **A. Next action:** "Do X now." Used by git status. Good: the reader can act at once; clig.dev backs it ("Suggest
  commands the user should run"). Costs: leaves out what comes after, unless the sentence adds it.
- **B. Expectation:** "This will do X." Used by the gh confirm prompt. Good: prepares the reader for a run of several
  steps. Costs: goes stale when the behaviour changes.
- **C. Limit or warning:** one fact about a cost or a loss. Used by yubikey-agent and by agent view's quota sentence.
  Good: prevents one known mistake. Costs: may put a newcomer off when the risk is small.
- **D. Prerequisite:** "Have X before the first run." Used by the trust dialog. Good: saves a failed start. Costs: a step
  before any value; pointless when nothing blocks the run.

## Wording

- Too little and too much text both confuse ([Saying (just) enough](https://clig.dev/#saying-just-enough)); clig.dev
  leans towards less ([Output](https://clig.dev/#output)).
- Second person, active voice, the condition before the instruction.
  [Google style, Highlights](https://developers.google.com/style/highlights)
- Say what the reader should accomplish rather than which control to use, when practical.
  [Google style, UI elements](https://developers.google.com/style/ui-elements)
- One sentence that carries an action, an expectation and a limit buries the one that matters (inferred).
