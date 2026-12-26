---
flow: feature
phase: done
now: 'Done: PR handed over for diagrams-follow-ups.'
---

# Diagrams follow-ups: flow

## Request

/flows:design-feature diagrams-follow-ups: do the parked follow-ups of the diagrams plugin (the BPMN pictures, the spec,
plan and gate pages, the shared browser starter, the plan overview script, and the build step that copies the drawing
libraries). The user's own words for the whole batch were: "Hey, could we please tacke all the parking lot stuff we
havent done yet?" This run's part of it is the 19 items in [items.md](items.md): all of them, and nothing that is not in
it. The cut into this task and the plain wording of each item are the supervisor's; the file's **Source** lines name the
user's own parked lines.

Supervised: batch record factory/2026-12-24-audit-prompts-follow-ups.md in the git common directory

The worker may start subagents. It never pushes and never opens a pull request: both go to the supervisor. The branch
starts at `git merge-base origin/main HEAD`, which is also the final review's base.

## Artifacts

- Items: [items.md](items.md)
- Prior art: [prior-art.md](prior-art.md)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (design and tasks)
- ADRs: none (the page's policy is one line, easy to undo)
- Glossary: no new term

## Gates

- Gate 1, spec and Design section approved: 2026-12-24 Reopened 2026-12-24: names beside notes try six places, two more code-block readers and the page title are fixed, 2026-12-24 Reopened 2026-12-24: R1 and R9 name their exceptions, D7, the code-block seam and one wiring map line are corrected, 2026-12-24 Reopened 2026-12-24: R9 and D7 lose the message exception and name two rare ones for names, one Files line, 2026-12-25
- Gate 2, plan approved: 2026-12-25, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, /review-code's findings: 2026-12-26, by the supervisor (review-code/findings)
- Gate 4, decisions approved: 2026-12-26, by the supervisor (decide/decisions, decide/parking-lot)
- Gate 5, pull request approved: 2026-12-26, text by the user ("apply recomendations!": three sentences corrected first), closing
  commit by the supervisor (close/closing-commit)

## Skipped

- The Windows leg of the Node tests (`test (windows-latest)` in `.github/workflows/test.yml`): it applies to the tests this
  branch changes and can't run on this machine; the pull request's checks run it. Accepted 2026-12-26 (User: "Apply your
  recommended").

## Grounding

Read inline at 79cf1918 (no `how` or `why` agents: the items name the lines). _Measured_ means run on this machine, with
Node 24.22.3 and Chrome 159. No item turned out done.

- **Library copy** (`tools/harness-compiler/src/libraries.ts`): dg-1 to dg-3 as listed. Measured: only bpmn-auto-layout
  has no licence file today, and `licences.txt` has its entry; no listed package ships a file dg-3 would add.
- **Browser starter** (`scripts/browser.mjs`): dg-4, dg-5 and dg-11a as listed (inferred from reading).
- **Drawing a page** (`render.mjs`, `parse.mjs`): measured. dg-9: "The source image cannot be decoded", exit 1. dg-15: a
  `<form action="//host/f">` in a label survives; Mermaid already drops `formaction`. dg-13: `//host` survives in
  `themeCSS`, in `fontFamily`, in a label's `style` and in a label's SVG `mask` and `fill`. A `style` or `classDef` line
  with an unquoted `url(…)` doesn't parse. Chrome writes an escaped `u\72l(` in `themeCSS` out as `url(`.
- **A page policy** (measured on a page opened as a file): `img-src http: https: data:` blocks `//host` in `url()`, in an
  escaped `url()`, in `image-set("…")`, in a CSS variable, in `@import`, in `@font-face` and in SVG `mask` and `fill`.
  It also blocks a local picture. `'self'` or `file:` lets the local picture load and `//host` with it.
- **Checker and outlines** (`check.mjs`, `outline.mjs`): measured. hr-8b: one folder named `d.ts` loses every outline.
  hr-8a: a four-backtick block that holds one three-backtick line hides the next task, in glance too, so the three walks belong
  together.
- **glance** (`plugins/flows/scripts/glance.mjs`): sf-3 measured, "Plan: Plan", then "Plan: does files adds size".
- **Gate page** (`gate-page.mjs`): ft-2 inferred; a test pins the refusal for a first approval.
- **BPMN names** (`arrows.mjs`): hr-9b measured, and the item's wording is off. The parked line says the name sits "60 px
  to the right, under its arrow": below the arrow, not covered by it. In 250 random diagrams with a note on the start,
  2 had the name off to the side and 59 had the note below the event, with its dotted line through the name (13 of them
  with the note over the name). Both come from `moveNames`, which doesn't know the notes. A throwaway prototype placed
  all 250 right and left the 7 saved samples byte for byte the same.
- **BPMN checks** (`convert.mjs`) and the four test-only items (dg-6, dg-8, dg-16, tt-4): as listed. Node 24 has no
  switch that denies the network.

## Prior art

[prior-art.md](prior-art.md), source check: 26 confirmed / 6 not supported / 1 couldn't open.

- Addresses in drawings: lock Mermaid's settings (its own advisory's workaround), a page policy, or a filter over each
  drawing. No project was found that filters the CSS of Mermaid's drawings.
- A plan checked again after part of it is built: Thor compares contents, Terraform keeps a record, Plop and Hygen let the
  caller declare it.
- A browser that doesn't start: Puppeteer and chrome-launcher print the log's end; Puppeteer and Playwright also look for
  known phrases.

## Findings

Checks at 72a5b23a (2026-12-26), only this run's folder untracked:

- `nix develop -c npm test`: green (725 Node tests: 722 passed, 3 skipped, all three meant for Windows; 859 Rust tests
  passed, 1 skipped).
- `nix develop -c npm run typecheck`: green.
- `nix shell nixpkgs#pipx -c npm run scan-skills`: green, no high or critical finding.

Checks with the 19 fixes on top of 72a5b23a, uncommitted (2026-12-26), the same three commands: all green (737 Node tests:
734 passed, 3 skipped, meant for Windows; 859 Rust tests passed, 1 skipped; no high or critical finding).

Task 8, measured on its build with 20 sets of random drawings, before and after: 2,895 and 242 of 16,279 names of events
with a note meet something; 272 and 0 of 2,930 messages to such events end in the middle. Another generator, run
by the supervisor's readers, found 2 of 3,983 messages there.

The executor's final review (fresh, fable) at b9397d0f: ready to merge, three minors. Two are fixed in 72a5b23a, checked
by a fresh reviewer; the third is a ruling.

## Options

### What a finished page may load

Picked: a rule in the page that the browser enforces (User, 2026-12-24).

Offered: A, that rule (recommended: closes the most with the least code; costs pictures from the user's disk); B, clean
each drawing's styles in our script (keeps disk pictures, more code, an address form we miss stays open); C, lock
Mermaid's two style settings (smallest, leaves styles in labels open).

### A plan approved again during its build

Picked: the agent tells the page which tasks are built (User, 2026-12-24).

Offered: A, that (recommended); B, change only the instructions, so the plain document is shown (smallest).

### Five smaller calls

Picked: all five as offered (User, 2026-12-24): names beside notes for every event, the checker refuses a picture from an
address, too much output stops with the true reason, one unreadable file loses its own outline, all three code-block walks.

## Plan review

### Round 1, 2026-12-24

Four fresh reviewers: Correctness (opus), Fit (fable), Simpler and Naming (sonnet). No blocking finding, 17 in all; two are
the same finding from two angles.

1. Task 8, should-fix, measured: the rule for a name beside a note still leaves names on notes or their lines, and a name
   moved up can sit under a message arrow. A prototype that tries six places and takes the first clear one left 11
   collisions where today's code has 173 (300 crowded random diagrams, 767 names); the 7 samples stay the same.
2. Task 3, should-fix, measured: two more readers of code blocks have the same mistake (the approval page's search for its
   flow graph and file map, and the document page's opener), so an example in a longer block can replace the real graph.
3. Task 7, should-fix, measured: one mistyped step in an arrow line gives six false follow-up lines.
4. Page title of a plan without a title, should-fix or parking lot (the two reviewers differ), measured: the page's tab
   says `does  files  adds  size`.
5. Task 6, should-fix, read: the argument also covers begun tasks, so `--built` misleads; `--started` fits. Its wording
   must leave out tasks the plan no longer has.
6. Tasks 5 to 9, should-fix, read: the skill scan, a required check, runs only in Task 6.
7. Consider: the overview can land inside a comment that holds a heading (measured); Task 5 needn't wait for Task 4; the
   network guard is written twice; `noNetwork` returns an environment; Task 8's heading; a wrong README line in the
   wiring map; D1 gives no reason for leaving out the other approaches; the finished page is tried in no inline viewer
   (done since: it shows, `html_preview`).

The user decided on 2026-12-24: 1 six places, 2 fix both, 4 fix it, and every plan-only correction. Changed: spec R8 to R10;
Design: wiring map, Files, Seams, D1, D3, D7, D11, new D12 and D13; plan Tasks 3 and 5 to 9.

**Fix check 1** (fresh, opus): 8 of 9 PASS. FAIL on the message half of finding 1: a name beside the middle still closed
its side of the event, so a message was drawn into the event's middle. Edited: `addPins` closes a side only for a centred
name, and the six places also keep clear of other steps. Prototype on two sets of 300 drawings, today against the rule:
names 180 → 13 and 159 → 10, messages into a middle 74 → 20 and 44 → 8, samples unchanged. Its smaller gaps are in the
plan too, and spec R3 now says that begun tasks count.

**Fix check 2** (fresh, opus): all PASS. New, should-fix: a note below and a message from below also left the message
without a pin. Edited: "centred above" is left out there too. Prototype, today against the rule: names 180 → 13 and
159 → 10, messages into a middle 74 → 2 and 44 → 0; the existing BPMN tests pass on it.

**Fix check 3** (fresh, sonnet): PASS on the message from below.

**Before Gate 2, 2026-12-24.** The supervisor's check sent the plan back with seven points, and the user picked "fix first".
Each was checked against the plan and the code; all hold. Measured here:

- Five of Task 7's rows give the wanted list today; they are marked as guards.
- The probe of `'a broken browser'` was tried by hand on this machine in four runs; the old probe fails where the new one skips.
- A clock that stands still at 84 999 tells 85 seconds from any shorter limit.
- The leftover messages that ended inside an event were two kinds. Most belong to events without a note, which R9 leaves
  alone. At events with a note it was 1 of 596, in three sets of 300 drawings, against 85 today, and 5 of 1,350 with the reviewer's four further sets: messages from above and
  below beside a note on one side. The spec now names that case.
- Messages sent from an event with a note end at the edge today too; they are in as guards.
- Found on the way: a picture embedded in the text shows only its description, today as well, so R1 said too much.

Changed: spec R1 (third line) and R9; Design: one wiring map line, the code-block seam, D7; plan Tasks 2 and 5 to 9,
Global Constraints and Review Focus.

**Fix check 4** (fresh, opus): all seven PASS, nothing blocking. Edited from its findings: the limit on leftover messages was
too tight for a correct build, D7's figure is one arrow in about 270, the whole-branch checks moved into a section after
the last task, and four wordings in Tasks 6 and 8.

**Recheck before Gate 2, 2026-12-24.** Gate 1's changed lines are approved; the supervisor's recheck sent the plan back with
two points in Task 8, and the user picked "fix first". Both hold, measured:

- With "centred below" wrongly allowed, the message goes round and enters from above, and the planned test passed. The
  message cases now name the edge, and each of the three left-out rules, broken on a prototype, fails at least one case.
- My counts covered only events with a note, which the plan didn't say. Of all names, a correct build leaves 19 of 154 on
  one set, over a tenth. The limit is now a fifth, counted at events with a note: 9 of 144, 5 of 128 and 8 of 117.
- Found on the way: the layout library can draw an organisation on the other side than the file says, so the cases assert
  it. In 2 of 900 drawings an arrow crosses a name that had a clear place, because arrows are laid after the names.

Of the smaller points, taken: Task 6's test plan, a crowded case with places left out, Task 9's report, a wrong path of a
task that hasn't started, what `outline.mjs` catches, 80 000 instead of 84 000, the git identity and one commit at a time.
Not taken: R1's third line (a page with a box's own web picture is refused before it exists, so the line holds) and
pages/SKILL.md:108-109 (it stays true with a file's name in the reason). Spec and Design are unchanged.

**Fix check 5** (fresh, sonnet): PASS on all three parts. Edited from it: three wordings in Tasks 6 and 8.

**Second recheck before Gate 2, 2026-12-24.** The user chose: name the arrow that crosses a name in the spec ("name it"), and
solve the messages that still end inside an event ("All recommendations"). Measured on 20 sets of 300 random drawings:

- Solved, both the supervisor's case and the one R9 had named: 0 of 6,568 messages in the middle, against 940 today. A pin
  kept clear of the name was not enough (11 of 3,876 were left). Also needed: messages get their pins before the event's own
  arrows, a note on a message's side frees the other centred place on both sides, and names are placed twice.
- Names that meet something: 182 against 2,410, in three kinds. The kind is the check now, not a share, which depends on
  the generator.
- The crossing arrow: 12 of 15,760 names; today's drawing keeps 8 of them fully clear.
- The smaller points are all taken, pages/SKILL.md:108-109 too.

**Fix check 6** (fresh, opus) built Task 8 from the plan's words alone: all cases pass, each part fails its own test when
taken out, no message in the middle and no fourth kind in 7,500 further drawings. Edited from it: one ambiguous sentence
about the pins, the tolerance in the tests, Task 6's new test, and the second exception in R9. It also counted the event's own
arrows that end in the middle, see **Parking lot**.

**Gate 2, 2026-12-25.** The supervisor's check passed, with notes that are no conditions. Taken, all in tasks: exact steps for
two cases of Task 8, a test for the order of the places beside an event (tried on the prototype: each swap of two
neighbours fails one case), which new tests already pass today, a test for Task 6 at gate 1, its wiring map rows, and the
wording about the event's own arrows. Left as approved: spec R9 "none of the six" and D7 "the first of them". Both mean the
first place that isn't left out, as Task 8 says.

Not taken: a repository check that pins flow.md's `Task <N>:` form (outside the 19 items).

## Tasks

Baseline before Task 1: `nix develop -c npm test` passed (2026-12-25).

- Task 1: base 5d65492db517ff2737c3ee300580872e6f206f53, 1c42c701, files clean, review clean
- Task 2: base aed840efbaf95206bce77e00d8198f5b0c31b58b, b91cf95c, files clean, review clean
- Task 3: base dd3a2f4e5bcffb7fbf32dc3401702ec91662d8a2, 7324d2cb, files clean, review clean
- Task 4: base 44df15c2552520c24a73c466fcdd06cbf9babfbd, ca342a36, files clean, review clean
- Task 5: base af3e2f984b938e3f27b16451b2e16e0e9b54e60e, 8fffc530, files clean, review clean
- Task 6: base 3bbdae92b062c143adf2ab59574f0df44681bfef, c283592a, files clean, review clean
- Task 7: base 485578c37cd9d42b334366fbd0835919e3c3bc71, 698a3b92 and 5b5cbc3a, files clean, size 399 of ~170, review clean after one fix round
- Task 8: base 73120ecb0d4b8bcfc9e541c35f279c8d2c2a4876, 2bff3a6c and c778124c, files clean, size 402 of ~190, review clean after one follow-up
- Task 9: base e32ad954dd69fae6ff4841a59c5b46f42805823f, b9397d0f, files clean, review clean
- Fix 1 to Fix 19: base fc81d6f67e315fe0e3c5f0b649bbd3e4672c4570, c1c2f20a, files clean, check of the fixes clean

## Rulings

Each confirmed 2026-12-26, by the supervisor (decide/decisions).

- 2026-12-25, Task 1: the flow's builder brief is appended to each task's brief file, not pasted into each prompt — one
  source for builder and reviewer — nothing if wrong. Confirmed.
- 2026-12-25, Task 2: the third test holds line 105's reason, as the plan says — I broke that line and the test failed;
  the builder had broken another one — a test's reach only. Confirmed.
- 2026-12-25, Task 6: one medium skill-scan finding in the vendored test-authoring skill, in 2 of 4 runs of the same
  files, is left alone — not this run's file — a red scan check should it ever count as high. Confirmed.
- 2026-12-25, Task 7: size 399 of ~170 stands — about half are rows of the test table, and the review found nothing
  superfluous left — a larger diff to read. Confirmed.
- 2026-12-25, Task 7: parts in a wrong place (a department among the steps, arrows beside the organisations) count as
  unread, beyond step 3's words — the decision that only certain mistakes are listed (D4) — a certain mistake is
  listed one run later. Confirmed.
- 2026-12-26, Task 8: two test cases beyond the plan's, for dotted lines and other steps in the way — without them most
  of the check for a clear place was held by no test — 25 more test lines. Confirmed.
- 2026-12-26, Task 9: the skill scan's new medium finding on the `fetch(` in the network guard's own test gets no entry
  in `.github/skill-scanner.yaml` — the scan fails only on high, and other mediums have none — a red scan if it is ever
  raised. Confirmed.
- 2026-12-26, final review: one more commit takes its two small findings and Task 4's long comment lines — a few lines, and
  one closes R11's wording — nothing if wrong. Confirmed.
- 2026-12-26, final review: a path that a started task lists is skipped for the other tasks too, and stays so — the
  approved design says it and the docs describe it — a wrong claim about a shared file isn't caught at a reopened gate. Confirmed.
- 2026-12-26, Fix 1 to 19: one snapshot serves as the base of all, and the main session made them in one go — they share
  files — a files check for the whole, not for each finding. Confirmed.
- 2026-12-26, Fix 1: a tab counts as four spaces — so does Markdown at the margin — an oddly tabbed block reads differently. Confirmed.
- 2026-12-26, Fix 4: also a line that can't be followed frees the organisations of the steps it names — the same false
  lines came from it — a true line shows one run later. Confirmed.
- 2026-12-26, Task 8: size 402 of ~190 stands — 325 are tests, mostly the process files the plan gives — a larger diff. Confirmed.

## Parking lot

Each picked as a follow-up 2026-12-26, by the supervisor (decide/parking-lot).

- Names of events with a note lie across an organisation's or department's border or label band somewhat more often with
  Task 8 than today (the supervisor's readers: 112 against 91 of 509 on one build, 108 against 102 of 3,692 on another),
  mostly through the new places beside the event. R9 doesn't speak of borders. Pick: follow-up.
- An event's own arrow can end in its middle when notes cover its sides, today (34 of 10,554) and with Task 8 (29 of 10,554).
  Not one of the 19 items. Pick: follow-up.
- `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs`: `readSpec` still takes a `# ` line in a code block or
  comment as the spec's title; `documentTitle` would fix it in one line (Task 3). Pick: follow-up.
- `plugins/flows/scripts/glance.mjs`: an example overview in a code block of a plan that has none is overwritten instead
  of a new one being added (Task 3's review, measured; there before). Pick: follow-up.
- `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs`: an event with too few places for its arrows gets one drawn
  straight from middle to middle, across whatever is between; the same before Task 8 (Task 8's builder). Pick: follow-up.
- `plugins/shared/diagrams/skills/pages/scripts/check.mjs`: an error without any message while a file is outlined would cost all outlines
  (deferred minor, Task 4). Pick: follow-up.
- `plugins/shared/diagrams/skills/pages/scripts/parse.mjs`: `DATA:` in capitals counts as not embedded (deferred minor, Task 4). Pick: follow-up.
- `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs`: steps under an unknown key with one misspelled kind among them can bring a false
  "no such step", and a step written as only `{"kind": "user"}` can hide one (deferred minor, Task 7). Pick: follow-up.
- `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs`: with four messages into one event whose name is beside it, the arrowheads overlap
  at its edge (deferred minor, Task 8). Pick: follow-up.
- `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs`, from the check of the fixes, measured. New with fix 2: when a text
  that is no kind stands beside an object inside an unknown key or a step written as an object, the true "no such step",
  "nothing leads to it" and "leads nowhere" lines and the line about a note or colour are hidden until it is corrected;
  without that text they were hidden before the fix too. New with fix 4: a message written as an arrow hides the true
  "nothing leads to it" and "leads nowhere" lines of the other organisation until it is corrected; those of the
  organisation whose list holds the arrow were hidden before. Not new with the fixes: arrows without
  a `>` under a wrong key and a misspelled key that holds another organisation's arrows bring false lines, both new against
  `origin/main`; an arrow written under `messages` does so there too (measured 2026-12-26). Pick: follow-up.
- `plugins/flows/tests/glance.test.mjs`: no test holds fix 1's exact limit (3 spaces deeper closes a block, 4 doesn't) or that
  a tab counts as four spaces. Pick: follow-up.
- `plugins/shared/diagrams/skills/bpmn/tests/convert.test.mjs`: no test holds fix 3's `>` clause (with `!misplaced.length` in its
  place all tests pass) or `isStepId(path) ||` at `convert.mjs:168`. Pick: follow-up.

## Deviations

### A closing line of a code block may not be indented much deeper than the opening one

Status: decided 2026-12-26: yes, at most 3 spaces deeper (User: "Apply your recommended"); confirmed
2026-12-26, by the supervisor (decide/decisions)

What: finding 1. A block that holds a list item with an indented code block is closed by that inner block's line, and the
tasks after it vanish without an error. Today's released script finds them. Why the plan doesn't hold: Task 3 step 3 says
what closes a block and names no indent. Options: (recommended) a line closes a block only when it is indented at most 3
spaces deeper than the opening one, much as in Markdown; or leave it. A block opened at the margin and closed only by a line 4
or more spaces deeper would then run on.

Known limits, told to the user with the question: a block whose only closing line is 4 or more spaces deeper than its
opening one now hides the tasks after it, without an error; the released script and the branch read that shape. For a
block opened at the margin Markdown agrees with the new rule, for one opened 2 spaces deeper than a list item's text it doesn't.
None of the repository's 14 plans reads differently.

Corrected 2026-12-26: the question said that a block indented 4 spaces under `- [ ] step` that holds one indented 6 "stays
broken". It is new with this branch, as is a block at the margin that holds one of the same length indented 3: both hide the
tasks after them, and `origin/main` reads both (measured).

### An arrow under a misspelled key also counts beside a valid list of arrows

Status: decided 2026-12-26: yes, also beside `arrows` (User: "Apply your recommended"); confirmed
2026-12-26, by the supervisor (decide/decisions)

What: finding 3. A valid `arrows` list beside a second list under a misspelled key brings false "nothing leads to it" and
"leads nowhere" lines. Why the plan doesn't hold: Task 7 step 3 lets an unknown key count only in a pool without
`arrows`. Options: (recommended) it also counts beside `arrows` when it holds a `>`, so R4 holds; or leave it.

Known limits, told to the user with the question: when a misplaced text holds a `>` that is no arrow, the
organisation's true "nothing leads to it" and "leads nowhere" lines appear only once the first mistake is corrected.

Corrected 2026-12-26: the question said that a list beside `pools` "keeps its false lines". They are new with this branch:
`origin/main` prints only the unknown-key line (measured).

## Walkthrough

| goal                                | plan task | file:line                                                              | test                                                                                                                          |
| ----------------------------------- | --------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| G1: R1 what a page contacts         | 5         | `plugins/shared/diagrams/skills/pages/scripts/render.mjs:557`          | 'the finished page contacts no host and sends no form', 'every page carries its policy'                                       |
| G1: R2 a form sends nothing         | 5         | `plugins/shared/diagrams/skills/pages/scripts/render.mjs:557`          | 'the finished page contacts no host and sends no form'                                                                        |
| G2: R3 approval during the build    | 6         | `plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs:493`       | 'the files of a started task are not checked, at either gate' and the four after it                                           |
| G3: R4 every certain mistake        | 7         | `plugins/shared/diagrams/skills/bpmn/scripts/convert.mjs:68`           | 'every certain mistake in one go: …'                                                                                          |
| G3: R5 a picture from an address    | 4         | `plugins/shared/diagrams/skills/pages/scripts/check.mjs:231`           | 'fails a picture that is not embedded'                                                                                        |
| G3: R6 the browser's true reason    | 2         | `plugins/shared/diagrams/scripts/browser.mjs:47`                       | 'the reason is a fatal line, then an error, then any other', 'a browser that prints too much is named, and no other is tried' |
| G3: R11 the build names the package | 1         | `tools/harness-compiler/src/libraries.ts:46`                           | 'a package without a licence needs its entry in licences.txt, by name' and the two after it                                   |
| G4: R7 one unreadable file          | 4         | `plugins/shared/diagrams/skills/pages/scripts/check.mjs:264`           | 'a file that can’t be read costs only its own outline'                                                                        |
| G4: R8 nested code blocks           | 3         | `plugins/flows/scripts/glance.mjs:82`                                  | 'a longer fence that holds a shorter one …' (glance, check, gate page)                                                        |
| G4: R9 names beside notes           | 8         | `plugins/shared/diagrams/skills/bpmn/scripts/arrows.mjs:108`           | 'the name of an event with a note is clear …', the parts table, 'the places beside an event are tried in order'               |
| G4: R10 a plan without a title      | 3         | `plugins/flows/scripts/glance.mjs:129`                                 | 'a plan without a title keeps its name on a second run', 'a plan without a title is not named after its overview'             |
| G5: R12 the time limits             | 2, 5      | tests only                                                             | 'a browser that failed is the reason when no time is left for the next', 'no browser is started from second 85 on'            |
| G5: R13 the network guard           | 9         | `plugins/shared/diagrams/skills/pages/tests/fixtures/call-main.mjs:43` | 'the network guard notices a request', both 'needs no npm and writes no cache'                                                |
| G5: R14 the Windows probe           | 9         | tests only                                                             | 'a broken browser'                                                                                                            |
| G5: R15 120 steps drawn             | 9         | tests only                                                             | 'a very large process is drawn, with close-ups, and fewer of them than before'                                                |

## Review

Verdict: 5 to fix before merge, 14 worth doing (at 72a5b23a).
[Report](../../audits/2026-12-26-review-diagrams-follow-ups.md). Findings 1 to 4 rerun by the main session: all four hold.

- Gate 3, /review-code's findings: picks all 19, 2026-12-26, by the supervisor (review-code/findings); findings 1 and 3 by
  the user's yes to the two changed rules (**Deviations**).
- Fixed 2026-12-26: all 19. A fresh agent (opus) that wrote none of them checked each one by running it: 19 PASS.
  Several inputs lose a true line that 72a5b23a printed; each is a limit recorded in **Deviations** or **Parking lot**, as
  are the lines that stay false.
- The every-claim pass: no, by the supervisor (review-code/extra-passes).

Claims in `docs/components/diagrams.md` left unchecked: every message ends at the event's edge (line 84); on Windows a
picture's address can name another computer (line 120); Chromium writes D-Bus lines when it works, too (line 54).

## Learned

Nothing worth keeping: what cost time is held by a test, by `docs/components/diagrams.md` or by a line above.

## Run verdict

Worked as a whole: not checked: `test (windows-latest)` has not run, and it applies to the changed tests; clean: not
checked (no code fix failed its check; one round of fixes after each code review; no decision reopened at Decide). By
Decide's rules, 2026-12-26.
