# Dependabot's Mermaid bump fails CI with "page must load mermaid@X"

- **Seen:** 2026-12-03, PR #207 (Dependabot, mermaid 12.3.0 → 12.4.0 in `plugins/flows/skills/diagrams/`): both
  `test` jobs failed on `the page loads the Mermaid the checker parses with, and an exact marked`
  (`plugins/flows/skills/diagrams/tests/render.test.mjs:521`) with `AssertionError: page must load mermaid@12.4.0`.
- **Cause:** the checker parses with the npm install of `package.json`'s mermaid, but the page `render.mjs` writes loads
  Mermaid from `MERMAID_URL` (`plugins/flows/skills/diagrams/scripts/render.mjs:12`), a CDN constant that Dependabot
  can't read. The guard test is meant to fail, so every Mermaid bump needs a hand-written commit on the PR.
- **Fix:** set `MERMAID_URL` to the new version, then recheck the `shortcut:` above `cardFor` (`render.mjs:481`): the
  page maps a clicked overview node to its file by Mermaid's internal element id,
  `${diagramId}-flowchart-${id}-${counter}`. To recheck it, `npm pack mermaid@<old>` and `mermaid@<new>` into
  separate scratch folders, unpack both, and compare
  `rg -IoN '.{0,60}domId.{0,60}' package/dist/chunks/mermaid.core/ | rg -v '\\n' | sort -u` between them (identical
  from 12.3.0 through 12.4.1). Then bump the version the comment names. Check the release notes too: in this case they
  led to pinning 12.4.1 instead, which fixes a hang on subgraphs that contain each other (upstream #8947).
- **Spot it next time:** a red `test` job on a Dependabot PR under `plugins/flows/skills/diagrams/` is this, until
  shown otherwise.
