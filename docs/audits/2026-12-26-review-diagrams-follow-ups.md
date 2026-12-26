# Review: branch diagrams-follow-ups

branch: diagrams-follow-ups ← 79cf1918, reviewed at 72a5b23a, 25 files, +1394 −231, 12 commits + the uncommitted run
folder. Started by the design-feature run in `docs/features/diagrams-follow-ups/`; its spec and plan are the intent.

Lenses: correctness (built-in review), correctness extras, lean and spec, security, risk, tests, docs, naming (domain,
pattern, meaning).

## Findings

Short paths: `bpmn/` and `pages/` are in `plugins/shared/diagrams/skills/`, `gate-page.mjs`, `check.mjs` and `render.mjs` in
`pages/scripts/`, `convert.mjs` and `arrows.mjs` in `bpmn/scripts/`, `browser.mjs` in `plugins/shared/diagrams/scripts/`. "Survives"
means: with that change made in a copy, every test that reaches the code still passes.

| #   | severity | where                                                | finding                                                                                                                                            | evidence                                                                                                                                                                                                                                                            | fix (recommended)                                                                                                                                                                                | bucket           |
| --- | -------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1   | med      | `plugins/flows/scripts/glance.mjs:88` (and its copy) | A code block is closed by a deeper-indented fence inside it, so its real end opens a new block and the tasks after it vanish without an error.     | confirmed. A ` ```markdown ` block that holds a list item with a 4-space-indented ` ```js ` block, then Task 2: the base prints `Plan: P · 2 tasks`, the branch `Plan: P · 1 tasks`, exit 0. New with the branch; the plan doesn't rule on a closing line's indent. | Remember the opening line's indent and take a closing line only up to 3 spaces deeper; copy the file over; test it under a list item and at column 0. Tried: the glance and diagrams tests pass. | fix before merge |
| 2   | low      | `convert.mjs:62`                                     | An organisation under a wrong key isn't seen as holding steps when it has a name, so its steps are called missing (R4).                            | confirmed. `"pool":{"name":"Bank","steps":{"pay":"user: Pay"}}` with the message `ask > pay` adds `"ask > pay": no such step "pay".` The base names only the unknown key.                                                                                           | Let `holdsSteps` return true when any value is an object: `values.some(isObject) \|\| (texts.length > 0 && texts.every(…))`. Tried, tests pass.                                                  | fix before merge |
| 3   | low      | `convert.mjs:131`                                    | A pool with a valid `arrows` list and a second list under a misspelled key gets false complaints about the steps of the second list (R4).          | confirmed. `"arrows":["a > b"],"arrow":["b > c > d"]` gives four false lines beside the true one. The base gives only the true one. Step 3 of plan Task 7 spoke only of pools without `arrows`.                                                                     | Set `arrowsRead` to false also when a misplaced value of a pool with `arrows` holds a `>`; leave `besidePools` out of that case. Tried, tests pass.                                              | fix before merge |
| 4   | low      | `convert.mjs:232`                                    | An arrow between two steps of organisation B, written in A's list, still brings "leads nowhere" and "nothing leads to it" for B's steps (R4, D13). | confirmed. `b1 > b2` in A's `arrows` gives the two right lines plus `b1: leads nowhere and is not an end.` and `b2: nothing leads to it.` The base says the same, but D13 is not met.                                                                               | Mark the arrows of the pools that own the steps in `outside` as unread too. Tried, tests pass.                                                                                                   | fix before merge |
| 5   | med      | `gate-page.mjs:362` (also 367, 387, 445)             | `begun` reads as the tasks that have begun but holds file paths.                                                                                   | confirmed. `const begun = startedPaths(…)`, `begun.has(path)`; spec.md:48 has "tasks that are built or begun", and `started` beside it holds task ids. In the loop over tasks, `begun.has(t.id)` looks right and is always false.                                   | Rename to `begunPaths`.                                                                                                                                                                          | fix before merge |
| 6   | low      | `pages/references/gate-page.md:25`                   | The list "A problem is any of these" lacks an unknown `--started` task, and "Fix the document" is wrong advice for it.                             | confirmed. `--started 9z` prints `plan.md: --started names Task 9z, which the plan doesn't have`, exit 1.                                                                                                                                                           | Add a bullet: a `--started` task the plan doesn't have: correct the argument, not the document.                                                                                                  | worth doing      |
| 7   | low      | `docs/components/diagrams.md:81`                     | The doc promises one of six places for every event with a note; an event on the edge of a step doesn't get one.                                    | confirmed. `arrows.mjs:87` skips it (`step.host`); spec.md:31 leaves it out on purpose.                                                                                                                                                                             | "The name of an event with a note, unless it sits on a step, takes …"; the same in the comment at `arrows.mjs:83`.                                                                               | worth doing      |
| 8   | low      | `browser.mjs:108`                                    | With two failed browsers and no time left, the message names the second one; the docs promise the first one's reason.                              | confirmed. Fakes with exit codes 3 and 4: `chrome-2 … exit code 4`. Line 134 uses `reasons[0]`, this one `reasons.at(-1)`. There before the branch.                                                                                                                 | `reasons[0]`, and two failing fakes in the test. Tried, tests pass.                                                                                                                              | worth doing      |
| 9   | low      | `gate-page.mjs:399`                                  | No test holds that a moved file of a started task is accepted (R3).                                                                                | confirmed. `new Set()` for `begun` survives.                                                                                                                                                                                                                        | A `>` line with its Delete and Create in the test's started task.                                                                                                                                | worth doing      |
| 10  | low      | `gate-page.mjs:367`                                  | No test holds that a started task's path outside the repository is still refused.                                                                  | confirmed. The `begun` check moved above the path check survives.                                                                                                                                                                                                   | One assertion with `../x` in a started task.                                                                                                                                                     | worth doing      |
| 11  | low      | `gate-page.mjs:1256`                                 | No test holds that `--started 1 2` (a space for the comma) is refused.                                                                             | confirmed. `more.length` taken out survives; the 2 is then ignored without a word.                                                                                                                                                                                  | Add `['--started', '1', '2']` to the refused list.                                                                                                                                               | worth doing      |
| 12  | low      | `gate-page.mjs:37`, `check.mjs:55`, `glance.mjs:110` | No test holds that a `## ` or `<!--` line in a code block is only text.                                                                            | confirmed. Each of the three checks taken out survives.                                                                                                                                                                                                             | One block with `## x` and `<!--` … `-->` in the existing tests of nested blocks.                                                                                                                 | worth doing      |
| 13  | low      | `convert.mjs:118, 165, 209, 240, 249, 265`           | Seven guards against false complaints are held by no test.                                                                                         | confirmed. All seven survive; without them a doubled `steps` gives two false "no such step" lines, a pool with `steps` and `lanes` four.                                                                                                                            | About six rows in the `ONE_GO` table.                                                                                                                                                            | worth doing      |
| 14  | low      | `tools/harness-compiler/src/libraries.ts:42`         | No test holds that the licence entry of `moddle-xml` doesn't count for `moddle`; both ship.                                                        | confirmed. The space after the name taken out survives.                                                                                                                                                                                                             | One assertion with an entry whose name only starts like the package's.                                                                                                                           | worth doing      |
| 15  | low      | `render.mjs:557`                                     | `PAGE_POLICY` doesn't say which page: `POLICY`, four lines up, is also a page's, the one the browser draws in.                                     | confirmed. Both go into a page's head; only the comments tell them apart.                                                                                                                                                                                           | `USER_PAGE_POLICY`.                                                                                                                                                                              | worth doing      |
| 16  | low      | `convert.mjs:42-51`                                  | `repeatedKeys` counts list positions that nothing reads.                                                                                           | confirmed. Without `inner.at++` and the `,` token all convert and draw tests pass.                                                                                                                                                                                  | Delete both.                                                                                                                                                                                     | worth doing      |
| 17  | low      | `browser.mjs:121`                                    | `&& !flooded` changes nothing.                                                                                                                     | confirmed. `flooded` is checked before `stuck`.                                                                                                                                                                                                                     | Delete it; its comment goes to line 132.                                                                                                                                                         | worth doing      |
| 18  | low      | `arrows.mjs:95, 118`                                 | `kind === 'event' &&` and `(hasAbove && hasBelow) \|\|` change nothing.                                                                            | confirmed. None of 2,499 random drawings changes without them.                                                                                                                                                                                                      | Delete both.                                                                                                                                                                                     | worth doing      |
| 19  | low      | `arrows.mjs:26`                                      | Half of the check for slanted dotted lines is held by no test.                                                                                     | confirmed. Without it 4 of 2,499 random drawings change.                                                                                                                                                                                                            | One mirrored case, or leave it.                                                                                                                                                                  | worth doing      |

Dropped without a concrete case: 8 candidates and parts of 3 more.

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19

- Fixed 2026-12-26: 1
- Fixed 2026-12-26: 2
- Fixed 2026-12-26: 3
- Fixed 2026-12-26: 4
- Fixed 2026-12-26: 5
- Fixed 2026-12-26: 6
- Fixed 2026-12-26: 7
- Fixed 2026-12-26: 8
- Fixed 2026-12-26: 9
- Fixed 2026-12-26: 10
- Fixed 2026-12-26: 11
- Fixed 2026-12-26: 12
- Fixed 2026-12-26: 13
- Fixed 2026-12-26: 14
- Fixed 2026-12-26: 15
- Fixed 2026-12-26: 16
- Fixed 2026-12-26: 17
- Fixed 2026-12-26: 18
- Fixed 2026-12-26: 19

- Settled: steps under an unknown key with one misspelled kind among them bring a false "no such step" —
  `docs/features/diagrams-follow-ups/flow.md` (Parking lot)
- Settled: a message from above goes round an event without a note when another comes from below —
  `docs/features/diagrams-follow-ups/flow.md`, `spec.md:88` (events without a note stay as they are; so before the branch)
- Settled: the gate page takes a `# ` line in a comment or code block as the spec's title —
  `docs/features/diagrams-follow-ups/flow.md` (Parking lot)
- Settled: the name of an event with a note can lie across an organisation's border or title band —
  `docs/features/diagrams-follow-ups/flow.md` (Parking lot)
- Settled: the test cases "a note on an end" and "a note on a timer" catch nothing of their own —
  `docs/features/diagrams-follow-ups/plan.md` (planned as guards)
- Settled: the test of a browser that prints too much takes about 6 seconds and 800 MB —
  `docs/features/diagrams-follow-ups/plan.md` (the time; the memory was not written down)

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- No lens was skipped. `interrogate` didn't run in the build.
- Phase 2 (checks): run by the calling flow at 72a5b23a, all green (`npm test`, `npm run typecheck`, `npm run scan-skills`).
- Not checked: Windows, macOS, Firefox and Safari; a full build with a changed library; a real approval of a plan during its
  build by an agent; a host that adds scripts or fonts of its own to a finished page, which the new policy would block.
- Claims the docs lens didn't check against the code, all in `docs/components/diagrams.md`:
  - "so that every message ends at the event's edge" (line 83)
  - on Windows a picture's address can name another computer (line 119)
  - Chromium writes D-Bus lines when it works, too (line 54)

## Run verdict
