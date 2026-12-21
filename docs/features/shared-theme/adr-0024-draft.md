# One theme file, with a generated copy beside each part that uses it

Every page and picture the marketplace shows people (flows' spec, plan and gate pages, BPMN pictures, http-runner's
login page) take their look from one **Theme**, `tools/theme/theme.json`. Each plugin is built and installed as its own
package (`tools/harness-compiler/src/emit/build.ts`), and the last attempt to share files between them was dropped
because nothing noticed a stale copy (ADR 0015); the Rust login page builds from its own crate, and Mermaid and bpmn-js
take hex colours only. So `scripts/theme-copies.mjs` writes a copy in each part's own format beside its code, and the
repository check fails when a copy is stale or a colour pair falls below its contrast ratio. The copies are generated
files: change the theme file and run the script, never a copy. The installer takes no copy: a terminal has no exact
colours, so it only uses the terminal's blue as its accent.

## Considered options

- **A hand-written CSS file as the source.** Rejected: Mermaid and bpmn-js can't read CSS, so they would need hex copies
  anyway, kept equal by hand.
- **No shared file, one test that the palettes match.** Rejected: every colour change edits three files in two
  languages, and the theme is nowhere in one piece.
- **The build copies one file into each plugin.** Rejected: the source tree's tests and the Rust crate don't see the
  built package, so a committed copy is needed anyway.
- **A token tool (Style Dictionary).** Rejected: a dependency and a build step for about forty values.

## Consequences

- Three generated files are committed; a reviewer sees a theme change in all of them.
- A new part that shows people a page gets its copy from the same script, held by the same check.
