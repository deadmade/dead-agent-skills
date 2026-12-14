---
flow: fix
phase: done
now: 'Done: PR handed over for flows-uses-catalog-formatting.'
---

# flows-uses.mjs catalog formatting: flow

## Request

/flows:fix on a screenshot of issues #235 and #234; the user chose both, one run each, #235 first.

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/235
- Branch `flows-uses-catalog-formatting`, worktree `.worktrees/flows-uses-catalog-formatting`, cut from origin/main 596e8230.

## Gates

- Gate 1, cause approved: 2026-12-14
- Gate 2, review-code: report: 2026-12-14

## Skipped

- pstack `interrogate`: offered and declined by the user, 2026-12-14. Accepted at Decide, 2026-12-14.
- Rust checks: cargo not on PATH; no Rust changed. Accepted at Decide, 2026-12-14.

## Grounding

- `scripts/flows-uses.mjs:205` `writeDeps` rewrites `plugins/flows/plugin.json` (:213) and `plugins/catalog.json`
  (:218) with `JSON.stringify(x, null, 2)`. Its only caller is the script's main block (:270); check-repo imports only
  the check functions (`scripts/check-repo.mjs:27`), so no check or test writes these files.
- The repo formats JSON with prettier through treefmt (`treefmt.toml:33`, print width 120), which keeps an array on one
  line when it fits. Prettier is not an npm dependency (`package.json` devDependencies: @types/node, jsdom, typescript).
- Other JSON writers (`tools/upstream-sync/src/system/context.ts:101` on `tools/installer/assets/tools.json`,
  harness-compiler's gitignored output) are unaffected: tools.json has no string arrays, and plain stringify reproduces
  it byte for byte (measured).
- `git log` on the script: no recent change to `writeDeps`; the bug is as old as the function.

## Findings

Reproduction (measured, node 26.14.0, clean tree at 596e8230):

    node scripts/flows-uses.mjs && git diff --stat
    plugins/catalog.json | 97 +++++++++++++++++++++++++++++++++++++++++-----------
    1 file changed, 77 insertions(+), 20 deletions(-)

Every inline array is split, e.g. `"resources": ["rules.md", "hooks/rules.mjs"],` becomes one element per line. No
value changes. `plugins/flows/plugin.json` comes out unchanged (it holds no string arrays).

Cause: `JSON.stringify(…, null, 2)` puts every array element on its own line, while prettier puts an array that fits
in 120 columns on one line. Evidence (measured): stringify, then rejoin each array of plain values onto one line as
`["a", "b"]`, gives byte-identical output for both `plugins/catalog.json` and `plugins/flows/plugin.json`.

Regression test (Phase 4, author runs, node 26.14.0): `node --test --test-name-pattern=writeDeps scripts/flows-uses.test.mjs`
failed before the fix (`AssertionError: plugins/catalog.json`, `"resources": [\n "rules.md",` against the inline
array) and passes after it. `node scripts/flows-uses.mjs` then leaves `git status` with no change to the catalog.

Full suite after the fix: `npm test` exit 0 at 596e8230 + working tree (repo passed, node passed; rust NOT RUN: cargo
not on PATH, no Rust touched). Prettier 3.9.10 `--check` on the changed files: clean.

## Options

### Fix

Picked: A, a prettier-shaped JSON writer in flows-uses.mjs for both files.

- **A (recommended).** In `scripts/flows-uses.mjs`, one small JSON writer for both files: `JSON.stringify(x, null, 2)`,
  then each array of strings, numbers or booleans rejoined on one line when the line stays within 120 columns
  (prettier's width). Touches only `writeDeps`. Files: `scripts/flows-uses.mjs`, `scripts/flows-uses.test.mjs`
  (regression test: `writeDeps` on a copy of the real catalog and plugin.json, with their current dependencies,
  leaves both byte for byte). Measured to reproduce today's files exactly.
- B. Replace only the flows entry's `"dependencies"` line in the catalog text. Smaller, but string surgery on JSON
  that breaks on any other layout; plugin.json would still need A or stay as is.
- C. Run prettier after writing (`npx prettier@3`). Needs the network or the nix shell; prettier isn't a dependency,
  and adding one for this is out of proportion.

## Plan review

## Tasks

Task 1: base 596e823096ff3d224894711a88e69f23f8dddc1d, untracked at start: docs/features/flows-uses-catalog-formatting/flow.md; files clean
Task 2: base 8444d054029053c365816c6c0eebc09b7c1dc484, untracked at start: the audit file, this flow.md, the solutions note; files clean. Added 2026-12-14, by the user picking "do now" on Decide decision a (the 120/121-column boundary test, from the audit Parking lot). The test replaces the wide-list test: 120 columns stays inline, 121 splits; the always-inline, `<= 125`, `< 120` and `<= 119` mutants each fail it, and prettier 3.9.10 `--check` accepts both outputs.

## Rulings

## Parking lot

- a. `scripts/flows-uses.test.mjs`: the exact 120/121-column boundary untested (from the audit file). Reopened 2026-12-14: do now; built as Task 2.

## Deviations

## Walkthrough

| goal                                                                   | plan task | file:line                                               | test                                                 |
| ---------------------------------------------------------------------- | --------- | ------------------------------------------------------- | ---------------------------------------------------- |
| #235: a rerun of `flows-uses.mjs` leaves prettier-formatted JSON as is | Task 1    | `scripts/flows-uses.mjs:204` (`toJson`), `:223`, `:228` | `scripts/flows-uses.test.mjs:174`                    |
| review 1: lists over 120 columns stay one per line                     | Fix 1     | `scripts/flows-uses.mjs:209`                            | `scripts/flows-uses.test.mjs:182` (boundary, Task 2) |

## Review

- Audit: [docs/audits/2026-12-14-review-flows-uses-catalog-formatting.md](../../audits/2026-12-14-review-flows-uses-catalog-formatting.md)
- Verdict: ready. Picks 1, 2 fixed 2026-12-14 (long-list test; one-line join), each fix check PASS.
- Latest full suite: `npm test` exit 0 at 596e8230 + working tree after Task 2 (repo passed, node passed, rust NOT RUN: cargo not on PATH, no Rust touched).

## Learned

- `docs/solutions/flows-uses-rewrites-catalog-json-with-every-array-split.md`: the root cause, the fix and the byte-for-byte test pattern.

## Run verdict

Worked as a whole: yes; clean: no (decision a was reopened at Decide and built as Task 2; rust not run, no Rust changed). By Decide's rules, 2026-12-14.
