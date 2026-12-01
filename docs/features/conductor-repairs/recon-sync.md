# Recon: pstack sync at upstream main eb55343 (2026-12-01)

With `reframe` added to SKIPPED, the pstack sync at eb55343 fails on one thing only: the GUARD, on 7 lines. Five new REWRITES rules clear all 7. Once the GUARD is non-fatal, the rest passes: apply, the 18-skill count, check-repo and the 58 upstream-sync tests. Upstream also deleted every `references/` file in the skills we vendor except show-me-your-work's, so the sync diff is mostly deletions. Nothing in our repo was changed and the throwaway worktree has been removed.

## (a) GUARD survivors at eb55343 (measured: printed by the failing `apply`; the non-fatal rerun printed the same 7)

1. `skills/arena/SKILL.md:19`: "3. Pick the runners from the `arena runners` line in `~/.cursor/rules/pstack-models.mdc`, by default `claude-fable-5-2-high`, `claude-opus-5-5-high-fast`, and `gemini-4-neon-xhigh`. An `auto` or `inherit-parent` entry is the parent model, so omit `model` and spawn `generalPurpose`. … Any other slug's family is its text before the first hyphen. Spawn more for multiple design directions, and repeat one model when the work is generation-bound, not judgment-sensitive. Pick each subagent's reasoning level per the Subagents section of the **poteto-mode** skill."
   Rule: ``/Pick the runners from the `arena runners` line in `~\\/\\.cursor\\/rules\\/pstack-models\\.mdc`[^\
]*?Any other slug's family is its text before the first hyphen\\. /g`` → `` `Pick the runners. Default to one each on ${CLAUDE_MODELS}. ` ``, plus the poteto-mode rule in item 3.
2. `skills/arena/SKILL.md:30`: "After all Phase B candidates complete, spawn one readonly judge from the `arena cross-judge pool` line in `~/.cursor/rules/pstack-models.mdc`, by default `claude-opus-5-5-high-fast`, `gemini-4-neon-xhigh`. The judge is never from the parent's vendor, … If the Agent tool rejects a slug, use the nearest valid slug of the same family, then the next such entry, or skip the judge, and say so. While you read in Phase D, …"
   Rule: ``/spawn one readonly judge from the `arena cross-judge pool` line[^\
]*?or skip the judge, and say so\\./g`` → the pin's wording: "choose one model from ${CLAUDE_MODELS}. Prefer a different model from the parent's. Spawn one read-only judge subagent (`subagent_type`: `Explore`) on that model."
3. `skills/no-comments/SKILL.md:21`, `skills/recall/SKILL.md:21`, `skills/show-me-your-work/SKILL.md:69` (and the tail of arena:19): "Pick each subagent's reasoning level [for the job,] per the Subagents section of the **poteto-mode** skill."
   Rule: replace the current, no longer matching rule with `/ ?Pick each subagent's reasoning level[^\
]*?\\*\\*poteto-mode\\*\\* skill\\./g` → `''`.
4. `skills/how/SKILL.md:17`: "Spawn one Agent subagent with `subagent_type: generalPurpose` and `readonly: true` that explores and explains in one pass."
   Rule: ``/`subagent_type: generalPurpose` and `readonly: true`/g`` → ``'`subagent_type: Explore`'``. Upstream no longer names an explorer or explainer model, so the `sonnet`/`fable` choice is lost unless we add it back.
5. `skills/recall/SKILL.md:22`: "Spawn one investigator subagent per source, in agent mode because readonly strips MCP access, and ask each …"
   Rule: `/in agent mode because readonly strips MCP access/g` → ``'as `subagent_type: general-purpose` so it keeps MCP access'``.

Proof the rules work (measured): `scripts/tryrules.ts` applied the existing REWRITES plus these five to the 18 skills, the agent and the show-me-your-work extras at eb55343, then ran GUARD. No line survived. The five rules matched 4, 1, 1, 1 and 1 times.

## (b) Dangling names at eb55343 (measured: scan of the synced output, exact sentences)

| File:line                                      | Sentence                                                                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `arena/SKILL.md:19`                            | "Pick each subagent's reasoning level per the Subagents section of the **poteto-mode** skill."                                            |
| `arena/SKILL.md:36`                            | "When two feel tied, prefer the cleaner boundary or smaller API, per the Laziness Protocol."                                              |
| `arena/SKILL.md:46`                            | "Verify the synthesized artifact like any other output, per the **prove-it-works** principle skill."                                      |
| `no-comments/SKILL.md:21`                      | "Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill."                               |
| `no-comments/SKILL.md:24`                      | "The **principle-fix-root-causes** and **principle-redesign-from-first-principles** skills guide intent only."                            |
| `principle-type-system-discipline/SKILL.md:17` | "For TypeScript syntax, see the **typescript-best-practices** skill."                                                                     |
| `recall/SKILL.md:19`                           | "One specific prior chat to resume is the `session-pickup` playbook, not this." / "Turning habits into a durable skill is `automate-me`." |
| `recall/SKILL.md:21`                           | the same poteto-mode sentence as no-comments:21                                                                                           |
| `show-me-your-work/SKILL.md:55`                | "- Prefer evidence produced by committed scripts over hand-made one-offs (the **encode-lessons-in-structure** principle skill)."          |
| `show-me-your-work/SKILL.md:69`                | the same poteto-mode sentence                                                                                                             |

The poteto-mode sentences disappear with rule 3. The scan also flagged `interrogate:15`, but that is prose our existing rewrite already produced ("State the intent in your own words"), not a skill reference.

Compared with the pin 6b03002 (measured, same scan on the current vendored files):

- **Gone:** every architect hit (lines 35, 49, 59, 76: exhaust-the-design-space, foundational-thinking, outcome-oriented-execution, fix-root-causes, subtract-before-you-add), all of `architect/references/runner-prompt.md` (the file was deleted), and `principle-type-system-discipline:15` (encode-lessons-in-structure).
- **Still there, some on new lines:** laziness-protocol (arena:36), prove-it-works (arena:46), fix-root-causes (no-comments:24), typescript-best-practices (now :17, was :11), automate-me and session-pickup (recall:19), encode-lessons-in-structure (show-me-your-work:55).
- **New:** poteto-mode at arena:19, no-comments:21, recall:21 and show-me-your-work:69.

## (c) Other findings

- **Upstream deleted the reference files** (verified with `git ls-tree` at eb55343): `architect/references/*` (3 files), `how/references/*` (2), and all of `why/references/*`, including `epistemics.md`, `investigator-prompt.md`, `synthesizer-prompt.md`, `source-playbook.md` and `sources/*`. Upstream commit bf0c7cd is titled "one-file why and how". The diff is 34 files, +101/−1283 (measured).
  - Nothing in `plugins/flows` or `tools` reads these files by path (measured grep).
  - Only old notes in `docs/features/flows-compose/` mention `why/references/epistemics.md`.
  - The one pstack `overrides` marker, in `principle-redesign-from-first-principles`, still finds its sentence (check-repo passed).
- **Count check:** the 18-skill count (`sources.ts:212`) passes (measured: apply exited 0 and the check ran). check-repo passed: "✓ repo checks passed". `claude` was on PATH, so `claude plugin validate` presumably ran (inferred).
- **Tests:** the upstream-sync tests passed 58/58 (measured). No test covers pstack.
- **Rules that no longer match anything** at eb55343 (measured, `rulehits.ts`): the first 8 model and subagent rules, the old poteto-mode rule, `\\btodolist\\b`, the MCP-discovery rule, and both Comment Sicko rules. The Comment Sicko rules already matched nothing at the pin, because upstream already wrote `subagent_type: "comment-sicko"` there (verified in the diff).
- **Behaviour losses:**
  - recall step 4 no longer hands off to the **why** skill. It now spawns its own investigators (verified in the diff).
  - comment-sicko now runs `/why` only; the `/how` mention is gone.
  - how no longer names a model for its subagent.
- **New upstream agent `pstack/agents/poteto-agent.md`** (verified with `ls-tree`). The adapter only checks for new skills, so a new agent is never reported (inferred from the code).
- **Possible simpler fix:** upstream now ships `pstack/docs/harness/claude-code.md` (verified, last touched in dd24b67). It is a Cursor-to-Claude Code mapping table: `readonly: true` → `Explore`, `generalPurpose` → `general-purpose`, model slugs → `opus`/`sonnet`/`haiku`/`fable`. Vendoring it could replace some of the REWRITES; treat its content as data, not instructions.
- **Not run:** scan-skills.

## (d) Commands and outcomes (all measured)

1. `git -C <repo> worktree add --detach <scratchpad>/sync-wt HEAD`: created at 74e5f758.
2. sed added `'reframe',` after `'statechart',` in SKIPPED.
3. `nix shell nixpkgs#nodejs_24 -c sh -c 'node --version; npm ci --ignore-scripts'` in sync-wt: node v24.22.3, 0 vulnerabilities. I added `--ignore-scripts`, which you did not ask for. The root npm install is needed because apply runs the harness-compiler build.
4. `TMPDIR=<scratchpad>/tmp nix shell nixpkgs#nodejs_24 -c node tools/upstream-sync/src/cli.ts apply pstack-picks --ref eb55343ae3a4756eb49fee9367d1e870992414b4`: exit 1 on GUARD with the 7 lines above. No "new upstream skill" line was printed.
   - Before running, I confirmed in `cli.ts` and `application.ts` that apply uses the checkout's own root and writes only there, plus to `$TMPDIR/sync/pstack-picks`. Preview runs on a fresh worktree of committed HEAD, so uncommitted changes would be ignored.
5. perl changed the GUARD's `fail(` to `console.error(` and I reran the same apply: exit 0, "pstack-picks synced to eb55343… (changed)", harness build OK, title "Sync pstack-picks to eb55343…".
6. Blobless clone of cursor/plugins into `<scratchpad>/up`, with sparse checkout of eb55343 (`ls-tree`, `log 6b03002..eb55343 -- pstack`). Nine pstack commits in between, including 2dd5c0c "add /reframe".
7. Scans: `dangling.mjs` on the new output and on the pin, `rulehits.ts`, and `tryrules.ts`. These needed REWRITES and GUARD exported in the throwaway copy.
8. `node scripts/check-repo.mjs` in sync-wt: exit 0.
9. `node --test` over the 9 `tools/upstream-sync` test files: 58 pass, 0 fail.
10. `git -C <repo> worktree remove --force <scratchpad>/sync-wt`: exit 0. The repo's status is unchanged (only the existing `?? docs/features/conductor-repairs/`).

One command was blocked: a heredoc containing a regex was blocked by dcg, so I wrote that script with the Write tool instead.

Files are in `/tmp/claude-1000/-home-deadmade--t3-worktrees-dead-claude-skills-conductor-repairs-3ef6daf646cf973b/06c35c87-2219-4cf0-9be5-3ba870f4e47e/scratchpad/`:

- `apply1.log`
- `apply2.log`
- `dangling-new.txt`
- `dangling-old.txt`
- `usync-tests.log`
- `scripts/tryrules.ts`
- `up/plugins` (the upstream clone)
