# Conductor repairs Implementation Plan

<!-- glance -->

```
Plan: Conductor repairs · 6 tasks · ~2264 lines · 28 files
 1  [1 Remove agent-review]  [2 Unbreak the pstack sync]  [5 Second claim-vote round]
     [6 Record the /fix spike]
 2  [3 Rewrite and check skipp… ←2]
 3  [4 Run the pstack sync ←2,3]

#  does                                                          files  adds                            size
1  Deletes the agent-review plugin, its sync and every mention…  18     nothing new                     ~600
2  Makes the pstack sync's rewrite rules match current upstrea…  2      exports `rewrite` and `GUARD`…  ~110
3  After the rewrites, turns every known mention of a pstack s…  3      `export function danglingName…  ~130
4  Runs the repaired sync against current upstream and keeps i…  2      nothing new                     ~1400
5  Has /research-feature vote, once more before its report's g…  2      nothing new                     ~16
6  Keeps the attack-the-premise A/B result where the next pers…  1      nothing new                     ~8
```

<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove agent-review, make the pstack sync pass again with no dangling principle names, add a second claim-vote
round to /research-feature, and record the /fix spike's result.

**Architecture:** Six independent repairs. Installer and sync changes are TypeScript with node tests; the pstack pack
changes only through its sync adapter, then one real sync run; the claim vote and the /fix record are Markdown.

**Tech Stack:** TypeScript run directly by Node (erasable syntax, `.ts` imports), `node --test`, the harness compiler,
`tools/upstream-sync`.

**Spec:** [spec.md](spec.md) (approved at Gate 1, 2026-12-01; two items reopened and approved again after plan review
round 1). Run: [flow.md](flow.md).

## Global Constraints

- Bundle dependencies: resolved in `tools/installer/core/plugins.ts` (`bundleIds` and `optIns` read a missing
  `dependencies` as none); never seen by `tools/installer/install.ts`, the installer's tests or the compiler.
- Dangling pstack names: resolved in `tools/upstream-sync/src/adapters/pstack.ts` (one rewrite plus one check, both
  driven by its `SKIPPED` list); never seen by the vendored files, the flows steps or the conductors.
- Which evidence rows get a vote in round two: resolved in `plugins/flows/skills/research-feature/references/claim-vote.md`;
  never seen by research-feature's SKILL.md beyond one line that runs it.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Stack skill: none. The touched files are TypeScript, Markdown and JSON; `references/stack-packs.md` has no TypeScript
  or Node entry.
- Vendored pack files are never edited by hand: `plugins/flows/packs/pstack-picks/` changes only by running the sync
  (Task 4).
- `plugins/` stays agent-neutral; flows' steps, skills and references carry no Claude-only names (`harness-compiler lint`).
- Edits to `plugins/flows/skills/research-feature/` stay inside the lines Task 5 names; `plugins/flows/skills/fix/` is
  not touched (the design-feature run rewords both in parallel).
- No version bumps; no commits during the build (the run commits at the user's word, the sync output together with the
  adapter change). Commit and PR titles say what changed, not the slug; the PR body says "Closes #167".
- Node: run every `node`/`npm` command inside `nix develop`, or with
  `PATH=/nix/store/b71pp6v8i9v6cjv6d3qnhbsb29p73bcz-nodejs-24.22.3/bin:$PATH` (the session shell has no node). Run
  `npm ci` once first. One `npm test` or `npm run build:harnesses` at a time.

## Test seams

- `tools/installer/core/plugins.ts` (`bundleIds`, `optIns`, `retiredPlugins`) through `core/plugins.test.ts` and
  `core/options.test.ts`, which read the real built manifests as they are: catches a bundle still listing agent-review,
  a lost missing-list default (both files throw), a changed opt-in list and an installed agent-review not retired;
  misses the installer's screens.
- `tools/upstream-sync/src/adapters/pstack.ts` exports `rewrite`, `GUARD` and `danglingNames`, through a new
  `pstack.test.mjs`: catches a rule that no longer clears the eb55343 lines, a skipped name that survives in a known or
  a new form, one-word names flagged in running text; misses upstream wording outside every form the check knows.
- `npm run sync -- apply pstack-picks` with its `sources.ts` check (18 skills, `agents/comment-sicko.md`): catches the
  whole pipeline against real upstream; needs the network.
- `npm test` (check-repo, `claude plugin validate`, lint, every node test): catches catalog, manifest, overrides-marker
  and allowlist drift after the removal; misses whether the Markdown instructions read right.
- The claim-vote and /fix prose (Tasks 5 and 6): no test; the build (phase table from the `runs:` marker) and
  `harness-compiler lint` only.

## Review Focus

1. A machine with agent-review installed runs the new installer: expected to retire it, not crash. Test in Task 1.
2. `correct`, `teach` and `tdd` (skipped skills that are plain words) in running text: expected not to fail the sync.
   Test in Task 3.
3. The rewrite's own text for a skipped name that `GUARD` also lists (`poteto-mode`): expected to pass both `GUARD` and
   the check. Test in Task 3.
4. Upstream names a skipped skill in a form the rewrite doesn't know (`/reframe`, a bare `prove-it-works`): expected to
   fail the sync with `file:line`. Test in Task 3.
5. A one-word skipped name used as emphasis (`**correct**`): expected to fail the sync for a person to decide, not to be
   rewritten. Test in Task 3.

---

### Task 1: Remove agent-review

**Does:** Deletes the agent-review plugin, its sync and every mention of it, and lets the installer start with a bundle
that lists no dependencies.
**Depends on:** none
**Adds:** nothing new
**Size:** ~600

**Files:**

- Delete: `plugins/shared/agent-review/` (8 files)
- Delete: `tools/upstream-sync/src/adapters/agent-review.ts`
- Delete: `tools/upstream-sync/src/adapters/agent-review.test.mjs`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `plugins/catalog.json`
- Modify: `plugins/default/plugin.json`
- Modify: `plugins/default/rules.md`
- Modify: `plugins/default/README.md`
- Modify: `tools/installer/core/plugins.ts`
- Modify: `tools/installer/core/plugins.test.ts`
- Modify: `tools/installer/core/options.test.ts`
- Modify: `tools/installer/core/catalog.test.ts` (added 2026-12-01, deviation "Task 1 breaks two count tests outside its Files list")
- Modify: `tools/upstream-sync/src/application.test.mjs` (added 2026-12-01, same deviation)
- Modify: `tools/installer/install.ts`
- Modify: `tools/harness-compiler/src/lint-allowlist.json`
- Modify: `treefmt.toml`
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `GLOSSARY.md`
- Modify: `THIRD_PARTY.md`

```files
~ tools/installer/core/plugins.ts  a missing dependency list reads as none
    ~ bundleIds  takes an optional list
    ~ optIns  takes an optional list
~ tools/installer/install.ts  reads the bundle as it is; the core line has no count
~ tools/installer/core/plugins.test.ts  the bundle alone; agent-review retired
~ tools/installer/core/options.test.ts  reads the built manifest as it is
~ tools/upstream-sync/src/sources.ts  drops the agent-review source
tools/installer/install.ts uses tools/installer/core/plugins.ts
```

**Interfaces:**

- Produces: `bundleIds(bundle: { dependencies?: string[] }): string[]` and
  `optIns(marketplace: { plugins: PluginEntry[] }, bundle: { dependencies?: string[] }): string[]`, a missing list
  read as `[]`.

- [ ] **Step 1: Write the failing tests** in `core/plugins.test.ts`. Line 33 and `core/options.test.ts:9` type `bundle`
      as `PluginJson` (no cast adding `dependencies: string[]`). Replace the test at lines 61-65:

```ts
test('bundle ids are the bundle alone: it lists no dependencies, and flows carries the packs', () => {
  assert.deepEqual(bundleIds(bundle), [`dead-skills@${M}`]);
  // the existing "gone" loop stays, plus `agent-review@${M}`
});
```

and add `` `agent-review@${M}` `` to both the input and the expected list of the retire case at line 105.

- [ ] **Step 2: Run** `npm run build:harnesses && node --test tools/installer/core/plugins.test.ts`. Expected: FAIL, the
      bundle ids still include `agent-review@dead-claude-skills` and it is not retired.
- [ ] **Step 3: Remove it.** `plugins/default/plugin.json`: drop `dependencies` and the "plus agent-review as a
      dependency" clause. `rules.md`: delete line 6. `catalog.json`: delete the entry at lines 111-117 and the comma it
      leaves on line 110. `sources.ts`: delete the import at line 5 and the source object at lines 306-321. Delete the
      folder and both adapter files. `treefmt.toml` lines 22-24; `lint-allowlist.json`'s entry at lines 14-17; README.md:54's
      "pulls in agent-review, and" and the "itself" after it; `plugins/default/README.md:9`; AGENTS.md's line 46 bullet and the "and agent-review" at
      line 85.
- [ ] **Step 4: Default in core.** `core/plugins.ts:45,47`: `bundleIds` and `optIns` take
      `{ dependencies?: string[] }` and read a missing list as `[]`. `install.ts:150` drops its `& { dependencies: string[] }`;
      `install.ts:241`'s `core` becomes `` `${BUNDLE}, always installed` `` (no count, so `install.ts` no longer reads the
      bundle's `dependencies`).
- [ ] **Step 5: Docs that define the bundle.** GLOSSARY.md:44-49: Bundle becomes "The default plugin `dead-skills`: the
      global rules, Context7, Night City and the notifications, on every machine"; Default plugin becomes "The bundle,
      `dead-skills`. Every machine gets it". Check GLOSSARY.md's Shared plugin entry (line 52) still reads true. AGENTS.md:13
      drops "or the dead-skills bundle" from `shared/`'s description and :20's "Its `dependencies` are the core plugins; the
      bundle itself carries" becomes "It carries". THIRD_PARTY.md's `## agent-review` section shrinks to: "The self-audit
      lines in `plugins/default/rules.md` and the review steps in review-code and build-feature are adapted from the method of
      [captivus/agent-review](https://github.com/captivus/agent-review) (MIT License, Copyright (c) 2026 Corey Gallon)."
- [ ] **Step 6: Verify.** `npm run build:harnesses`, then `node --test tools/installer/core/*.test.ts` (PASS),
      `npm run typecheck` (exit 0), `.claude-plugin/dead-skills/.claude-plugin/plugin.json` has no `dependencies` key, and
      `git grep -n -i "agent-review\|agent_review" -- . ':!docs/features' ':!docs/audits'` lists only THIRD_PARTY.md's credit.

### Task 2: Unbreak the pstack sync

**Does:** Makes the pstack sync's rewrite rules match current upstream: `reframe` is skipped, five new rules clear the
seven lines that fail today, and rules and constants nothing uses any more are deleted.
**Depends on:** none
**Adds:** exports `rewrite` and `GUARD` from `pstack.ts`; `tools/upstream-sync/src/adapters/pstack.test.mjs`
**Size:** ~110

**Files:**

- Modify: `tools/upstream-sync/src/adapters/pstack.ts`
- Create: `tools/upstream-sync/src/adapters/pstack.test.mjs`

```files
~ tools/upstream-sync/src/adapters/pstack.ts  reframe skipped, new rules, dead ones gone
    ~ SKIPPED  adds reframe
    ~ REWRITES  five new rules, dead ones deleted
    ~ GUARD  exported
    ~ rewrite  exported
    - CURSOR_PANEL  unused
    - re  unused
+ tools/upstream-sync/src/adapters/pstack.test.mjs  the rewrite and guard tests
tools/upstream-sync/src/adapters/pstack.test.mjs uses tools/upstream-sync/src/adapters/pstack.ts
```

**Interfaces:**

- Produces: `export function rewrite(file: string, text: string): string` (unchanged body, now exported) and
  `export const GUARD: RegExp`. Task 3 extends `rewrite`.

- [ ] **Step 1: Write the failing test** `rewrite clears every eb55343 GUARD survivor`. Its input is the seven lines in
      `docs/features/conductor-repairs/recon-scripts/guard-survivors-eb55343.txt` (after the `path:line:` prefix), copied
      into the test as string literals. For each: `assert.equal(GUARD.test(rewrite('x/skills/a/SKILL.md', line)), false)`.
      Also `assert.match(rewrite(f, arenaLine19), /Default to one each on `fable`, `opus`, `sonnet`, `haiku`\./)`.
- [ ] **Step 2: Run** `node --test tools/upstream-sync/src/adapters/pstack.test.mjs`. Expected: FAIL (`rewrite` is not
      exported).
- [ ] **Step 3: Implement.** Add `'reframe'` to `SKIPPED`. Add the five rules from `recon-scripts/tryrules.ts` (spec,
      "Decided how"), the poteto-mode one replacing today's rule at line 119. Delete what `recon-sync.md` §c and plan
      review round 1 measured as matching nothing at eb55343, matching only what a later rule already rewrites (`\bthe Task tool\b`), or unused: the rules at lines 86-108 (subagent and model
      panels), `\btodolist\b`, `\bthe Task tool\b`, the MCP-discovery rule, both Comment Sicko rules, and the unused
      `CURSOR_PANEL` and `re` (lines 81-82). Export `rewrite` and `GUARD`.
- [ ] **Step 4: Verify.** `node --test tools/upstream-sync/src/adapters/pstack.test.mjs` passes, and so does
      `node --test 'tools/upstream-sync/src/**/*.test.{ts,mjs}'` (quoted, so Node expands it).

### Task 3: Rewrite and check skipped pstack names

**Does:** After the rewrites, turns every known mention of a pstack skill we skip into plain text saying it isn't
vendored, and fails the sync with `file:line` when a skipped name still appears in any form the check knows, including forms the rewrite doesn't.
**Depends on:** Task 2
**Adds:** `export function danglingNames(text: string): { line: number; skipped: string }[]` in `pstack.ts`;
`session-pickup` in `SKIPPED`
**Size:** ~130

**Files:**

- Modify: `tools/upstream-sync/src/adapters/pstack.ts`
- Modify: `tools/upstream-sync/src/adapters/pstack.test.mjs`
- Modify: `docs/components/packs.md`

```files
~ tools/upstream-sync/src/adapters/pstack.ts  the skipped-name rewrite and check
    ~ SKIPPED  adds session-pickup
    ~ rewrite  rewrites skipped names as not vendored
    + danglingNames  finds skipped names left in any form
    ~ run  fails the sync on a survivor
~ tools/upstream-sync/src/adapters/pstack.test.mjs  the skipped-name tests
```

**Interfaces:**

- Consumes: `rewrite`, `GUARD` from Task 2.
- Produces: `danglingNames(text)`: each 1-based line and the full `SKIPPED` entry (`principle-prove-it-works`, not
  `prove-it-works`) still found.

For `principle-x`, _name_ is `x`; _hyphenated_ means the name contains a hyphen.

| Form                                                                                                                        | rewritten | flagged by `danglingNames` |
| --------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------- |
| `**name**`, `**principle-name**`, `` `name` ``, `` `principle-name` `` followed by "principle skill", "skill" or "playbook" | yes       | yes                        |
| a hyphenated name, or `principle-name`, alone in bold or backticks                                                          | yes       | yes                        |
| a principle's title form, case-sensitive ("the Laziness Protocol")                                                          | yes       | yes                        |
| a hyphenated name or `principle-name` anywhere, bounded by characters that can't be part of a name                          | no        | yes                        |
| `/name`                                                                                                                     | no        | yes                        |
| a one-word name alone in bold or backticks (`**correct**`)                                                                  | no        | yes                        |
| a one-word name in running text (`correct`, `teach`, `tdd`)                                                                 | no        | no                         |

- [ ] **Step 1: Write the failing tests** in `pstack.test.mjs`:
  - `danglingNames flags each form`: one string per flagged row above (`**prove-it-works** principle skill`,
    `` `session-pickup` playbook ``, `**principle-fix-root-causes**`, "per the Laziness Protocol", "see prove-it-works.",
    "run `/reframe`", `**correct**`), each returns `[{ line: 1, skipped: <the SKIPPED entry> }]`.
  - `danglingNames ignores plain words`: `danglingNames('Correct the tdd notes, then teach it.\nthe experience first')`
    is `[]`.
  - `rewrite leaves no skipped name`: the sentences of `recon-sync.md` §b and `recon-scripts/dangling-eb55343.txt`, plus
    `**name** skill`, `` `name` skill `` and (for every `principle-` entry) `**principle-name** principle skill`, for every `SKIPPED`
    entry (`poteto-mode` included): after `rewrite`, `danglingNames` is `[]` and `GUARD` does not match. Every input
    except the four poteto-mode sentences and interrogate:15 (`dangling-eb55343.txt` lines 1, 4, 5, 9, 11) contains
    `not vendored`.
  - `rewrite keeps a longer name whole`: `rewrite(f, '**ketchup-video** skill')` contains `ketchup video` and no `**`;
    `rewrite(f, '**poteto-help** skill')` contains `poteto help`.
- [ ] **Step 2: Run** the test file. Expected: FAIL (`danglingNames` is not exported).
- [ ] **Step 3: Implement.** Add `'session-pickup'` to `SKIPPED` with the comment "a poteto-mode playbook upstream, named
      by recall". In `rewrite`, after the `REWRITES` loop and before the note, one replacement built from `SKIPPED`
      (longest names first) rewrites the rewritten rows of the table, with their following word, into plain text that says
      it is an upstream pstack principle or skill not vendored here, the name written with spaces for hyphens (wording is the
      builder's). `danglingNames` applies the flagged rows per line. In `run`, after the `GUARD` check, collect
      `danglingNames` over the staged `.md` files and `fail` with `file:line: skipped` per hit and the hint "a skipped pstack
      name survived the rewrite; extend rewrite() in tools/upstream-sync/src/adapters/pstack.ts".
- [ ] **Step 4: Document.** One sentence after the `GUARD` sentence in `docs/components/packs.md`'s pstack paragraph:
      mentions of `SKIPPED` skills are rewritten as not vendored, and a wider second check fails the sync when a skipped
      name still appears.
- [ ] **Step 5: Verify.** `node --test tools/upstream-sync/src/adapters/pstack.test.mjs` passes.

### Task 4: Run the pstack sync

**Does:** Runs the repaired sync against current upstream and keeps its output, so the weekly sync and issue #167 can
close.
**Depends on:** Task 2, Task 3
**Adds:** nothing new
**Size:** ~1400

**Files:**

- Modify: `plugins/flows/packs/pstack-picks/UPSTREAM`
- Modify: `plugins/flows/packs/pstack-picks/skills/` (the sync's output; upstream deleted most `references/` files)

- [ ] **Step 1: Run** `npm run sync -- apply pstack-picks` from the worktree root (no `--ref`: upstream's default
      branch, as the weekly job does). Expected: exit 0, "pstack-picks synced to <sha> (changed)", no "new upstream skill"
      line. A new skill or a survivor means upstream moved past eb55343: fix the adapter in Task 2's or 3's way, with a test,
      never the pack.
- [ ] **Step 2: Check the output.** `git diff --stat plugins/flows/packs/pstack-picks` shows only pack files;
      `grep -rn "not vendored" plugins/flows/packs/pstack-picks/skills` lists the rewritten mentions (at eb55343: arena:36,
      arena:46, no-comments:24, principle-type-system-discipline:17, recall:19 (two mentions), show-me-your-work:55, or their new
      lines); `UPSTREAM` names the new sha.
- [ ] **Step 3: Scan.** The two `scan-skills` scans through uvx:
      `uvx --from cisco-ai-skill-scanner==2.3.2 skill-scanner scan-all <path> --recursive --policy .github/skill-scanner.yaml --fail-on-severity high`
      for `plugins` and for `.claude-plugin/flows/skills`. Expected: exit 0 for both.
- [ ] **Step 4: Verify** `npm test`. Expected: pass (check-repo's "✓ repo checks passed", the 18-skill count, every
      node test).

### Task 5: Second claim-vote round

**Does:** Has /research-feature vote, once more before its report's gate, on the evidence rows grilling added that a
picked option rests on.
**Depends on:** none
**Adds:** nothing new
**Size:** ~16

**Files:**

- Modify: `plugins/flows/skills/research-feature/references/claim-vote.md`
- Modify: `plugins/flows/skills/research-feature/SKILL.md`

- [ ] **Step 1: Rewrite `claim-vote.md` lines 42-43** as a `## Round two` section, in the file's words (round, row,
      option, `not voted`): before the report's gate, the same two verifiers vote once on the rows reading `not voted` that
      a `Picked:` option lists for or against it, skipping rows whose source is this repository (a file:line read or a
      command run here); Tally and Apply hold unchanged. A row that fails round two sends its picked option back to grilling
      once; there is no round three; rows added in that re-grill read `not voted (after round two)` and are listed at the gate. Round two
      records under **Evidence** how many rows it voted and how many didn't survive. On resume, round one votes only the
      rows still reading `source check:`, round two only those still reading `not voted`, and never once that record exists.
- [ ] **Step 2: Wire it into Phase 4.** In research-feature's `SKILL.md`, the `<!-- runs: -->` marker at line 102
      starts with "claim vote round two, then"; one line after the marker, before "Write `docs/features/<slug>/research.md`"
      (line 104): run round two in `references/claim-vote.md`; without subagents, or when the user skips it, it is recorded
      under **Skipped**. Touch nothing else in the file.
- [ ] **Step 3: Verify.** `npm run build:harnesses` exits 0, the built research-feature SKILL.md's phase table shows
      round two in Phase 4's row, `node tools/harness-compiler/src/cli.ts lint` passes, and
      `git diff --stat plugins/flows/skills/research-feature` shows only these two files.

### Task 6: Record the /fix spike

**Does:** Keeps the attack-the-premise A/B result where the next person changing /fix will look.
**Depends on:** none
**Adds:** nothing new
**Size:** ~8

**Files:**

- Modify: `docs/components/flows.md`

- [ ] **Step 1: Add a `## /fix` section** before `## /review-code`: trialled 2026-12-01, pstack
      `principle-attack-the-premise` at /fix's second-failed-proof stop, 90 runs on `claude-opus-5-5`; today's text named the
      cause in 96.7% (bar: under 80% to need the principle), the principle +3.3 points (bar: +25), controls kept 100% vs
      93.3%, more turns (controls 3.4 vs 9.3); not adopted, the principle stays in `SKIPPED`. Name what would reopen it: a
      weaker session model, or real /fix runs reaching that stop (0 of 11 recorded).
- [ ] **Step 2: Verify.** `npx prettier@3 --check --no-config --print-width 120 --single-quote docs/components/flows.md`
      passes (or `treefmt` on the file in `nix develop`).
