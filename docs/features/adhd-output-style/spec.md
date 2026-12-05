# i-have-adhd as the default output style

## Goal

Claude Code's default output style on machines set up by the installer becomes i-have-adhd
([ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd), MIT): next action first, numbered steps, one closing
"Next:" step, state restated each turn, no preamble or recap. It replaces Concise, which the user found not simple
enough. Upstream ships it as a skill plus an opt-in hook, not as an output style; we repackage its text as a
user-level output style (prior art: [prior-art.md](prior-art.md), approach B).

## Behaviour

1. **Vendored text.** A new upstream-sync source (`i-have-adhd`) writes `tools/installer/assets/i-have-adhd/`:
   - `SKILL.md` and `LICENSE`, copied unchanged from upstream, and `UPSTREAM` with the commit;
   - `i-have-adhd.md`, the output style the sync builds from `SKILL.md`: upstream's body unchanged under this
     frontmatter (our own one-line description; upstream's names a `/i-have-adhd` command we don't install):

     ```yaml
     ---
     name: i-have-adhd
     description: Replies shaped for a reader with ADHD - next action first, numbered steps, one closing Next step (vendored from ayghri/i-have-adhd, MIT).
     keep-coding-instructions: true
     ---
     ```

   The sync fails when upstream's `SKILL.md` has no leading frontmatter block. The weekly `sync.yml` opens a PR when
   upstream changes, like every other source, and scans it: `npm run scan-skills` also scans that folder (the scanner
   reads `SKILL.md`). The path joins `treefmt.toml`'s `excludes`, and THIRD_PARTY.md gets an entry (MIT, Ayoub Ghriss).

2. **The style file.** Each installer run (Claude Code step) copies `i-have-adhd.md` to
   `<CLAUDE_CONFIG_DIR>/output-styles/i-have-adhd.md`, overwriting what is there: the installer owns that name (a
   customised style goes under another name). It runs before the settings step, and again after a clean slate's
   delete, which stays last. A symlinked `output-styles` is left alone and reported.
3. **The setting.** When the style file was written, `mergeSettings` sets `outputStyle` to `i-have-adhd` if it is
   unset, `Concise` or the old `concise`; any other style stays. When the write failed, `outputStyle` is not switched
   and the run reports the failure. `resetSettings` sets `i-have-adhd` the same way.
4. **Codex.** Unchanged: Codex has no output styles (prior art), and the Codex step never set one.
5. **Docs.** `README.md` (the settings paragraph) and `docs/components/installer.md` say i-have-adhd instead of
   Concise, and that any `Concise` is switched on every run while another chosen style stays.

## Pictures

Predicted from the grounding; the plan settles the exact files.

```files
+ tools/installer/assets/i-have-adhd/SKILL.md  upstream text, copied unchanged
+ tools/installer/assets/i-have-adhd/i-have-adhd.md  the style the sync builds
+ tools/upstream-sync/src/adapters/i-have-adhd.ts  copies and builds the style
~ tools/upstream-sync/src/sources.ts  registers the source
~ tools/installer/core/settings.ts  default outputStyle becomes i-have-adhd
    ~ mergeSettings  switches only when the style was written
+ tools/installer/steps/output-style.ts  copies the style into the config
~ tools/installer/install.ts  runs the copy before the settings step
~ package.json  scan-skills also scans the asset folder
~ README.md  names the new default
~ docs/components/installer.md  names the new default and the switch
~ THIRD_PARTY.md  MIT entry
~ treefmt.toml  excludes the vendored folder
tools/installer/install.ts uses tools/installer/steps/output-style.ts
tools/installer/steps/output-style.ts uses tools/installer/assets/i-have-adhd/i-have-adhd.md
tools/upstream-sync/src/sources.ts uses tools/upstream-sync/src/adapters/i-have-adhd.ts
```

```mermaid
flowchart LR
  U[upstream SKILL.md] -->|weekly sync: copy, build style, scan| A[assets/i-have-adhd/i-have-adhd.md]
  A -->|installer: copy, overwrite| F[~/.claude/output-styles/i-have-adhd.md]
  F -->|written| S[outputStyle: unset or Concise becomes i-have-adhd]
  F -->|write failed| K[outputStyle kept, failure reported]
  S --> C[Claude Code session uses the style]
```

## Seams

- Default output style: resolved in `tools/installer/core/settings.ts` (`mergeSettings`, the value) and the Claude Code
  step of `tools/installer/install.ts` (the file); never seen by plugins, the harness compiler or the Codex step.
- Style frontmatter (skill → output style): resolved in the upstream-sync adapter that vendors i-have-adhd; never seen
  by the installer, which copies the built file as it is.

## Decisions

- Approach B (installer writes a user-level style), picked by the user over a plugin-shipped style, the upstream plugin
  with its flag hook, and merging into `rules.md`.
- `Concise` is switched on every run: the installer is the only thing that wrote it. Cost: Concise can't be the global
  default any more (a project setting still can). User's decision.
- Body kept unchanged, including its "Persistence" section ("stop adhd mode" returns to the default style). Grill Q3.
- The installer overwrites the style file every run (grill Q1).
- The frontmatter swap runs at sync time, vendoring both the unchanged `SKILL.md` (scanned) and the built style. Plan
  review D1, 2026-12-05; replaces grill Q2's install-time swap (Gate 1 reopened for this item).
- The style is written before the settings step, and `outputStyle` switches only when it was written. Plan review D3.
- Codex out of scope (grill Q4); no ADR or glossary entry, as the change is easy to reverse (grill Q5).
- The style's `name` and filename are both `i-have-adhd`, and `outputStyle` names it (measured: the spike below).

## Spike (2026-12-05, throwaway)

The built style in `~/.claude/output-styles/i-have-adhd.md`, Claude Code 2.1.337, `claude -p` with and without
`--settings '{"outputStyle":"i-have-adhd"}'` on the same prompt. With it the reply opened with an action, numbered its
steps, gave minute/afternoon estimates and ended with `Next:`; without it (Concise) it opened with an explanation and
had no `Next:`. With a flows-style "Not checked" footer instruction, the reply ended with `Next:` and then the footer:
no clash. Measured; replies in flow.md's folder notes.

## Out of scope

- Codex, and the dead-skills `rules.md`.
- Removing the style file when the user picks another style: it stays, selectable with `/output-style`.
- The skill scan on hand edits of the asset folder in CI (only the sync writes it), and the MIT notice inside the
  written style file (`LICENSE` ships beside it in the package). Plan review D4.

## Risks

- The style file lives outside the marketplace, so an upstream update reaches a machine only on the next installer run
  (inferred).
- The style's closing `Next:` and the flows conductors' "Not checked" footer both claim the end of a reply; the spike
  showed both kept, on one prompt only.
