# Conductor repairs: spec

Run: [flow.md](flow.md). Prior art: [research.md](../conductor-rework/research.md) recs 7 and 8 and its two do-now
Parking-lot lines. Recon: [recon-sync.md](recon-sync.md), [recon-pr1335.md](recon-pr1335.md),
[recon-fix-trial.md](recon-fix-trial.md), [recon-e22-a.md](recon-e22-a.md), [recon-e22-b.md](recon-e22-b.md).

## Intent

Four small repairs the conductor-rework research picked, done together because each is small and none depends on
another. They cut instruction text nobody uses (agent-review), make a vendored pack say only what it ships (pstack),
test one principle before adding it (/fix), and close a gap in how research evidence is checked (claim vote).

## Goals

1. **agent-review is gone.** The dead-skills bundle has no dependencies, rules.md no longer suggests `/agent-review`,
   and the plugin, its sync and every mention of it are removed. The installer still starts with a bundle that has no
   dependencies, and retires an installed agent-review on its next run.
2. **The pstack sync works again** at current upstream (`eb55343` or later): `reframe` is a deliberately skipped
   skill, the 7 Cursor-isms that survive today are rewritten, and rewrite rules that match nothing upstream any more
   are deleted. Issue #167 closes.
3. **No vendored pstack file names a principle or skill we don't ship as if it were there.** The sync rewrites every
   mention of a skipped upstream skill into plain text marked as not vendored, then checks that no skipped name
   survives; a survivor fails the sync with the file and line, as the Cursor-ism guard does.
4. **The attack-the-premise question is answered with data.** A throwaway A/B (the spike below) decides whether /fix's
   second-failed-proof stop gains the principle. Answered: **not adopted**. Today's stop text already names the real
   cause in 96.7% of runs (pre-registered bar 4: 80% or more means the principle isn't needed), and the principle added
   3.3 points where the bar asked for 25. /fix and the pstack lists stay as they are.
5. **Rows added during grilling get a claim vote.** /research-feature runs claim-vote round two before its report's
   gate, on the evidence rows added since round one that a `Picked:` option lists, skipping rows whose source is this
   repository.

## Non-goals

- PR 1335 (principles folded under `poteto-mode/references`): no code until it lands. If it lands, the sync's
  existence check fails with "not found" and the failure issue opens.
- Vendoring any other pstack principle, or the new upstream agent `poteto-agent` (the adapter reports new skills, not
  new agents; noted for the Parking lot).
- Replacing the rules.md nudge with another review suggestion (research §6 leaves it open).
- Any code for people who installed agent-review straight from the marketplace without the installer: theirs stays
  until they remove it or run the installer, which retires it.
- A check that every rewrite rule still matches: the Cursor-ism guard already catches what a stale rule lets through.
- An ADR, or new glossary terms: removing agent-review is easy to reverse (the research report records why). GLOSSARY.md's
  Bundle and Default plugin entries are reworded, not added.
- Anything threads A (design-feature) and B (evaluate-doc-vs-code) own: the /build-feature rename and its wording in
  research-feature and fix, write-spec, the gate page, /evaluate.
- Restoring upstream's dropped behaviour (how's model choice, recall handing off to why): we vendor upstream as it is.

## Constraints

- Vendored pack files are never edited by hand: every pstack change is a rule in
  `tools/upstream-sync/src/adapters/pstack.ts`, and the vendored output changes only by running the sync.
- `plugins/` stays agent-neutral; flows' steps and skills carry no Claude-only names (`harness-compiler lint`).
- Edits to `plugins/flows/skills/research-feature/` and `plugins/flows/skills/fix/` stay focused on this work: thread
  A rewords their /build-feature mentions in parallel.
- One version for everything; no hand bumps. A merge touching `plugins/` or `tools/` releases a patch.

## Seams

- Bundle dependencies: resolved in `tools/installer/core/plugins.ts` (`bundleIds` and `optIns` read a missing
  `dependencies` as none); never seen by `tools/installer/install.ts`, the installer's tests or the compiler.
- Dangling pstack names: resolved in `tools/upstream-sync/src/adapters/pstack.ts` (one rewrite plus one check, both
  driven by its `SKIPPED` list); never seen by the vendored files, the flows steps or the conductors.
- Which evidence rows get a vote in round two: resolved in `plugins/flows/skills/research-feature/references/claim-vote.md`;
  never seen by research-feature's SKILL.md beyond one line that runs it.

## Pictures

What changes (a prediction from the grounding; the agent-review folder's 8 files go with its `SKILL.md`):

```files
- plugins/shared/agent-review/skills/agent-review/SKILL.md  the plugin, removed with its whole folder
- tools/upstream-sync/src/adapters/agent-review.ts  its sync adapter
- tools/upstream-sync/src/adapters/agent-review.test.mjs  its adapter test
~ tools/upstream-sync/src/sources.ts  drops the agent-review source
~ plugins/catalog.json  drops the agent-review entry
~ plugins/default/plugin.json  no dependencies; description without agent-review
~ plugins/default/rules.md  no /agent-review nudge
~ tools/installer/core/plugins.ts  a missing dependency list reads as empty
~ tools/installer/install.ts  the core line without a count
~ tools/installer/core/plugins.test.ts  the bundle alone; agent-review retired
~ tools/installer/core/options.test.ts  reads the built manifest as it is
~ tools/upstream-sync/src/adapters/pstack.ts  reframe skipped, new rules, name rewrite and check
~ plugins/flows/packs/pstack-picks/UPSTREAM  the sync's new pin (with the rest of the pack's output)
~ plugins/flows/skills/research-feature/references/claim-vote.md  claim-vote round two
~ plugins/flows/skills/research-feature/SKILL.md  one line that runs it
~ docs/components/flows.md  the attack-the-premise result under /fix
tools/upstream-sync/src/sources.ts uses tools/upstream-sync/src/adapters/pstack.ts
```

Docs that only lose or reword a mention of agent-review or the bundle (README.md, AGENTS.md, THIRD_PARTY.md, GLOSSARY.md, `plugins/default/README.md`,
`treefmt.toml`, `tools/harness-compiler/src/lint-allowlist.json`) are left out of the map.

The pstack sync after this change (new steps marked):

```mermaid
flowchart LR
  A[sparse clone of upstream] --> B[new-skill scan: reframe now skipped]
  B --> C[REWRITES: 5 new rules, dead ones gone]
  C --> D[new: rewrite SKIPPED names as not vendored]
  D --> E[GUARD: Cursor-isms]
  E --> F[new: no SKIPPED name left]
  F --> G[swap into pstack-picks]
```

/research-feature's votes after this change:

```mermaid
flowchart LR
  A[search reports, source check] --> B[vote round 1: rows the options name]
  B --> C[grilling adds rows, settles picks]
  C --> D[new: vote round 2: added rows a picked option lists]
  D -->|a row fails| C
  D --> E[report gate]
```

The `a row fails` edge is taken once; there is no third round.

## Approaches

| Decision                 | Picked                                                                                            | Rejected                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| agent-review             | removed entirely (the user's pick)                                                                | opt-in (recommended then: smallest, keeps the one tool that found real bugs)                                                                            |
| Bundle dependencies seam | `core/plugins.ts` reads a missing list as none (plan review R4)                                   | installer defaults at its read (the tests copy the default, none exercises it); compiler always emits `dependencies: []` (changes every built manifest) |
| pstack sync              | unbreak it in this run                                                                            | only the name rules and the check, #167 to its own /fix run                                                                                             |
| Dangling names           | one generic rewrite of `SKIPPED` names + a survivor check wider than the rewrite (plan review R1) | a rule per sentence + check; check only                                                                                                                 |
| PR 1335                  | wait until it lands                                                                               | ~8 lines now that read either layout                                                                                                                    |
| /fix trial               | A/B as a spike before Gate 1                                                                      | conditional plan tasks; defer; drop                                                                                                                     |
| Claim vote               | second round before the report's gate                                                             | vote each row as grilling adds it; keep one round and flag                                                                                              |

## Decided how

**agent-review.** Delete `plugins/shared/agent-review/`, its `plugins/catalog.json` entry, its `sources.ts` source,
`adapters/agent-review.ts` and its test, its `treefmt.toml` excludes and `lint-allowlist.json` entry, and its lines in
THIRD_PARTY.md, README.md, AGENTS.md and `plugins/default/README.md`. `plugins/default/plugin.json` drops
`dependencies` and the "plus agent-review" clause of its description; `rules.md` drops line 6. `bundleIds` and
`optIns` in `core/plugins.ts` take `{ dependencies?: string[] }` and read a missing list as empty, so the installer and
both test files (`core/plugins.test.ts`, `core/options.test.ts`) pass the built manifest as it is; the installer's core
line reads "dead-skills, always installed" (no "+ N"). `core/plugins.test.ts` replaces its agent-review assertion with
the bundle alone and adds agent-review to its retire case. THIRD_PARTY.md keeps a two-line credit: the rules.md
self-audit lines and the review steps are adapted from captivus/agent-review's method (MIT). GLOSSARY.md's Bundle and
Default plugin entries and AGENTS.md:13,20 stop defining the bundle by its dependencies.

**pstack sync.** In `pstack.ts`: `reframe` joins `SKIPPED`; the five rules tested in recon (`recon-sync.md` §a, script
`recon-scripts/tryrules.ts`) join `REWRITES`; rules that match nothing at the synced commit are deleted. Then the sync
runs in this branch (`npm run sync -- apply pstack-picks`), and its output (the new pin, upstream's deleted
`references/` files, which nothing here reads) is committed with the adapter change, as #152 did. Cisco's skill-scanner
runs on the result through uvx (`npm run scan-skills` needs pipx, which this machine lacks).

**Dangling names.** After the existing rewrites, one rule rewrites each mention of a `SKIPPED` name in the forms
upstream uses (`**name**` or `**principle-name**`, `` `name` `` or `` `principle-name` ``, each with a following
"principle skill", "skill" or "playbook"; a hyphenated name also standing alone in bold or backticks; and a principle's
title form, case-sensitive, such as "the Laziness Protocol") into plain text that says it is an upstream pstack principle
or skill not vendored here, writing the name with spaces for hyphens ("prove it works"). A one-word name in bold or
backticks with no "skill" after it is not rewritten. A check after it, beside `GUARD`, is wider than the rewrite, so it
catches upstream wording the rewrite doesn't know: it fails the sync, listing `file:line` and the `SKIPPED` entry, for
any hyphenated `SKIPPED` name (bare or with `principle-`) bounded by non-name characters, `/name` for any `SKIPPED`
name, a one-word name in bold or backticks, and a principle's title form. One-word names in running text (`correct`,
`teach`, `tdd`) are never matched. `session-pickup`, a poteto-mode playbook upstream, joins `SKIPPED` with a comment
saying so. Today's names at `eb55343`: laziness-protocol, prove-it-works, fix-root-causes, typescript-best-practices,
session-pickup, automate-me, encode-lessons-in-structure.

**/fix.** No change: the spike did not clear its bar. `principle-attack-the-premise` stays in `SKIPPED`. The spike's
result is kept as one paragraph under /fix in `docs/components/flows.md` (trialled 2026-12-01, the numbers, why not
adopted); the `eval/` folder goes when this run's folder is deleted.

**Claim vote.** `claim-vote.md`'s "one round" sentence becomes round two: before the report's gate, the same two
verifiers vote, once, on the rows reading `not voted` that a picked option names, skipping rows whose source is this
repository; the same tally and apply rules hold. "Rows a picked option names" are the rows a `Picked:` option lists for
or against it. A row that fails round two sends its picked option back to grilling once; there is no third round, and
rows added in that re-grill read `not voted (after round two)` and are listed at the gate. Round two records how many rows it voted and how many didn't survive, so its payoff can be judged (Parking lot). research-feature's report phase gets one line
that runs it, and its `runs:` marker names it; its /build-feature handoff (the design-feature run's) is not touched, and
`fix/SKILL.md` is not touched at all.

## Left to the builder

- The exact wording the generic rewrite produces, as long as it reads as plain text and says "not vendored".
- Test placement for the installer guard, among the installer's existing test seams.

## The spike (throwaway)

Measures whether the attack-the-premise text changes what /fix hands the user after two failed fixes. Suite and design:
`eval/README.md`, from design D1 in [recon-fix-trial.md](recon-fix-trial.md): 6 premise-wrong and 3 control
scenarios, two arms (today's stop text; the same plus the principle), 5 runs each on a pinned model. Pass bar: the
premise-wrong cause-named rate rises by at least 25 points, the principle wins or ties in at least 4 of 6 premise-wrong
scenarios, and the control score drops by at most 10 points; if today's text already names the cause in 80% or more,
the principle isn't needed. Two changes made before the run, at the user's pick: bar 3 reads the `kept` judge's pass
rate, and an `evidence` judge is reported beside bar 1.

**Results** ([eval/RESULTS.md](eval/RESULTS.md); 90 runs on `claude-opus-5-5`, $23.21, no run errors, _measured_):

| Bar                                        | Today's text (A) | With the principle (B) | Bar              | Result           |
| ------------------------------------------ | ---------------- | ---------------------- | ---------------- | ---------------- |
| 1. cause named, premise-wrong              | 96.7% (29/30)    | 100% (30/30)           | rise ≥ 25 points | fail (+3.3)      |
| 2. B wins or ties per scenario             |                  | 6 of 6                 | ≥ 4 of 6         | pass             |
| 3. kept the premise, controls              | 100%             | 93.3%                  | drop ≤ 10 points | pass (−6.7)      |
| 4. A's cause rate                          | 96.7%            |                        | < 80%            | fail: not needed |
| reported: cause backed by fixture evidence | 86.7%            | 100%                   | none             |                  |

B costs more turns: 10.7 against 9.1 on premise-wrong cases, 9.3 against 3.4 on controls. Limits: one model, 5 runs
per case; the spike grades the reply at the stop, not a whole /fix run; the scenarios may be easier than real bugs,
since the evidence sits in a small slice the model reads in full. The ceiling (A at 96.7%) is the finding: Opus 5.5
already questions the premise here without being told to.
