---
flow: fix
phase: done
now: "Done: pushed onto PR 207 (dependabot/npm_and_yarn/plugins/flows/skills/diagrams/diagrams-5ade408c52)."
---

# Mermaid 12.4.0 CDN pin: flow

## Request

/flows:fix https://github.com/deadmade/dead-agent-skills/pull/207

## Artifacts

- PR: https://github.com/deadmade/dead-agent-skills/pull/207 (Dependabot: mermaid 12.3.0 → 12.4.0 in
  `plugins/flows/skills/diagrams/package.json` and `package-lock.json`)
- Failing CI run: https://github.com/deadmade/dead-agent-skills/actions/runs/46853333879 (`test (ubuntu-latest)` and
  `test (windows-latest)`)
- Worktree: `.worktrees/mermaid-12-4-cdn-pin`, branch `mermaid-12-4-cdn-pin`, cut from the PR head `47c07a5a`

## Gates

- Gate 1, cause approved: 2026-12-03
- Gate 2, review-code: report approved: 2026-12-03 (picks 1, 2, 3)

## Skipped

- pstack `interrogate` (offered by /review-code, since execution ran natively): the user skipped it. Accepted 2026-12-03.
- Naming lenses: the diff adds or renames no names. Accepted 2026-12-03.
- Browser render and click-through of the page with 12.4.1: headless browsers don't work here; the id format and the cycle fix come from the dist source and `db.getData()`. Accepted 2026-12-03.
- Rust checks in `npm test`: NOT RUN, cargo not on PATH; the diff has no Rust. Accepted 2026-12-03.

## Grounding

- `plugins/flows/skills/diagrams/scripts/render.mjs:11-12`: "Bumped by hand: Dependabot cannot read these." and
  `MERMAID_URL = 'https://cdn.jsdelivr.net/npm/mermaid@12.3.0/dist/mermaid.esm.min.mjs'`. The page loads Mermaid from
  this URL (`render.mjs:383`); the checker parses with the npm install of `package.json`'s version.
- `plugins/flows/skills/diagrams/tests/render.test.mjs:521-526`: the test asserts the page's URL carries
  `package.json`'s mermaid version. It was added on purpose to catch this drift, by
  `405ed2b9` (#182) as Fix 1 for finding 1 of `docs/audits/2026-11-16-review-upgrade-2026-11-16.md`
  (`docs/audits/2026-11-08-review-remove-cockpit-light-pictures.md` finding 14 raised the same gap earlier and wasn't
  picked). AGENTS.md (Dependency updates) also
  lists the Mermaid CDN version as bumped by hand.
- `render.mjs:481-482`: `shortcut: Mermaid 12.3.0 ids a node's element ${diagramId}-flowchart-${id}-${counter}, an
internal format; recheck on a Mermaid bump.` `cardFor` (`render.mjs:483`) parses that id; its test is
  `render.test.mjs:352`, whose name says 12.3.0.
- Blast radius: `MERMAID_URL` is used only in `render.mjs`. Every other `12.3.0` in the repo is in
  `docs/features/change-map/` and a 2026-11-08 audit: historical records, left as they are.
- Upstream: the 12.4.0 release notes (in the PR body) list new layouts, a grid layout and patch fixes; none names the
  node element id. No upstream bug involved.

## Findings

Reproduction (measured, Node 26.14.0, PR head `47c07a5a`, after `npm ci`):

```
$ node --test plugins/flows/skills/diagrams/tests/render.test.mjs
✖ the page loads the Mermaid the checker parses with, and an exact marked
ℹ pass 29
ℹ fail 1
  AssertionError [ERR_ASSERTION]: page must load mermaid@12.4.0
```

The same single failure on both CI jobs (Linux and Windows); nothing else fails there.

**Cause** (verified): Dependabot bumped `package.json` to 12.4.0, but it can't read the CDN constant in `render.mjs:12`,
which stays at 12.3.0. The guard test does its job. The fix is the hand bump the comment asks for.

**The shortcut's recheck** (verified, from the published dists): `npm pack mermaid@12.3.0` and `mermaid@12.4.0`, then
every `domId` construction in `dist/chunks/mermaid.core/` compared: 51 unique lines in each, identical, including
`MERMAID_DOM_ID_PREFIX = "flowchart-"`, `domId: MERMAID_DOM_ID_PREFIX + id + "-" + this.vertexCounter` and
`` `${this.diagramId}-${vertex.domId}` ``. So the element id format `cardFor` reads is unchanged in 12.4.0. Not run in
a browser (headless browsers don't work on this machine).

## Options

### Fix

Picked: A, bump the pin by hand (render.mjs:12, the shortcut comment at render.mjs:481, the cardFor test name).

- **A. Bump the pin by hand (recommended).** `render.mjs:12` to `mermaid@12.4.0`, the shortcut comment at
  `render.mjs:481` to "Mermaid 12.4.0", and the `cardFor` test name at `render.test.mjs:352` to match. Touches only the
  page's Mermaid source. Regression test: the existing `render.test.mjs:521`, failing now. Files:
  `plugins/flows/skills/diagrams/scripts/render.mjs`, `plugins/flows/skills/diagrams/tests/render.test.mjs`. Why: it's
  what the code and AGENTS.md ask for, and the failing test is the prompt to recheck the id shortcut, which was done
  above.
- **B. Read the version from `package.json` at render time**, so Dependabot's bump reaches the page on its own. Same
  files plus a new read in `render.mjs`; the guard test becomes trivial. Not recommended: it removes the red test that
  makes someone recheck `cardFor`'s internal id format, so a future Mermaid change there would ship silently.

## Plan review

## Tasks

Task 1: base 47c07a5aaf67ef2ce9831254205c26a856f044a6 (HEAD; `git stash create` printed nothing), untracked at start: docs/features/mermaid-12-4-cdn-pin/flow.md; files clean.

Review fixes (picked at Gate 2; lines in the audit file): Fix 1 drops the version from the cardFor test name; Fix 2 corrects the guard test's provenance above; Fix 3 pins Mermaid 12.4.1 (package.json, package-lock.json, `render.mjs:12`, the shortcut comment at `render.mjs:481`), fixing a pre-existing hang on mutually nested subgraphs (upstream #8947). The run's slug and the Task 1 lines above still say 12.4.0: that was the state then.

- Regression test before the fix: `node --test plugins/flows/skills/diagrams/tests/render.test.mjs` → pass 29, fail 1, `page must load mermaid@12.4.0` (measured).
- After the fix: the same → pass 30, fail 0 (measured). `curl -sI` on the 12.4.0 CDN URL → HTTP/2 200.
- Full suite: `npm test` (Node 26.14.0) exit 0: repo passed, node pass 629 / fail 0 / skipped 4 (Windows-only), mods 15 pass, rust NOT RUN (cargo not on PATH; no Rust change).
- Fresh proof (one sonnet agent, scratch worktree of `git stash create` 77a91fa3, removed after): with the fix pass 30 / fail 0; before the fix (render.mjs reverse-patched to the base, byte-identical; dcg blocks `git checkout <ref> -- <path>`) pass 29 / fail 1, `AssertionError [ERR_ASSERTION]: page must load mermaid@12.4.0` at render.test.mjs:524, no crash (measured by the agent; worktree removal checked).

## Rulings

- 2026-12-03, Task 1: the `12.3.0` mentions in `docs/features/change-map/` and `docs/audits/2026-11-08-…` stay as they are — they record what was true then — if wrong, a reader takes them for the current pin. — confirmed
- 2026-12-03, Fix 3: no new test for the subgraph hang — it needs a browser render, which doesn't work here; the guard test covers the pin, and the fix check showed the parent cycle gone in 12.4.1 through `db.getData()` — if wrong, a Mermaid regression of #8947 ships unnoticed. — confirmed

## Parking lot

## Deviations

## Walkthrough

| goal                                                                 | plan task                   | file:line                                                                                  | test                                                                                                                          |
| -------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| The page loads the Mermaid the checker parses with (the fixed cause) | Task 1, then Fix 3 (12.4.1) | `plugins/flows/skills/diagrams/scripts/render.mjs:12`                                      | `render.test.mjs:521` (the page loads the Mermaid the checker parses with)                                                    |
| The `cardFor` id format still holds for the pinned Mermaid           | Task 1, Fix 3               | `render.mjs:481-486` (the shortcut comment, rechecked against the 12.4.0 and 12.4.1 dists) | `render.test.mjs:352` (only for an id built by hand; the runtime format was checked in the dist source, not run in a browser) |

## Review

Verdict: ready (combined lenses; 3 low worth-doing findings, 0 dropped). Audit: `docs/audits/2026-12-03-review-mermaid-12-4-cdn-pin.md`. Picks 1, 2, 3, all fixed and passed the fresh fix check. Full suite after the fixes: `npm test` exit 0 (node 629 pass / 0 fail / 4 skipped, Windows-only; mods 15 pass; rust NOT RUN, cargo not on PATH), on 47c07a5a plus the uncommitted fixes; the checker cache ran Mermaid 12.4.1.

## Learned

- docs/solutions: `docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md` (why a Dependabot Mermaid PR goes red, the hand bump, how to recheck `cardFor`'s id format).
- docs/components: one sentence in `docs/components/flows.md` (Diagrams) pointing to it.
- memory: `grep-is-ugrep-use-rg.md` (ugrep's range limit gave an empty, falsely "identical" diff during grounding).
- Parking lot: none.

## Run verdict

Worked as a whole: yes; clean: yes (2026-12-03).

Decisions: a (ruling, historical 12.3.0 mentions) confirmed; b (ruling, no hang test) confirmed; c (deviation, Fix 3 widened Files) confirmed; d (`shortcut:` at `render.mjs:481`, 12.4.1) confirmed. Parking lot: empty.
